import { App } from 'antd';
import { useCallback, useState } from 'react';
import type {
  ChannelPluginActionResult,
  DingtalkAutomationCredentialResult,
  ManagedDingtalkAccountRecord,
} from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../../../app/AdminClientContext.js';

export type DingtalkQuickPhase =
  | 'idle'
  | 'installing-plugin'
  | 'enabling-plugin'
  | 'opening-console'
  | 'waiting-login'
  | 'creating-account'
  | 'reading-credentials'
  | 'saving-config'
  | 'restarting-gateway';

export type DingtalkQuickTarget = 'default' | 'named';

export type DingtalkQuickCreateOptions = {
  target: DingtalkQuickTarget;
  accountId?: string;
};

function sleep(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function formatNow() {
  return new Date().toLocaleTimeString();
}

function assertPluginActionResult(result: ChannelPluginActionResult, fallbackMessage: string) {
  if (!result.success) {
    throw new Error(result.message || fallbackMessage);
  }
}

export function useDingtalkQuickSetup(input: {
  pluginInstalled?: boolean;
  pluginEnabled?: boolean;
  pluginPackageName?: string;
  namedAccounts: ManagedDingtalkAccountRecord[];
  applyCreateCredentials: (
    options: DingtalkQuickCreateOptions,
    credentials: { clientId: string; clientSecret: string },
  ) => Promise<void>;
  onChanged?: () => Promise<void> | void;
}) {
  const {
    pluginInstalled,
    pluginEnabled,
    pluginPackageName,
    namedAccounts,
    applyCreateCredentials,
    onChanged,
  } = input;
  const client = useAdminClient();
  const { message, modal } = App.useApp();
  const [phase, setPhase] = useState<DingtalkQuickPhase>('idle');
  const [running, setRunning] = useState(false);
  const [logs, setLogs] = useState<string[]>([]);
  const [lastCredentials, setLastCredentials] = useState<DingtalkAutomationCredentialResult | null>(null);

  const appendLog = useCallback((text: string) => {
    setLogs((current) => [...current, `[${formatNow()}] ${text}`]);
  }, []);

  const syncChanged = useCallback(async () => {
    await Promise.resolve(onChanged?.());
  }, [onChanged]);

  const ensurePluginReady = useCallback(async () => {
    if (pluginInstalled === false) {
      if (!pluginPackageName) {
        throw new Error('当前页面没有拿到钉钉插件安装包信息，无法自动安装。');
      }

      setPhase('installing-plugin');
      appendLog(`开始安装钉钉插件：${pluginPackageName}`);
      const result = await client.installChannelPlugin(pluginPackageName);
      assertPluginActionResult(result, '钉钉插件安装失败');
      appendLog(result.message || '钉钉插件安装完成。');
      await syncChanged();
    }

    if (pluginInstalled === false || pluginEnabled === false) {
      setPhase('enabling-plugin');
      appendLog('开始启用钉钉插件。');
      const result = await client.enableChannelPlugin('dingtalk');
      assertPluginActionResult(result, '钉钉插件启用失败');
      appendLog(result.message || '钉钉插件已启用。');
      await syncChanged();
    }
  }, [appendLog, client, pluginEnabled, pluginInstalled, pluginPackageName, syncChanged]);

  const waitForLogin = useCallback(async () => {
    setPhase('waiting-login');
    appendLog('已打开钉钉开放平台，开始轮询登录状态。');

    const maxAttempts = 24;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const status = await client.getDingtalkAutomationLoginStatus();
      appendLog(`登录检测 ${attempt}/${maxAttempts}：${status.loggedIn ? '已登录' : '未登录'}。`);
      if (status.loggedIn) return true;
      if (attempt < maxAttempts) await sleep(5000);
    }

    return false;
  }, [appendLog, client]);

  const saveCredentials = useCallback(
    async (
      options: DingtalkQuickCreateOptions,
      credentials: DingtalkAutomationCredentialResult,
    ) => {
      setPhase('saving-config');
      const targetLabel =
        options.target === 'default' ? '钉钉默认账号' : `钉钉多账号 ${options.accountId}`;
      appendLog(`开始写入 ${targetLabel} 配置。`);
      await applyCreateCredentials(options, {
        clientId: credentials.clientId,
        clientSecret: credentials.clientSecret || '',
      });
      appendLog(`${targetLabel} 配置已写入 openclaw.json。`);

      await syncChanged();
      message.success(`${targetLabel} 配置已写入，请确认是否立即重启 Gateway。`);
      modal.confirm({
        title: '配置已完成，是否现在立即重启 Gateway？',
        content: '重启后新的钉钉配置会尽快生效。如果暂时不重启，也可以稍后在服务管理页手动执行。',
        okText: '立即重启',
        cancelText: '暂不重启',
        onOk: async () => {
          setPhase('restarting-gateway');
          appendLog('开始重启 Gateway，使本次钉钉配置立即生效。');
          await client.runInstallGatewayAction('restart');
          appendLog('Gateway 已重启。');
          message.success(`${targetLabel} 配置已写入并完成 Gateway 重启。`);
        },
        onCancel: () => {
          appendLog('用户选择暂不重启 Gateway，可稍后手动执行。');
        },
      });
    },
    [appendLog, applyCreateCredentials, client, message, modal, syncChanged],
  );

  const runQuickCreate = useCallback(
    async (options: DingtalkQuickCreateOptions) => {
      setRunning(true);
      setPhase('idle');
      setLogs([]);
      setLastCredentials(null);

      try {
        appendLog('开始执行一键创建账号。');
        await ensurePluginReady();

        setPhase('opening-console');
        const openResult = await client.openDingtalkAutomationConsole();
        appendLog(openResult.message);

        const loggedIn = await waitForLogin();
        if (!loggedIn) {
          appendLog('两分钟内未检测到登录，请登录完成后再次点击当前按钮继续。');
          message.warning('两分钟内未检测到登录，请登录完成后再次点击当前按钮继续。');
          return;
        }

        setPhase('creating-account');
        const createResult = await client.createDingtalkAutomationAccount();
        appendLog(createResult.message);
        for (const item of createResult.logs) {
          appendLog(`浏览器日志：${item}`);
        }

        setPhase('reading-credentials');
        const credentials = await client.readDingtalkAutomationCredentials();
        setLastCredentials(credentials);
        appendLog(credentials.message);
        appendLog(
          `本次写入目标：${options.target === 'default' ? '默认账号' : `多账号 ${options.accountId}`}。`,
        );
        for (const item of credentials.logs) {
          appendLog(`浏览器日志：${item}`);
        }

        await saveCredentials(options, credentials);
      } catch (error) {
        const text = error instanceof Error ? error.message : String(error);
        appendLog(`流程失败：${text}`);
        message.error(text);
      } finally {
        setRunning(false);
        setPhase('idle');
      }
    },
    [appendLog, client, ensurePluginReady, message, namedAccounts, saveCredentials, waitForLogin],
  );

  return {
    phase,
    logs,
    running,
    namedAccounts,
    lastCredentials,
    runQuickCreate,
  };
}
