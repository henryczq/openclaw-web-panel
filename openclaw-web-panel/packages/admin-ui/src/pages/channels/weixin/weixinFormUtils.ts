import type { WeixinAccount } from '@openclaw-web-panel/admin-contract';
import {
  WEIXIN_BASE_URL_OPTIONS,
  WEIXIN_CDN_BASE_URL_OPTIONS,
  WEIXIN_CUSTOM_OPTION_VALUE,
  WEIXIN_DEFAULT_BASE_URL,
  WEIXIN_DEFAULT_CDN_BASE_URL,
} from '../../../components/weixin/weixinOptionConfig.js';
import {
  resolveChannelEnabledValue,
  type ChannelEnabledDefaultOptions,
} from '../shared/channelPluginGuard.js';

export type WeixinDefaultFormValues = {
  enabled: boolean;
  name: string;
  baseUrlPreset: string;
  baseUrlValue: string;
  cdnBaseUrlPreset: string;
  cdnBaseUrlValue: string;
  routeTag?: number | null;
  logUploadUrl: string;
};

export type WeixinAccountFormValues = Omit<WeixinDefaultFormValues, 'logUploadUrl'> & {
  accountId: string;
};

export function trimToUndefined(value: unknown): string | undefined {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return trimmed || undefined;
}

export function numberOrUndefined(value: number | null | undefined): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

export function resolvePreset(
  value: string | undefined,
  options: Array<{ value: string }>,
  fallback: string,
): string {
  const trimmed = trimToUndefined(value) || fallback;
  return options.some((option) => option.value === trimmed) ? trimmed : WEIXIN_CUSTOM_OPTION_VALUE;
}

export function resolveSelectedUrl(preset: string, rawValue: string | undefined, fallback: string): string {
  if (preset && preset !== WEIXIN_CUSTOM_OPTION_VALUE) {
    return preset;
  }

  return trimToUndefined(rawValue) || fallback;
}

export function toDefaultFormValues(
  account?: Record<string, unknown> | null,
  options?: ChannelEnabledDefaultOptions,
): WeixinDefaultFormValues {
  const baseUrl = trimToUndefined(account?.baseUrl) || WEIXIN_DEFAULT_BASE_URL;
  const cdnBaseUrl = trimToUndefined(account?.cdnBaseUrl) || WEIXIN_DEFAULT_CDN_BASE_URL;

  return {
    enabled: resolveChannelEnabledValue(
      account?.enabled as boolean | undefined,
      options?.pluginInstalled,
      options?.pluginEnabled,
    ),
    name: String(account?.name || ''),
    baseUrlPreset: resolvePreset(baseUrl, WEIXIN_BASE_URL_OPTIONS, WEIXIN_DEFAULT_BASE_URL),
    baseUrlValue: baseUrl,
    cdnBaseUrlPreset: resolvePreset(cdnBaseUrl, WEIXIN_CDN_BASE_URL_OPTIONS, WEIXIN_DEFAULT_CDN_BASE_URL),
    cdnBaseUrlValue: cdnBaseUrl,
    routeTag: (account?.routeTag as number | undefined) ?? null,
    logUploadUrl: String(account?.logUploadUrl || ''),
  };
}

export function toAccountFormValues(account?: WeixinAccount | null): WeixinAccountFormValues {
  const baseValues = toDefaultFormValues(account || null);

  return {
    accountId: account?.accountId || '',
    enabled: baseValues.enabled,
    name: baseValues.name,
    baseUrlPreset: baseValues.baseUrlPreset,
    baseUrlValue: baseValues.baseUrlValue,
    cdnBaseUrlPreset: baseValues.cdnBaseUrlPreset,
    cdnBaseUrlValue: baseValues.cdnBaseUrlValue,
    routeTag: baseValues.routeTag,
  };
}
