import type {
  WeixinAccount,
  WeixinChannelConfig,
  WeixinSettingsState,
} from '@openclaw-web-panel/admin-contract';
import { ConfigStore } from './config-store.js';
import {
  applyDefaults,
  cloneValue,
  DEFAULT_ACCOUNT_ID,
  ensureChannelsObject,
  mergeDefined,
  trimString,
} from './managed-config-shared.js';
import { isPlainObject } from './shared.js';

const WEIXIN_CHANNEL_DEFAULTS: WeixinChannelConfig = {
  enabled: true,
  baseUrl: 'https://ilinkai.weixin.qq.com',
  cdnBaseUrl: 'https://novac2c.cdn.weixin.qq.com/c2c',
};

const WEIXIN_CHANNEL_ID = 'openclaw-weixin';

function normalizeWeixinAccountId(accountId: unknown): string {
  const value = trimString(accountId);
  return value || DEFAULT_ACCOUNT_ID;
}

function normalizeString(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed || undefined;
}

function normalizeBoolean(value: unknown): boolean | undefined {
  return typeof value === 'boolean' ? value : undefined;
}

function normalizeNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function normalizeWeixinConfigPatch(input: Partial<WeixinChannelConfig>): Partial<WeixinChannelConfig> {
  const patch: Partial<WeixinChannelConfig> = {};

  if (Object.prototype.hasOwnProperty.call(input, 'enabled')) {
    patch.enabled = normalizeBoolean(input.enabled);
  }

  if (Object.prototype.hasOwnProperty.call(input, 'name')) {
    patch.name = normalizeString(input.name);
  }

  if (Object.prototype.hasOwnProperty.call(input, 'baseUrl')) {
    patch.baseUrl = normalizeString(input.baseUrl);
  }

  if (Object.prototype.hasOwnProperty.call(input, 'cdnBaseUrl')) {
    patch.cdnBaseUrl = normalizeString(input.cdnBaseUrl);
  }

  if (Object.prototype.hasOwnProperty.call(input, 'routeTag')) {
    const routeTag = normalizeNumber(input.routeTag);
    patch.routeTag = routeTag !== undefined ? routeTag : undefined;
  }

  if (Object.prototype.hasOwnProperty.call(input, 'logUploadUrl')) {
    patch.logUploadUrl = normalizeString(input.logUploadUrl);
  }

  return patch;
}

function normalizeWeixinChannel(channel: unknown): Record<string, unknown> {
  if (!isPlainObject(channel)) {
    return {};
  }

  const next = { ...channel };
  const accounts = isPlainObject(channel.accounts) ? { ...channel.accounts } : undefined;
  const legacyDefaultAccount = accounts?.[DEFAULT_ACCOUNT_ID];

  if (isPlainObject(legacyDefaultAccount)) {
    for (const [key, value] of Object.entries(legacyDefaultAccount)) {
      if (next[key] === undefined && value !== undefined) {
        next[key] = value;
      }
    }
    if (accounts) {
      delete accounts[DEFAULT_ACCOUNT_ID];
    }
  }

  if (accounts && Object.keys(accounts).length > 0) {
    next.accounts = accounts;
  } else {
    delete next.accounts;
  }

  return next;
}

function ensureWeixinChannel(config: Record<string, unknown>): Record<string, unknown> {
  const channels = ensureChannelsObject(config);
  channels[WEIXIN_CHANNEL_ID] = normalizeWeixinChannel(channels[WEIXIN_CHANNEL_ID]);
  return channels[WEIXIN_CHANNEL_ID] as Record<string, unknown>;
}

function getWeixinBaseConfig(channel: Record<string, unknown>): WeixinChannelConfig {
  const normalized = normalizeWeixinChannel(channel);
  const { accounts: _ignoredAccounts, ...base } = normalized;
  return base as WeixinChannelConfig;
}

function resolveWeixinAccountConfigFromChannel(
  channel: Record<string, unknown>,
  accountId = DEFAULT_ACCOUNT_ID,
): WeixinChannelConfig | null {
  const normalizedChannel = normalizeWeixinChannel(channel);
  const normalizedId = normalizeWeixinAccountId(accountId);
  const baseConfig = getWeixinBaseConfig(normalizedChannel);

  if (normalizedId === DEFAULT_ACCOUNT_ID) {
    return baseConfig;
  }

  const accountOverride = isPlainObject(normalizedChannel.accounts)
    ? normalizedChannel.accounts[normalizedId]
    : undefined;

  return isPlainObject(accountOverride)
    ? mergeDefined(baseConfig as Record<string, unknown>, accountOverride) as WeixinChannelConfig
    : null;
}

function hasWeixinCredentials(config: WeixinChannelConfig | null | undefined): boolean {
  // Weixin uses token-based auth stored in credentials file, not in config
  // So we consider it configured if baseUrl is set
  const baseUrl = typeof config?.baseUrl === 'string' ? config.baseUrl.trim() : '';
  return Boolean(baseUrl);
}

function buildAccountRecord(channel: Record<string, unknown>, accountId: string): WeixinAccount | null {
  const account = resolveWeixinAccountConfigFromChannel(channel, accountId);
  if (!account) {
    return null;
  }

  return {
    accountId,
    configured: hasWeixinCredentials(account),
    ...account,
  };
}

function ensureDefaultKeys(target: Record<string, unknown>): Record<string, unknown> {
  return applyDefaults(target, WEIXIN_CHANNEL_DEFAULTS as Record<string, unknown>);
}

export class WeixinManager {
  constructor(private readonly store = new ConfigStore()) {}

  getSettings(): WeixinSettingsState {
    const config = this.store.readParsed<Record<string, unknown>>();
    const channel = normalizeWeixinChannel(
      config.channels && isPlainObject(config.channels) ? config.channels[WEIXIN_CHANNEL_ID] : {}
    );
    const namedAccounts = isPlainObject(channel.accounts) ? channel.accounts : {};
    const accounts = Object.keys(namedAccounts)
      .map((accountId) => buildAccountRecord(channel, accountId))
      .filter((account): account is WeixinAccount => Boolean(account));
    const defaultAccount = buildAccountRecord(channel, DEFAULT_ACCOUNT_ID);

    return {
      channelId: WEIXIN_CHANNEL_ID,
      configPath: this.store.getConfigPath(),
      defaultAccount,
      accounts,
    };
  }

  saveDefaultAccount(input: Partial<WeixinChannelConfig>): WeixinSettingsState {
    const config = this.store.readParsed<Record<string, unknown>>();
    const currentChannel = ensureWeixinChannel(config);
    const nextChannel = mergeDefined(
      ensureDefaultKeys(currentChannel),
      normalizeWeixinConfigPatch(input) as Record<string, unknown>,
    );

    ensureChannelsObject(config)[WEIXIN_CHANNEL_ID] = normalizeWeixinChannel(nextChannel);
    this.store.saveParsed(config);
    return this.getSettings();
  }

  saveAccount(accountIdInput: string, input: Partial<WeixinChannelConfig>): WeixinSettingsState {
    const accountId = normalizeWeixinAccountId(accountIdInput);
    if (accountId === DEFAULT_ACCOUNT_ID) {
      return this.saveDefaultAccount(input);
    }

    const config = this.store.readParsed<Record<string, unknown>>();
    const channel = ensureWeixinChannel(config);
    const existingAccounts = isPlainObject(channel.accounts)
      ? (channel.accounts as Record<string, Record<string, unknown>>)
      : {};
    const existingAccount = isPlainObject(existingAccounts[accountId]) ? existingAccounts[accountId] : {};
    const nextAccount = mergeDefined(
      Object.keys(existingAccount).length === 0 ? ensureDefaultKeys(existingAccount) : existingAccount,
      normalizeWeixinConfigPatch(input) as Record<string, unknown>,
    );

    channel.accounts = {
      ...existingAccounts,
      [accountId]: nextAccount,
    };

    ensureChannelsObject(config)[WEIXIN_CHANNEL_ID] = normalizeWeixinChannel(channel);
    this.store.saveParsed(config);
    return this.getSettings();
  }

  deleteAccount(accountIdInput: string): WeixinSettingsState {
    const accountId = normalizeWeixinAccountId(accountIdInput);
    if (accountId === DEFAULT_ACCOUNT_ID) {
      throw new Error('Cannot delete the default Weixin account');
    }

    const config = this.store.readParsed<Record<string, unknown>>();
    const channel = ensureWeixinChannel(config);
    const existingAccounts = isPlainObject(channel.accounts)
      ? (channel.accounts as Record<string, Record<string, unknown>>)
      : {};

    if (!existingAccounts[accountId]) {
      throw new Error(`Weixin account ${accountId} not found`);
    }

    const nextAccounts = { ...existingAccounts };
    delete nextAccounts[accountId];

    if (Object.keys(nextAccounts).length > 0) {
      channel.accounts = nextAccounts;
    } else {
      delete channel.accounts;
    }

    ensureChannelsObject(config)[WEIXIN_CHANNEL_ID] = normalizeWeixinChannel(channel);
    this.store.saveParsed(config);
    return this.getSettings();
  }

  setAccountEnabled(accountIdInput: string, enabled: boolean): WeixinSettingsState {
    const accountId = normalizeWeixinAccountId(accountIdInput);
    return this.saveAccount(accountId, { enabled });
  }
}
