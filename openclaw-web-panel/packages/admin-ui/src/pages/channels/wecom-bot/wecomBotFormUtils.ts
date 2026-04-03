import { listToText, textToList, trimToUndefined } from '../../../components/wecom/wecomFormUtils.js';
import {
  resolveChannelEnabledValue,
  type ChannelEnabledDefaultOptions,
} from '../shared/channelPluginGuard.js';

export type WecomBotFormValues = {
  enabled: boolean;
  name: string;
  botId: string;
  secret: string;
  websocketUrl: string;
  dmPolicy: string;
  allowFromText: string;
  groupPolicy: string;
  groupAllowFromText: string;
  sendThinkingMessage: boolean;
  mediaLocalRootsText: string;
};

export function getFormValues(raw: Record<string, unknown>, options?: ChannelEnabledDefaultOptions): WecomBotFormValues {
  return {
    enabled: resolveChannelEnabledValue(
      raw.enabled as boolean | undefined,
      options?.pluginInstalled,
      options?.pluginEnabled,
    ),
    name: String(raw.name || ''),
    botId: String(raw.botId || ''),
    secret: String(raw.secret || ''),
    websocketUrl: String(raw.websocketUrl || 'wss://openws.work.weixin.qq.com'),
    dmPolicy: String(raw.dmPolicy || 'open'),
    allowFromText: listToText(raw.allowFrom),
    groupPolicy: String(raw.groupPolicy || 'open'),
    groupAllowFromText: listToText(raw.groupAllowFrom),
    sendThinkingMessage: (raw.sendThinkingMessage as boolean | undefined) ?? true,
    mediaLocalRootsText: listToText(raw.mediaLocalRoots),
  };
}

export function buildPayload(values: WecomBotFormValues) {
  return {
    enabled: values.enabled,
    name: trimToUndefined(values.name),
    botId: trimToUndefined(values.botId),
    secret: trimToUndefined(values.secret),
    websocketUrl: trimToUndefined(values.websocketUrl),
    dmPolicy: values.dmPolicy,
    allowFrom: textToList(values.allowFromText),
    groupPolicy: values.groupPolicy,
    groupAllowFrom: textToList(values.groupAllowFromText),
    sendThinkingMessage: values.sendThinkingMessage,
    mediaLocalRoots: textToList(values.mediaLocalRootsText),
  };
}
