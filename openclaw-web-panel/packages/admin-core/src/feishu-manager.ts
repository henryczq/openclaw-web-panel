import type {
  FeishuAccount,
  FeishuChannelConfig,
  FeishuGroupConfig,
  FeishuGroupRecord,
  FeishuSettingsState,
  PolicyOption,
  PolicyOptionGroup,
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
import { isPlainObject, parseStringList } from './shared.js';

const FEISHU_CHANNEL_DEFAULTS: FeishuChannelConfig = {
  enabled: true,
  domain: 'feishu',
  connectionMode: 'websocket',
  threadSession: true,
  requireMention: true,
  dmPolicy: 'pairing',
  groupPolicy: 'open',
  allowFrom: [],
  groupAllowFrom: [],
  streaming: true,
  replyMode: 'auto',
  blockStreaming: false,
  chunkMode: 'paragraph',
  historyLimit: 50,
  mediaMaxMb: 20,
  configWrites: true,
};

const FEISHU_STRING_KEYS = [
  'name',
  'botName',
  'appId',
  'appSecret',
  'encryptKey',
  'verificationToken',
  'domain',
  'connectionMode',
  'webhookPath',
  'dmPolicy',
  'groupPolicy',
  'replyMode',
  'chunkMode',
] as const;

const FEISHU_BOOLEAN_KEYS = [
  'enabled',
  'threadSession',
  'requireMention',
  'streaming',
  'blockStreaming',
  'configWrites',
] as const;

const FEISHU_NUMBER_KEYS = [
  'webhookPort',
  'historyLimit',
  'dmHistoryLimit',
  'mediaMaxMb',
] as const;

const FEISHU_ARRAY_KEYS = [
  'allowFrom',
  'groupAllowFrom',
] as const;

const FEISHU_TOP_LEVEL_ACCOUNT_KEYS = [
  ...FEISHU_STRING_KEYS,
  ...FEISHU_BOOLEAN_KEYS,
  ...FEISHU_NUMBER_KEYS,
  ...FEISHU_ARRAY_KEYS,
  'groups',
] as const;

const POLICY_OPTIONS: PolicyOptionGroup = {
  dmPolicy: [
    { value: 'open', label: 'Open', description: 'Allow all users to DM the bot.', requireWildcard: true },
    { value: 'pairing', label: 'Pairing', description: 'Allow only paired users to DM the bot.' },
    { value: 'allowlist', label: 'Allowlist', description: 'Allow only listed users to DM the bot.' },
    { value: 'disabled', label: 'Disabled', description: 'Disable direct message handling.' },
  ],
  groupPolicy: [
    { value: 'open', label: 'Open', description: 'Allow the bot to respond in all groups.' },
    { value: 'allowlist', label: 'Allowlist', description: 'Allow only listed groups to trigger replies.' },
    { value: 'disabled', label: 'Disabled', description: 'Disable replies in groups.' },
  ],
  connectionMode: [
    { value: 'websocket', label: 'WebSocket', description: 'Use WebSocket push events.' },
    { value: 'webhook', label: 'Webhook', description: 'Use HTTP webhook callbacks.' },
  ],
  replyMode: [
    { value: 'auto', label: 'Auto', description: 'Choose the best reply mode automatically.' },
    { value: 'static', label: 'Static', description: 'Reply with static text chunks.' },
    { value: 'streaming', label: 'Streaming', description: 'Reply in streaming mode.' },
  ],
  chunkMode: [
    { value: 'newline', label: 'Newline', description: 'Split text by newline.' },
    { value: 'paragraph', label: 'Paragraph', description: 'Split text by paragraph.' },
    { value: 'none', label: 'None', description: 'Send one full message without splitting.' },
  ],
};

function normalizeFeishuAccountId(accountId: unknown): string {
  const value = trimString(accountId);
  return value || DEFAULT_ACCOUNT_ID;
}

function normalizeFeishuGroupId(groupId: unknown): string {
  const value = trimString(groupId);
  if (!value) {
    throw new Error('Feishu group id is required');
  }

  return value;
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

function normalizeMultilineString(value: unknown): string | undefined {
  if (typeof value !== 'string') {
    return undefined;
  }

  const trimmed = value.trim();
  return trimmed || undefined;
}

function normalizeFeishuConfigPatch(input: Partial<FeishuChannelConfig>): Partial<FeishuChannelConfig> {
  const patch: Partial<FeishuChannelConfig> = {};
  for (const key of FEISHU_STRING_KEYS) {
    if (Object.prototype.hasOwnProperty.call(input, key)) {
      patch[key] = normalizeString(input[key]) ?? '';
    }
  }

  for (const key of FEISHU_BOOLEAN_KEYS) {
    if (Object.prototype.hasOwnProperty.call(input, key)) {
      patch[key] = normalizeBoolean(input[key]);
    }
  }

  for (const key of FEISHU_NUMBER_KEYS) {
    if (Object.prototype.hasOwnProperty.call(input, key)) {
      patch[key] = normalizeNumber(input[key]);
    }
  }

  if (Object.prototype.hasOwnProperty.call(input, 'allowFrom')) {
    patch.allowFrom = parseStringList(input.allowFrom);
  }

  if (Object.prototype.hasOwnProperty.call(input, 'groupAllowFrom')) {
    patch.groupAllowFrom = parseStringList(input.groupAllowFrom);
  }

  return patch;
}

function sanitizeFeishuGroupConfig(
  input: Partial<FeishuGroupConfig>,
  existing?: Record<string, unknown>,
): Record<string, unknown> {
  const next = { ...(existing || {}) };

  delete next.enabled;
  delete next.requireMention;
  delete next.groupPolicy;
  delete next.allowFrom;
  delete next.systemPrompt;

  const enabled = normalizeBoolean(input.enabled);
  if (enabled !== undefined) {
    next.enabled = enabled;
  }

  const requireMention = normalizeBoolean(input.requireMention);
  if (requireMention !== undefined) {
    next.requireMention = requireMention;
  }

  const groupPolicy = normalizeString(input.groupPolicy);
  if (groupPolicy !== undefined) {
    next.groupPolicy = groupPolicy;
  }

  const allowFrom = parseStringList(input.allowFrom);
  if (allowFrom.length > 0) {
    next.allowFrom = allowFrom;
  }

  const systemPrompt = normalizeMultilineString(input.systemPrompt);
  if (systemPrompt !== undefined) {
    next.systemPrompt = systemPrompt;
  }

  return next;
}

function listFeishuGroupOverrides(groups: unknown): FeishuGroupRecord[] {
  if (!isPlainObject(groups)) {
    return [];
  }

  return Object.keys(groups)
    .sort((left, right) => {
      if (left === '*') return -1;
      if (right === '*') return 1;
      return left.localeCompare(right);
    })
    .map((groupId) => ({
      groupId,
      isDefaultGroup: groupId === '*',
      ...(isPlainObject(groups[groupId]) ? groups[groupId] : {}),
    })) as FeishuGroupRecord[];
}

function normalizeFeishuChannel(channel: unknown): Record<string, unknown> {
  if (!isPlainObject(channel)) {
    return {};
  }

  const next = { ...channel };
  const accounts = isPlainObject(channel.accounts) ? { ...channel.accounts } : undefined;

  if (accounts && Object.keys(accounts).length > 0) {
    next.accounts = accounts;
  } else {
    delete next.accounts;
  }

  if (next.groups !== undefined && !isPlainObject(next.groups)) {
    delete next.groups;
  }

  return next;
}

function getFeishuAccounts(channel: Record<string, unknown>): Record<string, Record<string, unknown>> {
  const normalized = normalizeFeishuChannel(channel);
  if (!isPlainObject(normalized.accounts)) {
    return {};
  }

  const next: Record<string, Record<string, unknown>> = {};
  for (const [accountId, value] of Object.entries(normalized.accounts)) {
    if (!isPlainObject(value)) {
      continue;
    }

    next[normalizeFeishuAccountId(accountId)] = { ...value };
  }

  return next;
}

function stripTopLevelFeishuAccountFields(channel: Record<string, unknown>): Record<string, unknown> {
  const next = { ...channel };
  for (const key of FEISHU_TOP_LEVEL_ACCOUNT_KEYS) {
    delete next[key];
  }
  return next;
}

function getLegacyDefaultFeishuAccountSource(channel: Record<string, unknown>): Record<string, unknown> {
  const legacySource: Record<string, unknown> = {};

  for (const key of FEISHU_TOP_LEVEL_ACCOUNT_KEYS) {
    if (Object.prototype.hasOwnProperty.call(channel, key)) {
      legacySource[key] = cloneValue(channel[key]);
    }
  }

  return legacySource;
}

function prepareFeishuChannelForSave(channel: Record<string, unknown>): Record<string, unknown> {
  const normalized = normalizeFeishuChannel(channel);
  const next = stripTopLevelFeishuAccountFields(normalized);
  const accounts = getFeishuAccounts(normalized);

  if (Object.keys(accounts).length > 0) {
    next.accounts = accounts;
  } else {
    delete next.accounts;
  }

  return next;
}

function upsertFeishuAccountSource(
  channel: Record<string, unknown>,
  accountIdInput: string,
  source: Record<string, unknown>,
): Record<string, unknown> {
  const normalized = normalizeFeishuChannel(channel);
  const accounts = getFeishuAccounts(normalized);
  const accountId = normalizeFeishuAccountId(accountIdInput);

  return prepareFeishuChannelForSave({
    ...normalized,
    accounts: {
      ...accounts,
      [accountId]: cloneValue(source),
    },
  });
}

function persistFeishuChannel(config: Record<string, unknown>, channel: Record<string, unknown>): void {
  ensureChannelsObject(config).feishu = prepareFeishuChannelForSave(channel);
}

function ensureFeishuChannel(config: Record<string, unknown>): Record<string, unknown> {
  const channels = ensureChannelsObject(config);
  channels.feishu = normalizeFeishuChannel(channels.feishu);
  return channels.feishu as Record<string, unknown>;
}

function getFeishuBaseConfig(channel: Record<string, unknown>): FeishuChannelConfig {
  const base = getRawFeishuAccountSource(channel, DEFAULT_ACCOUNT_ID) || {};
  return ensureDefaultKeys(base) as FeishuChannelConfig;
}

function getRawFeishuAccountSource(
  channel: Record<string, unknown>,
  accountId = DEFAULT_ACCOUNT_ID,
): Record<string, unknown> | null {
  const accounts = getFeishuAccounts(channel);
  const normalizedId = normalizeFeishuAccountId(accountId);
  const account = accounts[normalizedId];
  if (isPlainObject(account)) {
    return account;
  }

  if (normalizedId === DEFAULT_ACCOUNT_ID) {
    const legacyDefault = getLegacyDefaultFeishuAccountSource(channel);
    return Object.keys(legacyDefault).length > 0 ? legacyDefault : {};
  }

  return null;
}

function resolveFeishuAccountConfigFromChannel(
  channel: Record<string, unknown>,
  accountId = DEFAULT_ACCOUNT_ID,
): FeishuChannelConfig | null {
  const normalizedId = normalizeFeishuAccountId(accountId);
  const baseConfig = getFeishuBaseConfig(channel);

  if (normalizedId === DEFAULT_ACCOUNT_ID) {
    return baseConfig;
  }

  const accountOverride = getRawFeishuAccountSource(channel, normalizedId);

  return isPlainObject(accountOverride)
    ? mergeDefined(baseConfig as Record<string, unknown>, accountOverride) as FeishuChannelConfig
    : null;
}

function hasFeishuCredentials(config: FeishuChannelConfig | null | undefined): boolean {
  const appId = typeof config?.appId === 'string' ? config.appId.trim() : '';
  const appSecret = typeof config?.appSecret === 'string' ? config.appSecret.trim() : '';
  return Boolean(appId && appSecret);
}

function hasConfiguredFeishuAccount(channel: Record<string, unknown>): boolean {
  const normalized = normalizeFeishuChannel(channel);
  if (hasFeishuCredentials(resolveFeishuAccountConfigFromChannel(normalized, DEFAULT_ACCOUNT_ID))) {
    return true;
  }

  const accountIds = Object.keys(getFeishuAccounts(normalized))
    .filter((accountId) => accountId !== DEFAULT_ACCOUNT_ID);
  return accountIds.some((accountId) => hasFeishuCredentials(resolveFeishuAccountConfigFromChannel(normalized, accountId)));
}

function validateFeishuCredentialPair(accountLabel: string, nextConfig: FeishuChannelConfig): void {
  const appId = typeof nextConfig.appId === 'string' ? nextConfig.appId.trim() : '';
  const appSecret = typeof nextConfig.appSecret === 'string' ? nextConfig.appSecret.trim() : '';
  const hasAppId = Boolean(appId);
  const hasAppSecret = Boolean(appSecret);

  if (hasAppId !== hasAppSecret) {
    throw new Error(`Feishu account ${accountLabel} must provide both appId and appSecret together`);
  }
}

function buildAccountRecord(channel: Record<string, unknown>, accountId: string): FeishuAccount | null {
  const account = resolveFeishuAccountConfigFromChannel(channel, accountId);
  if (!account) {
    return null;
  }

  const rawSource = getRawFeishuAccountSource(channel, accountId);
  const baseGroupOverrides = listFeishuGroupOverrides(getFeishuBaseConfig(channel).groups);
  const groupOverrides = listFeishuGroupOverrides(rawSource?.groups);

  return {
    accountId,
    configured: hasFeishuCredentials(account),
    groupOverrides,
    inheritsDefaultGroups: accountId !== DEFAULT_ACCOUNT_ID && groupOverrides.length === 0 && baseGroupOverrides.length > 0,
    ...account,
  };
}

function ensureDefaultKeys(target: Record<string, unknown>): Record<string, unknown> {
  return applyDefaults(target, FEISHU_CHANNEL_DEFAULTS as Record<string, unknown>);
}

export class FeishuManager {
  constructor(private readonly store = new ConfigStore()) {}

  getPolicyOptions(): PolicyOptionGroup {
    return POLICY_OPTIONS;
  }

  getSettings(): FeishuSettingsState {
    const config = this.store.readParsed<Record<string, unknown>>();
    const channel = normalizeFeishuChannel(config.channels && isPlainObject(config.channels) ? config.channels.feishu : {});
    const accounts = Object.keys(getFeishuAccounts(channel))
      .filter((accountId) => accountId !== DEFAULT_ACCOUNT_ID)
      .sort((left, right) => left.localeCompare(right))
      .map((accountId) => buildAccountRecord(channel, accountId))
      .filter((account): account is FeishuAccount => Boolean(account));
    const defaultAccount = buildAccountRecord(channel, DEFAULT_ACCOUNT_ID);

    return {
      channelId: 'feishu',
      configPath: this.store.getConfigPath(),
      defaultAccount,
      accounts,
      policyOptions: this.getPolicyOptions(),
    };
  }

  saveDefaultAccount(input: Partial<FeishuChannelConfig>): FeishuSettingsState {
    const config = this.store.readParsed<Record<string, unknown>>();
    const channel = ensureFeishuChannel(config);
    const currentDefaultAccount = getRawFeishuAccountSource(channel, DEFAULT_ACCOUNT_ID) || {};
    const nextDefaultAccount = mergeDefined(
      ensureDefaultKeys(currentDefaultAccount),
      normalizeFeishuConfigPatch(input) as Record<string, unknown>,
    );
    validateFeishuCredentialPair(DEFAULT_ACCOUNT_ID, nextDefaultAccount as FeishuChannelConfig);

    const nextChannel = upsertFeishuAccountSource(channel, DEFAULT_ACCOUNT_ID, nextDefaultAccount);

    if (!hasConfiguredFeishuAccount(nextChannel)) {
      throw new Error('Feishu configuration needs default credentials or at least one configured named account');
    }

    persistFeishuChannel(config, nextChannel);
    this.store.saveParsed(config);
    return this.getSettings();
  }

  saveAccount(accountIdInput: string, input: Partial<FeishuChannelConfig>): FeishuSettingsState {
    const accountId = normalizeFeishuAccountId(accountIdInput);
    if (accountId === DEFAULT_ACCOUNT_ID) {
      return this.saveDefaultAccount(input);
    }

    const config = this.store.readParsed<Record<string, unknown>>();
    const channel = ensureFeishuChannel(config);
    const existingAccounts = isPlainObject(channel.accounts)
      ? (channel.accounts as Record<string, Record<string, unknown>>)
      : {};
    const existingAccount = isPlainObject(existingAccounts[accountId]) ? existingAccounts[accountId] : {};
    const nextAccount = mergeDefined(
      Object.keys(existingAccount).length === 0 ? ensureDefaultKeys(existingAccount) : existingAccount,
      normalizeFeishuConfigPatch(input) as Record<string, unknown>,
    );
    validateFeishuCredentialPair(accountId, mergeDefined(getFeishuBaseConfig(channel) as Record<string, unknown>, nextAccount) as FeishuChannelConfig);
    const nextChannel = upsertFeishuAccountSource(channel, accountId, nextAccount);

    persistFeishuChannel(config, nextChannel);
    this.store.saveParsed(config);
    return this.getSettings();
  }

  addAccount(accountIdInput: string, input: Partial<FeishuChannelConfig>): FeishuSettingsState {
    const accountId = normalizeFeishuAccountId(accountIdInput);
    if (accountId === DEFAULT_ACCOUNT_ID) {
      throw new Error('Named account id is required');
    }

    const existing = this.getAccount(accountId);
    if (existing) {
      throw new Error(`Feishu account ${accountId} already exists`);
    }

    return this.saveAccount(accountId, input);
  }

  deleteAccount(accountIdInput: string): FeishuSettingsState {
    const accountId = normalizeFeishuAccountId(accountIdInput);
    if (accountId === DEFAULT_ACCOUNT_ID) {
      throw new Error('Removing the default Feishu account is not supported');
    }

    const config = this.store.readParsed<Record<string, unknown>>();
    const channel = ensureFeishuChannel(config);
    const accounts = isPlainObject(channel.accounts) ? channel.accounts : {};
    if (!isPlainObject(accounts[accountId])) {
      throw new Error(`Feishu account ${accountId} not found`);
    }

    delete accounts[accountId];
    const nextChannel = prepareFeishuChannelForSave({
      ...channel,
      accounts,
    });

    persistFeishuChannel(config, nextChannel);
    this.store.saveParsed(config);
    return this.getSettings();
  }

  setAccountEnabled(accountIdInput: string, enabled: boolean): FeishuSettingsState {
    return this.saveAccount(accountIdInput, { enabled });
  }

  saveGroup(
    accountIdInput: string,
    groupIdInput: string,
    input: Partial<FeishuGroupConfig>,
  ): FeishuSettingsState {
    const accountId = normalizeFeishuAccountId(accountIdInput);
    const groupId = normalizeFeishuGroupId(groupIdInput);
    const config = this.store.readParsed<Record<string, unknown>>();
    const channel = ensureFeishuChannel(config);

    if (accountId === DEFAULT_ACCOUNT_ID) {
      const defaultAccount = getRawFeishuAccountSource(channel, DEFAULT_ACCOUNT_ID) || {};
      const groups = isPlainObject(defaultAccount.groups)
        ? (defaultAccount.groups as Record<string, Record<string, unknown>>)
        : {};
      const existingGroup = isPlainObject(groups[groupId]) ? groups[groupId] : {};
      const nextChannel = upsertFeishuAccountSource(channel, DEFAULT_ACCOUNT_ID, {
        ...defaultAccount,
        groups: {
          ...groups,
          [groupId]: sanitizeFeishuGroupConfig(input, existingGroup),
        },
      });

      persistFeishuChannel(config, nextChannel);
    } else {
      const accounts = isPlainObject(channel.accounts)
        ? (channel.accounts as Record<string, Record<string, unknown>>)
        : {};
      const existingAccount = isPlainObject(accounts[accountId]) ? accounts[accountId] : null;

      if (!existingAccount) {
        throw new Error(`Feishu account ${accountId} not found`);
      }

      const groups = isPlainObject(existingAccount.groups)
        ? (existingAccount.groups as Record<string, Record<string, unknown>>)
        : {};
      const existingGroup = isPlainObject(groups[groupId]) ? groups[groupId] : {};

      const nextChannel = upsertFeishuAccountSource(channel, accountId, {
        ...existingAccount,
        groups: {
          ...groups,
          [groupId]: sanitizeFeishuGroupConfig(input, existingGroup),
        },
      });

      persistFeishuChannel(config, nextChannel);
    }

    this.store.saveParsed(config);
    return this.getSettings();
  }

  deleteGroup(accountIdInput: string, groupIdInput: string): FeishuSettingsState {
    const accountId = normalizeFeishuAccountId(accountIdInput);
    const groupId = normalizeFeishuGroupId(groupIdInput);
    const config = this.store.readParsed<Record<string, unknown>>();
    const channel = ensureFeishuChannel(config);

    if (accountId === DEFAULT_ACCOUNT_ID) {
      const defaultAccount = getRawFeishuAccountSource(channel, DEFAULT_ACCOUNT_ID) || {};
      const groups = isPlainObject(defaultAccount.groups)
        ? (defaultAccount.groups as Record<string, unknown>)
        : null;

      if (!groups || !Object.prototype.hasOwnProperty.call(groups, groupId)) {
        throw new Error(`Feishu group ${groupId} not found`);
      }

      delete groups[groupId];
      const nextDefaultAccount: Record<string, unknown> = { ...defaultAccount };
      if (Object.keys(groups).length === 0) {
        delete nextDefaultAccount.groups;
      } else {
        nextDefaultAccount.groups = groups;
      }

      const nextChannel = upsertFeishuAccountSource(channel, DEFAULT_ACCOUNT_ID, nextDefaultAccount);
      persistFeishuChannel(config, nextChannel);
    } else {
      const accounts = isPlainObject(channel.accounts)
        ? (channel.accounts as Record<string, Record<string, unknown>>)
        : {};
      const existingAccount = isPlainObject(accounts[accountId]) ? accounts[accountId] : null;

      if (!existingAccount) {
        throw new Error(`Feishu account ${accountId} not found`);
      }

      const groups = isPlainObject(existingAccount.groups)
        ? (existingAccount.groups as Record<string, unknown>)
        : null;

      if (!groups || !Object.prototype.hasOwnProperty.call(groups, groupId)) {
        throw new Error(`Feishu group ${groupId} not found`);
      }

      delete groups[groupId];
      const nextAccount: Record<string, unknown> = { ...existingAccount };
      if (Object.keys(groups).length === 0) {
        delete nextAccount.groups;
      } else {
        nextAccount.groups = groups;
      }

      const nextChannel = upsertFeishuAccountSource(channel, accountId, nextAccount);
      persistFeishuChannel(config, nextChannel);
    }

    this.store.saveParsed(config);
    return this.getSettings();
  }

  getAccount(accountIdInput: string): FeishuAccount | null {
    const accountId = normalizeFeishuAccountId(accountIdInput);
    return this.getSettings().accounts.find((item) => item.accountId === accountId)
      || (accountId === DEFAULT_ACCOUNT_ID ? this.getSettings().defaultAccount : null);
  }
}
