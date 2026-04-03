import fs from 'node:fs';
import { chromium, type BrowserContext, type Page } from 'playwright-core';

export type ProviderSession = {
  context: BrowserContext;
  page: Page;
  browserPath: string;
};

export function getBrowserCandidates(): string[] {
  const candidates = [
    process.env.PLAYWRIGHT_CHROMIUM_PATH,
    process.env.PLAYWRIGHT_BROWSER_PATH,
  ].filter(Boolean) as string[];

  if (process.platform === 'win32') {
    const localAppData = process.env.LOCALAPPDATA || '';
    const programFiles = process.env.PROGRAMFILES || '';
    const programFilesX86 = process.env['PROGRAMFILES(X86)'] || '';
    candidates.push(
      `${programFiles}\\Google\\Chrome\\Application\\chrome.exe`,
      `${localAppData}\\Google\\Chrome\\Application\\chrome.exe`,
      `${programFilesX86}\\Google\\Chrome\\Application\\chrome.exe`,
      `${programFilesX86}\\Microsoft\\Edge\\Application\\msedge.exe`,
      `${programFiles}\\Microsoft\\Edge\\Application\\msedge.exe`,
    );
  } else if (process.platform === 'darwin') {
    candidates.push(
      '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
      '/Applications/Microsoft Edge.app/Contents/MacOS/Microsoft Edge',
    );
  } else {
    candidates.push(
      '/usr/bin/google-chrome',
      '/usr/bin/google-chrome-stable',
      '/usr/bin/chromium',
      '/usr/bin/chromium-browser',
      '/usr/bin/microsoft-edge',
      '/snap/bin/chromium',
    );
  }

  return candidates.filter((candidate, index, list) => Boolean(candidate) && list.indexOf(candidate) === index);
}

export function resolveBrowserPath(): string {
  for (const candidate of getBrowserCandidates()) {
    if (fs.existsSync(candidate)) {
      return candidate;
    }
  }

  throw new Error(
    'No local Chromium-based browser was found. Set PLAYWRIGHT_CHROMIUM_PATH to a valid Chrome/Edge/Chromium executable.',
  );
}

function shouldResetUserDataDir(error: unknown): boolean {
  if (!(error instanceof Error)) {
    return false;
  }

  const message = error.message || '';
  return (
    message.includes('browserType.launchPersistentContext: Target page, context or browser has been closed')
    || message.includes('Settings version is not 1')
    || message.includes('crashpad')
  );
}

function resetUserDataDir(userDataDir: string): void {
  if (!fs.existsSync(userDataDir)) {
    return;
  }

  const backupDir = `${userDataDir}-corrupted-${Date.now()}`;
  fs.renameSync(userDataDir, backupDir);
  fs.mkdirSync(userDataDir, { recursive: true });
}

export async function createPersistentSession(
  browserPath: string,
  userDataDir: string,
  onClose: () => void,
): Promise<ProviderSession> {
  fs.mkdirSync(userDataDir, { recursive: true });

  let context: BrowserContext;
  try {
    context = await chromium.launchPersistentContext(userDataDir, {
      headless: false,
      executablePath: browserPath,
      locale: 'zh-CN',
      viewport: { width: 1400, height: 900 },
      ignoreDefaultArgs: ['--enable-automation'],
      args: ['--disable-blink-features=AutomationControlled'],
    });
  } catch (error) {
    if (!shouldResetUserDataDir(error)) {
      throw error;
    }

    resetUserDataDir(userDataDir);
    context = await chromium.launchPersistentContext(userDataDir, {
      headless: false,
      executablePath: browserPath,
      locale: 'zh-CN',
      viewport: { width: 1400, height: 900 },
      ignoreDefaultArgs: ['--enable-automation'],
      args: ['--disable-blink-features=AutomationControlled'],
    });
  }

  await context.addInitScript(() => {
    try {
      Object.defineProperty(navigator, 'webdriver', {
        configurable: true,
        get: () => undefined,
      });
    } catch {}

    try {
      const chromeObject = (window as Window & { chrome?: { runtime?: object } }).chrome || {};
      chromeObject.runtime = chromeObject.runtime || {};
      (window as Window & { chrome?: { runtime?: object } }).chrome = chromeObject;
    } catch {}
  });

  const page = context.pages()[0] || await context.newPage();
  context.on('close', onClose);

  return { context, page, browserPath };
}

export async function prepareSessionPage(
  session: ProviderSession,
  url: string,
  delayMs: number,
): Promise<Page> {
  const pages = session.context.pages().filter((candidate) => !candidate.isClosed());
  session.page = pages[pages.length - 1] || await session.context.newPage();

  await session.page.bringToFront().catch(() => undefined);
  await session.page.goto(url, { waitUntil: 'domcontentloaded' }).catch(() => undefined);
  await session.page.waitForLoadState('networkidle', { timeout: 8000 }).catch(() => undefined);
  await session.page.waitForTimeout(delayMs);
  return session.page;
}
