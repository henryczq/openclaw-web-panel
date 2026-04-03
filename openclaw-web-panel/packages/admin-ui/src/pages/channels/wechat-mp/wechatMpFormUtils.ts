import type { WechatMpAccountRecord } from '@openclaw-web-panel/admin-contract';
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

export type WechatMpBaseFormValues = {
  enabled: boolean;
  defaultAccount: string;
  name: string;
  appId: string;
  appSecret: string;
  token: string;
  encodingAESKey: string;
  webhookPath: string;
  messageMode: string;
  replyMode: string;
  activeDeliveryMode: string;
  renderMarkdown: boolean;
  welcomeText: string;
  dmPolicy: string;
  allowFromText: string;
  retryMaxRetries?: number | null;
  retryInitialDelay?: number | null;
  retryMaxDelay?: number | null;
  retryBackoffMultiplier?: number | null;
  asrEnabled: boolean;
  asrAppId: string;
  asrSecretId: string;
  asrSecretKey: string;
  asrEngineType: string;
  asrTimeoutMs?: number | null;
};

export type WechatMpAccountFormValues = WechatMpBaseFormValues & {
  accountId: string;
};

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function getBaseFormValues(
  config: Record<string, unknown>,
  defaultAccountId: string,
  options?: ChannelEnabledDefaultOptions,
): WechatMpBaseFormValues {
  const retryConfig = isPlainObject(config.retryConfig) ? config.retryConfig : {};
  const asr = isPlainObject(config.asr) ? config.asr : {};

  return {
    enabled: resolveChannelEnabledValue(
      config.enabled as boolean | undefined,
      options?.pluginInstalled,
      options?.pluginEnabled,
    ),
    defaultAccount: String(config.defaultAccount || defaultAccountId || 'default'),
    name: String(config.name || ''),
    appId: String(config.appId || ''),
    appSecret: String(config.appSecret || ''),
    token: String(config.token || ''),
    encodingAESKey: String(config.encodingAESKey || ''),
    webhookPath: String(config.webhookPath || '/wechat-mp'),
    messageMode: String(config.messageMode || 'safe'),
    replyMode: String(config.replyMode || 'passive'),
    activeDeliveryMode: String(config.activeDeliveryMode || 'split'),
    renderMarkdown: (config.renderMarkdown as boolean | undefined) ?? true,
    welcomeText: String(config.welcomeText || ''),
    dmPolicy: String(config.dmPolicy || 'open'),
    allowFromText: listToText(config.allowFrom),
    retryMaxRetries: (retryConfig.maxRetries as number | undefined) ?? null,
    retryInitialDelay: (retryConfig.initialDelay as number | undefined) ?? null,
    retryMaxDelay: (retryConfig.maxDelay as number | undefined) ?? null,
    retryBackoffMultiplier: (retryConfig.backoffMultiplier as number | undefined) ?? null,
    asrEnabled: (asr.enabled as boolean | undefined) ?? false,
    asrAppId: String(asr.appId || ''),
    asrSecretId: String(asr.secretId || ''),
    asrSecretKey: String(asr.secretKey || ''),
    asrEngineType: String(asr.engineType || '16k_zh'),
    asrTimeoutMs: (asr.timeoutMs as number | undefined) ?? null,
  };
}

export function getAccountFormValues(account?: WechatMpAccountRecord | null): WechatMpAccountFormValues {
  const effective = (account?.effective || {}) as Record<string, unknown>;
  return {
    accountId: account?.accountId || '',
    ...getBaseFormValues(effective, account?.accountId || 'default'),
  };
}

export function buildPayload(values: WechatMpBaseFormValues | WechatMpAccountFormValues, includeDefaultAccount = false) {
  const payload: Record<string, unknown> = {
    enabled: values.enabled,
    name: trimToUndefined(values.name),
    appId: trimToUndefined(values.appId),
    appSecret: trimToUndefined(values.appSecret),
    token: trimToUndefined(values.token),
    encodingAESKey: trimToUndefined(values.encodingAESKey),
    webhookPath: trimToUndefined(values.webhookPath),
    messageMode: trimToUndefined(values.messageMode),
    replyMode: trimToUndefined(values.replyMode),
    activeDeliveryMode: trimToUndefined(values.activeDeliveryMode),
    renderMarkdown: values.renderMarkdown,
    welcomeText: trimToUndefined(values.welcomeText),
    dmPolicy: trimToUndefined(values.dmPolicy),
    allowFrom: textToList(values.allowFromText),
    retryConfig: {
      maxRetries: numberOrUndefined(values.retryMaxRetries),
      initialDelay: numberOrUndefined(values.retryInitialDelay),
      maxDelay: numberOrUndefined(values.retryMaxDelay),
      backoffMultiplier: numberOrUndefined(values.retryBackoffMultiplier),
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

  if (includeDefaultAccount) {
    payload.defaultAccount = trimToUndefined(values.defaultAccount);
  }

  return payload;
}
