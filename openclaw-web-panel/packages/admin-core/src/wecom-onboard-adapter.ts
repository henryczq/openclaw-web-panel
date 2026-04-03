import type { WecomOnboardApplyOptions, WecomOnboardApplyResult } from '@openclaw-web-panel/admin-contract';
import { ConfigStore } from './config-store.js';
import { runCommand } from './command-runner.js';
import { isPlainObject } from './shared.js';

type MutableJsonObject = Record<string, unknown>;

type WecomSecretResult = {
  botId: string;
  secret: string;
};

type WecomOnboardApplySummary = Omit<WecomOnboardApplyResult, 'session'>;

const WECOM_PLUGIN_ID = 'wecom-openclaw-plugin';
const WECOM_PLUGIN_PACKAGE = '@wecom/wecom-openclaw-plugin';
const WECOM_CHANNEL_ID = 'wecom';
const CONFLICT_PLUGINS = ['wecom', 'openclaw-wecom', 'wecom-openclaw'];

function ensureObject(parent: MutableJsonObject, key: string): MutableJsonObject {
  const existing = parent[key];
  if (isPlainObject(existing)) {
    return existing as MutableJsonObject;
  }

  const created: MutableJsonObject = {};
  parent[key] = created;
  return created;
}

function ensureStringArray(parent: MutableJsonObject, key: string): string[] {
  const existing = parent[key];
  if (Array.isArray(existing)) {
    const normalized = existing.filter((item): item is string => typeof item === 'string');
    parent[key] = normalized;
    return normalized;
  }

  const created: string[] = [];
  parent[key] = created;
  return created;
}

function removeArrayValues(values: string[], targets: string[]): string[] {
  return values.filter((item) => !targets.includes(item));
}

async function tryRunOptionalCommand(command: string, args: string[], messages: string[]): Promise<boolean> {
  const result = await runCommand(command, args, { timeoutMs: 120000 });
  if (result.success) {
    if (result.stdout) {
      messages.push(result.stdout);
    }
    return true;
  }

  if (result.error) {
    messages.push(result.error);
  }
  return false;
}

function applyPluginBootstrap(config: MutableJsonObject): void {
  const plugins = ensureObject(config, 'plugins');
  const entries = ensureObject(plugins, 'entries');
  const allow = ensureStringArray(plugins, 'allow');
  plugins.allow = removeArrayValues(allow, CONFLICT_PLUGINS);
  if (!Array.isArray(plugins.allow)) {
    plugins.allow = [];
  }
  if (!(plugins.allow as string[]).includes(WECOM_PLUGIN_ID)) {
    (plugins.allow as string[]).push(WECOM_PLUGIN_ID);
  }

  for (const conflictId of CONFLICT_PLUGINS) {
    delete entries[conflictId];
  }

  const pluginEntry = ensureObject(entries, WECOM_PLUGIN_ID);
  pluginEntry.enabled = true;

  const tools = ensureObject(config, 'tools');
  if (Array.isArray(tools.allow)) {
    if (!(tools.allow as string[]).includes('wecom_mcp')) {
      (tools.allow as string[]).push('wecom_mcp');
    }
  } else {
    const alsoAllow = ensureStringArray(tools, 'alsoAllow');
    if (!alsoAllow.includes('wecom_mcp')) {
      alsoAllow.push('wecom_mcp');
    }
  }
}

function applyWecomChannel(config: MutableJsonObject, result: WecomSecretResult): void {
  const channels = ensureObject(config, 'channels');
  const wecom = ensureObject(channels, WECOM_CHANNEL_ID);
  wecom.enabled = true;
  wecom.botId = result.botId;
  wecom.secret = result.secret;
  if (typeof wecom.websocketUrl !== 'string' || !String(wecom.websocketUrl).trim()) {
    wecom.websocketUrl = 'wss://openws.work.weixin.qq.com';
  }
}

export class WecomOnboardAdapter {
  constructor(private readonly configStore = new ConfigStore()) {}

  async applySessionResult(
    result: WecomSecretResult,
    options: WecomOnboardApplyOptions = {},
  ): Promise<WecomOnboardApplySummary> {
    const mergedOptions = {
      installPlugin: options.installPlugin === true,
      restartGateway: options.restartGateway === true,
    };

    const messages: string[] = [];
    if (mergedOptions.installPlugin) {
      const installResult = await runCommand('openclaw', ['plugins', 'install', WECOM_PLUGIN_PACKAGE], { timeoutMs: 300000 });
      if (!installResult.success) {
        throw new Error(installResult.error || installResult.stderr || 'Failed to install WeCom plugin');
      }
      if (installResult.stdout) {
        messages.push(installResult.stdout);
      }
    }

    const config = this.configStore.readParsed<MutableJsonObject>();
    const backup = this.configStore.createBackup();
    if (backup) {
      messages.push(`Created backup: ${backup.path}`);
    }

    if (mergedOptions.installPlugin) {
      applyPluginBootstrap(config);
    }
    applyWecomChannel(config, result);
    this.configStore.saveParsed(config);
    const configPath = this.configStore.getConfigPath();
    messages.push(`Updated config: ${configPath}`);

    let gatewayRestarted = false;
    if (mergedOptions.restartGateway) {
      await tryRunOptionalCommand('openclaw', ['gateway', 'install'], messages);
      gatewayRestarted = await tryRunOptionalCommand('openclaw', ['gateway', 'restart'], messages);
      if (!gatewayRestarted) {
        messages.push('Gateway restart did not report success. Please verify the service manually.');
      }
    }

    return {
      pluginInstalled: mergedOptions.installPlugin,
      gatewayRestarted,
      configPath,
      messages,
    };
  }
}
