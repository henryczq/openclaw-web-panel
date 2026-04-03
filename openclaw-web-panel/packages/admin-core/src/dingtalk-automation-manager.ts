import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  DingtalkAutomationCreateResult,
  DingtalkAutomationCredentialResult,
  DingtalkAutomationLoginStatus,
  DingtalkAutomationOpenResult,
} from '@openclaw-web-panel/admin-contract';
import type { Page } from 'playwright-core';
import {
  createPersistentSession,
  prepareSessionPage,
  resolveBrowserPath,
  type ProviderSession,
} from './provider-auth-browser.js';

const DINGTALK_ADMIN_URL =
  'https://open-dev.dingtalk.com/fe/app?hash=%23%2Fcorp%2Fapp#/corp/app';
const SESSION_PREPARE_DELAY_MS = 1200;
const CREATE_BUTTON_TEXT = '\u7acb\u5373\u521b\u5efa';
const CREATE_MODAL_TITLE = '\u521b\u5efaOpenClaw\u673a\u5668\u4eba';
const CONFIRM_TEXT = '\u786e\u5b9a';
const DINGTALK_ALLOWED_HOST_KEYWORDS = [
  'dingtalk.com',
  'login.dingtalk.com',
  'open-dev.dingtalk.com',
  'open.dingtalk.com',
];

type ExtendedError = Error & {
  code?: string;
  hints?: string[];
  details?: unknown;
};

function createAutomationError(
  message: string,
  options: {
    code?: string;
    hints?: string[];
    details?: unknown;
  } = {},
): ExtendedError {
  const error = new Error(message) as ExtendedError;
  error.code = options.code || 'DINGTALK_AUTOMATION_FAILED';
  error.hints = options.hints;
  error.details = options.details;
  return error;
}

function normalizeLaunchError(error: unknown): ExtendedError {
  if (error instanceof Error) {
    const hints = [
      'Install Chrome or Edge on the machine that runs openclaw-web-panel.',
      'Set PLAYWRIGHT_CHROMIUM_PATH to the local browser executable path if auto-discovery fails.',
    ];

    if (process.platform !== 'win32' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) {
      hints.push('This Linux host does not expose DISPLAY/WAYLAND_DISPLAY, so headed browser automation cannot open.');
    }

    return createAutomationError(error.message || 'Failed to launch a local browser', {
      code: 'DINGTALK_AUTOMATION_BROWSER_UNAVAILABLE',
      hints,
    });
  }

  return createAutomationError('Failed to launch a local browser');
}

type RawLoginStatus = Omit<DingtalkAutomationLoginStatus, 'message'>;

export class DingtalkAutomationManager {
  private session: ProviderSession | null = null;

  private readonly rootDir: string;

  constructor(rootDir = path.join(os.homedir(), '.openclaw-web-panel', 'dingtalk-automation')) {
    this.rootDir = rootDir;
  }

  async openConsole(): Promise<DingtalkAutomationOpenResult> {
    const page = await this.prepareConsolePage(true);
    return {
      opened: true,
      url: DINGTALK_ADMIN_URL,
      pageUrl: page.url() || DINGTALK_ADMIN_URL,
      message: '已在当前 openclaw-web-panel 服务所在机器上打开钉钉开放平台页面，请登录。',
    };
  }

  async getLoginStatus(): Promise<DingtalkAutomationLoginStatus> {
    const page = await this.prepareConsolePage(false);
    const status = await this.evaluateLoginStatus(page);
    return {
      ...status,
      message: status.loggedIn
        ? '已检测到钉钉开放平台登录。'
        : '尚未检测到登录，请继续在浏览器中完成钉钉开放平台登录。',
    };
  }

  async createAccount(): Promise<DingtalkAutomationCreateResult> {
    const page = await this.prepareConsolePage(false);
    const status = await this.evaluateLoginStatus(page);
    if (!status.loggedIn) {
      throw createAutomationError('尚未检测到登录，请先在浏览器中登录钉钉开放平台。', {
        code: 'DINGTALK_AUTOMATION_LOGIN_REQUIRED',
      });
    }

    const result = await page.evaluate(async function ({ createButtonText, modalTitle, confirmText }) {
      const logs: string[] = [];

      function sleep(ms: number) {
        return new Promise<void>(function (resolve) {
          window.setTimeout(resolve, ms);
        });
      }

      function findByText(selectors: string[], text: string) {
        for (const selector of selectors) {
          const candidates = Array.from(document.querySelectorAll<HTMLElement>(selector));
          const match = candidates.find(function (candidate) {
            return String(candidate.textContent || '').trim().includes(text);
          });
          if (match) {
            return match;
          }
        }
        return null;
      }

      await sleep(1200);

      const createButton = findByText(
        ['.openclaw-create-banner-btn', 'button', 'span', 'a'],
        createButtonText,
      );
      if (!createButton) {
        return {
          created: false,
          message: '未找到“立即创建”按钮，请确认当前页面已经登录并进入钉钉应用管理页。',
          logs,
        };
      }

      createButton.click();
      logs.push('Clicked the create banner button.');
      await sleep(1200);

      const titleFound = Array.from(document.querySelectorAll<HTMLElement>('.dtd-modal-title'))
        .some(function (candidate) {
          return String(candidate.textContent || '').includes(modalTitle);
        });
      logs.push(`Create modal found: ${titleFound ? 'yes' : 'no'}`);

      const confirmButton = findByText(
        ['.dtd-modal-footer button', '.dtd-btn', 'button'],
        confirmText,
      );

      if (!confirmButton) {
        return {
          created: false,
          message: '已打开创建弹窗，但没有找到“确定”按钮。',
          logs,
        };
      }

      confirmButton.click();
      logs.push('Clicked the confirm button.');
      await sleep(3500);

      return {
        created: true,
        message: '已触发钉钉账号创建流程，开始读取 Client ID / Client Secret。',
        logs,
      };
    }, {
      createButtonText: CREATE_BUTTON_TEXT,
      modalTitle: CREATE_MODAL_TITLE,
      confirmText: CONFIRM_TEXT,
    });

    if (!result.created) {
      throw createAutomationError(result.message, {
        code: 'DINGTALK_AUTOMATION_CREATE_FAILED',
        details: { logs: result.logs },
      });
    }

    return result;
  }

  async readCredentials(): Promise<DingtalkAutomationCredentialResult> {
    const page = await this.prepareConsolePage(false);
    const status = await this.evaluateLoginStatus(page);
    if (!status.loggedIn) {
      throw createAutomationError('尚未检测到登录，请先在浏览器中登录钉钉开放平台。', {
        code: 'DINGTALK_AUTOMATION_LOGIN_REQUIRED',
      });
    }

    const result = await page.evaluate(async function () {
      const logs: string[] = [];
      function sleep(ms: number) {
        return new Promise<void>(function (resolve) {
          window.setTimeout(resolve, ms);
        });
      }

      await sleep(1200);

      const values = Array.from(document.querySelectorAll<HTMLElement>('.openclaw-credential-text'))
        .map(function (candidate) {
          return String(candidate.textContent || '').trim();
        })
        .filter(function (value) {
          return Boolean(value);
        });

      logs.push(`Credential nodes found: ${values.length}`);

      return {
        clientId: values[0] || '',
        clientSecret: values[1] || '',
        message: values.length >= 2
          ? '已读取钉钉应用配置。'
          : '未在结果弹窗中读取到完整的 Client ID / Client Secret。',
        logs,
      };
    });

    if (!result.clientId || !result.clientSecret) {
      throw createAutomationError(result.message, {
        code: 'DINGTALK_AUTOMATION_CREDENTIALS_NOT_FOUND',
        details: { logs: result.logs },
      });
    }

    await this.closeSession();
    return result;
  }

  private async ensureSession(): Promise<ProviderSession> {
    if (this.session) {
      return this.session;
    }

    try {
      const browserPath = resolveBrowserPath();
      const userDataDir = path.join(this.rootDir, 'dingtalk');
      fs.mkdirSync(userDataDir, { recursive: true });

      const session = await createPersistentSession(browserPath, userDataDir, () => {
        this.session = null;
      });
      this.session = session;
      return session;
    } catch (error) {
      throw normalizeLaunchError(error);
    }
  }

  private async closeSession(): Promise<void> {
    const current = this.session;
    if (!current) {
      return;
    }

    this.session = null;
    await current.context.close().catch(() => undefined);
  }

  private async prepareConsolePage(forceNavigate: boolean): Promise<Page> {
    const session = await this.ensureSession();

    if (forceNavigate) {
      return prepareSessionPage(session, DINGTALK_ADMIN_URL, SESSION_PREPARE_DELAY_MS);
    }

    const pages = session.context.pages().filter((candidate) => !candidate.isClosed());
    session.page = pages[pages.length - 1] || await session.context.newPage();

    const page = session.page;
    await page.bringToFront().catch(() => undefined);

    // During QR-code login, DingTalk may redirect to a login page with a different URL.
    // Polling login status must not force a fresh navigation, or the QR code will rotate.
    if (forceNavigate || this.shouldNavigateToAdminUrl(page.url())) {
      await page.goto(DINGTALK_ADMIN_URL, { waitUntil: 'domcontentloaded' }).catch(() => undefined);
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => undefined);
      await page.waitForTimeout(SESSION_PREPARE_DELAY_MS);
    }

    return page;
  }

  private async evaluateLoginStatus(page: Page): Promise<RawLoginStatus> {
    return page.evaluate(function ({ createButtonText }) {
      const createButton = Array.from(document.querySelectorAll<HTMLElement>('.openclaw-create-banner-btn, button, span, a'))
        .find(function (candidate) {
          return String(candidate.textContent || '').trim().includes(createButtonText);
        });

      const titleNodes = Array.from(document.querySelectorAll<HTMLElement>('body *'));
      const hasWorkbenchText = titleNodes.some(function (candidate) {
        return String(candidate.textContent || '').includes('\u5f00\u542f\u667a\u80fd\u534f\u4f5c');
      });

      return {
        loggedIn: Boolean(createButton || hasWorkbenchText),
        hasCreateButton: Boolean(createButton),
        pageUrl: window.location.href,
      };
    }, { createButtonText: CREATE_BUTTON_TEXT });
  }

  private shouldNavigateToAdminUrl(currentUrl: string): boolean {
    if (!currentUrl || currentUrl === 'about:blank') {
      return true;
    }

    try {
      const url = new URL(currentUrl);
      const host = url.hostname.toLowerCase();
      const isAllowedHost = DINGTALK_ALLOWED_HOST_KEYWORDS.some((keyword) => host.includes(keyword));
      return !isAllowedHost;
    } catch {
      return true;
    }
  }
}
