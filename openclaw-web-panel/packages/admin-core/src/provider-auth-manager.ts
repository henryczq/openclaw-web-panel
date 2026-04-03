import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  AiProviderKeyAction,
  AiProviderKeyResult,
  AiProviderPresetId,
} from '@openclaw-web-panel/admin-contract';
import {
  createPersistentSession,
  prepareSessionPage,
  type ProviderSession,
  resolveBrowserPath,
} from './provider-auth-browser.js';
import {
  evaluateKimiCreate,
  evaluateVolcengineCreate,
  evaluateVolcengineFetch,
  KIMI_URL,
  type BrowserEvalResult,
  SESSION_PREPARE_DELAY_MS,
  VOLCENGINE_URL,
} from './provider-auth-evaluators.js';

type SupportedProviderId = Exclude<AiProviderPresetId, 'custom'>;

export class ProviderAuthManager {
  private readonly sessions = new Map<SupportedProviderId, ProviderSession>();

  private readonly rootDir: string;

  constructor(rootDir = path.join(os.homedir(), '.openclaw-web-panel', 'provider-auth')) {
    this.rootDir = rootDir;
  }

  async runKeyAction(providerId: SupportedProviderId, action: AiProviderKeyAction): Promise<AiProviderKeyResult> {
    if (providerId === 'volcengine') {
      return this.runVolcengineAction(action);
    }

    if (providerId === 'kimi') {
      return this.runKimiAction(action);
    }

    throw new Error(`不支持的 AI 服务商：${providerId}`);
  }

  private async runVolcengineAction(action: AiProviderKeyAction): Promise<AiProviderKeyResult> {
    const session = await this.ensureSession('volcengine');
    const page = await prepareSessionPage(session, VOLCENGINE_URL, SESSION_PREPARE_DELAY_MS);
    const result = action === 'fetch'
      ? await evaluateVolcengineFetch(page)
      : await evaluateVolcengineCreate(page);

    return this.toProviderResult('volcengine', action, result);
  }

  private async runKimiAction(action: AiProviderKeyAction): Promise<AiProviderKeyResult> {
    const session = await this.ensureSession('kimi');
    const page = await prepareSessionPage(session, KIMI_URL, SESSION_PREPARE_DELAY_MS);
    const result = await evaluateKimiCreate(page);

    return this.toProviderResult('kimi', action, result);
  }

  private async ensureSession(providerId: SupportedProviderId): Promise<ProviderSession> {
    const existing = this.sessions.get(providerId);
    if (existing) {
      return existing;
    }

    const browserPath = resolveBrowserPath();
    const userDataDir = path.join(this.rootDir, providerId);
    fs.mkdirSync(userDataDir, { recursive: true });

    const session = await createPersistentSession(browserPath, userDataDir, () => {
      this.sessions.delete(providerId);
    });
    this.sessions.set(providerId, session);
    return session;
  }

  private async closeSession(providerId: SupportedProviderId): Promise<void> {
    const existing = this.sessions.get(providerId);
    if (!existing) {
      return;
    }

    this.sessions.delete(providerId);
    await existing.context.close().catch(() => undefined);
  }

  private async toProviderResult(
    providerId: SupportedProviderId,
    action: AiProviderKeyAction,
    result: BrowserEvalResult,
  ): Promise<AiProviderKeyResult> {
    const apiKey = result?.data?.key || '';
    if (apiKey && result?.closeWindow) {
      await this.closeSession(providerId);
    }

    return {
      providerId,
      action,
      apiKey: apiKey || undefined,
      opened: Boolean(result?.opened),
      needLogin: Boolean(result?.needLogin),
      noKeys: Boolean(result?.noKeys),
      message: result?.message || (apiKey ? '已成功获取 API Key。' : '已打开浏览器。'),
    };
  }
}
