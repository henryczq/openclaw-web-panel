import type { ManagedQqAccountRecord } from '@openclaw-web-panel/admin-contract';
import { listToText, textToList, trimToNull } from '../../../components/qq/qqFormUtils.js';
import {
  resolveChannelEnabledValue,
  type ChannelEnabledDefaultOptions,
} from '../shared/channelPluginGuard.js';

export const DEFAULT_ACCOUNT_ID = 'default';

export const DM_POLICY_OPTIONS = [
  { value: 'open', label: 'open' },
  { value: 'pairing', label: 'pairing' },
  { value: 'allowlist', label: 'allowlist' },
];

export type QqBaseFormValues = {
  enabled: boolean;
  name: string;
  appId: string;
  clientSecret: string;
  dmPolicy?: string;
  allowFromText: string;
  imageServerBaseUrl: string;
  markdownSupport: boolean;
  systemPrompt: string;
  sttDirectFormatsText: string;
  uploadDirectFormatsText: string;
};

export type QqAccountFormValues = QqBaseFormValues & {
  accountId: string;
};

function hasOwn(object: Record<string, unknown>, key: string) {
  return Object.prototype.hasOwnProperty.call(object, key);
}

export function hasManagedQqValues(config: Record<string, unknown>) {
  const audioFormatPolicy = (config.audioFormatPolicy || {}) as Record<string, unknown>;

  return Boolean(
    hasOwn(config, 'enabled') ||
      hasOwn(config, 'markdownSupport') ||
      String(config.name || '').trim() ||
      String(config.appId || '').trim() ||
      String(config.clientSecret || '').trim() ||
      String(config.dmPolicy || '').trim() ||
      String(config.systemPrompt || '').trim() ||
      String(config.imageServerBaseUrl || '').trim() ||
      (Array.isArray(config.allowFrom) && config.allowFrom.length > 0) ||
      (Array.isArray(audioFormatPolicy.sttDirectFormats) && audioFormatPolicy.sttDirectFormats.length > 0) ||
      (Array.isArray(audioFormatPolicy.uploadDirectFormats) && audioFormatPolicy.uploadDirectFormats.length > 0)
  );
}

function getAllowFromText(config: Record<string, unknown>) {
  if (hasOwn(config, 'allowFrom')) {
    return listToText(config.allowFrom);
  }

  return '*';
}

export function getFormValues(config: Record<string, unknown>, options?: ChannelEnabledDefaultOptions): QqBaseFormValues {
  const audioFormatPolicy = (config.audioFormatPolicy || {}) as Record<string, unknown>;

  return {
    enabled: resolveChannelEnabledValue(
      config.enabled as boolean | undefined,
      options?.pluginInstalled,
      options?.pluginEnabled,
    ),
    name: String(config.name || ''),
    appId: String(config.appId || ''),
    clientSecret: String(config.clientSecret || ''),
    dmPolicy:
      typeof config.dmPolicy === 'string' && config.dmPolicy.trim()
        ? String(config.dmPolicy)
        : undefined,
    allowFromText: getAllowFromText(config),
    imageServerBaseUrl: String(config.imageServerBaseUrl || ''),
    markdownSupport: (config.markdownSupport as boolean | undefined) ?? true,
    systemPrompt: String(config.systemPrompt || ''),
    sttDirectFormatsText: listToText(audioFormatPolicy.sttDirectFormats),
    uploadDirectFormatsText: listToText(audioFormatPolicy.uploadDirectFormats),
  };
}

export function getAccountFormValues(account?: ManagedQqAccountRecord | null): QqAccountFormValues {
  const effective = (account?.effective || {}) as Record<string, unknown>;
  return {
    accountId: account?.accountId || '',
    ...getFormValues(effective),
  };
}

export function buildPayload(values: QqBaseFormValues | QqAccountFormValues) {
  return {
    enabled: values.enabled,
    name: trimToNull(values.name),
    appId: trimToNull(values.appId),
    clientSecret: trimToNull(values.clientSecret),
    dmPolicy: trimToNull(values.dmPolicy),
    allowFrom: textToList(values.allowFromText),
    imageServerBaseUrl: trimToNull(values.imageServerBaseUrl),
    markdownSupport: values.markdownSupport,
    systemPrompt: trimToNull(values.systemPrompt),
    audioFormatPolicy: {
      sttDirectFormats: textToList(values.sttDirectFormatsText),
      uploadDirectFormats: textToList(values.uploadDirectFormatsText),
    },
  };
}

export function buildClearDefaultPayload() {
  return {
    enabled: null,
    name: null,
    appId: null,
    clientSecret: null,
    dmPolicy: null,
    allowFrom: [],
    imageServerBaseUrl: null,
    markdownSupport: null,
    systemPrompt: null,
    audioFormatPolicy: null,
  };
}
