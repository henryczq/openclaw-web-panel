import { randomUUID } from 'node:crypto';
import type {
  WecomOnboardApplyOptions,
  WecomOnboardApplyResult,
  WecomOnboardSession,
  WecomOnboardSessionSnapshot,
} from '@openclaw-web-panel/admin-contract';
import { WecomAuthClient } from './wecom-auth-client.js';
import { OnboardSessionStore } from './onboard-session-store.js';

type WecomSecretResult = {
  botId: string;
  secret: string;
};

type StoredWecomOnboardSession = WecomOnboardSession & {
  secretResult?: WecomSecretResult;
};

type WecomOnboardApplySummary = Omit<WecomOnboardApplyResult, 'session'>;

export interface WecomOnboardSessionAdapter {
  applySessionResult(result: WecomSecretResult, options?: WecomOnboardApplyOptions): Promise<WecomOnboardApplySummary>;
}

function cloneSession(session: StoredWecomOnboardSession): WecomOnboardSession {
  const { secretResult: _ignoredSecretResult, ...publicSession } = session;
  const cloned = JSON.parse(JSON.stringify(publicSession)) as WecomOnboardSession;
  if (cloned.result && session.secretResult?.secret) {
    cloned.result.secret = session.secretResult.secret;
  }
  return cloned;
}

function isTerminalStatus(status: WecomOnboardSession['status']): boolean {
  return ['completed', 'applied', 'expired', 'cancelled', 'error'].includes(status);
}

export class WecomOnboardService extends OnboardSessionStore<WecomOnboardSession, StoredWecomOnboardSession> {
  constructor(
    private readonly adapter: WecomOnboardSessionAdapter,
    sessionTtlMs = 30 * 60 * 1000,
  ) {
    super(sessionTtlMs);
  }

  async startSession(): Promise<WecomOnboardSession> {
    const client = new WecomAuthClient();
    const { scode, authUrl } = await client.start();
    const now = Date.now();
    const session: StoredWecomOnboardSession = {
      sessionId: randomUUID(),
      status: 'pending',
      qrUrl: authUrl,
      verificationUrl: client.getVerificationUrl(scode),
      scode,
      expiresAt: new Date(now + 5 * 60 * 1000).toISOString(),
      nextPollAt: new Date(now + 3000).toISOString(),
      createdAt: new Date(now).toISOString(),
      updatedAt: new Date(now).toISOString(),
    };
    return this.storeSession(session);
  }

  async getSession(sessionId: string, autoPoll = true): Promise<WecomOnboardSessionSnapshot> {
    return this.getSessionSnapshot(sessionId, autoPoll);
  }

  async pollSession(sessionId: string): Promise<WecomOnboardSession> {
    const outcome = await this.pollStoredSession(sessionId);
    return outcome.session;
  }

  protected async pollSessionInternal(
    _sessionId: string,
    session: StoredWecomOnboardSession,
  ): Promise<{ session: WecomOnboardSession; changed: boolean }> {
    if (isTerminalStatus(session.status)) {
      return { session: cloneSession(session), changed: false };
    }

    if (this.isExpired(session)) {
      return this.expireSession(session, 'The QR code session expired before authorization completed.');
    }

    const client = new WecomAuthClient();
    const result = await client.poll(session.scode);
    const now = this.markSessionUpdated(session);

    if (result.status === 'success' && result.bot_info?.botid && result.bot_info?.secret) {
      const botId = result.bot_info.botid;
      const secret = result.bot_info.secret;
      return this.completeSession(session, (draft) => {
        draft.result = {
          botId,
          secret,
        };
        draft.secretResult = {
          botId,
          secret,
        };
      }, now);
    }

    return this.reschedulePendingSession(session, new Date(Date.now() + 3000).toISOString(), now);
  }

  async applySession(sessionId: string, options: WecomOnboardApplyOptions = {}): Promise<WecomOnboardApplyResult> {
    return this.applyStoredSession(
      sessionId,
      options,
      (session) => session.secretResult,
      (secret, input) => this.adapter.applySessionResult(secret, input),
    );
  }

  async cancelSession(sessionId: string): Promise<WecomOnboardSession> {
    return this.cancelStoredSession(sessionId);
  }

  protected cloneSession(session: StoredWecomOnboardSession): WecomOnboardSession {
    return cloneSession(session);
  }

  protected isTerminalStatus(status: StoredWecomOnboardSession['status']): boolean {
    return isTerminalStatus(status);
  }

  protected buildMissingSessionMessage(sessionId: string): string {
    return `WeCom onboarding session not found: ${sessionId}`;
  }
}
