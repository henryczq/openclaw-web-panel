import type {
  ManagedWecomAccountRecord,
  ManagedWecomChannelId,
  ManagedWecomChannelRecord,
} from '@openclaw-web-panel/admin-contract';
import {
  cloneValue,
  DEFAULT_ACCOUNT_ID,
  deepMerge,
  ensureChannelsObject,
  getNamedAccountIds,
  type ManagedFieldDescriptor,
  type MutableConfig,
  trimString,
} from './managed-config-shared.js';
import { isPlainObject, parseStringList } from './shared.js';

export {
  DEFAULT_ACCOUNT_ID,
  ensureChannelsObject,
  getNamedAccountIds,
  trimString,
};
export type { ManagedFieldDescriptor, MutableConfig };

export type ManagedDescriptor = {
  title: string;
  supportsAccounts: boolean;
  strings: readonly string[];
  booleans: readonly string[];
  numbers: readonly string[];
  arrays: readonly string[];
  objects: Record<string, ManagedFieldDescriptor>;
};

export const MANAGED_WECOM_CHANNELS = {
  wecom: {
    title: '浼佷笟寰俊鏈哄櫒浜?',
    supportsAccounts: false,
    strings: ['name', 'botId', 'secret', 'websocketUrl', 'dmPolicy', 'groupPolicy'],
    booleans: ['enabled', 'sendThinkingMessage'],
    numbers: [],
    arrays: ['allowFrom', 'groupAllowFrom', 'mediaLocalRoots'],
    objects: {},
  },
  'wecom-app': {
    title: '浼佷笟寰俊搴旂敤',
    supportsAccounts: true,
    strings: [
      'name',
      'corpId',
      'corpSecret',
      'apiBaseUrl',
      'webhookPath',
      'token',
      'encodingAESKey',
      'receiveId',
      'welcomeText',
      'dmPolicy',
      'groupPolicy',
      'defaultAccount',
    ],
    booleans: ['enabled', 'requireMention'],
    numbers: ['agentId', 'maxFileSizeMB'],
    arrays: ['allowFrom', 'groupAllowFrom'],
    objects: {
      inboundMedia: {
        strings: ['dir'],
        booleans: ['enabled'],
        numbers: ['maxBytes', 'keepDays'],
        arrays: [],
        objects: {},
      },
      voiceTranscode: {
        strings: ['prefer'],
        booleans: ['enabled'],
        numbers: [],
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
  },
  'wecom-kf': {
    title: '浼佷笟寰俊瀹㈡湇',
    supportsAccounts: true,
    strings: [
      'name',
      'corpId',
      'corpSecret',
      'openKfId',
      'apiBaseUrl',
      'webhookPath',
      'token',
      'encodingAESKey',
      'welcomeText',
      'dmPolicy',
      'defaultAccount',
    ],
    booleans: ['enabled'],
    numbers: [],
    arrays: ['allowFrom'],
    objects: {},
  },
} as const;

export function getChannelDescriptor(channelId: ManagedWecomChannelId): ManagedDescriptor {
  return MANAGED_WECOM_CHANNELS[channelId];
}

export function getBaseChannelConfig(
  channelId: ManagedWecomChannelId,
  rawChannel: unknown,
): Record<string, unknown> {
  if (!isPlainObject(rawChannel)) {
    return {};
  }

  if (channelId === 'wecom') {
    return { ...rawChannel };
  }

  const { accounts: _ignored, ...base } = rawChannel;
  return base;
}

export function resolveChannelDefaultAccountId(
  channelId: ManagedWecomChannelId,
  rawChannel: unknown,
): string {
  const configuredDefault = trimString(isPlainObject(rawChannel) ? rawChannel.defaultAccount : undefined);
  if (configuredDefault) {
    return configuredDefault;
  }

  if (channelId === 'wecom-app') {
    const namedIds = getNamedAccountIds(rawChannel);
    return namedIds[0] || DEFAULT_ACCOUNT_ID;
  }

  return DEFAULT_ACCOUNT_ID;
}

export function mergeAccountConfig(
  channelId: ManagedWecomChannelId,
  rawChannel: unknown,
  accountId: string,
): Record<string, unknown> {
  const base = getBaseChannelConfig(channelId, rawChannel);
  const patch =
    isPlainObject(rawChannel) && isPlainObject(rawChannel.accounts)
      ? rawChannel.accounts[accountId]
      : undefined;
  return deepMerge(base, patch);
}

export function isConfiguredWecomChannel(channelId: ManagedWecomChannelId, config: unknown): boolean {
  if (!isPlainObject(config)) {
    return false;
  }

  if (channelId === 'wecom') {
    return Boolean(trimString(config.botId) && trimString(config.secret));
  }

  if (channelId === 'wecom-app') {
    return Boolean(trimString(config.token) && trimString(config.encodingAESKey));
  }

  if (channelId === 'wecom-kf') {
    return Boolean(trimString(config.corpId) && trimString(config.token) && trimString(config.encodingAESKey));
  }

  return false;
}

export function canSendActive(channelId: ManagedWecomChannelId, config: unknown): boolean {
  if (!isPlainObject(config)) {
    return false;
  }

  if (channelId === 'wecom-app') {
    return Boolean(
      trimString(config.corpId)
        && trimString(config.corpSecret)
        && config.agentId !== undefined
        && config.agentId !== null
        && config.agentId !== '',
    );
  }

  if (channelId === 'wecom-kf') {
    return Boolean(trimString(config.corpId) && trimString(config.corpSecret));
  }

  return false;
}

export function applyManagedFields(
  target: Record<string, unknown> | undefined,
  input: Record<string, unknown> | undefined,
  descriptor: ManagedFieldDescriptor,
): Record<string, unknown> {
  const next = isPlainObject(target) ? { ...target } : {};
  const source = isPlainObject(input) ? input : {};

  for (const key of descriptor.strings) {
    if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
    const rawValue = source[key];
    if (rawValue === undefined) continue;
    if (rawValue === null) {
      delete next[key];
      continue;
    }

    const value = trimString(rawValue);
    if (value) {
      next[key] = value;
    } else {
      delete next[key];
    }
  }

  for (const key of descriptor.booleans) {
    if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
    const rawValue = source[key];
    if (rawValue === undefined) continue;
    next[key] = Boolean(rawValue);
  }

  for (const key of descriptor.numbers) {
    if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
    const rawValue = source[key];
    if (rawValue === undefined) continue;
    if (rawValue === null || rawValue === '') {
      delete next[key];
      continue;
    }

    const value = Number(rawValue);
    if (!Number.isFinite(value)) {
      throw new Error(`${key} must be a valid number`);
    }

    next[key] = value;
  }

  for (const key of descriptor.arrays) {
    if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
    const rawValue = source[key];
    if (rawValue === undefined) continue;
    next[key] = parseStringList(rawValue);
  }

  for (const [key, nestedDescriptor] of Object.entries(descriptor.objects)) {
    if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
    const rawValue = source[key];
    if (rawValue === undefined) continue;
    if (rawValue === null) {
      delete next[key];
      continue;
    }

    const nestedTarget = isPlainObject(next[key]) ? (next[key] as Record<string, unknown>) : {};
    const nestedValue = applyManagedFields(
      nestedTarget,
      isPlainObject(rawValue) ? rawValue : {},
      nestedDescriptor,
    );

    if (Object.keys(nestedValue).length > 0) {
      next[key] = nestedValue;
    } else {
      delete next[key];
    }
  }

  return next;
}

export function buildManagedChannelRecord(
  channelId: ManagedWecomChannelId,
  rawChannel: unknown,
): ManagedWecomChannelRecord {
  const descriptor = getChannelDescriptor(channelId);
  const defaultAccountId = descriptor.supportsAccounts
    ? resolveChannelDefaultAccountId(channelId, rawChannel)
    : DEFAULT_ACCOUNT_ID;
  const namedAccountIds = descriptor.supportsAccounts ? getNamedAccountIds(rawChannel) : [];
  const effectiveDefaultConfig = descriptor.supportsAccounts
    ? mergeAccountConfig(channelId, rawChannel, defaultAccountId)
    : (isPlainObject(rawChannel) ? rawChannel : {});
  const configuredAccounts = descriptor.supportsAccounts
    ? [DEFAULT_ACCOUNT_ID, ...namedAccountIds].filter((accountId) =>
        isConfiguredWecomChannel(channelId, mergeAccountConfig(channelId, rawChannel, accountId)),
      )
    : [];

  return {
    channelId,
    title: descriptor.title,
    supportsAccounts: descriptor.supportsAccounts,
    enabled: isPlainObject(rawChannel) ? rawChannel.enabled !== false : true,
    configured: descriptor.supportsAccounts
      ? configuredAccounts.length > 0
      : isConfiguredWecomChannel(channelId, rawChannel),
    defaultAccountId,
    accountCount: namedAccountIds.length,
    canSendActive: canSendActive(channelId, effectiveDefaultConfig),
    raw: cloneValue(isPlainObject(rawChannel) ? rawChannel : {}),
  };
}

export function buildManagedAccountRecord(
  channelId: ManagedWecomChannelId,
  rawChannel: unknown,
  accountId: string,
): ManagedWecomAccountRecord {
  const effective = mergeAccountConfig(channelId, rawChannel, accountId);
  const raw: Record<string, unknown> =
    accountId === DEFAULT_ACCOUNT_ID
      ? getBaseChannelConfig(channelId, rawChannel)
      : cloneValue(
          isPlainObject(rawChannel)
            && isPlainObject(rawChannel.accounts)
            && isPlainObject(rawChannel.accounts[accountId])
            ? (rawChannel.accounts[accountId] as Record<string, unknown>)
            : ({} as Record<string, unknown>),
        );

  return {
    channelId,
    accountId,
    isDefault: accountId === DEFAULT_ACCOUNT_ID,
    defaultSelected: resolveChannelDefaultAccountId(channelId, rawChannel) === accountId,
    configured: isConfiguredWecomChannel(channelId, effective),
    canSendActive: canSendActive(channelId, effective),
    raw: cloneValue(raw),
    effective: cloneValue(effective),
  };
}
