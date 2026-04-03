import type {
  ManagedDingtalkAccountRecord,
  ManagedDingtalkChannelId,
  ManagedDingtalkChannelRecord,
  ManagedDingtalkChannelState,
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
  type ManagedFieldDescriptor,
  type MutableConfig,
  trimString,
} from './managed-config-shared.js';
import { isPlainObject } from './shared.js';

const CHANNEL_ID: ManagedDingtalkChannelId = 'dingtalk-connector';

const DINGTALK_DESCRIPTOR = {
  title: 'DingTalk',
  supportsAccounts: true,
  strings: [
    'defaultAccount',
    'systemPrompt',
    'dmPolicy',
    'groupPolicy',
    'groupSessionScope',
    'ackText',
    'endpoint',
  ],
  booleans: [
    'enabled',
    'enableMediaUpload',
    'requireMention',
    'separateSessionByConversation',
    'sharedMemoryAcrossConversations',
    'typingIndicator',
    'resolveSenderNames',
    'asyncMode',
    'debug',
  ],
  numbers: ['historyLimit', 'dmHistoryLimit', 'textChunkLimit', 'mediaMaxMb'],
  arrays: ['allowFrom', 'groupAllowFrom'],
  objects: {
    tools: {
      strings: [],
      booleans: ['docs', 'media'],
      numbers: [],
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

function resolveChannelDefaultAccountId(rawChannel: unknown): string {
  const namedAccountIds = getNamedAccountIds(rawChannel);
  if (namedAccountIds.length === 0) {
    return DEFAULT_ACCOUNT_ID;
  }

  const configuredDefault = trimString(isPlainObject(rawChannel) ? rawChannel.defaultAccount : undefined);
  return configuredDefault && namedAccountIds.includes(configuredDefault)
    ? configuredDefault
    : namedAccountIds[0];
}

function mergeAccountConfig(rawChannel: unknown, accountId: string): Record<string, unknown> {
  const base = getBaseChannelConfig(rawChannel);
  if (!isPlainObject(rawChannel) || !isPlainObject(rawChannel.accounts)) {
    return deepMerge(base, {});
  }

  return deepMerge(base, rawChannel.accounts[accountId]);
}

function isConfiguredDingtalkConfig(config: unknown): boolean {
  if (!isPlainObject(config)) {
    return false;
  }

  return Boolean(trimString(config.clientId) && resolveConfiguredSecret(config.clientSecret));
}

function resolveConfiguredSecret(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim();
  }

  return isPlainObject(value) ? '__secret_ref__' : '';
}


function applyDingtalkCredentials(
  target: Record<string, unknown>,
  input: Record<string, unknown>,
): Record<string, unknown> {
  const next = { ...target };

  if (Object.prototype.hasOwnProperty.call(input, 'clientId')) {
    const rawValue = input.clientId;
    if (rawValue === undefined) {
      // no-op
    } else if (rawValue === null || trimString(rawValue) === '') {
      delete next.clientId;
    } else if (typeof rawValue === 'number' && Number.isFinite(rawValue)) {
      next.clientId = rawValue;
    } else {
      next.clientId = trimString(rawValue);
    }
  }

  if (Object.prototype.hasOwnProperty.call(input, 'clientSecret')) {
    const rawValue = input.clientSecret;
    if (rawValue === undefined) {
      // no-op
    } else if (rawValue === null) {
      delete next.clientSecret;
    } else if (typeof rawValue === 'string') {
      const value = rawValue.trim();
      if (value) {
        next.clientSecret = value;
      } else {
        delete next.clientSecret;
      }
    } else if (isPlainObject(rawValue)) {
      next.clientSecret = cloneValue(rawValue);
    } else {
      throw new Error('clientSecret 必须是字符串或密钥引用对象');
    }
  }

  return next;
}

function buildManagedChannelRecord(rawChannel: unknown): ManagedDingtalkChannelRecord {
  const namedAccountIds = getNamedAccountIds(rawChannel);
  const baseConfig = getBaseChannelConfig(rawChannel);
  const hasConfiguredNamedAccount = namedAccountIds.some((accountId) =>
    isConfiguredDingtalkConfig(mergeAccountConfig(rawChannel, accountId)),
  );

  return {
    channelId: CHANNEL_ID,
    title: DINGTALK_DESCRIPTOR.title,
    supportsAccounts: DINGTALK_DESCRIPTOR.supportsAccounts,
    enabled: isPlainObject(rawChannel) ? rawChannel.enabled !== false : true,
    configured: isConfiguredDingtalkConfig(baseConfig) || hasConfiguredNamedAccount,
    defaultAccountId: resolveChannelDefaultAccountId(rawChannel),
    accountCount: namedAccountIds.length,
    raw: cloneValue(isPlainObject(rawChannel) ? rawChannel : {}),
  };
}

function buildManagedAccountRecord(rawChannel: unknown, accountId: string): ManagedDingtalkAccountRecord {
  const effective = mergeAccountConfig(rawChannel, accountId);
  const raw =
    isPlainObject(rawChannel) && isPlainObject(rawChannel.accounts) && isPlainObject(rawChannel.accounts[accountId])
      ? cloneValue(rawChannel.accounts[accountId] as Record<string, unknown>)
      : {};

  return {
    channelId: CHANNEL_ID,
    accountId,
    defaultSelected: resolveChannelDefaultAccountId(rawChannel) === accountId,
    configured: isConfiguredDingtalkConfig(effective),
    raw: cloneValue(raw),
    effective: cloneValue(effective),
  };
}

function applyDingtalkInput(
  target: Record<string, unknown>,
  input: Record<string, unknown>,
): Record<string, unknown> {
  const next = applyManagedFields(target, input, DINGTALK_DESCRIPTOR);
  return applyDingtalkCredentials(next, input);
}

export class DingtalkManager {
  constructor(private readonly store = new ConfigStore()) {}

  getChannel(): ManagedDingtalkChannelState {
    const config = this.store.readParsed<MutableConfig>();
    const rawChannel = isPlainObject(config.channels?.[CHANNEL_ID]) ? config.channels[CHANNEL_ID] : {};
    const namedAccountIds = getNamedAccountIds(rawChannel);

    return {
      channelId: CHANNEL_ID,
      channel: buildManagedChannelRecord(rawChannel),
      defaultAccountId: resolveChannelDefaultAccountId(rawChannel),
      accounts: namedAccountIds.map((accountId) => buildManagedAccountRecord(rawChannel, accountId)),
    };
  }

  saveChannel(input: Record<string, unknown>): ManagedDingtalkChannelState {
    const config = this.store.readParsed<MutableConfig>();
    const channels = ensureChannelsObject(config);
    const existingChannel = isPlainObject(channels[CHANNEL_ID]) ? channels[CHANNEL_ID] : {};
    const nextChannel = applyDingtalkInput(existingChannel, isPlainObject(input) ? input : {});

    if (Object.keys(nextChannel).length > 0) {
      channels[CHANNEL_ID] = nextChannel;
    } else {
      delete channels[CHANNEL_ID];
      cleanupChannelContainer(config);
    }

    this.store.saveParsed(config);
    return this.getChannel();
  }

  deleteChannel(): ManagedDingtalkChannelState {
    const config = this.store.readParsed<MutableConfig>();
    if (!isPlainObject(config.channels) || !isPlainObject(config.channels[CHANNEL_ID])) {
      throw new Error('未配置 dingtalk-connector 渠道');
    }

    delete config.channels[CHANNEL_ID];
    cleanupChannelContainer(config);
    this.store.saveParsed(config);
    return this.getChannel();
  }

  saveAccount(accountIdInput: string, input: Record<string, unknown>): ManagedDingtalkChannelState {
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
    const nextAccount = applyDingtalkInput(existingAccount, isPlainObject(input) ? input : {});

    channels[CHANNEL_ID] = {
      ...(isPlainObject(existingChannel) ? existingChannel : {}),
      accounts: {
        ...(isPlainObject(existingAccounts) ? existingAccounts : {}),
        [accountId]: nextAccount,
      },
    };

    this.store.saveParsed(config);
    return this.getChannel();
  }

  deleteAccount(accountIdInput: string): ManagedDingtalkChannelState {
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
      delete nextChannel.defaultAccount;
    }

    if (trimString(nextChannel.defaultAccount) === accountId) {
      delete nextChannel.defaultAccount;
    }

    config.channels = ensureChannelsObject(config);
    config.channels[CHANNEL_ID] = nextChannel;
    this.store.saveParsed(config);
    return this.getChannel();
  }

  setAccountEnabled(accountIdInput: string, enabled: boolean): ManagedDingtalkChannelState {
    return this.saveAccount(accountIdInput, { enabled: Boolean(enabled) });
  }
}
