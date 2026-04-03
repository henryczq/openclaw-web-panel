import {
  buildChannelStatusRecord,
} from '@openclaw/china-registry';
import { extractJsonPayload, isObject, runCommand } from './cli-runtime.js';

export function loadChannelsConfig() {
  const result = runCommand('openclaw', ['config', 'get', 'channels', '--json']);
  const payload = extractJsonPayload(result.stdout);

  if (payload && isObject(payload)) {
    return payload;
  }

  const combined = [result.stderr, result.stdout].filter(Boolean).join('\n');
  if (combined.includes('Config path not found: channels')) {
    return {};
  }

  if (!result.success) {
    throw new Error(result.error || combined || 'Failed to load channels config');
  }

  return {};
}

export function loadPluginsPayload() {
  const result = runCommand('openclaw', ['plugins', 'list', '--json']);
  const payload = extractJsonPayload(result.stdout);
  if (payload && isObject(payload)) {
    return payload;
  }

  const combined = [result.stderr, result.stdout].filter(Boolean).join('\n');
  throw new Error(result.error || combined || 'Failed to load plugin list');
}

export function buildStatusRecord(entry, plugins, channelsConfig) {
  return buildChannelStatusRecord(entry, plugins, channelsConfig);
}

export function formatNullableBoolean(value) {
  if (value === true) {
    return 'true';
  }
  if (value === false) {
    return 'false';
  }
  return '未设置';
}

export function formatStatusLine(record) {
  return [
    `${record.displayName} (${record.id})`,
    `安装: ${record.installed ? '已安装' : '未安装'}`,
    `插件状态: ${record.pluginStatus}`,
    `配置 enabled: ${formatNullableBoolean(record.channelEnabled)}`,
    `版本: ${record.version || '-'}`,
  ].join(' | ');
}
