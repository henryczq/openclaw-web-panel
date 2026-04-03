import type { Page } from 'playwright-core';

export type BrowserEvalResult = {
  success?: boolean;
  message?: string;
  opened?: boolean;
  needLogin?: boolean;
  noKeys?: boolean;
  closeWindow?: boolean;
  data?: {
    key?: string;
  };
};

export const VOLCENGINE_URL = 'https://console.volcengine.com/ark/region:ark+cn-beijing/apiKey?apikey=%7B%7D&projectName=default';
export const KIMI_URL = 'https://platform.moonshot.cn/console/api-keys';
export const SESSION_PREPARE_DELAY_MS = 1200;

function evalHelpers(): string {
  return `
    const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
    const isVisible = (element) => {
      try {
        if (!element) return false;
        const rect = element.getBoundingClientRect();
        const style = window.getComputedStyle(element);
        return (
          rect.width > 0 &&
          rect.height > 0 &&
          style.display !== 'none' &&
          style.visibility !== 'hidden' &&
          style.opacity !== '0'
        );
      } catch (_) {
        return false;
      }
    };
    const normalizeText = (value) => String(value || '').replace(/\\s+/g, ' ').trim();
    const comparableText = (value) => normalizeText(value).replace(/\\s+/g, '');
    const byTextButton = (...texts) => {
      const expectedTexts = texts.map((text) => comparableText(text));
      const buttons = Array.from(document.querySelectorAll('button'));
      return buttons.find((button) => (
        isVisible(button) &&
        expectedTexts.includes(comparableText(button.textContent))
      )) || null;
    };
    const clickElement = (element) => {
      if (!element) return false;
      try {
        element.scrollIntoView({ block: 'center' });
        element.dispatchEvent(new MouseEvent('mousedown', { bubbles: true, cancelable: true, view: window }));
        element.dispatchEvent(new MouseEvent('mouseup', { bubbles: true, cancelable: true, view: window }));
        element.dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true, view: window }));
        if (typeof element.click === 'function') {
          element.click();
        }
        return true;
      } catch (_) {
        return false;
      }
    };
    const waitFor = async (getter, timeout = 5000, interval = 250) => {
      const endTime = Date.now() + timeout;
      while (Date.now() < endTime) {
        const value = getter();
        if (value) return value;
        await sleep(interval);
      }
      return null;
    };
    const readTokenLikeValue = () => {
      const candidates = [
        ...Array.from(document.querySelectorAll('.key-show-wrapper-n7wX0X div, [class*="key-show-wrapper"] div')),
        ...Array.from(document.querySelectorAll('input[readonly], textarea[readonly]')),
      ];
      for (const node of candidates) {
        const raw = 'value' in node ? node.value : node.textContent;
        const key = String(raw || '').trim();
        if (key && /^[A-Za-z0-9_-]{20,}$/.test(key)) {
          return key;
        }
      }
      return '';
    };
    const findEyeTargets = () =>
      Array.from(document.querySelectorAll('.eye-icon-wrapper-mOiIUI .force-icon-eye, svg.force-icon-eye, [aria-label="eye"], [data-icon="eye"]'))
        .filter((node) => isVisible(node));
  `;
}

export async function evaluateVolcengineFetch(page: Page): Promise<BrowserEvalResult> {
  return page.evaluate(`
    (async () => {
      ${evalHelpers()}

      for (let attempt = 0; attempt < 6; attempt += 1) {
        await sleep(attempt === 0 ? 2000 : 1500);

        const loginButton = byTextButton('鐧诲綍', '绔嬪嵆鐧诲綍')
          || document.querySelector('.login-btn, .login-button, [data-testid="login-btn"]');
        const currentUrl = window.location.href;
        const isLoginPage = currentUrl.includes('/login')
          || currentUrl.includes('/auth')
          || document.querySelector('.login-form, .login-container');

        if (loginButton || isLoginPage) {
          return {
            success: false,
            needLogin: true,
            opened: true,
            message: '璇峰厛鍦ㄦ墦寮€鐨勭伀灞卞紩鎿庨〉闈㈠畬鎴愮櫥褰曪紝鐧诲綍鍚庡啀娆＄偣鍑烩€滅綉椤佃鍙?Key鈥濄€?',
          };
        }

        const directKey = readTokenLikeValue();
        if (directKey) {
          return {
            success: true,
            closeWindow: true,
            data: { key: directKey },
          };
        }

        const eyeTargets = findEyeTargets();
        if (eyeTargets.length > 0) {
          const eye = eyeTargets[0];
          clickElement(eye.closest('button') || eye.parentElement || eye);
          await sleep(1000);

          const revealedKey = readTokenLikeValue();
          if (revealedKey) {
            return {
              success: true,
              closeWindow: true,
              data: { key: revealedKey },
            };
          }
        }

        const createButton = byTextButton('鍒涘缓 API Key');
        if (createButton) {
          return {
            success: false,
            noKeys: true,
            message: '娌℃湁鎵惧埌鐜版垚鐨?API Key锛岃鍏堢偣鍑烩€滃幓鐏北寮曟搸鍒涘缓鈥濄€?',
          };
        }
      }

      return {
        success: false,
        opened: true,
        message: '宸叉墦寮€鐏北寮曟搸鎺у埗鍙帮紝浣嗘病鏈夎嚜鍔ㄨ鍙栧埌 Key銆傝纭椤甸潰宸叉樉绀?Key 鍚庡啀娆＄偣鍑汇€?',
      };
    })()
  `);
}

export async function evaluateVolcengineCreate(page: Page): Promise<BrowserEvalResult> {
  return page.evaluate(`
    (async () => {
      ${evalHelpers()}

      for (let attempt = 0; attempt < 6; attempt += 1) {
        await sleep(attempt === 0 ? 1500 : 1200);

        const loginButton = byTextButton('鐧诲綍', '绔嬪嵆鐧诲綍')
          || document.querySelector('.login-btn, .login-button, [data-testid="login-btn"]');
        const currentUrl = window.location.href;
        const isLoginPage = currentUrl.includes('/login')
          || currentUrl.includes('/auth')
          || document.querySelector('.login-form, .login-container');

        if (loginButton || isLoginPage) {
          return {
            success: false,
            needLogin: true,
            opened: true,
            message: '璇峰厛鍦ㄦ墦寮€鐨勭伀灞卞紩鎿庨〉闈㈠畬鎴愮櫥褰曪紝鐧诲綍鍚庡啀娆＄偣鍑烩€滃幓鐏北寮曟搸鍒涘缓鈥濄€?',
          };
        }

        const directKey = readTokenLikeValue();
        if (directKey) {
          return {
            success: true,
            closeWindow: true,
            data: { key: directKey },
          };
        }

        const createButton = byTextButton('鍒涘缓 API Key');
        if (createButton) {
          clickElement(createButton);
          await sleep(1800);
        }

        const eyeTargets = findEyeTargets();
        if (eyeTargets.length > 0) {
          const eye = eyeTargets[0];
          clickElement(eye.closest('button') || eye.parentElement || eye);
          await sleep(1000);

          const revealedKey = readTokenLikeValue();
          if (revealedKey) {
            return {
              success: true,
              closeWindow: true,
              data: { key: revealedKey },
            };
          }
        }
      }

      return {
        success: false,
        opened: true,
        message: '宸叉墦寮€鐏北寮曟搸鎺у埗鍙帮紝浣嗘湭鑳借嚜鍔ㄥ垱寤烘垨璇诲彇 API Key銆傝纭椤甸潰宸插睍绀?Key 鍚庡啀娆＄偣鍑汇€?',
      };
    })()
  `);
}

export async function evaluateKimiCreate(page: Page): Promise<BrowserEvalResult> {
  return page.evaluate(`
    (async () => {
      ${evalHelpers()}

      for (let attempt = 0; attempt < 6; attempt += 1) {
        await sleep(attempt === 0 ? 1800 : 1200);

        const loginButton = byTextButton('鐧诲綍', '绔嬪嵆鐧诲綍')
          || document.querySelector('.login-btn, .login-button, [data-testid="login-btn"]');
        const currentUrl = window.location.href;
        const isLoginPage = currentUrl.includes('/login')
          || currentUrl.includes('/auth')
          || document.querySelector('.login-form, .login-container');

        if (loginButton || isLoginPage) {
          return {
            success: false,
            needLogin: true,
            opened: true,
            message: '璇峰厛鍦ㄦ墦寮€鐨?KIMI 鎺у埗鍙伴〉闈㈠畬鎴愮櫥褰曪紝鐧诲綍鍚庡啀娆＄偣鍑昏鍙?Key銆?',
          };
        }

        const createButton = byTextButton('鏂板缓 API Key', '鍒涘缓 API Key', '鍒涘缓绉樺瘑閽?');
        if (createButton) {
          clickElement(createButton);
          await sleep(1200);
        }

        const keyInput = await waitFor(() => (
          document.querySelector('input[readonly], input[data-testid="api-key"], textarea[readonly]')
        ), 6000, 300);

        const key = keyInput ? normalizeText(keyInput.value) : '';
        if (key) {
          return {
            success: true,
            closeWindow: true,
            data: { key },
          };
        }
      }

      return {
        success: false,
        opened: true,
        message: '宸叉墦寮€ KIMI 鎺у埗鍙帮紝浣嗘湭鑳借嚜鍔ㄨ鍙栧埌 Key銆傝纭椤甸潰宸插睍绀?Key 鍚庡啀娆＄偣鍑汇€?',
      };
    })()
  `);
}
