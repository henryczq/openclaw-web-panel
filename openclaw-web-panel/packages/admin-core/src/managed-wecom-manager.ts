import type {
  ManagedWecomChannelId,
  ManagedWecomChannelState,
} from '@openclaw-web-panel/admin-contract';
import { ConfigStore } from './config-store.js';
import { isPlainObject } from './shared.js';
import {
  applyManagedFields,
  buildManagedAccountRecord,
  buildManagedChannelRecord,
  DEFAULT_ACCOUNT_ID,
  ensureChannelsObject,
  getChannelDescriptor,
  getNamedAccountIds,
  type MutableConfig,
  resolveChannelDefaultAccountId,
  trimString,
} from './managed-wecom-shared.js';

export class ManagedWecomManager {
  constructor(private readonly store = new ConfigStore()) {}

  getChannel(channelId: ManagedWecomChannelId): ManagedWecomChannelState {
    const config = this.store.readParsed<MutableConfig>();
    const rawChannel = isPlainObject(config.channels?.[channelId]) ? config.channels[channelId] : {};
    const descriptor = getChannelDescriptor(channelId);
    return {
      channelId,
      channel: buildManagedChannelRecord(channelId, rawChannel),
      defaultAccountId: resolveChannelDefaultAccountId(channelId, rawChannel),
      accounts: descriptor.supportsAccounts ? this.listAccounts(channelId).accounts : [],
    };
  }

  listAccounts(channelId: ManagedWecomChannelId): ManagedWecomChannelState {
    const config = this.store.readParsed<MutableConfig>();
    const rawChannel = isPlainObject(config.channels?.[channelId]) ? config.channels[channelId] : {};
    const descriptor = getChannelDescriptor(channelId);
    if (!descriptor.supportsAccounts) {
      return {
        channelId,
        channel: buildManagedChannelRecord(channelId, rawChannel),
        defaultAccountId: DEFAULT_ACCOUNT_ID,
        accounts: [],
      };
    }

    const defaultAccountId = resolveChannelDefaultAccountId(channelId, rawChannel);
    const namedAccountIds = getNamedAccountIds(rawChannel);
    const accounts = [DEFAULT_ACCOUNT_ID, ...namedAccountIds].map((accountId) =>
      buildManagedAccountRecord(channelId, rawChannel, accountId),
    );

    return {
      channelId,
      channel: buildManagedChannelRecord(channelId, rawChannel),
      defaultAccountId,
      accounts,
    };
  }

  saveChannel(channelId: ManagedWecomChannelId, input: Record<string, unknown>): ManagedWecomChannelState {
    const config = this.store.readParsed<MutableConfig>();
    const channels = ensureChannelsObject(config);
    const descriptor = getChannelDescriptor(channelId);
    const existingChannel = isPlainObject(channels[channelId]) ? channels[channelId] : {};
    const nextChannel = applyManagedFields(
      isPlainObject(existingChannel) ? existingChannel : {},
      input,
      descriptor,
    );

    channels[channelId] = nextChannel;
    this.store.saveParsed(config);
    return this.getChannel(channelId);
  }

  deleteChannel(channelId: ManagedWecomChannelId): ManagedWecomChannelState {
    const config = this.store.readParsed<MutableConfig>();
    if (!isPlainObject(config.channels) || !isPlainObject(config.channels[channelId])) {
      throw new Error(`未配置渠道 ${channelId}`);
    }

    delete config.channels[channelId];
    if (Object.keys(config.channels).length === 0) {
      delete config.channels;
    }

    this.store.saveParsed(config);
    return this.getChannel(channelId);
  }

  saveAccount(
    channelId: ManagedWecomChannelId,
    accountIdInput: string,
    input: Record<string, unknown>,
  ): ManagedWecomChannelState {
    const descriptor = getChannelDescriptor(channelId);
    if (!descriptor.supportsAccounts) {
      throw new Error(`渠道 ${channelId} 不支持命名账号`);
    }

    const accountId = trimString(accountIdInput);
    if (!accountId || accountId === DEFAULT_ACCOUNT_ID) {
      throw new Error('请使用命名账号 ID，不要直接使用 default');
    }

    const config = this.store.readParsed<MutableConfig>();
    const channels = ensureChannelsObject(config);
    const existingChannel = isPlainObject(channels[channelId]) ? channels[channelId] : {};
    const existingAccounts =
      isPlainObject(existingChannel) && isPlainObject(existingChannel.accounts)
        ? existingChannel.accounts
        : {};
    const existingAccount = isPlainObject(existingAccounts[accountId]) ? existingAccounts[accountId] : {};
    const nextAccount = applyManagedFields(
      isPlainObject(existingAccount) ? existingAccount : {},
      input,
      descriptor,
    );

    channels[channelId] = {
      ...(isPlainObject(existingChannel) ? existingChannel : {}),
      accounts: {
        ...(isPlainObject(existingAccounts) ? existingAccounts : {}),
        [accountId]: nextAccount,
      },
    };

    this.store.saveParsed(config);
    return this.getChannel(channelId);
  }

  deleteAccount(channelId: ManagedWecomChannelId, accountIdInput: string): ManagedWecomChannelState {
    const descriptor = getChannelDescriptor(channelId);
    if (!descriptor.supportsAccounts) {
      throw new Error(`渠道 ${channelId} 不支持命名账号`);
    }

    const accountId = trimString(accountIdInput);
    if (!accountId || accountId === DEFAULT_ACCOUNT_ID) {
      throw new Error('这里不能删除默认账号');
    }

    const config = this.store.readParsed<MutableConfig>();
    const rawChannel = isPlainObject(config.channels?.[channelId]) ? config.channels[channelId] : null;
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
    config.channels[channelId] = nextChannel;
    this.store.saveParsed(config);
    return this.getChannel(channelId);
  }

  setAccountEnabled(
    channelId: ManagedWecomChannelId,
    accountIdInput: string,
    enabled: boolean,
  ): ManagedWecomChannelState {
    return this.saveAccount(channelId, accountIdInput, { enabled: Boolean(enabled) });
  }
}
