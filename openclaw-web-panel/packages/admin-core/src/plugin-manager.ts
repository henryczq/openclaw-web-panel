import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { createRequire } from 'node:module';
import type {
  PluginActionResult,
  PluginRecord,
  PluginState,
  PluginStats,
} from '@openclaw-web-panel/admin-contract';
import type { ConfigStore } from './config-store.js';
import { extractJsonPayload, runCommand } from './command-runner.js';
import { isPlainObject } from './shared.js';

const require = createRequire(import.meta.url);

type PluginInstallInfoLike = {
  source?: string;
  spec?: string;
  installPath?: string;
  version?: string;
  resolvedName?: string;
  installedAt?: string;
};

type PluginConfigShape = {
  entries?: Record<string, unknown>;
  installs?: Record<string, PluginInstallInfoLike>;
};

type CliPluginListPayload = {
  plugins?: unknown[];
  diagnostics?: unknown[];
};

type CliPluginLike = {
  id?: string;
  name?: string;
  version?: string;
  description?: string;
  enabled?: boolean;
  status?: string;
  source?: string;
  origin?: string;
  error?: string;
};

type FallbackPluginSeed = {
  pluginId: string;
  name: string;
  version?: string;
  description?: string;
  installed: boolean;
  installPath?: string;
};

function getOpenClawDir(): string {
  if (process.env.OPENCLAW_STATE_DIR?.trim()) {
    return path.resolve(process.env.OPENCLAW_STATE_DIR.trim());
  }

  if (process.env.OPENCLAW_HOME?.trim()) {
    return path.resolve(path.join(process.env.OPENCLAW_HOME.trim(), '.openclaw'));
  }

  return path.join(os.homedir(), '.openclaw');
}

function getPluginsInstallDir(): string {
  return path.join(getOpenClawDir(), 'extensions');
}

function normalizeToken(value: string | undefined): string {
  return String(value || '').trim().toLowerCase();
}

function resolveGlobalOpenClawPackageDir(): string | undefined {
  const candidates = new Set<string>();

  try {
    const resolved = require.resolve('openclaw/package.json');
    candidates.add(path.dirname(resolved));
  } catch {
    // Ignore and fall back to common global install locations below.
  }

  if (process.env.APPDATA) {
    candidates.add(path.join(process.env.APPDATA, 'npm', 'node_modules', 'openclaw'));
  }
  candidates.add(path.join(os.homedir(), 'AppData', 'Roaming', 'npm', 'node_modules', 'openclaw'));
  candidates.add('/usr/local/lib/node_modules/openclaw');
  candidates.add('/opt/homebrew/lib/node_modules/openclaw');

  for (const candidate of candidates) {
    if (candidate && fs.existsSync(path.join(candidate, 'package.json'))) {
      return candidate;
    }
  }

  return undefined;
}

function readPluginsConfig(config: Record<string, unknown>): PluginConfigShape {
  const raw = config.plugins;
  if (!isPlainObject(raw)) {
    return {};
  }

  return {
    entries: isPlainObject(raw.entries) ? raw.entries as Record<string, unknown> : {},
    installs: isPlainObject(raw.installs) ? raw.installs as Record<string, PluginInstallInfoLike> : {},
  };
}

function deleteEmptyObjectKey(container: Record<string, unknown>, key: string): void {
  const value = container[key];
  if (!isPlainObject(value) || Object.keys(value).length > 0) {
    return;
  }

  delete container[key];
}

function extractCustomPluginsDirs(pluginsConfig: PluginConfigShape): string[] {
  const installs = pluginsConfig.installs || {};
  const dirs = new Set<string>();

  for (const install of Object.values(installs)) {
    if (install?.source) {
      // 提取目录路径（如果是文件，则取所在目录）
      const sourcePath = install.source;
      const dir = path.dirname(sourcePath);
      if (dir && dir !== '.' && dir !== '/') {
        dirs.add(dir);
      }
    }
  }

  return Array.from(dirs).sort();
}

function buildStats(plugins: PluginRecord[]): PluginStats {
  return {
    total: plugins.length,
    loaded: plugins.filter((plugin) => plugin.status === 'loaded').length,
    disabled: plugins.filter((plugin) => plugin.status === 'disabled').length,
    error: plugins.filter((plugin) => plugin.status === 'error').length,
    configuredOnly: plugins.filter((plugin) => plugin.status === 'configured').length,
    uninstalled: plugins.filter((plugin) => plugin.status === 'uninstalled').length,
  };
}

function shouldUseFallbackForUninstall(result: Awaited<ReturnType<typeof runCommand>>): boolean {
  if (result.success) {
    return false;
  }

  if (result.code !== null) {
    return false;
  }

  const detail = `${result.error || ''}\n${result.stderr || ''}`.toLowerCase();
  return detail.includes('enoent') || detail.includes('not found');
}

function formatCommandFailure(result: Awaited<ReturnType<typeof runCommand>>, fallbackMessage: string): string {
  return result.error || result.stderr || result.stdout || fallbackMessage;
}

function formatPluginDiagnosticEntry(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((item) => formatPluginDiagnosticEntry(item));
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? [trimmed] : [];
  }

  if (value == null) {
    return [];
  }

  if (isPlainObject(value)) {
    const record = value as Record<string, unknown>;
    const level = typeof record.level === 'string' ? record.level.trim() : '';
    const message = typeof record.message === 'string'
      ? record.message.trim()
      : typeof record.summary === 'string'
        ? record.summary.trim()
        : typeof record.detail === 'string'
          ? record.detail.trim()
          : '';
    const extras = [
      typeof record.code === 'string' ? `code: ${record.code.trim()}` : '',
      typeof record.pluginId === 'string' ? `plugin: ${record.pluginId.trim()}` : '',
      typeof record.source === 'string' ? `source: ${record.source.trim()}` : '',
      typeof record.hint === 'string' ? `hint: ${record.hint.trim()}` : '',
    ].filter(Boolean);

    if (message) {
      const prefix = level ? `[${level}] ` : '';
      return [`${prefix}${message}${extras.length > 0 ? ` | ${extras.join(' | ')}` : ''}`];
    }

    try {
      return [JSON.stringify(record, null, 2)];
    } catch {
      return [String(value)];
    }
  }

  return [String(value)];
}

export class PluginManager {
  constructor(private readonly configStore: ConfigStore) {}

  async list(): Promise<PluginState> {
    const config = this.configStore.readParsed<Record<string, unknown>>();
    const configPath = this.configStore.getConfigPath();
    const pluginsDir = getPluginsInstallDir();
    const pluginsConfig = readPluginsConfig(config);
    const customPluginsDirs = extractCustomPluginsDirs(pluginsConfig);
    const cliResult = await runCommand('openclaw', ['plugins', 'list', '--json'], { timeoutMs: 30000 });

    if (cliResult.success) {
      const payload = extractJsonPayload<CliPluginListPayload>(cliResult.stdout);
      if (payload && Array.isArray(payload.plugins)) {
        const plugins = payload.plugins
          .filter(isPlainObject)
          .map((item) => this.mapCliPlugin(item as CliPluginLike, pluginsConfig.installs || {}))
          .sort((left, right) => left.pluginId.localeCompare(right.pluginId));

        return {
          configPath,
          pluginsDir,
          customPluginsDirs,
          sourceMode: 'cli',
          warnings: Array.isArray(payload.diagnostics)
            ? payload.diagnostics.flatMap((item) => formatPluginDiagnosticEntry(item))
            : [],
          plugins,
          stats: buildStats(plugins),
        };
      }
    }

    const plugins = this.listFallbackPlugins(pluginsDir, pluginsConfig).sort((left, right) =>
      left.pluginId.localeCompare(right.pluginId),
    );

    return {
      configPath,
      pluginsDir,
      customPluginsDirs,
      sourceMode: 'fallback',
      warnings: cliResult.error ? [cliResult.error] : [],
      plugins,
      stats: buildStats(plugins),
    };
  }

  async install(pluginName: string): Promise<PluginActionResult> {
    const spec = pluginName.trim();
    if (!spec) {
      throw new Error('Plugin spec is required');
    }

    const result = await runCommand('openclaw', ['plugins', 'install', spec], { timeoutMs: 300000 });
    if (!result.success) {
      throw new Error(result.error || 'Plugin install failed');
    }

    await this.ensurePluginSdkRuntimeDeps(spec);

    return {
      state: await this.list(),
      message: `Plugin installed: ${spec}`,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  async enable(pluginId: string): Promise<PluginActionResult> {
    const normalizedId = pluginId.trim();
    if (!normalizedId) {
      throw new Error('pluginId is required');
    }

    const cliResult = await runCommand('openclaw', ['plugins', 'enable', normalizedId], { timeoutMs: 30000 });
    if (!cliResult.success) {
      this.fallbackSetEnabled(normalizedId, true);
    }

    return {
      state: await this.list(),
      message: `Plugin enabled: ${normalizedId}`,
      stdout: cliResult.stdout,
      stderr: cliResult.stderr,
    };
  }

  async disable(pluginId: string): Promise<PluginActionResult> {
    const normalizedId = pluginId.trim();
    if (!normalizedId) {
      throw new Error('pluginId is required');
    }

    const cliResult = await runCommand('openclaw', ['plugins', 'disable', normalizedId], { timeoutMs: 30000 });
    if (!cliResult.success) {
      this.fallbackSetEnabled(normalizedId, false);
    }

    return {
      state: await this.list(),
      message: `Plugin disabled: ${normalizedId}`,
      stdout: cliResult.stdout,
      stderr: cliResult.stderr,
    };
  }

  async update(pluginId: string): Promise<PluginActionResult> {
    const normalizedId = pluginId.trim();
    if (!normalizedId) {
      throw new Error('pluginId is required');
    }

    const result = await runCommand('openclaw', ['plugins', 'update', normalizedId], { timeoutMs: 300000 });
    if (!result.success) {
      throw new Error(result.error || 'Plugin update failed');
    }

    await this.ensurePluginSdkRuntimeDeps(normalizedId);

    return {
      state: await this.list(),
      message: `Plugin updated: ${normalizedId}`,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  async uninstall(pluginId: string, keepFiles = false): Promise<PluginActionResult> {
    const normalizedId = pluginId.trim();
    if (!normalizedId) {
      throw new Error('pluginId is required');
    }

    const existing = await this.getPluginRecord(normalizedId);
    if (existing?.origin === 'bundled') {
      throw new Error(`Plugin "${normalizedId}" is bundled with OpenClaw and cannot be uninstalled. Disable it instead.`);
    }

    const args = ['plugins', 'uninstall', normalizedId, '--force'];
    if (keepFiles) {
      args.push('--keep-files');
    }

    const cliResult = await runCommand('openclaw', args, { timeoutMs: 30000 });
    if (shouldUseFallbackForUninstall(cliResult)) {
      this.fallbackUninstall(normalizedId, keepFiles);
    } else if (!cliResult.success) {
      throw new Error(formatCommandFailure(cliResult, `Plugin uninstall failed: ${normalizedId}`));
    }

    return {
      state: await this.list(),
      message: keepFiles
        ? `Plugin config removed: ${normalizedId}`
        : `Plugin uninstalled: ${normalizedId}`,
      stdout: cliResult.stdout,
      stderr: cliResult.stderr,
    };
  }

  async forceCleanup(pluginId: string): Promise<PluginActionResult> {
    const normalizedId = pluginId.trim();
    if (!normalizedId) {
      throw new Error('pluginId is required');
    }

    const existing = await this.getPluginRecord(normalizedId);
    if (existing?.origin === 'bundled') {
      throw new Error(`Plugin "${normalizedId}" is bundled with OpenClaw and cannot be force cleaned.`);
    }

    const targetDir = existing?.installPath || path.join(getPluginsInstallDir(), normalizedId);
    const jsCandidates = [
      `${targetDir}.js`,
      `${targetDir}.mjs`,
      `${targetDir}.cjs`,
    ];

    this.fallbackUninstall(normalizedId, true);

    if (fs.existsSync(targetDir)) {
      fs.rmSync(targetDir, { recursive: true, force: true });
    }

    for (const candidate of jsCandidates) {
      if (fs.existsSync(candidate)) {
        fs.rmSync(candidate, { force: true });
      }
    }

    return {
      state: await this.list(),
      message: `Plugin force cleaned: ${normalizedId}`,
      stdout: `Removed local plugin files from ${targetDir}`,
    };
  }

  cleanupChannelConfigKeys(channelKeys: readonly string[]): { removedKeys: string[] } {
    const normalizedKeys = Array.from(new Set(
      channelKeys
        .map((item) => String(item || '').trim())
        .filter(Boolean),
    ));
    if (normalizedKeys.length === 0) {
      return { removedKeys: [] };
    }

    const config = this.configStore.readParsed<Record<string, unknown>>();
    if (!isPlainObject(config.channels)) {
      return { removedKeys: [] };
    }

    const channels = { ...(config.channels as Record<string, unknown>) };
    const removedKeys: string[] = [];

    for (const channelKey of normalizedKeys) {
      if (!Object.prototype.hasOwnProperty.call(channels, channelKey)) {
        continue;
      }

      delete channels[channelKey];
      removedKeys.push(channelKey);
    }

    if (removedKeys.length === 0) {
      return { removedKeys: [] };
    }

    config.channels = channels;
    deleteEmptyObjectKey(config, 'channels');
    this.configStore.createBackup();
    this.configStore.saveParsed(config);
    return { removedKeys };
  }

  private async ensurePluginSdkRuntimeDeps(target: string): Promise<void> {
    const openclawPackageDir = resolveGlobalOpenClawPackageDir();
    if (!openclawPackageDir) {
      return;
    }

    const state = await this.list();
    const normalizedTarget = normalizeToken(target);
    const candidates = state.plugins.filter((plugin) => {
      if (plugin.origin !== 'global' || !plugin.installPath) {
        return false;
      }

      return normalizeToken(plugin.pluginId) === normalizedTarget
        || normalizeToken(plugin.installSpec) === normalizedTarget
        || normalizeToken(plugin.name) === normalizedTarget;
    });

    for (const plugin of candidates) {
      if (plugin.installPath) {
        this.ensurePluginSdkLink(plugin.installPath, openclawPackageDir);
      }
    }
  }

  private ensurePluginSdkLink(pluginInstallPath: string, openclawPackageDir: string): void {
    const packageJsonPath = path.join(pluginInstallPath, 'package.json');
    if (!fs.existsSync(packageJsonPath)) {
      return;
    }

    const rawPackageJson = fs.readFileSync(packageJsonPath, 'utf8');
    if (!rawPackageJson.includes('openclaw/plugin-sdk')) {
      return;
    }

    const pluginNodeModulesDir = path.join(pluginInstallPath, 'node_modules');
    const linkRoot = path.join(pluginNodeModulesDir, 'openclaw');
    const targetPackageJson = path.join(linkRoot, 'package.json');

    if (fs.existsSync(targetPackageJson)) {
      return;
    }

    fs.mkdirSync(pluginNodeModulesDir, { recursive: true });

    try {
      fs.rmSync(linkRoot, { recursive: true, force: true });
      fs.symlinkSync(openclawPackageDir, linkRoot, 'junction');
      return;
    } catch {
      // Fall back to a tiny proxy package when symlinks are unavailable.
    }

    fs.mkdirSync(linkRoot, { recursive: true });
    const relativeOpenClawDir = path.relative(linkRoot, openclawPackageDir).replace(/\\/g, '/');
    const pluginSdkDir = path.join(linkRoot, 'plugin-sdk');
    fs.mkdirSync(pluginSdkDir, { recursive: true });
    fs.writeFileSync(path.join(linkRoot, 'index.js'), `export * from '${relativeOpenClawDir}/dist/index.js';\n`);
    fs.writeFileSync(
      path.join(pluginSdkDir, 'index.js'),
      `export * from '${relativeOpenClawDir}/dist/plugin-sdk/index.js';\n`,
    );
    fs.writeFileSync(path.join(linkRoot, 'package.json'), JSON.stringify({
      name: 'openclaw',
      private: true,
      type: 'module',
      exports: {
        '.': './index.js',
        './plugin-sdk': './plugin-sdk/index.js',
      },
    }, null, 2));
  }

  private async getPluginRecord(pluginId: string): Promise<PluginRecord | undefined> {
    const state = await this.list();
    return state.plugins.find((plugin) => plugin.pluginId === pluginId);
  }

  private mapCliPlugin(
    plugin: CliPluginLike,
    installs: Record<string, PluginInstallInfoLike>,
  ): PluginRecord {
    const pluginId = String(plugin.id || '').trim();
    const install = installs[pluginId];

    return {
      pluginId,
      name: String(plugin.name || plugin.id || '').trim() || pluginId,
      version: typeof plugin.version === 'string' ? plugin.version : install?.version,
      description: typeof plugin.description === 'string' ? plugin.description : undefined,
      status:
        plugin.status === 'loaded' || plugin.status === 'disabled' || plugin.status === 'error'
          ? plugin.status
          : plugin.enabled
            ? 'loaded'
            : 'disabled',
      enabled: Boolean(plugin.enabled),
      installed: true,
      source: typeof plugin.source === 'string' ? plugin.source : install?.source,
      origin: typeof plugin.origin === 'string' ? plugin.origin : undefined,
      installSpec: install?.spec,
      installSource: install?.source,
      installPath: install?.installPath,
      error: typeof plugin.error === 'string' ? plugin.error : undefined,
    };
  }

  private listFallbackPlugins(
    pluginsDir: string,
    pluginsConfig: PluginConfigShape,
  ): PluginRecord[] {
    const installedSeeds = this.scanInstalledPlugins(pluginsDir);
    const seedMap = new Map<string, FallbackPluginSeed>();

    for (const seed of installedSeeds) {
      seedMap.set(seed.pluginId, seed);
    }

    for (const [pluginId, install] of Object.entries(pluginsConfig.installs || {})) {
      if (!seedMap.has(pluginId)) {
        seedMap.set(pluginId, {
          pluginId,
          name: install.resolvedName || pluginId,
          version: install.version,
          installed: false,
          installPath: install.installPath,
        });
      }
    }

    for (const pluginId of Object.keys(pluginsConfig.entries || {})) {
      if (!seedMap.has(pluginId)) {
        seedMap.set(pluginId, {
          pluginId,
          name: pluginId,
          installed: false,
        });
      }
    }

    return Array.from(seedMap.values()).map((seed) => {
      const entry = pluginsConfig.entries?.[seed.pluginId];
      const entryEnabled = isPlainObject(entry) && entry.enabled === true;
      const hasEntry = isPlainObject(entry);
      const install = pluginsConfig.installs?.[seed.pluginId];

      let status: PluginRecord['status'] = 'uninstalled';
      if (seed.installed && entryEnabled) {
        status = 'loaded';
      } else if (seed.installed && hasEntry) {
        status = 'disabled';
      } else if (hasEntry) {
        status = 'configured';
      }

      return {
        pluginId: seed.pluginId,
        name: seed.name,
        version: seed.version || install?.version,
        description: seed.description,
        status,
        enabled: entryEnabled,
        installed: seed.installed,
        source: install?.source,
        origin: seed.installed ? 'filesystem' : 'config',
        installSpec: install?.spec,
        installSource: install?.source,
        installPath: seed.installPath || install?.installPath,
      };
    });
  }

  private scanInstalledPlugins(pluginsDir: string): FallbackPluginSeed[] {
    if (!fs.existsSync(pluginsDir)) {
      return [];
    }

    const entries = fs.readdirSync(pluginsDir, { withFileTypes: true });
    const seeds: FallbackPluginSeed[] = [];

    for (const entry of entries) {
      if (entry.name.startsWith('.')) {
        continue;
      }

      const fullPath = path.join(pluginsDir, entry.name);
      if (entry.isDirectory()) {
        const packageJsonPath = path.join(fullPath, 'package.json');
        let name = entry.name;
        let version = '';
        let description = '';

        if (fs.existsSync(packageJsonPath)) {
          try {
            const parsed = JSON.parse(fs.readFileSync(packageJsonPath, 'utf-8')) as Record<string, unknown>;
            name = typeof parsed.name === 'string' ? parsed.name : name;
            version = typeof parsed.version === 'string' ? parsed.version : version;
            description = typeof parsed.description === 'string' ? parsed.description : description;
          } catch {
            // Ignore malformed package.json files in the fallback scanner.
          }
        }

        seeds.push({
          pluginId: entry.name,
          name,
          version,
          description,
          installed: true,
          installPath: fullPath,
        });
        continue;
      }

      if (entry.isFile() && /\.(?:cjs|mjs|js)$/i.test(entry.name)) {
        const pluginId = entry.name.replace(/\.[^.]+$/, '');
        seeds.push({
          pluginId,
          name: pluginId,
          installed: true,
          installPath: fullPath,
        });
      }
    }

    return seeds;
  }

  private fallbackSetEnabled(pluginId: string, enabled: boolean): void {
    const config = this.configStore.readParsed<Record<string, unknown>>();
    const plugins = readPluginsConfig(config);
    if (!config.plugins || !isPlainObject(config.plugins)) {
      config.plugins = {};
    }

    const root = config.plugins as Record<string, unknown>;
    if (!plugins.entries) {
      plugins.entries = {};
    }

    const currentEntry = isPlainObject(plugins.entries[pluginId])
      ? { ...(plugins.entries[pluginId] as Record<string, unknown>) }
      : {};
    currentEntry.enabled = enabled;
    plugins.entries[pluginId] = currentEntry;
    root.entries = plugins.entries;

    this.configStore.createBackup();
    this.configStore.saveParsed(config);
  }

  private fallbackUninstall(pluginId: string, keepFiles: boolean): void {
    const config = this.configStore.readParsed<Record<string, unknown>>();
    const plugins = readPluginsConfig(config);
    if (isPlainObject(config.plugins)) {
      const root = config.plugins as Record<string, unknown>;
      if (plugins.entries?.[pluginId]) {
        delete plugins.entries[pluginId];
      }
      if (plugins.installs?.[pluginId]) {
        delete plugins.installs[pluginId];
      }
      if (Array.isArray(root.allow)) {
        root.allow = root.allow.filter((item) => item !== pluginId);
      }
      if (Array.isArray(root.deny)) {
        root.deny = root.deny.filter((item) => item !== pluginId);
      }
      root.entries = plugins.entries || {};
      root.installs = plugins.installs || {};
    }

    this.configStore.createBackup();
    this.configStore.saveParsed(config);

    if (!keepFiles) {
      const targetDir = path.join(getPluginsInstallDir(), pluginId);
      const jsCandidates = [
        `${targetDir}.js`,
        `${targetDir}.mjs`,
        `${targetDir}.cjs`,
      ];

      if (fs.existsSync(targetDir)) {
        fs.rmSync(targetDir, { recursive: true, force: true });
      }

      for (const candidate of jsCandidates) {
        if (fs.existsSync(candidate)) {
          fs.rmSync(candidate, { force: true });
        }
      }
    }
  }
}
