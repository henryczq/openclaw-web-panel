import { randomUUID } from 'node:crypto';
import type {
  FeishuOnboardApplyOptions,
  FeishuOnboardApplyResult,
  FeishuOnboardSession,
  FeishuOnboardSessionSnapshot,
  FeishuOnboardStartOptions,
  FeishuOnboardUserInfo,
} from '@openclaw-web-panel/admin-contract';
import { FeishuAuthClient } from './feishu-auth-client.js';
import { OnboardSessionStore } from './onboard-session-store.js';

type FeishuOnboardSecretResult = {
  appId: string;
  appSecret: string;
  domain: 'feishu' | 'lark';
  userInfo?: FeishuOnboardUserInfo;
};

type StoredFeishuOnboardSession = FeishuOnboardSession & {
  deviceCode: string;
  secretResult?: FeishuOnboardSecretResult;
};

type FeishuOnboardApplySummary = Omit<FeishuOnboardApplyResult, 'session'>;

export interface FeishuOnboardSessionAdapter {
  applySessionResult(
    result: FeishuOnboardSecretResult,
    options?: FeishuOnboardApplyOptions,
  ): Promise<FeishuOnboardApplySummary>;
}

function cloneSession(session: StoredFeishuOnboardSession): FeishuOnboardSession {
  const { deviceCode: _ignoredDeviceCode, secretResult: _ignoredSecretResult, ...publicSession } = session;
  const cloned = JSON.parse(JSON.stringify(publicSession)) as FeishuOnboardSession;
  if (cloned.result && session.secretResult?.appSecret) {
    cloned.result.appSecret = session.secretResult.appSecret;
  }
  return cloned;
}

function isTerminalStatus(status: FeishuOnboardSession['status']): boolean {
  return ['completed', 'applied', 'expired', 'denied', 'cancelled', 'error'].includes(status);
}

function buildVerificationUrl(rawUrl: string): string {
  const url = new URL(rawUrl);
  url.searchParams.set('from', 'onboard');
  return url.toString();
}

export class FeishuOnboardService extends OnboardSessionStore<FeishuOnboardSession, StoredFeishuOnboardSession> {
  constructor(
    private readonly adapter: FeishuOnboardSessionAdapter,
    sessionTtlMs = 30 * 60 * 1000,
  ) {
    super(sessionTtlMs);
  }

  async startSession(options: FeishuOnboardStartOptions = {}): Promise<FeishuOnboardSession> {
    const auth = new FeishuAuthClient(options);
    const initResponse = await auth.init();
    if (!initResponse.supported_auth_methods?.includes('client_secret')) {
      throw new Error('当前接入环境不支持 client_secret 授权。');
    }

    const beginResponse = await auth.begin();
    if (!beginResponse.device_code || !beginResponse.verification_uri_complete) {
      throw new Error('飞书接入流程未返回 device code 或 verification URL。');
    }

    const now = Date.now();
    const intervalSeconds = Math.max(beginResponse.interval || 5, 1);
    const expiresAt = new Date(now + Math.max(beginResponse.expire_in || 600, 1) * 1000).toISOString();
    const verificationUrl = buildVerificationUrl(beginResponse.verification_uri_complete);
    const session: StoredFeishuOnboardSession = {
      sessionId: randomUUID(),
      status: 'pending',
      env: options.env || 'prod',
      lane: options.lane?.trim() || undefined,
      qrUrl: verificationUrl,
      verificationUrl,
      deviceCode: beginResponse.device_code,
      intervalSeconds,
      expiresAt,
      nextPollAt: new Date(now + intervalSeconds * 1000).toISOString(),
      createdAt: new Date(now).toISOString(),
      updatedAt: new Date(now).toISOString(),
      domainHint: 'feishu',
    };

    return this.storeSession(session);
  }

  async getSession(sessionId: string, autoPoll = true): Promise<FeishuOnboardSessionSnapshot> {
    return this.getSessionSnapshot(sessionId, autoPoll);
  }

  async pollSession(sessionId: string): Promise<{ session: FeishuOnboardSession; changed: boolean }> {
    return this.pollStoredSession(sessionId);
  }

  protected async pollSessionInternal(
    _sessionId: string,
    session: StoredFeishuOnboardSession,
  ): Promise<{ session: FeishuOnboardSession; changed: boolean }> {
    if (isTerminalStatus(session.status)) {
      return { session: cloneSession(session), changed: false };
    }

    if (this.isExpired(session)) {
      return this.expireSession(session, 'The QR code session expired before authorization completed.');
    }

    const auth = new FeishuAuthClient({
      env: session.env,
      lane: session.lane,
      domain: session.domainHint,
    });

    let pollResponse = await auth.poll(session.deviceCode);
    const tenantBrand = pollResponse.user_info?.tenant_brand === 'lark' ? 'lark' : 'feishu';
    if (tenantBrand === 'lark' && session.domainHint !== 'lark') {
      session.domainHint = 'lark';
      auth.setDomain('lark');
      pollResponse = await auth.poll(session.deviceCode);
    }

    const now = this.markSessionUpdated(session);
    if (pollResponse.client_id && pollResponse.client_secret) {
      const appId = pollResponse.client_id;
      const appSecret = pollResponse.client_secret;
      const openId = pollResponse.user_info?.open_id;
      return this.completeSession(session, (draft) => {
        draft.result = {
          appId,
          domain: session.domainHint,
          userInfo: {
            openId,
            tenantBrand,
          },
        };
        draft.secretResult = {
          appId,
          appSecret,
          domain: session.domainHint,
          userInfo: {
            openId,
            tenantBrand,
          },
        };
      }, now);
    }

    if (!pollResponse.error || pollResponse.error === 'authorization_pending') {
      return this.reschedulePendingSession(
        session,
        new Date(Date.now() + session.intervalSeconds * 1000).toISOString(),
        now,
      );
    }

    if (pollResponse.error === 'slow_down') {
      session.intervalSeconds += 5;
      return this.reschedulePendingSession(
        session,
        new Date(Date.now() + session.intervalSeconds * 1000).toISOString(),
        now,
      );
    }

    if (pollResponse.error === 'access_denied') {
      return this.failSession(session, 'denied', pollResponse.error_description || 'User denied authorization.', now);
    }

    if (pollResponse.error === 'expired_token') {
      return this.failSession(session, 'expired', pollResponse.error_description || 'The QR code session expired.', now);
    }

    return this.failSession(
      session,
      'error',
      pollResponse.error_description || pollResponse.error || 'Unknown onboarding error.',
      now,
    );
  }

  async applySession(
    sessionId: string,
    options: FeishuOnboardApplyOptions = {},
  ): Promise<FeishuOnboardApplyResult> {
    return this.applyStoredSession(
      sessionId,
      options,
      (session) => session.secretResult,
      (secret, input) => this.adapter.applySessionResult(secret, input),
    );
  }

  async cancelSession(sessionId: string): Promise<FeishuOnboardSession> {
    return this.cancelStoredSession(sessionId);
  }

  protected cloneSession(session: StoredFeishuOnboardSession): FeishuOnboardSession {
    return cloneSession(session);
  }

  protected isTerminalStatus(status: StoredFeishuOnboardSession['status']): boolean {
    return isTerminalStatus(status);
  }

  protected buildMissingSessionMessage(sessionId: string): string {
    return `Feishu onboarding session not found: ${sessionId}`;
  }
}
