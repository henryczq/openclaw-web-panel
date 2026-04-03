import type {
  ChannelPluginActionResult,
  ChannelPluginActionStreamEvent,
  ChannelPluginsState,
  ChannelPluginState,
  ChannelPluginUpdateResult,
  PluginRecord,
  PluginStatus,
} from '@openclaw-web-panel/admin-contract';
import { runCommand } from './command-runner.js';
import {
  getChannelPluginRegistry,
  matchChannelPluginRecords,
  resolveMatchedChannelEnabled,
  resolveMatchedChannelState,
  resolveMatchedChannelVersion,
  type ChannelPluginDefinition,
} from './channel-plugin-registry.js';
import { PluginManager } from './plugin-manager.js';
import { runStreamingCommand } from './stream-command-runner.js';

const FEISHU_UPDATER_PACKAGE = '@larksuite/openclaw-lark-tools';

type CommandResult = Awaited<ReturnType<typeof runCommand>>;
type ChannelPluginStreamWriter = (event: ChannelPluginActionStreamEvent) => void | Promise<void>;

function normalizeToken(value: string | undefined): string {
  return String(value || '').trim().toLowerCase();
}

function compareLooseVersions(left: string, right: string): number {
  const tokenize = (value: string): Array<number | string> => (
    value
      .trim()
      .replace(/^v/i, '')
      .split(/[^0-9a-zA-Z]+/)
      .filter(Boolean)
      .map((part) => (/^\d+$/u.test(part) ? Number(part) : part.toLowerCase()))
  );

  const leftParts = tokenize(left);
  const rightParts = tokenize(right);
  const maxLength = Math.max(leftParts.length, rightParts.length);

  for (let index = 0; index < maxLength; index += 1) {
    const leftPart = leftParts[index];
    const rightPart = rightParts[index];

    if (leftPart === undefined) {
      return -1;
    }

    if (rightPart === undefined) {
      return 1;
    }

    if (typeof leftPart === 'number' && typeof rightPart === 'number') {
      if (leftPart !== rightPart) {
        return leftPart > rightPart ? 1 : -1;
      }
      continue;
    }

    const leftText = String(leftPart);
    const rightText = String(rightPart);
    if (leftText !== rightText) {
      return leftText.localeCompare(rightText);
    }
  }

  return 0;
}

function parseVersionOutput(output: string): string | undefined {
  const trimmed = output.trim();
  if (!trimmed) {
    return undefined;
  }

  try {
    const parsed = JSON.parse(trimmed) as unknown;
    if (typeof parsed === 'string') {
      return parsed.trim() || undefined;
    }
    if (Array.isArray(parsed)) {
      const last = parsed[parsed.length - 1];
      return typeof last === 'string' ? last.trim() || undefined : undefined;
    }
    if (parsed && typeof parsed === 'object') {
      const record = parsed as Record<string, unknown>;
      if (typeof record.version === 'string' && record.version.trim()) {
        return record.version.trim();
      }
    }
  } catch {
    // Fall back to plain text parsing below.
  }

  return trimmed.replace(/^"|"$/g, '').trim() || undefined;
}

function parsePlainTextOutput(output: string): string | undefined {
  const trimmed = output.trim();
  if (!trimmed) {
    return undefined;
  }

  const lines = trimmed
    .split(/\r?\n/u)
    .map((line) => line.trim())
    .filter(Boolean);

  return lines.at(-1);
}

function quoteWindowsShellArg(value: string): string {
  if (!/[\s"&<>|^()]/u.test(value)) {
    return value;
  }

  return `"${value.replace(/"/g, '""')}"`;
}

async function runShellCommandWithWindowsFallback(
  command: string,
  args: string[],
  timeoutMs: number,
) {
  let result = await runCommand(command, args, { timeoutMs });
  if (!result.success && process.platform === 'win32') {
    const shellCommand = [command, ...args].map((part) => quoteWindowsShellArg(part)).join(' ');
    result = await runCommand('cmd.exe', ['/d', '/s', '/c', shellCommand], { timeoutMs });
  }
  return result;
}

function isCommandMissing(result: CommandResult): boolean {
  const detail = `${result.error || ''}\n${result.stderr || ''}`.toLowerCase();
  return detail.includes('enoent')
    || detail.includes('not recognized')
    || detail.includes('is not recognized')
    || detail.includes('not found')
    || detail.includes('不是内部或外部命令')
    || detail.includes('也不是可运行的程序')
    || detail.includes('无法将');
}

function createStreamTimestamp(): string {
  return new Date().toISOString();
}

async function emitStreamEvent(
  writeEvent: ChannelPluginStreamWriter | undefined,
  event: ChannelPluginActionStreamEvent,
): Promise<void> {
  await writeEvent?.(event);
}

export class ChannelPluginManager {
  constructor(private readonly pluginManager: PluginManager) {}

  async getState(): Promise<ChannelPluginsState> {
    const registry = getChannelPluginRegistry();
    const pluginState = await this.pluginManager.list();

    const plugins: ChannelPluginState[] = registry.map((definition) => {
      const matches = this.findMatchingPlugins(definition, pluginState.plugins);
      const matched = matches[0]?.record;
      return {
        plugin: {
          id: definition.id,
          order: definition.order,
          name: definition.name,
          packageName: definition.packageName,
          installUrl: definition.installUrl,
          adminUrl: definition.adminUrl,
          installSourceType: definition.installSourceType,
          sourceDir: definition.sourceDir,
          isEnterprise: definition.isEnterprise,
          description: definition.description,
          channelKeys: definition.channelKeys,
          settingsTarget: definition.settingsTarget,
          detailDocId: definition.detailDocId,
          summary: definition.summary,
          tags: definition.tags,
        },
        status: {
          installed: matches.some(({ record }) => record.installed),
          version: resolveMatchedChannelVersion(matches),
          needUpdate: false,
          pluginId: matched?.pluginId,
          state: resolveMatchedChannelState(matches) as PluginStatus,
        },
        enabled: resolveMatchedChannelEnabled(matches),
        configurable: Boolean(definition.settingsTarget),
      };
    });

    return { plugins };
  }

  async getMatchingPluginRecords(pluginId: string): Promise<PluginRecord[]> {
    const definition = this.findDefinitionById(pluginId);
    if (!definition) {
      return [];
    }

    const pluginState = await this.pluginManager.list();
    return this.findMatchingPlugins(definition, pluginState.plugins).map(({ record }) => record);
  }

  async installPlugin(packageName: string): Promise<ChannelPluginActionResult> {
    const normalizedSpec = packageName.trim();
    if (!normalizedSpec) {
      return {
        success: false,
        message: '缺少插件安装地址或包名',
      };
    }

    const definition = this.findDefinitionByPackage(normalizedSpec);

    try {
      const result = await this.pluginManager.install(normalizedSpec);
      return {
        success: true,
        message: `${definition?.name || normalizedSpec} 安装成功`,
        stdout: result.stdout,
        stderr: result.stderr,
      };
    } catch (error) {
      return this.buildErrorResult('安装失败', error);
    }
  }

  async enablePlugin(pluginId: string): Promise<ChannelPluginActionResult> {
    const target = await this.resolvePluginTarget(pluginId);
    if (!target.pluginManagerId) {
      return {
        success: false,
        message: `未找到可启用的插件：${pluginId}`,
      };
    }

    try {
      const result = await this.pluginManager.enable(target.pluginManagerId);
      return {
        success: true,
        message: `${target.label} 已启用`,
        stdout: result.stdout,
        stderr: result.stderr,
      };
    } catch (error) {
      return this.buildErrorResult('启用失败', error);
    }
  }

  async disablePlugin(pluginId: string): Promise<ChannelPluginActionResult> {
    const target = await this.resolvePluginTarget(pluginId);
    if (!target.pluginManagerId) {
      return {
        success: false,
        message: `未找到可禁用的插件：${pluginId}`,
      };
    }

    try {
      const result = await this.pluginManager.disable(target.pluginManagerId);
      return {
        success: true,
        message: `${target.label} 已禁用`,
        stdout: result.stdout,
        stderr: result.stderr,
      };
    } catch (error) {
      return this.buildErrorResult('禁用失败', error);
    }
  }

  async uninstallPlugin(pluginId: string): Promise<ChannelPluginActionResult> {
    const target = await this.resolvePluginTarget(pluginId);
    if (!target.pluginManagerId) {
      return {
        success: false,
        message: `未找到可卸载的插件：${pluginId}`,
      };
    }

    try {
      const result = await this.pluginManager.uninstall(target.pluginManagerId);
      return {
        success: true,
        message: `${target.label} 已卸载`,
        stdout: result.stdout,
        stderr: result.stderr,
      };
    } catch (error) {
      return this.buildErrorResult('卸载失败', error);
    }
  }

  async cleanupPlugin(pluginId: string): Promise<ChannelPluginActionResult> {
    const target = await this.resolvePluginTarget(pluginId);
    if (!target.pluginManagerId) {
      return {
        success: false,
        message: `未找到可清理的插件：${pluginId}`,
      };
    }

    try {
      const result = await this.pluginManager.forceCleanup(target.pluginManagerId);
      const removedChannelKeys = target.definition?.channelKeys?.length
        ? this.pluginManager.cleanupChannelConfigKeys(target.definition.channelKeys).removedKeys
        : [];
      const cleanupSummary = removedChannelKeys.length > 0
        ? `已移除配置：channels.${removedChannelKeys.join(', channels.')}`
        : '未发现可移除的渠道配置';
      const stdout = [result.stdout, cleanupSummary].filter(Boolean).join('\n').trim() || undefined;
      return {
        success: true,
        message: `${target.label} 已强制清理${removedChannelKeys.length > 0 ? '，并清除了残留配置' : ''}`,
        stdout,
        stderr: result.stderr,
      };
    } catch (error) {
      return this.buildErrorResult('强制清理失败', error);
    }
  }

  async updatePlugin(pluginId: string): Promise<ChannelPluginActionResult> {
    return this.streamUpdatePlugin(pluginId);
  }

  async streamUpdatePlugin(
    pluginId: string,
    writeEvent?: ChannelPluginStreamWriter,
  ): Promise<ChannelPluginActionResult> {
    const target = await this.resolvePluginTarget(pluginId);
    if (!target.pluginManagerId) {
      const result = {
        success: false,
        message: `未找到可更新的插件：${pluginId}`,
      };
      await emitStreamEvent(writeEvent, {
        type: 'result',
        result,
        timestamp: createStreamTimestamp(),
      });
      return result;
    }

    try {
      const result = this.isFeishuChannelPlugin(pluginId, target.definition)
        ? await this.updateFeishuPlugin(target.label, writeEvent)
        : await this.updateStandardPlugin(target.pluginManagerId, target.label, writeEvent);
      await emitStreamEvent(writeEvent, {
        type: 'result',
        result,
        timestamp: createStreamTimestamp(),
      });
      return result;
    } catch (error) {
      const result = this.buildErrorResult('更新失败', error);
      await emitStreamEvent(writeEvent, {
        type: 'result',
        result,
        timestamp: createStreamTimestamp(),
      });
      return result;
    }
  }

  async checkUpdate(pluginId: string): Promise<ChannelPluginUpdateResult> {
    const definition = this.findDefinitionById(pluginId);
    if (!definition) {
      return {
        hasUpdate: false,
        message: `未找到插件：${pluginId}`,
      };
    }

    const state = await this.getState();
    const pluginState = state.plugins.find((item) => item.plugin.id === definition.id);
    if (!pluginState?.status.installed) {
      return {
        hasUpdate: false,
        message: `${definition.name} 尚未安装`,
      };
    }

    const latestVersion = await this.fetchLatestVersion(definition);
    if (!latestVersion) {
      return {
        hasUpdate: false,
        currentVersion: pluginState.status.version,
        message: `未能获取 ${definition.name} 的最新版本`,
      };
    }

    const currentVersion = pluginState.status.version;
    const hasUpdate = currentVersion
      ? compareLooseVersions(latestVersion, currentVersion) > 0
      : false;

    return {
      hasUpdate,
      currentVersion,
      latestVersion,
      message: hasUpdate
        ? `${definition.name} 有新版本：${currentVersion || '未知'} -> ${latestVersion}`
        : `${definition.name} 当前已经是最新版本（${latestVersion}）`,
    };
  }

  private buildErrorResult(prefix: string, error: unknown): ChannelPluginActionResult {
    const message = error instanceof Error ? error.message : String(error || prefix);
    return {
      success: false,
      message: `${prefix}: ${message}`,
      stderr: message,
    };
  }

  private findDefinitionById(pluginId: string): ChannelPluginDefinition | undefined {
    const normalized = normalizeToken(pluginId);
    return getChannelPluginRegistry().find((item) => normalizeToken(item.id) === normalized);
  }

  private findDefinitionByPackage(packageName: string): ChannelPluginDefinition | undefined {
    const normalized = normalizeToken(packageName);
    return getChannelPluginRegistry().find((item) => (
      normalizeToken(item.packageName) === normalized
      || item.packageAliases.some((alias) => normalizeToken(alias) === normalized)
    ));
  }

  private findMatchingPlugins(
    definition: ChannelPluginDefinition,
    records: PluginRecord[],
  ) {
    return matchChannelPluginRecords(definition, records);
  }

  private async resolvePluginTarget(pluginId: string): Promise<{
    label: string;
    definition?: ChannelPluginDefinition;
    pluginManagerId?: string;
  }> {
    const definition = this.findDefinitionById(pluginId);
    if (!definition) {
      return {
        label: pluginId,
        pluginManagerId: pluginId.trim() || undefined,
      };
    }

    const pluginState = await this.pluginManager.list();
    const matched = this.findMatchingPlugins(definition, pluginState.plugins)[0]?.record;
    return {
      label: definition.name,
      definition,
      pluginManagerId: matched?.pluginId || definition.pluginIds[0],
    };
  }

  private isFeishuChannelPlugin(
    pluginId: string,
    definition?: ChannelPluginDefinition,
  ): boolean {
    if (normalizeToken(pluginId) === 'feishu') {
      return true;
    }

    if (!definition) {
      return false;
    }

    return normalizeToken(definition.packageName) === '@larksuite/openclaw-lark';
  }

  private async runLatestFeishuUpdater(): Promise<CommandResult> {
    return runShellCommandWithWindowsFallback(
      'npm',
      ['exec', '--yes', '--package', FEISHU_UPDATER_PACKAGE, 'feishu-plugin-onboard', 'update'],
      600000,
    );
  }

  private async installFeishuUpdaterStream(
    writeEvent?: ChannelPluginStreamWriter,
  ): Promise<CommandResult> {
    return runStreamingCommand(
      'npm',
      ['install', '-g', FEISHU_UPDATER_PACKAGE],
      {
        timeoutMs: 300000,
        onStdout: async (chunk) => {
          await emitStreamEvent(writeEvent, {
            type: 'stdout',
            chunk,
            timestamp: createStreamTimestamp(),
          });
        },
        onStderr: async (chunk) => {
          await emitStreamEvent(writeEvent, {
            type: 'stderr',
            chunk,
            timestamp: createStreamTimestamp(),
          });
        },
      },
    );
  }

  private async updateStandardPlugin(
    pluginManagerId: string,
    label: string,
    writeEvent?: ChannelPluginStreamWriter,
  ): Promise<ChannelPluginActionResult> {
    await emitStreamEvent(writeEvent, {
      type: 'status',
      message: `正在执行 openclaw plugins update ${pluginManagerId}`,
      timestamp: createStreamTimestamp(),
    });

    const result = await runStreamingCommand(
      'openclaw',
      ['plugins', 'update', pluginManagerId],
      {
        timeoutMs: 300000,
        onStdout: async (chunk) => {
          await emitStreamEvent(writeEvent, {
            type: 'stdout',
            chunk,
            timestamp: createStreamTimestamp(),
          });
        },
        onStderr: async (chunk) => {
          await emitStreamEvent(writeEvent, {
            type: 'stderr',
            chunk,
            timestamp: createStreamTimestamp(),
          });
        },
      },
    );

    if (!result.success) {
      throw new Error(result.error || result.stderr || '插件更新失败');
    }

    return {
      success: true,
      message: `${label} 已更新`,
      stdout: result.stdout || undefined,
      stderr: result.stderr || undefined,
    };
  }

  private async updateFeishuPlugin(
    label: string,
    writeEvent?: ChannelPluginStreamWriter,
  ): Promise<ChannelPluginActionResult> {
    const unmanagedInstallPath = await this.findUnmanagedFeishuInstallPath();
    if (unmanagedInstallPath) {
      const message = `检测到旧的 openclaw-lark 安装目录 ${unmanagedInstallPath}，但它不在 plugins.installs 管理记录里。当前更新工具无法自动卸载它，请先手动删除该目录后再更新。`;
      await emitStreamEvent(writeEvent, {
        type: 'status',
        message,
        timestamp: createStreamTimestamp(),
      });
      return {
        success: false,
        message,
        stderr: message,
      };
    }

    await emitStreamEvent(writeEvent, {
      type: 'status',
      message: `正在执行 npm install -g ${FEISHU_UPDATER_PACKAGE}`,
      timestamp: createStreamTimestamp(),
    });

    const installResult = await this.installFeishuUpdaterStream(writeEvent);
    if (!installResult.success) {
      throw new Error(installResult.error || installResult.stderr || '飞书升级工具安装失败');
    }

    await emitStreamEvent(writeEvent, {
      type: 'status',
      message: '正在执行飞书专用升级命令 feishu-plugin-onboard update',
      timestamp: createStreamTimestamp(),
    });

    const updateResult = await runStreamingCommand(
      'feishu-plugin-onboard',
      ['update'],
      {
        timeoutMs: 600000,
        onStdout: async (chunk) => {
          await emitStreamEvent(writeEvent, {
            type: 'stdout',
            chunk,
            timestamp: createStreamTimestamp(),
          });
        },
        onStderr: async (chunk) => {
          await emitStreamEvent(writeEvent, {
            type: 'stderr',
            chunk,
            timestamp: createStreamTimestamp(),
          });
        },
      },
    );
    if (!updateResult.success) {
      throw new Error(updateResult.error || updateResult.stderr || '飞书插件更新失败');
    }

    const result: ChannelPluginActionResult = {
      success: true,
      message: `${label} 已按专用升级流程更新`,
      stdout: [installResult.stdout, updateResult.stdout].filter(Boolean).join('\n').trim() || undefined,
      stderr: [installResult.stderr, updateResult.stderr].filter(Boolean).join('\n').trim() || undefined,
    };

    return this.verifyFeishuUpdateResult(result, writeEvent);
  }

  private async verifyFeishuUpdateResult(
    result: ChannelPluginActionResult,
    writeEvent?: ChannelPluginStreamWriter,
  ): Promise<ChannelPluginActionResult> {
    const definition = this.findDefinitionById('feishu');
    if (!definition) {
      return result;
    }

    const state = await this.getState();
    const plugin = state.plugins.find((item) => item.plugin.id === 'feishu');
    const currentVersion = plugin?.status.version;
    const latestVersion = await this.fetchLatestVersion(definition);

    if (latestVersion && (!currentVersion || compareLooseVersions(latestVersion, currentVersion) > 0)) {
      const message = `飞书更新命令已执行，但当前识别到的版本仍是 ${currentVersion || '未知'}，最新版本是 ${latestVersion}。请查看实时日志，确认实际被更新的是哪个飞书插件。`;
      await emitStreamEvent(writeEvent, {
        type: 'status',
        message,
        timestamp: createStreamTimestamp(),
      });
      return {
        success: false,
        message,
        stdout: result.stdout,
        stderr: [result.stderr, message].filter(Boolean).join('\n') || undefined,
      };
    }

    if (plugin?.status.state === 'error') {
      const message = '飞书更新命令已执行，但插件当前仍处于 error 状态，请结合实时日志继续排查。';
      await emitStreamEvent(writeEvent, {
        type: 'status',
        message,
        timestamp: createStreamTimestamp(),
      });
      return {
        success: false,
        message,
        stdout: result.stdout,
        stderr: [result.stderr, message].filter(Boolean).join('\n') || undefined,
      };
    }

    return result;
  }

  private async findUnmanagedFeishuInstallPath(): Promise<string | undefined> {
    const records = await this.getMatchingPluginRecords('feishu');
    const unmanaged = records.find((record) => (
      record.installed
      && normalizeToken(record.pluginId) === 'openclaw-lark'
      && !record.installSpec
    ));

    return unmanaged?.installPath || unmanaged?.source;
  }

  private async fetchLatestVersion(definition: ChannelPluginDefinition): Promise<string | undefined> {
    const specs = [definition.packageName, ...definition.packageAliases].filter(Boolean);

    for (const spec of specs) {
      const result = await runShellCommandWithWindowsFallback(
        'npm',
        ['view', spec, 'version', '--json'],
        30000,
      );
      if (!result.success) {
        continue;
      }

      const latestVersion = parseVersionOutput(result.stdout);
      if (latestVersion) {
        return latestVersion;
      }
    }

    return undefined;
  }
}
