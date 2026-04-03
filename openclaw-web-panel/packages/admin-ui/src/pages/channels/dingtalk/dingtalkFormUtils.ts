import type { ManagedDingtalkAccountRecord } from '@openclaw-web-panel/admin-contract';
import {
  listToText,
  numberOrUndefined,
  textToList,
  trimToUndefined,
} from '../../../components/wecom/wecomFormUtils.js';
import {
  resolveChannelEnabledValue,
  type ChannelEnabledDefaultOptions,
} from '../shared/channelPluginGuard.js';

export type DingtalkBaseFormValues = {
  enabled: boolean;
  defaultAccount: string;
  clientId: string;
  clientSecret: string;
  enableMediaUpload: boolean;
  systemPrompt: string;
  dmPolicy: string;
  allowFromText: string;
  groupPolicy: string;
  groupAllowFromText: string;
  requireMention: boolean;
  separateSessionByConversation: boolean;
  groupSessionScope: string;
  sharedMemoryAcrossConversations: boolean;
  historyLimit?: number | null;
  dmHistoryLimit?: number | null;
  textChunkLimit?: number | null;
  mediaMaxMb?: number | null;
  typingIndicator: boolean;
  resolveSenderNames: boolean;
  asyncMode: boolean;
  ackText: string;
  endpoint: string;
  debug: boolean;
  toolsDocs: boolean;
  toolsMedia: boolean;
};

export type DingtalkAccountFormValues = DingtalkBaseFormValues & {
  accountId: string;
  name: string;
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function isStructuredSecret(value: unknown): boolean {
  return isPlainObject(value);
}

function getSecretInputValue(value: unknown): string {
  return typeof value === 'string' ? value : '';
}

export function getBaseFormValues(
  config: Record<string, unknown>,
  defaultAccountId: string,
  options?: ChannelEnabledDefaultOptions,
): DingtalkBaseFormValues {
  const tools = isPlainObject(config.tools) ? config.tools : {};

  return {
    enabled: resolveChannelEnabledValue(
      config.enabled as boolean | undefined,
      options?.pluginInstalled,
      options?.pluginEnabled,
    ),
    defaultAccount: String(config.defaultAccount || defaultAccountId || ''),
    clientId: typeof config.clientId === 'number' ? String(config.clientId) : String(config.clientId || ''),
    clientSecret: getSecretInputValue(config.clientSecret),
    enableMediaUpload: (config.enableMediaUpload as boolean | undefined) ?? true,
    systemPrompt: String(config.systemPrompt || ''),
    dmPolicy: String(config.dmPolicy || 'open'),
    allowFromText: listToText(config.allowFrom),
    groupPolicy: String(config.groupPolicy || 'open'),
    groupAllowFromText: listToText(config.groupAllowFrom),
    requireMention: (config.requireMention as boolean | undefined) ?? true,
    separateSessionByConversation: (config.separateSessionByConversation as boolean | undefined) ?? true,
    groupSessionScope: String(config.groupSessionScope || 'group'),
    sharedMemoryAcrossConversations: (config.sharedMemoryAcrossConversations as boolean | undefined) ?? false,
    historyLimit: (config.historyLimit as number | undefined) ?? null,
    dmHistoryLimit: (config.dmHistoryLimit as number | undefined) ?? null,
    textChunkLimit: (config.textChunkLimit as number | undefined) ?? null,
    mediaMaxMb: (config.mediaMaxMb as number | undefined) ?? null,
    typingIndicator: (config.typingIndicator as boolean | undefined) ?? false,
    resolveSenderNames: (config.resolveSenderNames as boolean | undefined) ?? false,
    asyncMode: (config.asyncMode as boolean | undefined) ?? false,
    ackText: String(config.ackText || ''),
    endpoint: String(config.endpoint || ''),
    debug: (config.debug as boolean | undefined) ?? false,
    toolsDocs: (tools.docs as boolean | undefined) ?? true,
    toolsMedia: (tools.media as boolean | undefined) ?? true,
  };
}

export function getAccountFormValues(account?: ManagedDingtalkAccountRecord | null): DingtalkAccountFormValues {
  const effective = ((account?.effective || {}) as Record<string, unknown>);
  return {
    accountId: account?.accountId || '',
    name: String(effective.name || ''),
    ...getBaseFormValues(effective, account?.accountId || ''),
  };
}

export function buildPayload(
  values: DingtalkBaseFormValues | DingtalkAccountFormValues,
  options?: { preserveStructuredClientSecret?: boolean; includeDefaultAccount?: boolean; includeName?: boolean },
) {
  const payload: Record<string, unknown> = {
    enabled: values.enabled,
    clientId: trimToUndefined(values.clientId) ?? null,
    enableMediaUpload: values.enableMediaUpload,
    systemPrompt: trimToUndefined(values.systemPrompt),
    dmPolicy: trimToUndefined(values.dmPolicy),
    allowFrom: textToList(values.allowFromText),
    groupPolicy: trimToUndefined(values.groupPolicy),
    groupAllowFrom: textToList(values.groupAllowFromText),
    requireMention: values.requireMention,
    separateSessionByConversation: values.separateSessionByConversation,
    groupSessionScope: trimToUndefined(values.groupSessionScope),
    sharedMemoryAcrossConversations: values.sharedMemoryAcrossConversations,
    historyLimit: numberOrUndefined(values.historyLimit),
    dmHistoryLimit: numberOrUndefined(values.dmHistoryLimit),
    textChunkLimit: numberOrUndefined(values.textChunkLimit),
    mediaMaxMb: numberOrUndefined(values.mediaMaxMb),
    typingIndicator: values.typingIndicator,
    resolveSenderNames: values.resolveSenderNames,
    asyncMode: values.asyncMode,
    ackText: trimToUndefined(values.ackText),
    endpoint: trimToUndefined(values.endpoint),
    debug: values.debug,
    tools: {
      docs: values.toolsDocs,
      media: values.toolsMedia,
    },
  };

  const clientSecret = trimToUndefined(values.clientSecret);
  if (clientSecret) {
    payload.clientSecret = clientSecret;
  } else if (!options?.preserveStructuredClientSecret) {
    payload.clientSecret = null;
  }

  if (options?.includeDefaultAccount) {
    payload.defaultAccount = trimToUndefined(values.defaultAccount);
  }

  if (options?.includeName && 'name' in values) {
    payload.name = trimToUndefined(values.name);
  }

  return payload;
}
