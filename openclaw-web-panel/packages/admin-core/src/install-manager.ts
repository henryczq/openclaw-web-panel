import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import type {
  InstallActionResult,
  InstallDependencyStatus,
  InstallGatewayStatus,
  InstallHostState,
} from '@openclaw-web-panel/admin-contract';
import type { ConfigStore } from './config-store.js';
import type { CommandRunResult } from './command-runner.js';
import { extractJsonPayload, runCommand } from './command-runner.js';
import { checkHostEnvironment, parseGatewayStatusResult } from '@openclaw/china-runtime';
import { isPlainObject } from './shared.js';

type DaemonActionPayload = {
  ok?: boolean;
  action?: string;
  result?: string;
  message?: string;
  error?: string;
  service?: {
    label?: string;
    loaded?: boolean;
  };
};

type DaemonStatusPayload = {
  service?: {
    label?: string;
    loaded?: boolean;
    loadedText?: string;
    notLoadedText?: string;
    runtime?: {
      version?: string;
    };
  };
  gateway?: {
    configPath?: string;
    daemonPort?: number;
    port?: number;
    runtimeVersion?: string;
  };
  config?: {
    daemon?: {
      path?: string;
    };
  };
  port?: {
    port?: number;
    status?: string;
  };
  rpc?: {
    ok?: boolean;
    url?: string;
    error?: string;
  };
};

function generateRandomToken(length = 48): string {
  return crypto.randomBytes(length).toString('hex');
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isFiniteNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isFinite(value);
}

function normalizeStatusText(value: unknown): string {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

function buildGatewayCommandEnv(): NodeJS.ProcessEnv | undefined {
  if (process.platform === 'win32') {
    return undefined;
  }

  const uid = typeof process.getuid === 'function' ? process.getuid() : undefined;
  if (uid === undefined) {
    return undefined;
  }

  const runtimeDir = process.env.XDG_RUNTIME_DIR || `/run/user/${uid}`;
  const sessionBusAddress = process.env.DBUS_SESSION_BUS_ADDRESS || `unix:path=${runtimeDir}/bus`;
  const busPath = sessionBusAddress.startsWith('unix:path=') ? sessionBusAddress.slice('unix:path='.length) : '';

  if (!runtimeDir || !busPath || !fs.existsSync(busPath)) {
    return undefined;
  }

  return {
    XDG_RUNTIME_DIR: runtimeDir,
    DBUS_SESSION_BUS_ADDRESS: sessionBusAddress,
  };
}

export { parseGatewayStatusResult };

type GatewayActionExecution = {
  payload: DaemonActionPayload | null;
  stdout: string;
  stderr: string;
};

export class InstallManager {
  constructor(private readonly configStore: ConfigStore) {}

  async getState(): Promise<InstallHostState> {
    const state = await checkHostEnvironment();
    const gateway = await this.getGatewayStatus();
    return {
      ...state,
      gateway,
      configPath: this.configStore.getConfigPath(),
      configExists: fs.existsSync(this.configStore.getConfigPath()),
    };
  }

  async configureGitMirror(): Promise<InstallActionResult> {
    const configs: Array<[string, string]> = [
      ['https://github.com/', 'https://mirror.ghproxy.com/https://github.com/'],
      ['ssh://git@github.com/', 'https://mirror.ghproxy.com/https://github.com/'],
      ['git@github.com:', 'https://mirror.ghproxy.com/https://github.com/'],
    ];

    let stdoutParts: string[] = [];
    let stderrParts: string[] = [];
    for (const [insteadOf, url] of configs) {
      const result = await runCommand('git', ['config', '--global', `url."${url}".insteadOf`, insteadOf], {
        timeoutMs: 15000,
      });
      stdoutParts.push(result.stdout);
      stderrParts.push(result.stderr);
      if (!result.success) {
        throw new Error(result.error || 'Failed to configure Git mirror');
      }
    }

    return {
      state: await this.getState(),
      message: 'Git mirror configured',
      stdout: stdoutParts.filter(Boolean).join('\n'),
      stderr: stderrParts.filter(Boolean).join('\n'),
    };
  }

  async installOrUpgradeOpenClaw(useGitMirror = false): Promise<InstallActionResult> {
    if (useGitMirror) {
      await this.configureGitMirror();
    }

    const result = await runCommand('npm', ['install', '-g', 'openclaw@latest'], { timeoutMs: 300000 });
    if (!result.success) {
      throw new Error(result.error || 'OpenClaw install failed');
    }

    return {
      state: await this.getState(),
      message: 'OpenClaw installed or upgraded',
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  async initializeConfig(force = false): Promise<InstallActionResult> {
    const configPath = this.configStore.getConfigPath();
    if (fs.existsSync(configPath) && !force) {
      return {
        state: await this.getState(),
        message: 'Config file already exists',
      };
    }

    const configDir = path.dirname(configPath);
    if (!fs.existsSync(configDir)) {
      fs.mkdirSync(configDir, { recursive: true });
    }

    const now = new Date().toISOString();
    const defaultConfig = {
      wizard: {
        lastRunAt: now,
        lastRunVersion: '2026.3.8',
        lastRunCommand: 'onboard',
        lastRunMode: 'local',
      },
      agents: {
        defaults: {
          model: {
            primary: 'henryczq/zzgz',
          },
          models: {
            'henryczq/zzgz': {},
          },
          workspace: '~/.openclaw/workspace',
          compaction: {
            mode: 'safeguard',
          },
          maxConcurrent: 4,
          subagents: {
            maxConcurrent: 8,
          },
        },
      },
      tools: {
        profile: 'coding',
      },
      messages: {
        ackReactionScope: 'group-mentions',
      },
      commands: {
        native: 'auto',
        nativeSkills: 'auto',
        restart: true,
        ownerDisplay: 'raw',
      },
      session: {
        dmScope: 'per-channel-peer',
      },
      hooks: {
        internal: {
          enabled: true,
          entries: {
            'boot-md': {
              enabled: true,
            },
          },
        },
      },
      gateway: {
        port: 18789,
        mode: 'local',
        bind: 'loopback',
        auth: {
          mode: 'token',
          token: generateRandomToken(),
        },
        tailscale: {
          mode: 'off',
          resetOnExit: false,
        },
        nodes: {
          denyCommands: [
            'camera.snap',
            'camera.clip',
            'screen.record',
            'contacts.add',
            'calendar.add',
            'reminders.add',
            'sms.send',
          ],
        },
      },
      meta: {
        lastTouchedVersion: '2026.3.8',
        lastTouchedAt: now,
      },
    };

    fs.writeFileSync(configPath, JSON.stringify(defaultConfig, null, 2), 'utf-8');
    return {
      state: await this.getState(),
      message: 'Config file initialized',
    };
  }

  private async executeGatewayAction(action: 'install' | 'start' | 'stop' | 'restart'): Promise<GatewayActionExecution> {
    const result = await runCommand('openclaw', ['gateway', action, '--json'], {
      timeoutMs: 120000,
      env: buildGatewayCommandEnv(),
    });
    if (!result.success) {
      throw new Error(result.error || `Gateway ${action} failed`);
    }

    const payload = extractJsonPayload<DaemonActionPayload>(result.stdout);
    if (payload && payload.ok === false) {
      throw new Error(payload.error || `Gateway ${action} failed`);
    }

    return {
      payload: payload || null,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  async runGatewayAction(action: 'install' | 'start' | 'stop' | 'restart'): Promise<InstallActionResult> {
    if (action === 'restart') {
      try {
        const restartResult = await this.executeGatewayAction('restart');
        const message = restartResult.payload?.message || restartResult.payload?.result || 'Gateway restart completed';
        return {
          state: await this.getState(),
          message,
          stdout: restartResult.stdout,
          stderr: restartResult.stderr,
        };
      } catch (restartError) {
        const stopResult = await this.executeGatewayAction('stop');
        const startResult = await this.executeGatewayAction('start');
        const restartErrorText = restartError instanceof Error ? restartError.message : String(restartError);

        return {
          state: await this.getState(),
          message: 'Gateway stop/start fallback succeeded',
          stdout: [
            '# stop',
            stopResult.stdout,
            '',
            '# start',
            startResult.stdout,
          ].filter(Boolean).join('\n'),
          stderr: [
            '# restart',
            restartErrorText,
            stopResult.stderr ? `\n# stop stderr\n${stopResult.stderr}` : '',
            startResult.stderr ? `\n# start stderr\n${startResult.stderr}` : '',
          ].filter(Boolean).join('\n'),
        };
      }
    }

    const result = await this.executeGatewayAction(action);

    const message = result.payload?.message || result.payload?.result || `Gateway ${action} completed`;

    return {
      state: await this.getState(),
      message,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  private async getGatewayStatus(): Promise<InstallGatewayStatus> {
    const result = await runCommand('openclaw', ['gateway', 'status', '--json'], {
      timeoutMs: 15000,
      env: buildGatewayCommandEnv(),
    });
    return parseGatewayStatusResult(result);
  }
}
