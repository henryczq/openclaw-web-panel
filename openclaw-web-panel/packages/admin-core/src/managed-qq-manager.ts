import type {
  ManagedQqAccountRecord,
  ManagedQqChannelId,
  ManagedQqChannelRecord,
  ManagedQqChannelState,
} from '@openclaw-web-panel/admin-contract';
import { ConfigStore } from './config-store.js';
import {
  applyManagedFields,
  cleanupChannelContainer,
  cloneValue,
  DEFAULT_ACCOUNT_ID,
  ensureChannelsObject,
  getNamedAccountIds,
  type ManagedFieldDescriptor,
  type MutableConfig,
  trimString,
} from './managed-config-shared.js';
import { isPlainObject } from './shared.js';

const CHANNEL_ID: ManagedQqChannelId = 'qqbot';

const MANAGED_QQ_DESCRIPTOR = {
  title: 'QQ Bot',
  supportsAccounts: true,
  strings: ['name', 'appId', 'clientSecret', 'dmPolicy', 'systemPrompt', 'imageServerBaseUrl'],
  booleans: ['enabled', 'markdownSupport'],
  numbers: [],
  arrays: ['allowFrom'],
  objects: {
    audioFormatPolicy: {
      strings: [],
      booleans: [],
      numbers: [],
      arrays: ['sttDirectFormats', 'uploadDirectFormats'],
      objects: {},
    },
  },
} as const;

function validateCredentialPair(label: string, config: Record<string, unknown>): void {
  const appId = trimString(config.appId);
  const clientSecret = trimString(config.clientSecret);
  if (Boolean(appId) !== Boolean(clientSecret)) {
    throw new Error(`QQ 账号 ${label} 必须同时提供 appId 和 clientSecret`);
  }
}

function getDefaultAccountConfig(rawChannel: unknown): Record<string, unknown> {
  if (!isPlainObject(rawChannel)) {
    return {};
  }

  const { accounts: _ignored, ...base } = rawChannel;
  return base;
}

function isConfiguredQqAccount(config: unknown): boolean {
  return isPlainObject(config) && Boolean(trimString(config.appId) && trimString(config.clientSecret));
}

function buildManagedQqChannelRecord(rawChannel: unknown): ManagedQqChannelRecord {
  const namedAccountIds = getNamedAccountIds(rawChannel);
  const defaultAccount = getDefaultAccountConfig(rawChannel);
  const hasConfiguredNamedAccount = namedAccountIds.some((accountId) =>
    isConfiguredQqAccount(
      isPlainObject(rawChannel) && isPlainObject(rawChannel.accounts)
        ? rawChannel.accounts[accountId]
        : undefined,
    ),
  );

  return {
    channelId: CHANNEL_ID,
    title: MANAGED_QQ_DESCRIPTOR.title,
    supportsAccounts: MANAGED_QQ_DESCRIPTOR.supportsAccounts,
    enabled: defaultAccount.enabled !== false,
    configured: isConfiguredQqAccount(defaultAccount) || hasConfiguredNamedAccount,
    defaultConfigured: isConfiguredQqAccount(defaultAccount),
    accountCount: namedAccountIds.length,
    raw: cloneValue(isPlainObject(rawChannel) ? rawChannel : {}),
  };
}

function buildManagedQqAccountRecord(accountId: string, rawAccount: unknown): ManagedQqAccountRecord {
  const safeRaw = isPlainObject(rawAccount) ? rawAccount : {};
  return {
    channelId: CHANNEL_ID,
    accountId,
    isDefault: accountId === DEFAULT_ACCOUNT_ID,
    configured: isConfiguredQqAccount(safeRaw),
    raw: cloneValue(safeRaw),
    effective: cloneValue(safeRaw),
  };
}

export class ManagedQqManager {
  constructor(private readonly store = new ConfigStore()) {}

  getChannel(): ManagedQqChannelState {
    const config = this.store.readParsed<MutableConfig>();
    const rawChannel = isPlainObject(config.channels?.[CHANNEL_ID]) ? config.channels[CHANNEL_ID] : {};
    return {
      channelId: CHANNEL_ID,
      channel: buildManagedQqChannelRecord(rawChannel),
      accounts: this.listAccounts().accounts,
    };
  }

  listAccounts(): ManagedQqChannelState {
    const config = this.store.readParsed<MutableConfig>();
    const rawChannel = isPlainObject(config.channels?.[CHANNEL_ID]) ? config.channels[CHANNEL_ID] : {};
    const namedAccountIds = getNamedAccountIds(rawChannel);
    const accounts = [
      buildManagedQqAccountRecord(DEFAULT_ACCOUNT_ID, getDefaultAccountConfig(rawChannel)),
      ...namedAccountIds.map((accountId) =>
        buildManagedQqAccountRecord(
          accountId,
          isPlainObject(rawChannel) && isPlainObject(rawChannel.accounts)
            ? rawChannel.accounts[accountId]
            : undefined,
        ),
      ),
    ];

    return {
      channelId: CHANNEL_ID,
      channel: buildManagedQqChannelRecord(rawChannel),
      accounts,
    };
  }

  saveChannel(input: Record<string, unknown>): ManagedQqChannelState {
    const config = this.store.readParsed<MutableConfig>();
    const channels = ensureChannelsObject(config);
    const existingChannel = isPlainObject(channels[CHANNEL_ID]) ? channels[CHANNEL_ID] : {};
    const nextChannel = applyManagedFields(
      isPlainObject(existingChannel) ? existingChannel : {},
      input,
      MANAGED_QQ_DESCRIPTOR,
    );

    validateCredentialPair(DEFAULT_ACCOUNT_ID, getDefaultAccountConfig(nextChannel));

    if (Object.keys(nextChannel).length > 0) {
      channels[CHANNEL_ID] = nextChannel;
    } else {
      delete channels[CHANNEL_ID];
      cleanupChannelContainer(config);
    }

    this.store.saveParsed(config);
    return this.getChannel();
  }

  deleteChannel(): ManagedQqChannelState {
    const config = this.store.readParsed<MutableConfig>();
    if (!isPlainObject(config.channels) || !isPlainObject(config.channels[CHANNEL_ID])) {
      throw new Error('未配置 qqbot 渠道');
    }

    delete config.channels[CHANNEL_ID];
    cleanupChannelContainer(config);
    this.store.saveParsed(config);
    return this.getChannel();
  }

  saveAccount(accountIdInput: string, input: Record<string, unknown>): ManagedQqChannelState {
    const accountId = trimString(accountIdInput);
    if (!accountId || accountId === DEFAULT_ACCOUNT_ID) {
      throw new Error('请使用命名账号 ID，不要直接使用 default');
    }

    const config = this.store.readParsed<MutableConfig>();
    const channels = ensureChannelsObject(config);
    const existingChannel = isPlainObject(channels[CHANNEL_ID]) ? channels[CHANNEL_ID] : {};
    const existingAccounts =
      isPlainObject(existingChannel) && isPlainObject(existingChannel.accounts)
        ? existingChannel.accounts
        : {};
    const existingAccount = isPlainObject(existingAccounts[accountId]) ? existingAccounts[accountId] : {};
    const nextAccount = applyManagedFields(
      isPlainObject(existingAccount) ? existingAccount : {},
      input,
      MANAGED_QQ_DESCRIPTOR,
    );

    validateCredentialPair(accountId, nextAccount);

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

  deleteAccount(accountIdInput: string): ManagedQqChannelState {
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

    if (Object.keys(nextChannel).length > 0) {
      config.channels = ensureChannelsObject(config);
      config.channels[CHANNEL_ID] = nextChannel;
    } else if (isPlainObject(config.channels)) {
      delete config.channels[CHANNEL_ID];
      cleanupChannelContainer(config);
    }

    this.store.saveParsed(config);
    return this.getChannel();
  }

  setAccountEnabled(accountIdInput: string, enabled: boolean): ManagedQqChannelState {
    return this.saveAccount(accountIdInput, { enabled: Boolean(enabled) });
  }
}
