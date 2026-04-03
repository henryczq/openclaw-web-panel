import type { FeishuOnboardApplyOptions, FeishuOnboardApplyResult, FeishuOnboardUserInfo } from '@openclaw-web-panel/admin-contract';
import { ConfigStore } from './config-store.js';
import { runCommand } from './command-runner.js';
import { installResolvedOpenClawLark } from './openclaw-lark-version-compat.js';
import { isPlainObject } from './shared.js';

type MutableJsonObject = Record<string, unknown>;

type FeishuOnboardSecretResult = {
  appId: string;
  appSecret: string;
  domain: 'feishu' | 'lark';
  userInfo?: FeishuOnboardUserInfo;
};

type FeishuOnboardApplySummary = Omit<FeishuOnboardApplyResult, 'session'>;

const DEFAULT_ACCOUNT_ID = 'default';
const OPENCLAW_LARK_PLUGIN_ID = 'openclaw-lark';
const BUNDLED_FEISHU_PLUGIN_ID = 'feishu';
const FEISHU_TOP_LEVEL_ACCOUNT_KEYS = [
  'enabled',
  'name',
  'botName',
  'appId',
  'appSecret',
  'encryptKey',
  'verificationToken',
  'domain',
  'connectionMode',
  'webhookPath',
  'webhookPort',
  'threadSession',
  'requireMention',
  'dmPolicy',
  'groupPolicy',
  'allowFrom',
  'groupAllowFrom',
  'streaming',
  'replyMode',
  'blockStreaming',
  'chunkMode',
  'historyLimit',
  'dmHistoryLimit',
  'mediaMaxMb',
  'configWrites',
  'groups',
] as const;

interface FeishuOnboardAdapterOptions {
  defaultInstallPlugin?: boolean;
  defaultRestartGateway?: boolean;
  defaultDisableBundledFeishu?: boolean;
}

function ensureObject(parent: MutableJsonObject, key: string): MutableJsonObject {
  const existing = parent[key];
  if (isPlainObject(existing)) {
    return existing as MutableJsonObject;
  }

  const created: MutableJsonObject = {};
  parent[key] = created;
  return created;
}

function ensureStringArray(parent: MutableJsonObject, key: string): string[] {
  const existing = parent[key];
  if (Array.isArray(existing)) {
    const normalized = existing.filter((item): item is string => typeof item === 'string');
    parent[key] = normalized;
    return normalized;
  }

  const created: string[] = [];
  parent[key] = created;
  return created;
}

function ensureArrayValue(array: string[], value: string): void {
  if (!array.includes(value)) {
    array.push(value);
  }
}

function removeArrayValue(array: string[], value: string): void {
  const index = array.indexOf(value);
  if (index >= 0) {
    array.splice(index, 1);
  }
}

function normalizeAccountId(accountId: string | undefined): string {
  const normalized = typeof accountId === 'string' ? accountId.trim() : '';
  return normalized || DEFAULT_ACCOUNT_ID;
}

function cleanupLegacyFeishuTopLevelFields(feishu: MutableJsonObject): void {
  for (const key of FEISHU_TOP_LEVEL_ACCOUNT_KEYS) {
    delete feishu[key];
  }
}

function applyFeishuResultToConfig(
  config: MutableJsonObject,
  result: FeishuOnboardSecretResult,
  options: Required<Pick<FeishuOnboardApplyOptions, 'accountId' | 'disableBundledFeishu'>>,
): void {
  const channels = ensureObject(config, 'channels');
  const feishu = ensureObject(channels, 'feishu');
  const plugins = ensureObject(config, 'plugins');
  const pluginEntries = ensureObject(plugins, 'entries');
  const allowList = ensureStringArray(plugins, 'allow');

  const accountId = normalizeAccountId(options.accountId);
  const accounts = ensureObject(feishu, 'accounts');
  if (accountId !== DEFAULT_ACCOUNT_ID && isPlainObject(accounts[accountId])) {
    throw new Error(`Feishu account ${accountId} already exists`);
  }
  cleanupLegacyFeishuTopLevelFields(feishu);

  const targetConfig = ensureObject(accounts, accountId);

  targetConfig.enabled = true;
  targetConfig.appId = result.appId;
  targetConfig.appSecret = result.appSecret;
  targetConfig.domain = result.domain;
  if (targetConfig.connectionMode === undefined) {
    targetConfig.connectionMode = 'websocket';
  }
  if (targetConfig.requireMention === undefined) {
    targetConfig.requireMention = true;
  }
  if (targetConfig.threadSession === undefined) {
    targetConfig.threadSession = true;
  }

  const allowFrom = ensureStringArray(targetConfig, 'allowFrom');
  const groupAllowFrom = ensureStringArray(targetConfig, 'groupAllowFrom');
  if (result.userInfo?.openId) {
    targetConfig.dmPolicy = 'allowlist';
    ensureArrayValue(allowFrom, result.userInfo.openId);
    if (targetConfig.groupPolicy === undefined) {
      targetConfig.groupPolicy = 'allowlist';
    }
    ensureArrayValue(groupAllowFrom, result.userInfo.openId);
    if (!isPlainObject(targetConfig.groups)) {
      targetConfig.groups = { '*': { enabled: true } };
    }
  } else if (targetConfig.dmPolicy === undefined) {
    targetConfig.dmPolicy = 'open';
  }

  ensureArrayValue(allowList, OPENCLAW_LARK_PLUGIN_ID);
  if (Array.isArray(plugins.deny)) {
    removeArrayValue(plugins.deny as string[], OPENCLAW_LARK_PLUGIN_ID);
  }

  const openclawLarkEntry = ensureObject(pluginEntries, OPENCLAW_LARK_PLUGIN_ID);
  openclawLarkEntry.enabled = true;

  if (options.disableBundledFeishu) {
    const bundledEntry = ensureObject(pluginEntries, BUNDLED_FEISHU_PLUGIN_ID);
    bundledEntry.enabled = false;
  }
}

async function tryRunOptionalCommand(command: string, args: string[], messages: string[]): Promise<boolean> {
  const result = await runCommand(command, args, { timeoutMs: 120000 });
  if (result.success) {
    if (result.stdout) {
      messages.push(result.stdout);
    }
    return true;
  }

  if (result.error) {
    messages.push(result.error);
  }
  return false;
}

export class FeishuOnboardAdapter {
  private readonly defaultInstallPlugin: boolean;

  private readonly defaultRestartGateway: boolean;

  private readonly defaultDisableBundledFeishu: boolean;

  constructor(
    private readonly configStore = new ConfigStore(),
    options: FeishuOnboardAdapterOptions = {},
  ) {
    this.defaultInstallPlugin = options.defaultInstallPlugin ?? true;
    this.defaultRestartGateway = options.defaultRestartGateway ?? true;
    this.defaultDisableBundledFeishu = options.defaultDisableBundledFeishu ?? true;
  }

  async applySessionResult(
    result: FeishuOnboardSecretResult,
    options: FeishuOnboardApplyOptions = {},
  ): Promise<FeishuOnboardApplySummary> {
    const mergedOptions = {
      installPlugin: options.installPlugin ?? this.defaultInstallPlugin,
      restartGateway: options.restartGateway ?? this.defaultRestartGateway,
      disableBundledFeishu: options.disableBundledFeishu ?? this.defaultDisableBundledFeishu,
      accountId: normalizeAccountId(options.accountId),
    };

    const messages: string[] = [];
    if (mergedOptions.installPlugin) {
      messages.push(...(await installResolvedOpenClawLark()));
    }

    const config = this.configStore.readParsed<MutableJsonObject>();
    const backup = this.configStore.createBackup();
    if (backup) {
      messages.push(`Created backup: ${backup.path}`);
    }

    applyFeishuResultToConfig(config, result, mergedOptions);
    this.configStore.saveParsed(config);

    const configPath = this.configStore.getConfigPath();
    messages.push(`Updated config: ${configPath}`);

    let gatewayRestarted = false;
    if (mergedOptions.restartGateway) {
      await tryRunOptionalCommand('openclaw', ['gateway', 'install'], messages);
      gatewayRestarted = await tryRunOptionalCommand('openclaw', ['gateway', 'restart'], messages);
      if (!gatewayRestarted) {
        messages.push('Gateway restart did not report success. Please verify the service manually.');
      }
    }

    return {
      pluginInstalled: mergedOptions.installPlugin,
      gatewayRestarted,
      configPath,
      messages,
    };
  }
}
