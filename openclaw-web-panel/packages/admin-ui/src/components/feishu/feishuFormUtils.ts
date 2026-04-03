import type { FeishuAccount, FeishuChannelConfig, PolicyOptionGroup } from '@openclaw-web-panel/admin-contract';
import { numberOrUndefined, textToList, trimToUndefined } from '../wecom/wecomFormUtils.js';
import { resolveChannelEnabledValue } from '../../pages/channels/shared/channelPluginGuard.js';

export type FeishuFormValues = {
  enabled: boolean;
  botName: string;
  appId: string;
  appSecret: string;
  domain: string;
  connectionMode: string;
  dmPolicy: string;
  groupPolicy: string;
  replyMode: string;
  chunkMode: string;
  threadSession: boolean;
  requireMention: boolean;
  streaming: boolean;
  blockStreaming: boolean;
  historyLimit?: number | null;
  mediaMaxMb?: number | null;
  configWrites: boolean;
  allowFrom: string;
  groupAllowFrom: string;
};

export type FeishuAccountEditorFormValues = FeishuFormValues & {
  accountId: string;
  name: string;
};

export const DEFAULT_FEISHU_FORM_VALUES: FeishuFormValues = {
  enabled: true,
  botName: '',
  appId: '',
  appSecret: '',
  domain: '',
  connectionMode: 'websocket',
  dmPolicy: 'pairing',
  groupPolicy: 'open',
  replyMode: 'auto',
  chunkMode: 'paragraph',
  threadSession: true,
  requireMention: true,
  streaming: true,
  blockStreaming: false,
  historyLimit: undefined,
  mediaMaxMb: undefined,
  configWrites: true,
  allowFrom: '',
  groupAllowFrom: '',
};

export const EMPTY_FEISHU_POLICY_OPTIONS: PolicyOptionGroup = {
  dmPolicy: [],
  groupPolicy: [],
  connectionMode: [],
  replyMode: [],
  chunkMode: [],
};

export function toFeishuFormValues(
  account?: Partial<FeishuAccount> | Record<string, unknown> | null,
  pluginInstalled?: boolean,
  pluginEnabled?: boolean,
): FeishuFormValues {
  if (!account) {
    return {
      ...DEFAULT_FEISHU_FORM_VALUES,
      enabled: resolveChannelEnabledValue(undefined, pluginInstalled, pluginEnabled),
    };
  }

  return {
    enabled: resolveChannelEnabledValue(
      account.enabled as boolean | undefined,
      pluginInstalled,
      pluginEnabled,
    ),
    botName:
      typeof account.botName === 'string'
        ? account.botName
        : typeof account.name === 'string'
          ? account.name
          : '',
    appId: typeof account.appId === 'string' ? account.appId : '',
    appSecret: typeof account.appSecret === 'string' ? account.appSecret : '',
    domain: typeof account.domain === 'string' ? account.domain : '',
    connectionMode:
      typeof account.connectionMode === 'string' ? account.connectionMode : DEFAULT_FEISHU_FORM_VALUES.connectionMode,
    dmPolicy: typeof account.dmPolicy === 'string' ? account.dmPolicy : DEFAULT_FEISHU_FORM_VALUES.dmPolicy,
    groupPolicy: typeof account.groupPolicy === 'string' ? account.groupPolicy : DEFAULT_FEISHU_FORM_VALUES.groupPolicy,
    replyMode: typeof account.replyMode === 'string' ? account.replyMode : DEFAULT_FEISHU_FORM_VALUES.replyMode,
    chunkMode: typeof account.chunkMode === 'string' ? account.chunkMode : DEFAULT_FEISHU_FORM_VALUES.chunkMode,
    threadSession: (account.threadSession as boolean | undefined) ?? DEFAULT_FEISHU_FORM_VALUES.threadSession,
    requireMention: (account.requireMention as boolean | undefined) ?? DEFAULT_FEISHU_FORM_VALUES.requireMention,
    streaming: (account.streaming as boolean | undefined) ?? DEFAULT_FEISHU_FORM_VALUES.streaming,
    blockStreaming: (account.blockStreaming as boolean | undefined) ?? DEFAULT_FEISHU_FORM_VALUES.blockStreaming,
    historyLimit: (account.historyLimit as number | undefined) ?? undefined,
    mediaMaxMb: (account.mediaMaxMb as number | undefined) ?? undefined,
    configWrites: (account.configWrites as boolean | undefined) ?? DEFAULT_FEISHU_FORM_VALUES.configWrites,
    allowFrom: Array.isArray(account.allowFrom) ? account.allowFrom.join('\n') : '',
    groupAllowFrom: Array.isArray(account.groupAllowFrom) ? account.groupAllowFrom.join('\n') : '',
  };
}

export function toFeishuAccountEditorFormValues(account?: FeishuAccount | null): FeishuAccountEditorFormValues {
  return {
    accountId: account?.accountId || '',
    name:
      typeof account?.name === 'string'
        ? account.name
        : typeof account?.botName === 'string'
          ? account.botName
          : '',
    ...toFeishuFormValues(account || null),
  };
}

export function buildFeishuChannelPayload(
  values: FeishuFormValues | FeishuAccountEditorFormValues,
): Partial<FeishuChannelConfig> {
  const displayName = trimToUndefined(values.botName) || ('name' in values ? trimToUndefined(values.name) : undefined);

  return {
    enabled: values.enabled,
    name: displayName,
    botName: displayName,
    appId: trimToUndefined(values.appId),
    appSecret: trimToUndefined(values.appSecret),
    domain: trimToUndefined(values.domain),
    connectionMode: trimToUndefined(values.connectionMode),
    dmPolicy: trimToUndefined(values.dmPolicy),
    groupPolicy: trimToUndefined(values.groupPolicy),
    replyMode: trimToUndefined(values.replyMode),
    chunkMode: trimToUndefined(values.chunkMode),
    threadSession: values.threadSession,
    requireMention: values.requireMention,
    streaming: values.streaming,
    blockStreaming: values.blockStreaming,
    historyLimit: numberOrUndefined(values.historyLimit),
    mediaMaxMb: numberOrUndefined(values.mediaMaxMb),
    configWrites: values.configWrites,
    allowFrom: textToList(values.allowFrom),
    groupAllowFrom: textToList(values.groupAllowFrom),
  };
}
