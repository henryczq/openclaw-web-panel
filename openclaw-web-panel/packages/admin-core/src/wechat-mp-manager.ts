import type {
  WechatMpAccountRecord,
  WechatMpChannelConfig,
  WechatMpChannelId,
  WechatMpSettingsState,
} from '@openclaw-web-panel/admin-contract';
import { ConfigStore } from './config-store.js';
import {
  applyManagedFields,
  cleanupChannelContainer,
  cloneValue,
  DEFAULT_ACCOUNT_ID,
  deepMerge,
  ensureChannelsObject,
  getNamedAccountIds,
  type MutableConfig,
  trimString,
} from './managed-config-shared.js';
import { isPlainObject } from './shared.js';

const CHANNEL_ID: WechatMpChannelId = 'wechat-mp';

const WECHAT_MP_DESCRIPTOR = {
  title: 'WeChat MP',
  strings: [
    'name',
    'appId',
    'appSecret',
    'encodingAESKey',
    'token',
    'webhookPath',
    'messageMode',
    'replyMode',
    'activeDeliveryMode',
    'welcomeText',
    'dmPolicy',
    'defaultAccount',
  ],
  booleans: ['enabled', 'renderMarkdown'],
  numbers: [],
  arrays: ['allowFrom'],
  objects: {
    retryConfig: {
      strings: [],
      booleans: [],
      numbers: ['maxRetries', 'initialDelay', 'maxDelay', 'backoffMultiplier'],
      arrays: [],
      objects: {},
    },
    asr: {
      strings: ['appId', 'secretId', 'secretKey', 'engineType'],
      booleans: ['enabled'],
      numbers: ['timeoutMs'],
      arrays: [],
      objects: {},
    },
  },
} as const;

function getBaseChannelConfig(rawChannel: unknown): Record<string, unknown> {
  if (!isPlainObject(rawChannel)) {
    return {};
  }

  const { accounts: _ignoredAccounts, ...base } = rawChannel;
  return base;
}

function getRootAccountConfig(rawChannel: unknown): Record<string, unknown> {
  const { defaultAccount: _ignoredDefaultAccount, ...base } = getBaseChannelConfig(rawChannel);
  return base;
}

function mergeAccountConfig(rawChannel: unknown, accountId: string): Record<string, unknown> {
  const base = getRootAccountConfig(rawChannel);
  if (accountId === DEFAULT_ACCOUNT_ID) {
    return deepMerge(base, {});
  }

  if (!isPlainObject(rawChannel) || !isPlainObject(rawChannel.accounts)) {
    return deepMerge(base, {});
  }

  return deepMerge(base, rawChannel.accounts[accountId]);
}

function hasDefaultAccountBase(rawChannel: unknown): boolean {
  const base = getRootAccountConfig(rawChannel);
  return Object.keys(base).some((key) => key !== 'enabled' || base[key] !== undefined);
}

function listAvailableAccountIds(rawChannel: unknown): string[] {
  const namedAccountIds = getNamedAccountIds(rawChannel);
  const ids = [...namedAccountIds];
  if (hasDefaultAccountBase(rawChannel) || ids.length === 0) {
    ids.unshift(DEFAULT_ACCOUNT_ID);
  }
  return ids;
}

function resolveChannelDefaultAccountId(rawChannel: unknown): string {
  const accountIds = listAvailableAccountIds(rawChannel);
  const configuredDefault = trimString(isPlainObject(rawChannel) ? rawChannel.defaultAccount : undefined);
  if (configuredDefault && accountIds.includes(configuredDefault)) {
    return configuredDefault;
  }
  return accountIds[0] || DEFAULT_ACCOUNT_ID;
}

function isConfiguredWechatMpConfig(config: unknown): boolean {
  if (!isPlainObject(config)) {
    return false;
  }

  const appId = trimString(config.appId);
  const token = trimString(config.token);
  const messageMode = trimString(config.messageMode);
  const encodingAESKey = trimString(config.encodingAESKey);

  return Boolean(appId && token && (messageMode === 'plain' || encodingAESKey));
}

function canSendActive(config: unknown): boolean {
  if (!isPlainObject(config)) {
    return false;
  }

  return Boolean(isConfiguredWechatMpConfig(config) && trimString(config.appSecret));
}

function buildChannelRecord(rawChannel: unknown): NonNullable<WechatMpSettingsState['channel']> {
  const namedAccountIds = getNamedAccountIds(rawChannel);
  const availableIds = listAvailableAccountIds(rawChannel);
  const hasConfiguredAccount = availableIds.some((accountId) =>
    isConfiguredWechatMpConfig(mergeAccountConfig(rawChannel, accountId)),
  );

  return {
    channelId: CHANNEL_ID,
    title: WECHAT_MP_DESCRIPTOR.title,
    enabled: isPlainObject(rawChannel) ? rawChannel.enabled !== false : true,
    configured: hasConfiguredAccount,
    defaultAccountId: resolveChannelDefaultAccountId(rawChannel),
    accountCount: namedAccountIds.length,
    raw: cloneValue(isPlainObject(rawChannel) ? rawChannel : {}),
  };
}

function buildAccountRecord(rawChannel: unknown, accountId: string): WechatMpAccountRecord {
  const effective = mergeAccountConfig(rawChannel, accountId);
  const raw =
    accountId === DEFAULT_ACCOUNT_ID
      ? getRootAccountConfig(rawChannel)
      : isPlainObject(rawChannel) && isPlainObject(rawChannel.accounts) && isPlainObject(rawChannel.accounts[accountId])
        ? cloneValue(rawChannel.accounts[accountId] as Record<string, unknown>)
        : {};

  return {
    channelId: CHANNEL_ID,
    accountId,
    isDefault: accountId === DEFAULT_ACCOUNT_ID,
    defaultSelected: resolveChannelDefaultAccountId(rawChannel) === accountId,
    configured: isConfiguredWechatMpConfig(effective),
    canSendActive: canSendActive(effective),
    raw: cloneValue(raw),
    effective: cloneValue(effective),
  };
}

export class WechatMpManager {
  constructor(private readonly store = new ConfigStore()) {}

  getSettings(): WechatMpSettingsState {
    const config = this.store.readParsed<MutableConfig>();
    const rawChannel = isPlainObject(config.channels?.[CHANNEL_ID]) ? config.channels[CHANNEL_ID] : {};
    const accountIds = listAvailableAccountIds(rawChannel);

    return {
      channelId: CHANNEL_ID,
      channel: buildChannelRecord(rawChannel),
      defaultAccountId: resolveChannelDefaultAccountId(rawChannel),
      accounts: accountIds.map((accountId) => buildAccountRecord(rawChannel, accountId)),
    };
  }

  saveChannel(input: Partial<WechatMpChannelConfig>): WechatMpSettingsState {
    const config = this.store.readParsed<MutableConfig>();
    const channels = ensureChannelsObject(config);
    const existingChannel = isPlainObject(channels[CHANNEL_ID]) ? channels[CHANNEL_ID] : {};
    const nextChannel = applyManagedFields(
      isPlainObject(existingChannel) ? existingChannel : {},
      isPlainObject(input) ? (input as Record<string, unknown>) : {},
      WECHAT_MP_DESCRIPTOR,
    );

    if (Object.keys(nextChannel).length > 0) {
      channels[CHANNEL_ID] = nextChannel;
    } else {
      delete channels[CHANNEL_ID];
      cleanupChannelContainer(config);
    }

    this.store.saveParsed(config);
    return this.getSettings();
  }

  deleteChannel(): WechatMpSettingsState {
    const config = this.store.readParsed<MutableConfig>();
    if (!isPlainObject(config.channels) || !isPlainObject(config.channels[CHANNEL_ID])) {
      throw new Error('未配置 wechat-mp 渠道');
    }

    delete config.channels[CHANNEL_ID];
    cleanupChannelContainer(config);
    this.store.saveParsed(config);
    return this.getSettings();
  }

  saveAccount(accountIdInput: string, input: Partial<WechatMpChannelConfig>): WechatMpSettingsState {
    const accountId = trimString(accountIdInput);
    if (!accountId || accountId === DEFAULT_ACCOUNT_ID) {
      throw new Error('请使用命名账号 ID，不要直接使用 default');
    }

    const config = this.store.readParsed<MutableConfig>();
    const channels = ensureChannelsObject(config);
    const existingChannel = isPlainObject(channels[CHANNEL_ID]) ? channels[CHANNEL_ID] : {};
    const existingAccounts =
      isPlainObject(existingChannel) && isPlainObject(existingChannel.accounts) ? existingChannel.accounts : {};
    const existingAccount = isPlainObject(existingAccounts[accountId]) ? existingAccounts[accountId] : {};
    const nextAccount = applyManagedFields(
      isPlainObject(existingAccount) ? existingAccount : {},
      isPlainObject(input) ? (input as Record<string, unknown>) : {},
      WECHAT_MP_DESCRIPTOR,
    );

    channels[CHANNEL_ID] = {
      ...(isPlainObject(existingChannel) ? existingChannel : {}),
      accounts: {
        ...(isPlainObject(existingAccounts) ? existingAccounts : {}),
        [accountId]: nextAccount,
      },
    };

    this.store.saveParsed(config);
    return this.getSettings();
  }

  deleteAccount(accountIdInput: string): WechatMpSettingsState {
    const accountId = trimString(accountIdInput);
    if (!accountId || accountId === DEFAULT_ACCOUNT_ID) {
      throw new Error('这里不能删除默认账号');
    }

    const config = this.store.readParsed<MutableConfig>();
    const rawChannel = isPlainObject(config.channels?.[CHANNEL_ID]) ? config.channels[CHANNEL_ID] : null;
    if (!rawChannel || !isPlainObject(rawChannel.accounts) || !isPlainObject(rawChannel.accounts[accountId])) {
      throw new Error(`账号 ${accountId} 未配置`);
    }

    const nextAccounts = { ...rawChannel.accounts };
    delete nextAccounts[accountId];

    const nextChannel: Record<string, unknown> = { ...rawChannel };
    if (Object.keys(nextAccounts).length > 0) {
      nextChannel.accounts = nextAccounts;
    } else {
      delete nextChannel.accounts;
    }

    if (trimString(nextChannel.defaultAccount) === accountId) {
      delete nextChannel.defaultAccount;
    }

    config.channels = ensureChannelsObject(config);
    config.channels[CHANNEL_ID] = nextChannel;
    this.store.saveParsed(config);
    return this.getSettings();
  }

  setAccountEnabled(accountIdInput: string, enabled: boolean): WechatMpSettingsState {
    const accountId = trimString(accountIdInput);
    if (accountId === DEFAULT_ACCOUNT_ID) {
      return this.saveChannel({ enabled: Boolean(enabled) });
    }

    return this.saveAccount(accountId, { enabled: Boolean(enabled) });
  }
}
