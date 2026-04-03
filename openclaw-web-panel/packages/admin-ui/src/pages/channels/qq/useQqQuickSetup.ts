import { App } from 'antd';
import { useCallback, useState } from 'react';
import type {
  ChannelPluginActionResult,
  ManagedQqAccountRecord,
  QqAutomationCredentialResult,
} from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../../../app/AdminClientContext.js';
import type { QqBaseFormValues } from './qqFormUtils.js';

export type QqQuickAction = 'create' | 'read';

export type QqQuickPhase =
  | 'idle'
  | 'installing-plugin'
  | 'enabling-plugin'
  | 'opening-console'
  | 'waiting-login'
  | 'creating-robot'
  | 'reading-credentials'
  | 'saving-config'
  | 'restarting-gateway';

export type QqQuickReadTarget = 'default' | 'named';

export type QqQuickReadOptions = {
  target: QqQuickReadTarget;
  accountId?: string;
  robotIndex: number;
};

function sleep(ms: number) {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function formatNow(): string {
  return new Date().toLocaleTimeString();
}

function assertPluginActionResult(result: ChannelPluginActionResult, fallbackMessage: string) {
  if (!result.success) {
    throw new Error(result.message || fallbackMessage);
  }
}

export function useQqQuickSetup(input: {
  pluginInstalled?: boolean;
  pluginEnabled?: boolean;
  pluginPackageName?: string;
  defaultAccountConfigured: boolean;
  namedAccounts: ManagedQqAccountRecord[];
  applyReadCredentials: (
    options: QqQuickReadOptions,
    credentials: { appId: string; clientSecret?: string },
  ) => Promise<void>;
  onChanged?: () => Promise<void> | void;
}) {
  const {
    pluginInstalled,
    pluginEnabled,
    pluginPackageName,
    defaultAccountConfigured,
    namedAccounts,
    applyReadCredentials,
    onChanged,
  } = input;
  const client = useAdminClient();
  const { message, modal } = App.useApp();
  const [runningAction, setRunningAction] = useState<QqQuickAction | null>(null);
  const [phase, setPhase] = useState<QqQuickPhase>('idle');
  const [logs, setLogs] = useState<string[]>([]);
  const [lastCredentials, setLastCredentials] = useState<QqAutomationCredentialResult | null>(null);

  const appendLog = useCallback((text: string) => {
    setLogs((current) => [...current, `[${formatNow()}] ${text}`]);
  }, []);

  const syncChanged = useCallback(async () => {
    await Promise.resolve(onChanged?.());
  }, [onChanged]);

  const ensurePluginReady = useCallback(async () => {
    if (pluginInstalled === false) {
      if (!pluginPackageName) {
        throw new Error('当前页面没有拿到 QQ 插件安装包信息，无法自动安装。');
      }

      setPhase('installing-plugin');
      appendLog(`开始安装 QQ 插件：${pluginPackageName}`);
      const result = await client.installChannelPlugin(pluginPackageName);
      assertPluginActionResult(result, 'QQ 插件安装失败');
      appendLog(result.message || 'QQ 插件安装完成。');
      await syncChanged();
    }

    if (pluginInstalled === false || pluginEnabled === false) {
      setPhase('enabling-plugin');
      appendLog('开始启用 QQ 插件。');
      const result = await client.enableChannelPlugin('qqbot');
      assertPluginActionResult(result, 'QQ 插件启用失败');
      appendLog(result.message || 'QQ 插件已启用。');
      await syncChanged();
    }
  }, [appendLog, client, pluginEnabled, pluginInstalled, pluginPackageName, syncChanged]);

  const waitForLogin = useCallback(async () => {
    setPhase('waiting-login');
    appendLog('已打开 QQ 开放平台，开始轮询登录状态。');

    const maxAttempts = 24;
    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const status = await client.getQqAutomationLoginStatus();
      appendLog(`登录检测 ${attempt}/${maxAttempts}：${status.loggedIn ? '已登录' : '未登录'}。`);

      if (status.loggedIn) {
        return true;
      }

      if (attempt < maxAttempts) {
        await sleep(5000);
      }
    }

    return false;
  }, [appendLog, client]);

  const saveCredentials = useCallback(async (
    readOptions: QqQuickReadOptions,
    credentials: QqAutomationCredentialResult,
  ) => {
    if (credentials.needManualInput || !credentials.clientSecret) {
      appendLog('已读取 App ID，但 Client Secret 仍需要手动补充。');
      message.warning('已读取 App ID，但 Client Secret 仍需要手动补充，暂未自动写入配置。');
      return;
    }

    setPhase('saving-config');
    const targetLabel = readOptions.target === 'default'
      ? 'QQ 默认账号'
      : `QQ 多账号 ${readOptions.accountId}`;
    appendLog(`开始写入 ${targetLabel} 配置。`);
    await applyReadCredentials(readOptions, {
      appId: credentials.appId,
      clientSecret: credentials.clientSecret,
    });
    appendLog(`${targetLabel} 配置已写入 openclaw.json。`);

    await syncChanged();
    message.success(`${targetLabel} 配置已写入，请确认是否立即重启 Gateway。`);
    modal.confirm({
      title: '配置已完成，是否现在立即重启 Gateway？',
      content: '重启后新的 QQ 配置会尽快生效。如果暂时不重启，也可以稍后在服务管理页手动执行。',
      okText: '立即重启',
      cancelText: '暂不重启',
      onOk: async () => {
        setPhase('restarting-gateway');
        appendLog('开始重启 Gateway，使本次 QQ 配置立即生效。');
        await client.runInstallGatewayAction('restart');
        appendLog('Gateway 已重启。');
        message.success(`${targetLabel} 配置已写入并完成 Gateway 重启。`);
      },
      onCancel: () => {
        appendLog('用户选择暂不重启 Gateway，可稍后手动执行。');
      },
    });
  }, [appendLog, applyReadCredentials, client, message, modal, syncChanged]);

  const runQuickAction = useCallback(async (action: QqQuickAction, options?: QqQuickReadOptions) => {
    setRunningAction(action);
    setPhase('idle');
    setLogs([]);
    setLastCredentials(null);

    try {
      appendLog(action === 'create' ? '开始执行一键创建机器人。' : '开始执行一键读取配置。');
      await ensurePluginReady();

      setPhase('opening-console');
      const openResult = await client.openQqAutomationConsole();
      appendLog(openResult.message);

      const loggedIn = await waitForLogin();
      if (!loggedIn) {
        appendLog('两分钟内未检测到登录，请扫码完成后再次点击当前按钮继续。');
        message.warning('两分钟内未检测到登录，请扫码完成后再次点击当前按钮继续。');
        return;
      }

      if (action === 'create') {
        setPhase('creating-robot');
        const createResult = await client.createQqAutomationRobot();
        appendLog(createResult.message);
      }

      setPhase('reading-credentials');
      const readOptions = options || {
        target: 'default' as const,
        robotIndex: 1,
      };
      const credentials = await client.readQqAutomationCredentials({
        robotIndex: readOptions.robotIndex,
      });
      setLastCredentials(credentials);
      appendLog(credentials.message);
      appendLog(
        `本次读取目标：${readOptions.target === 'default' ? '默认账号' : `多账号 ${readOptions.accountId}`}，机器人序号：${readOptions.robotIndex}。`,
      );
      for (const logItem of credentials.logs) {
        appendLog(`浏览器日志：${logItem}`);
      }

      await saveCredentials(readOptions, credentials);
    } catch (error) {
      const text = error instanceof Error ? error.message : String(error);
      appendLog(`流程失败：${text}`);
      message.error(text);
    } finally {
      setRunningAction(null);
      setPhase('idle');
    }
  }, [appendLog, client, ensurePluginReady, message, saveCredentials, waitForLogin]);

  return {
    defaultAccountConfigured,
    phase,
    logs,
    namedAccounts,
    runningAction,
    lastCredentials,
    runQuickAction,
  };
}
