import type { ManagedWecomAccountRecord } from '@openclaw-web-panel/admin-contract';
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

export const DEFAULT_ACCOUNT_ID = 'default';

export type WecomAppFormValues = {
  enabled: boolean;
  name: string;
  defaultAccount: string;
  corpId: string;
  corpSecret: string;
  agentId?: number | null;
  apiBaseUrl: string;
  webhookPath: string;
  token: string;
  encodingAESKey: string;
  receiveId: string;
  welcomeText: string;
  dmPolicy: string;
  groupPolicy: string;
  allowFromText: string;
  groupAllowFromText: string;
  requireMention: boolean;
  maxFileSizeMB?: number | null;
  inboundMediaEnabled: boolean;
  inboundMediaDir: string;
  inboundMediaMaxBytes?: number | null;
  inboundMediaKeepDays?: number | null;
  voiceTranscodeEnabled: boolean;
  voiceTranscodePrefer: string;
  asrEnabled: boolean;
  asrAppId: string;
  asrSecretId: string;
  asrSecretKey: string;
  asrEngineType: string;
  asrTimeoutMs?: number | null;
};

export type WecomAppAccountFormValues = WecomAppFormValues & {
  accountId: string;
};

export function getDefaultFormValues(
  channel: Record<string, unknown>,
  defaultAccountId: string,
  options?: ChannelEnabledDefaultOptions,
): WecomAppFormValues {
  const inboundMedia = (channel.inboundMedia || {}) as Record<string, unknown>;
  const voiceTranscode = (channel.voiceTranscode || {}) as Record<string, unknown>;
  const asr = (channel.asr || {}) as Record<string, unknown>;

  return {
    enabled: resolveChannelEnabledValue(
      channel.enabled as boolean | undefined,
      options?.pluginInstalled,
      options?.pluginEnabled,
    ),
    name: String(channel.name || ''),
    defaultAccount: defaultAccountId || DEFAULT_ACCOUNT_ID,
    corpId: String(channel.corpId || ''),
    corpSecret: String(channel.corpSecret || ''),
    agentId: (channel.agentId as number | undefined) ?? null,
    apiBaseUrl: String(channel.apiBaseUrl || ''),
    webhookPath: String(channel.webhookPath || '/wecom-app'),
    token: String(channel.token || ''),
    encodingAESKey: String(channel.encodingAESKey || ''),
    receiveId: String(channel.receiveId || ''),
    welcomeText: String(channel.welcomeText || ''),
    dmPolicy: String(channel.dmPolicy || 'pairing'),
    groupPolicy: String(channel.groupPolicy || 'open'),
    allowFromText: listToText(channel.allowFrom),
    groupAllowFromText: listToText(channel.groupAllowFrom),
    requireMention: (channel.requireMention as boolean | undefined) ?? true,
    maxFileSizeMB: (channel.maxFileSizeMB as number | undefined) ?? null,
    inboundMediaEnabled: (inboundMedia.enabled as boolean | undefined) ?? true,
    inboundMediaDir: String(inboundMedia.dir || ''),
    inboundMediaMaxBytes: (inboundMedia.maxBytes as number | undefined) ?? null,
    inboundMediaKeepDays: (inboundMedia.keepDays as number | undefined) ?? null,
    voiceTranscodeEnabled: (voiceTranscode.enabled as boolean | undefined) ?? true,
    voiceTranscodePrefer: String(voiceTranscode.prefer || 'amr'),
    asrEnabled: (asr.enabled as boolean | undefined) ?? false,
    asrAppId: String(asr.appId || ''),
    asrSecretId: String(asr.secretId || ''),
    asrSecretKey: String(asr.secretKey || ''),
    asrEngineType: String(asr.engineType || ''),
    asrTimeoutMs: (asr.timeoutMs as number | undefined) ?? null,
  };
}

export function getAccountFormValues(account?: ManagedWecomAccountRecord | null): WecomAppAccountFormValues {
  const effective = (account?.effective || {}) as Record<string, unknown>;
  return {
    accountId: account?.accountId || '',
    ...getDefaultFormValues(effective, DEFAULT_ACCOUNT_ID),
    defaultAccount: DEFAULT_ACCOUNT_ID,
  };
}

export function buildPayload(values: WecomAppFormValues | WecomAppAccountFormValues) {
  return {
    enabled: values.enabled,
    name: trimToUndefined(values.name),
    corpId: trimToUndefined(values.corpId),
    corpSecret: trimToUndefined(values.corpSecret),
    agentId: numberOrUndefined(values.agentId),
    apiBaseUrl: trimToUndefined(values.apiBaseUrl),
    webhookPath: trimToUndefined(values.webhookPath),
    token: trimToUndefined(values.token),
    encodingAESKey: trimToUndefined(values.encodingAESKey),
    receiveId: trimToUndefined(values.receiveId),
    welcomeText: trimToUndefined(values.welcomeText),
    dmPolicy: trimToUndefined(values.dmPolicy),
    groupPolicy: trimToUndefined(values.groupPolicy),
    allowFrom: textToList(values.allowFromText),
    groupAllowFrom: textToList(values.groupAllowFromText),
    requireMention: values.requireMention,
    maxFileSizeMB: numberOrUndefined(values.maxFileSizeMB),
    inboundMedia: {
      enabled: values.inboundMediaEnabled,
      dir: trimToUndefined(values.inboundMediaDir),
      maxBytes: numberOrUndefined(values.inboundMediaMaxBytes),
      keepDays: numberOrUndefined(values.inboundMediaKeepDays),
    },
    voiceTranscode: {
      enabled: values.voiceTranscodeEnabled,
      prefer: trimToUndefined(values.voiceTranscodePrefer),
    },
    asr: {
      enabled: values.asrEnabled,
      appId: trimToUndefined(values.asrAppId),
      secretId: trimToUndefined(values.asrSecretId),
      secretKey: trimToUndefined(values.asrSecretKey),
      engineType: trimToUndefined(values.asrEngineType),
      timeoutMs: numberOrUndefined(values.asrTimeoutMs),
    },
  };
}
