import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawn, spawnSync } from 'node:child_process';

function windowsList2Cmdline(parts) {
  return parts.map((part) => {
    const value = String(part ?? '');
    if (value.length === 0) {
      return '""';
    }

    const needsQuotes = /[\s\t"]/u.test(value);
    if (!needsQuotes) {
      return value;
    }

    let result = '"';
    let backslashes = 0;

    for (const char of value) {
      if (char === '\\') {
        backslashes += 1;
        continue;
      }

      if (char === '"') {
        result += '\\'.repeat(backslashes * 2 + 1);
        result += '"';
        backslashes = 0;
        continue;
      }

      if (backslashes > 0) {
        result += '\\'.repeat(backslashes);
        backslashes = 0;
      }

      result += char;
    }

    if (backslashes > 0) {
      result += '\\'.repeat(backslashes * 2);
    }

    result += '"';
    return result;
  }).join(' ');
}

export function normalizeText(value) {
  const text = String(value ?? '').replace(/\r\n/g, '\n').trim();
  return Array.from(text)
    .filter((char) => char === '\n' || char === '\t' || char.codePointAt(0) >= 32)
    .join('');
}

function resolveCommand(command) {
  if (process.platform !== 'win32') {
    return command;
  }

  if (command === 'openclaw' || command === 'npm' || command === 'npx') {
    return `${command}.cmd`;
  }

  return command;
}

function shouldRunViaWindowsCmd(command) {
  return process.platform === 'win32' && /\.(cmd|bat)$/iu.test(command);
}

function normalizeOutput(value) {
  return String(value || '')
    .replace(/\r\n/g, '\n')
    .replace(/\u001b\[[0-9;?]*[ -/]*[@-~]/g, '')
    .replace(/[\u0000-\u0008\u000B-\u001F\u007F]/g, '')
    .trim();
}

function getWindowsCommandVariants(command) {
  const trimmed = stripWrappingQuotes(command.trim());
  if (!trimmed) {
    return [];
  }

  const ext = path.extname(trimmed).toLowerCase();
  if (ext) {
    return [trimmed];
  }

  const baseVariants = [`${trimmed}.cmd`, `${trimmed}.exe`, `${trimmed}.bat`, trimmed];
  return Array.from(new Set(baseVariants));
}

function tryResolveExistingCommand(candidates) {
  for (const candidate of candidates) {
    const normalized = stripWrappingQuotes(candidate);
    if (normalized && fs.existsSync(normalized)) {
      return normalized;
    }
  }

  return undefined;
}

function stripWrappingQuotes(value) {
  const text = String(value ?? '').trim();
  if (text.length >= 2 && text.startsWith('"') && text.endsWith('"')) {
    return text.slice(1, -1);
  }

  return text;
}

function resolveWindowsCommand(command) {
  const trimmed = stripWrappingQuotes(command);
  if (!trimmed) {
    return command;
  }

  const variants = getWindowsCommandVariants(trimmed);
  if (path.isAbsolute(trimmed) || trimmed.includes('\\') || trimmed.includes('/')) {
    return tryResolveExistingCommand(variants) || trimmed;
  }

  const pathEntries = String(process.env.PATH || '')
    .split(path.delimiter)
    .map((entry) => stripWrappingQuotes(entry))
    .filter(Boolean);
  const pathCandidates = pathEntries.flatMap((entry) =>
    variants.map((variant) => path.join(entry, variant)),
  );

  const appData = process.env.APPDATA || '';
  const localAppData = process.env.LOCALAPPDATA || '';
  const roamingNpm = appData ? path.join(appData, 'npm') : '';
  const homeRoamingNpm = path.join(os.homedir(), 'AppData', 'Roaming', 'npm');
  const nodejsDir = localAppData ? path.join(localAppData, 'Programs', 'nodejs') : '';
  const standardDirs = [roamingNpm, homeRoamingNpm, nodejsDir]
    .filter(Boolean)
    .flatMap((entry) => variants.map((variant) => path.join(entry, variant)));

  return tryResolveExistingCommand([...pathCandidates, ...standardDirs])
    || (['npm', 'npx', 'openclaw'].includes(trimmed) ? `${trimmed}.cmd` : trimmed);
}

function resolveAsyncCommand(command) {
  if (process.platform !== 'win32') {
    return command;
  }

  return resolveWindowsCommand(command);
}

function tryResolveOpenclawNodeEntrypoint(command) {
  if (process.platform !== 'win32') {
    return null;
  }

  const normalized = command.trim().toLowerCase();
  if (!normalized.endsWith('openclaw.cmd')) {
    return null;
  }

  const shimDir = path.dirname(command);
  const packagedNode = path.join(shimDir, 'node.exe');
  const openclawModule = path.join(shimDir, 'node_modules', 'openclaw', 'openclaw.mjs');
  if (!fs.existsSync(openclawModule)) {
    return null;
  }

  return {
    command: fs.existsSync(packagedNode) ? packagedNode : 'node',
    args: [openclawModule],
  };
}

function quoteWindowsCmdArg(value) {
  if (!value) {
    return '""';
  }

  if (!(/[\s"&<>|^()]/.test(value))) {
    return value;
  }

  return `"${value.replace(/"/g, '""')}"`;
}

export function runCommand(command, args = [], options = {}) {
  const resolvedCommand = resolveCommand(command);

  try {
    const result = shouldRunViaWindowsCmd(resolvedCommand)
      ? spawnSync(
          'cmd.exe',
          ['/d', '/s', '/c', windowsList2Cmdline([resolvedCommand, ...args])],
          {
            cwd: options.cwd || process.cwd(),
            env: {
              ...process.env,
              ...(options.env || {}),
            },
            encoding: 'utf8',
            windowsHide: true,
            maxBuffer: options.maxBuffer || 10 * 1024 * 1024,
            timeout: options.timeoutMs,
          },
        )
      : spawnSync(
          resolvedCommand,
          args,
          {
            cwd: options.cwd || process.cwd(),
            env: {
              ...process.env,
              ...(options.env || {}),
            },
            encoding: 'utf8',
            windowsHide: true,
            maxBuffer: options.maxBuffer || 10 * 1024 * 1024,
            timeout: options.timeoutMs,
          },
        );

    if (result.error) {
      return {
        success: false,
        code: typeof result.status === 'number' ? result.status : null,
        stdout: '',
        stderr: '',
        error: normalizeText(result.error.message),
      };
    }

    const stdout = normalizeText(result.stdout);
    const stderr = normalizeText(result.stderr);
    const code = typeof result.status === 'number' ? result.status : null;
    const error = code === 0
      ? undefined
      : normalizeText(stderr || stdout || `${command} exited with code ${String(code)}`);

    return {
      success: code === 0,
      code,
      stdout,
      stderr,
      error,
    };
  } catch (error) {
    return {
      success: false,
      code: null,
      stdout: '',
      stderr: '',
      error: normalizeText(error instanceof Error ? error.message : String(error)),
    };
  }
}

export function extractJsonPayload(text) {
  const normalized = normalizeText(text);
  if (!normalized) {
    return null;
  }

  try {
    return JSON.parse(normalized);
  } catch {
    const objectStart = normalized.indexOf('{');
    const objectEnd = normalized.lastIndexOf('}');
    if (objectStart >= 0 && objectEnd > objectStart) {
      try {
        return JSON.parse(normalized.slice(objectStart, objectEnd + 1));
      } catch {
        // ignore and continue
      }
    }

    const arrayStart = normalized.indexOf('[');
    const arrayEnd = normalized.lastIndexOf(']');
    if (arrayStart >= 0 && arrayEnd > arrayStart) {
      try {
        return JSON.parse(normalized.slice(arrayStart, arrayEnd + 1));
      } catch {
        return null;
      }
    }
  }

  return null;
}

export function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function buildConfigPath(entry, fieldPath, options = {}, primaryChannelKey) {
  let base = `channels.${primaryChannelKey(entry)}`;

  if (options.account) {
    base += `.accounts.${options.account}`;
  }
  if (options.group) {
    base += `.groups.${options.group}`;
  }
  if (fieldPath) {
    base += `.${fieldPath}`;
  }

  return base;
}

export function expandHomePath(inputPath) {
  const homeDir = os.homedir();
  if (inputPath === '~') {
    return homeDir;
  }

  if (inputPath.startsWith('~/') || inputPath.startsWith('~\\')) {
    return path.join(homeDir, inputPath.slice(2));
  }

  return inputPath;
}

export function getDefaultConfigPath() {
  return path.join(os.homedir(), '.openclaw', 'openclaw.json');
}

export function resolveCurrentConfigPath() {
  const envPath = typeof process.env.OPENCLAW_CONFIG_PATH === 'string'
    ? process.env.OPENCLAW_CONFIG_PATH.trim()
    : '';

  if (envPath) {
    return path.resolve(expandHomePath(envPath));
  }

  return getDefaultConfigPath();
}

export function getEnvironmentStatePath() {
  const homeDir = os.homedir();
  return path.join(homeDir, '.openclaw-installer', 'config-environments.json');
}

function parseVersion(stdout) {
  return String(stdout || '').replace(/^v/i, '').trim();
}

function buildVersionStatus(installed, version, minimumMajor, missingDetail) {
  if (!installed) {
    return {
      installed: false,
      needUpdate: true,
      detail: missingDetail,
    };
  }

  const major = Number.parseInt(String(version || '').split('.')[0] || '0', 10);
  return {
    installed: true,
    version: version || undefined,
    needUpdate: Number.isFinite(major) ? major < minimumMajor : false,
  };
}

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNumber(value) {
  return typeof value === 'number' && Number.isFinite(value);
}

function normalizeStatusText(value) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function runCommandAsync(command, args = [], options = {}) {
  return new Promise((resolve) => {
    const resolvedCommand = stripWrappingQuotes(resolveAsyncCommand(command));
    const openclawNodeEntrypoint = tryResolveOpenclawNodeEntrypoint(resolvedCommand);
    const useWindowsCmd = shouldRunViaWindowsCmd(resolvedCommand) && !openclawNodeEntrypoint;
    const spawnCommand = openclawNodeEntrypoint
      ? openclawNodeEntrypoint.command
      : (useWindowsCmd ? (process.env.COMSPEC || 'cmd.exe') : resolvedCommand);
    const spawnArgs = openclawNodeEntrypoint
      ? [...openclawNodeEntrypoint.args, ...args]
      : (useWindowsCmd
          ? ['/d', '/s', '/c', [quoteWindowsCmdArg(resolvedCommand), ...args.map(quoteWindowsCmdArg)].join(' ')]
          : args);

    const child = spawn(spawnCommand, spawnArgs, {
      cwd: options.cwd,
      env: {
        ...process.env,
        ...(options.env || {}),
      },
      stdio: ['ignore', 'pipe', 'pipe'],
      windowsHide: true,
    });

    let stdout = '';
    let stderr = '';
    let finished = false;

    const finish = (result) => {
      if (finished) {
        return;
      }
      finished = true;
      resolve({
        ...result,
        stdout: normalizeOutput(result.stdout),
        stderr: normalizeOutput(result.stderr),
        error: result.error ? normalizeOutput(result.error) : undefined,
      });
    };

    const timer = options.timeoutMs && options.timeoutMs > 0
      ? setTimeout(() => {
          child.kill();
          finish({
            success: false,
            code: null,
            stdout,
            stderr,
            error: `Command timed out after ${options.timeoutMs}ms`,
          });
        }, options.timeoutMs)
      : null;

    child.stdout?.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr?.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('error', (error) => {
      if (timer) {
        clearTimeout(timer);
      }
      finish({
        success: false,
        code: null,
        stdout,
        stderr,
        error: error.message,
      });
    });

    child.on('close', (code) => {
      if (timer) {
        clearTimeout(timer);
      }
      finish({
        success: code === 0,
        code,
        stdout,
        stderr,
        error: code === 0 ? undefined : stderr || stdout || `${command} exited with code ${code}`,
      });
    });
  });
}

export function parseGatewayStatusResult(result) {
  const combinedOutput = [result.stdout, result.stderr].filter(Boolean).join('\n').trim();
  const payload = combinedOutput ? extractJsonPayload(combinedOutput) : null;

  if (!payload || !isObject(payload)) {
    if (!result.success) {
      return {
        installed: false,
        running: false,
        detail: result.error || combinedOutput || 'Gateway status unavailable',
      };
    }

    return {
      installed: true,
      running: false,
      detail: combinedOutput || 'Gateway status returned non-JSON output',
    };
  }

  const service = isObject(payload.service) ? payload.service : {};
  const gateway = isObject(payload.gateway) ? payload.gateway : {};
  const config = isObject(payload.config) ? payload.config : {};
  const daemonConfig = isObject(config.daemon) ? config.daemon : {};
  const portStatus = isObject(payload.port) ? payload.port : {};
  const rpc = isObject(payload.rpc) ? payload.rpc : {};
  const runtime = isObject(service.runtime) ? service.runtime : {};
  const portState = normalizeStatusText(portStatus.status);

  const installed = (
    service.loaded === true ||
    isNonEmptyString(service.label) ||
    isNonEmptyString(service.loadedText) ||
    isNonEmptyString(service.notLoadedText) ||
    isFiniteNumber(gateway.daemonPort) ||
    isFiniteNumber(gateway.port) ||
    isFiniteNumber(portStatus.port) ||
    isNonEmptyString(rpc.url)
  );

  const running = (
    rpc.ok === true ||
    portState === 'busy'
  );

  const detail = (
    (isNonEmptyString(rpc.error) && rpc.error) ||
    (service.loaded === false && isNonEmptyString(service.notLoadedText) && service.notLoadedText) ||
    (!running && service.loaded === true && isNonEmptyString(service.loadedText) && service.loadedText) ||
    (!installed && result.error) ||
    undefined
  );

  return {
    installed,
    running,
    detail,
    configPath: (
      (isNonEmptyString(gateway.configPath) && gateway.configPath) ||
      (isNonEmptyString(daemonConfig.path) && daemonConfig.path) ||
      undefined
    ),
    runtimeVersion: (
      (isNonEmptyString(gateway.runtimeVersion) && gateway.runtimeVersion) ||
      (isNonEmptyString(runtime.version) && runtime.version) ||
      undefined
    ),
    port: (
      (isFiniteNumber(gateway.daemonPort) && gateway.daemonPort) ||
      (isFiniteNumber(gateway.port) && gateway.port) ||
      (isFiniteNumber(portStatus.port) && portStatus.port) ||
      undefined
    ),
    raw: payload,
  };
}

export async function checkHostEnvironment() {
  const configPath = resolveCurrentConfigPath();
  const configExists = fs.existsSync(configPath);

  const [nodeResult, npmResult, gitResult, openclawResult, gatewayCommand] = await Promise.all([
    runCommandAsync('node', ['--version'], { timeoutMs: 10000 }),
    runCommandAsync('npm', ['--version'], { timeoutMs: 10000 }),
    runCommandAsync('git', ['--version'], { timeoutMs: 10000 }),
    runCommandAsync('openclaw', ['--version'], { timeoutMs: 10000 }),
    runCommandAsync('openclaw', ['gateway', 'status', '--json'], { timeoutMs: 15000 }),
  ]);

  const nodeVersion = nodeResult.success ? parseVersion(nodeResult.stdout) : '';
  const npmVersion = npmResult.success ? npmResult.stdout.trim() : '';
  const gitVersionMatch = gitResult.stdout.match(/(\d+\.\d+(?:\.\d+)?)/);
  const gitVersion = gitVersionMatch ? gitVersionMatch[1] : '';
  const openclawVersionMatch = openclawResult.stdout.match(/(\d+\.\d+\.\d+)/);
  const openclawVersion = openclawVersionMatch ? openclawVersionMatch[1] : openclawResult.stdout.trim();

  return {
    platform: process.platform,
    arch: process.arch,
    configPath,
    configExists,
    node: buildVersionStatus(nodeResult.success, nodeVersion, 22, 'Node.js not found'),
    npm: {
      installed: npmResult.success,
      version: npmVersion || undefined,
      detail: npmResult.success ? undefined : 'npm not found',
    },
    git: buildVersionStatus(gitResult.success, gitVersion, 2, 'Git not found'),
    openclaw: {
      installed: openclawResult.success,
      version: openclawVersion || undefined,
      detail: openclawResult.success ? undefined : 'OpenClaw not found',
    },
    gateway: parseGatewayStatusResult(gatewayCommand),
    manualCommands: [
      {
        id: 'install-openclaw',
        label: 'Install OpenClaw',
        command: 'npm install -g openclaw@latest',
        description: 'Install or upgrade the OpenClaw CLI on the current host.',
      },
      {
        id: 'init-config',
        label: 'Init Config',
        command: `create ${configPath}`,
        description: 'Create a default openclaw.json for the active environment when missing.',
      },
      {
        id: 'gateway-install',
        label: 'Gateway Install',
        command: 'openclaw gateway install',
        description: 'Install the managed gateway service on the current host.',
      },
      {
        id: 'gateway-restart',
        label: 'Gateway Restart',
        command: 'openclaw gateway restart',
        description: 'Restart the gateway to apply configuration changes.',
      },
    ],
  };
}
