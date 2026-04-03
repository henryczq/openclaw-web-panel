import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import type {
  QqAutomationCreateResult,
  QqAutomationCredentialResult,
  QqAutomationLoginStatus,
  QqAutomationOpenResult,
} from '@openclaw-web-panel/admin-contract';
import type { Page } from 'playwright-core';
import {
  createPersistentSession,
  prepareSessionPage,
  resolveBrowserPath,
  type ProviderSession,
} from './provider-auth-browser.js';

const QQ_ADMIN_URL = 'https://q.qq.com/qqbot/openclaw/index.html';
const SESSION_PREPARE_DELAY_MS = 1200;
const CREATE_ROBOT_TEXT = '\u521b\u5efa\u673a\u5668\u4eba';
const VIEW_SECRET_TEXT = '\u67e5\u770b';

type ExtendedError = Error & {
  code?: string;
  hints?: string[];
  details?: unknown;
};

type RawLoginStatus = Omit<QqAutomationLoginStatus, 'message'>;

function createAutomationError(
  message: string,
  options: {
    code?: string;
    hints?: string[];
    details?: unknown;
  } = {},
): ExtendedError {
  const error = new Error(message) as ExtendedError;
  error.code = options.code || 'QQ_AUTOMATION_FAILED';
  error.hints = options.hints;
  error.details = options.details;
  return error;
}

function normalizeLaunchError(error: unknown): ExtendedError {
  if (error instanceof Error) {
    const message = error.message || 'Failed to launch a local browser';
    const hints = [
      'Install Chrome or Edge on the machine that runs openclaw-web-panel.',
      'Set PLAYWRIGHT_CHROMIUM_PATH to the local browser executable path if auto-discovery fails.',
    ];

    if (process.platform !== 'win32' && !process.env.DISPLAY && !process.env.WAYLAND_DISPLAY) {
      hints.push('This Linux host does not expose DISPLAY/WAYLAND_DISPLAY, so headed browser automation cannot open.');
    }

    return createAutomationError(message, {
      code: 'QQ_AUTOMATION_BROWSER_UNAVAILABLE',
      hints,
    });
  }

  return createAutomationError('Failed to launch a local browser');
}

export class QqAutomationManager {
  private session: ProviderSession | null = null;

  private readonly rootDir: string;

  constructor(rootDir = path.join(os.homedir(), '.openclaw-web-panel', 'qq-automation')) {
    this.rootDir = rootDir;
  }

  async openConsole(): Promise<QqAutomationOpenResult> {
    const page = await this.prepareConsolePage(true);
    return {
      opened: true,
      url: QQ_ADMIN_URL,
      pageUrl: page.url() || QQ_ADMIN_URL,
      message: '\u5df2\u5728\u5f53\u524d openclaw-web-panel \u670d\u52a1\u6240\u5728\u673a\u5668\u4e0a\u6253\u5f00 QQ \u5f00\u653e\u5e73\u53f0\u9875\u9762\uff0c\u8bf7\u626b\u7801\u767b\u5f55\u3002',
    };
  }

  async getLoginStatus(): Promise<QqAutomationLoginStatus> {
    const page = await this.prepareConsolePage(false);
    const status = await this.evaluateLoginStatus(page);
    return {
      ...status,
      message: status.loggedIn
        ? '\u5df2\u68c0\u6d4b\u5230 QQ \u5f00\u653e\u5e73\u53f0\u767b\u5f55\u3002'
        : '\u5c1a\u672a\u68c0\u6d4b\u5230\u767b\u5f55\uff0c\u8bf7\u7ee7\u7eed\u5728\u6d4f\u89c8\u5668\u4e2d\u626b\u7801\u5e76\u505c\u7559\u5728\u673a\u5668\u4eba\u7ba1\u7406\u9875\u3002',
    };
  }

  async createRobot(): Promise<QqAutomationCreateResult> {
    const page = await this.prepareConsolePage(false);
    const status = await this.evaluateLoginStatus(page);
    if (!status.loggedIn) {
      throw createAutomationError(
        '\u5c1a\u672a\u68c0\u6d4b\u5230\u767b\u5f55\uff0c\u8bf7\u5148\u5728\u6d4f\u89c8\u5668\u4e2d\u626b\u7801\u767b\u5f55 QQ \u5f00\u653e\u5e73\u53f0\u3002',
        {
          code: 'QQ_AUTOMATION_LOGIN_REQUIRED',
        },
      );
    }

    const result = await page.evaluate(async ({ createText }) => {
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 1000);
      });

      const selectors = ['.robot-section__btn', '[class*="robot-section"] button', 'button', 'a'];
      let createButton: HTMLElement | null = null;

      for (const selector of selectors) {
        const candidates = Array.from(document.querySelectorAll<HTMLElement>(selector));
        createButton = candidates.find(function (candidate) {
          return String(candidate.textContent || '').includes(createText);
        }) || null;
        if (createButton) {
          break;
        }
      }

      if (!createButton) {
        return {
          created: false,
          message: '\u672a\u627e\u5230\u201c\u521b\u5efa\u673a\u5668\u4eba\u201d\u6309\u94ae\uff0c\u8bf7\u786e\u8ba4\u5f53\u524d\u9875\u9762\u5df2\u7ecf\u767b\u5f55\u5e76\u8fdb\u5165 QQ \u673a\u5668\u4eba\u7ba1\u7406\u9875\u3002',
        };
      }

      createButton.click();
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 5000);
      });
      return {
        created: true,
        message: '\u5df2\u89e6\u53d1\u521b\u5efa\u673a\u5668\u4eba\u6d41\u7a0b\uff0c\u8bf7\u7a0d\u540e\u7ee7\u7eed\u8bfb\u53d6\u914d\u7f6e\u3002',
      };
    }, { createText: CREATE_ROBOT_TEXT });

    if (!result.created) {
      throw createAutomationError(result.message, {
        code: 'QQ_AUTOMATION_CREATE_BUTTON_NOT_FOUND',
      });
    }

    return result;
  }

  async readCredentials(input?: { robotIndex?: number }): Promise<QqAutomationCredentialResult> {
    const page = await this.prepareConsolePage(false);
    const status = await this.evaluateLoginStatus(page);
    if (!status.loggedIn) {
      throw createAutomationError(
        '\u5c1a\u672a\u68c0\u6d4b\u5230\u767b\u5f55\uff0c\u8bf7\u5148\u5728\u6d4f\u89c8\u5668\u4e2d\u626b\u7801\u767b\u5f55 QQ \u5f00\u653e\u5e73\u53f0\u3002',
        {
          code: 'QQ_AUTOMATION_LOGIN_REQUIRED',
        },
      );
    }

    const robotIndex = Math.max(1, Math.trunc(Number(input?.robotIndex) || 1));

    const result = await page.evaluate(async ({ viewText, robotIndex }) => {
      const logs: string[] = [];
      await new Promise<void>((resolve) => {
        window.setTimeout(resolve, 1000);
      });

      const robotCards = Array.from(document.querySelectorAll<HTMLElement>('.robot-card'));
      const targetCard = robotCards[robotIndex - 1] || null;
      if (!targetCard) {
        return {
          appId: '',
          clientSecret: '',
          needManualInput: false,
          message: `\u672a\u627e\u5230\u7b2c ${robotIndex} \u4e2a\u673a\u5668\u4eba\u5361\u7247\uff0c\u5f53\u524d\u9875\u9762\u53ea\u68c0\u6d4b\u5230 ${robotCards.length} \u4e2a\u3002`,
          logs,
        };
      }

      const initialValues = Array.from(targetCard.querySelectorAll<HTMLElement>('.robot-card__value'));
      const appId = String(initialValues[0]?.textContent || '').trim();
      let clientSecret = String(initialValues[1]?.textContent || '').trim();

      logs.push(`Robot cards found: ${robotCards.length}`);
      logs.push(`Selected robot index: ${robotIndex}`);
      logs.push(`Found robot card values: ${initialValues.length}`);
      logs.push(`App ID: ${appId || '(empty)'}`);
      logs.push(`Client Secret present: ${clientSecret ? 'yes' : 'no'}`);

      if (clientSecret.includes('*') || !clientSecret) {
        logs.push('Client Secret is hidden or empty. Trying to open the reveal/reset dialog.');
        const viewButton = Array.from(targetCard.querySelectorAll<HTMLElement>('button, a'))
          .find(function (candidate) {
            return String(candidate.textContent || '').trim() === viewText;
          });

        if (viewButton) {
          viewButton.click();
          logs.push('Clicked the view button.');
          await new Promise<void>((resolve) => {
            window.setTimeout(resolve, 1500);
          });

          const confirmButton = document.querySelector<HTMLElement>('.q-dialog__btn--confirm');
          if (confirmButton) {
            confirmButton.click();
            logs.push('Clicked the confirm button for secret reveal/reset.');
            await new Promise<void>((resolve) => {
              window.setTimeout(resolve, 5000);
            });
            clientSecret = String(
              Array.from(targetCard.querySelectorAll<HTMLElement>('.robot-card__value'))[1]?.textContent || '',
            ).trim();
          } else {
            logs.push('Confirm button was not found.');
          }
        } else {
          logs.push('No view button was found on the first robot card.');
        }
      }

      const masked = clientSecret.includes('*') || !clientSecret;
      return {
        appId,
        clientSecret: masked ? '' : clientSecret,
        needManualInput: masked,
        message: masked
          ? '\u5df2\u8bfb\u53d6 App ID\uff0c\u4f46 Client Secret \u4ecd\u9700\u8981\u4f60\u5728 QQ \u5f00\u653e\u5e73\u53f0\u9875\u9762\u4e2d\u624b\u52a8\u67e5\u770b\u540e\u586b\u5199\u3002'
          : '\u5df2\u8bfb\u53d6 QQ \u673a\u5668\u4eba\u914d\u7f6e\u3002',
        logs,
      };
    }, { viewText: VIEW_SECRET_TEXT, robotIndex });

    if (!result.appId) {
      throw createAutomationError(result.message, {
        code: 'QQ_AUTOMATION_CREDENTIALS_NOT_FOUND',
        details: { logs: result.logs },
      });
    }

    if (!result.needManualInput) {
      await this.closeSession();
    }

    return result;
  }

  private async ensureSession(): Promise<ProviderSession> {
    if (this.session) {
      return this.session;
    }

    try {
      const browserPath = resolveBrowserPath();
      const userDataDir = path.join(this.rootDir, 'qqbot');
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
      return prepareSessionPage(session, QQ_ADMIN_URL, SESSION_PREPARE_DELAY_MS);
    }

    const pages = session.context.pages().filter((candidate) => !candidate.isClosed());
    session.page = pages[pages.length - 1] || await session.context.newPage();

    const page = session.page;
    await page.bringToFront().catch(() => undefined);

    if (!page.url() || !page.url().includes('q.qq.com/qqbot')) {
      await page.goto(QQ_ADMIN_URL, { waitUntil: 'domcontentloaded' }).catch(() => undefined);
      await page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => undefined);
      await page.waitForTimeout(SESSION_PREPARE_DELAY_MS);
    }

    return page;
  }

  private async evaluateLoginStatus(page: Page): Promise<RawLoginStatus> {
    return page.evaluate(({ createText }) => {
      const createButton = document.querySelector('.robot-section__btn');
      const createButtonByText = Array.from(document.querySelectorAll<HTMLElement>('button, a'))
        .find(function (candidate) {
          return String(candidate.textContent || '').includes(createText);
        });
      const robotCards = document.querySelectorAll('.robot-card');

      return {
        loggedIn: Boolean(createButton || createButtonByText || robotCards.length > 0),
        hasCreateButton: Boolean(createButton || createButtonByText),
        hasRobotCards: robotCards.length > 0,
        pageUrl: window.location.href,
      };
    }, { createText: CREATE_ROBOT_TEXT });
  }
}
