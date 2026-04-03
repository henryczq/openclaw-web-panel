import type { ManagedWecomAccountRecord } from '@openclaw-web-panel/admin-contract';
import { listToText, textToList, trimToUndefined } from '../../../components/wecom/wecomFormUtils.js';
import {
  resolveChannelEnabledValue,
  type ChannelEnabledDefaultOptions,
} from '../shared/channelPluginGuard.js';

export const DEFAULT_ACCOUNT_ID = 'default';

export type WecomKfFormValues = {
  enabled: boolean;
  name: string;
  defaultAccount: string;
  corpId: string;
  corpSecret: string;
  openKfId: string;
  apiBaseUrl: string;
  webhookPath: string;
  token: string;
  encodingAESKey: string;
  welcomeText: string;
  dmPolicy: string;
  allowFromText: string;
};

export type WecomKfAccountFormValues = WecomKfFormValues & {
  accountId: string;
};

export function getDefaultFormValues(
  channel: Record<string, unknown>,
  defaultAccountId: string,
  options?: ChannelEnabledDefaultOptions,
): WecomKfFormValues {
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
    openKfId: String(channel.openKfId || ''),
    apiBaseUrl: String(channel.apiBaseUrl || ''),
    webhookPath: String(channel.webhookPath || '/wecom-kf'),
    token: String(channel.token || ''),
    encodingAESKey: String(channel.encodingAESKey || ''),
    welcomeText: String(channel.welcomeText || ''),
    dmPolicy: String(channel.dmPolicy || 'open'),
    allowFromText: listToText(channel.allowFrom),
  };
}

export function getAccountFormValues(account?: ManagedWecomAccountRecord | null): WecomKfAccountFormValues {
  const effective = (account?.effective || {}) as Record<string, unknown>;
  return {
    accountId: account?.accountId || '',
    ...getDefaultFormValues(effective, DEFAULT_ACCOUNT_ID),
    defaultAccount: DEFAULT_ACCOUNT_ID,
  };
}

export function buildPayload(values: WecomKfFormValues | WecomKfAccountFormValues) {
  return {
    enabled: values.enabled,
    name: trimToUndefined(values.name),
    corpId: trimToUndefined(values.corpId),
    corpSecret: trimToUndefined(values.corpSecret),
    openKfId: trimToUndefined(values.openKfId),
    apiBaseUrl: trimToUndefined(values.apiBaseUrl),
    webhookPath: trimToUndefined(values.webhookPath),
    token: trimToUndefined(values.token),
    encodingAESKey: trimToUndefined(values.encodingAESKey),
    welcomeText: trimToUndefined(values.welcomeText),
    dmPolicy: trimToUndefined(values.dmPolicy),
    allowFrom: textToList(values.allowFromText),
  };
}
