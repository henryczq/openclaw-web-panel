import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import type {
  ConfigEnvironment,
  ConfigEnvironmentState,
} from '@openclaw-web-panel/admin-contract';
import {
  getDefaultConfigPath,
  getEnvironmentStatePath,
  resolveCurrentConfigPath,
} from './config-path.js';
import { isPlainObject, quoteRemoteShellArg, sanitizeId } from './shared.js';

const DEFAULT_ENV_ID = 'local-default';

function ensureEnvironmentDirectory(filePath: string): void {
  const dirPath = path.dirname(filePath);
  if (!fs.existsSync(dirPath)) {
    fs.mkdirSync(dirPath, { recursive: true });
  }
}

function readEnvironmentStateFile(statePath: string): {
  activeEnvironmentId: string;
  environments: ConfigEnvironment[];
} {
  try {
    if (!fs.existsSync(statePath)) {
      return {
        activeEnvironmentId: '',
        environments: [],
      };
    }

    const parsed = JSON.parse(fs.readFileSync(statePath, 'utf-8')) as unknown;
    if (!isPlainObject(parsed)) {
      throw new Error('Invalid environment state');
    }

    return {
      activeEnvironmentId:
        typeof parsed.activeEnvironmentId === 'string' ? parsed.activeEnvironmentId : '',
      environments: Array.isArray(parsed.environments)
        ? parsed.environments
          .filter(isPlainObject)
          .map((item) => normalizeEnvironment(item as Partial<ConfigEnvironment>, null))
        : [],
    };
  } catch {
    return {
      activeEnvironmentId: '',
      environments: [],
    };
  }
}

function writeEnvironmentStateFile(
  statePath: string,
  state: { activeEnvironmentId: string; environments: ConfigEnvironment[] },
): void {
  ensureEnvironmentDirectory(statePath);
  fs.writeFileSync(statePath, JSON.stringify(state, null, 2), 'utf-8');
}

function runBinary(command: string, args: string[]): Promise<{
  success: boolean;
  error?: string;
  stdout: string;
  stderr: string;
}> {
  return new Promise((resolve) => {
    const child = spawn(command, args, {
      windowsHide: true,
      stdio: ['ignore', 'pipe', 'pipe'],
    });

    let stdout = '';
    let stderr = '';

    child.stdout?.on('data', (chunk) => {
      stdout += chunk.toString();
    });

    child.stderr?.on('data', (chunk) => {
      stderr += chunk.toString();
    });

    child.on('error', (error) => {
      resolve({
        success: false,
        error: error.message,
        stdout: stdout.trim(),
        stderr: stderr.trim(),
      });
    });

    child.on('close', (code) => {
      if (code === 0) {
        resolve({
          success: true,
          stdout: stdout.trim(),
          stderr: stderr.trim(),
        });
        return;
      }

      resolve({
        success: false,
        error: stderr.trim() || stdout.trim() || `${command} exited with code ${code}`,
        stdout: stdout.trim(),
        stderr: stderr.trim(),
      });
    });
  });
}

function createBootstrapEnvironment(): ConfigEnvironment {
  return {
    id: DEFAULT_ENV_ID,
    name: 'Current Local Config',
    kind: 'local',
    localConfigPath: resolveCurrentConfigPath(),
    sshTarget: '',
    remoteConfigPath: '',
    backupBeforePush: false,
    description: 'Automatically created local environment.',
    lastPulledAt: '',
    lastPushedAt: '',
    updatedAt: new Date().toISOString(),
  };
}

function isConfigPathLocked(): boolean {
  const raw = process.env.OPENCLAW_WEB_PANEL_LOCK_CONFIG_PATH?.trim().toLowerCase();
  return raw === '1' || raw === 'true' || raw === 'on' || raw === 'yes';
}

function normalizeEnvironment(
  input: Partial<ConfigEnvironment>,
  existing: ConfigEnvironment | null,
): ConfigEnvironment {
  const kind = input.kind === 'remote_copy' ? 'remote_copy' : 'local';
  const now = new Date().toISOString();
  const next: ConfigEnvironment = {
    id: existing?.id || '',
    name: typeof input.name === 'string' ? input.name.trim() : existing?.name || '',
    kind,
    localConfigPath:
      typeof input.localConfigPath === 'string'
        ? input.localConfigPath.trim()
        : existing?.localConfigPath || '',
    sshTarget:
      kind === 'remote_copy'
        ? typeof input.sshTarget === 'string'
          ? input.sshTarget.trim()
          : existing?.sshTarget || ''
        : '',
    remoteConfigPath:
      kind === 'remote_copy'
        ? typeof input.remoteConfigPath === 'string'
          ? input.remoteConfigPath.trim()
          : existing?.remoteConfigPath || ''
        : '',
    backupBeforePush:
      kind === 'remote_copy'
        ? input.backupBeforePush !== undefined
          ? Boolean(input.backupBeforePush)
          : existing?.backupBeforePush ?? true
        : false,
    description:
      typeof input.description === 'string'
        ? input.description.trim()
        : existing?.description || '',
    lastPulledAt: existing?.lastPulledAt || '',
    lastPushedAt: existing?.lastPushedAt || '',
    updatedAt: now,
  };

  if (!next.name) {
    next.name = kind === 'remote_copy' ? 'Remote Environment' : 'Local Environment';
  }

  return next;
}

function ensureUniqueId(
  environments: ConfigEnvironment[],
  preferredId: string,
  fallbackName = 'environment',
): string {
  const base = sanitizeId(preferredId) || sanitizeId(fallbackName) || 'environment';
  let candidate = base;
  let index = 2;

  while (environments.some((item) => item.id === candidate)) {
    candidate = `${base}-${index}`;
    index += 1;
  }

  return candidate;
}

function ensureEnvironmentState(
  inputState: { activeEnvironmentId: string; environments: ConfigEnvironment[] },
): { activeEnvironmentId: string; environments: ConfigEnvironment[] } {
  const next = {
    activeEnvironmentId: inputState.activeEnvironmentId || '',
    environments: Array.isArray(inputState.environments) ? inputState.environments : [],
  };

  if (next.environments.length === 0) {
    const bootstrap = createBootstrapEnvironment();
    next.environments = [bootstrap];
    next.activeEnvironmentId = bootstrap.id;
    return next;
  }

  const normalizedEnvironments: ConfigEnvironment[] = [];
  for (const item of next.environments) {
    const normalized = normalizeEnvironment(item, item);
    const preferredId = sanitizeId(item.id) || sanitizeId(item.name);
    normalized.id = normalizedEnvironments.some((entry) => entry.id === preferredId)
      ? ensureUniqueId(normalizedEnvironments, preferredId, normalized.name)
      : preferredId || ensureUniqueId(normalizedEnvironments, normalized.name);
    normalizedEnvironments.push(normalized);
  }

  next.environments = normalizedEnvironments;

  if (!next.environments.some((item) => item.id === next.activeEnvironmentId)) {
    next.activeEnvironmentId = next.environments[0]?.id || '';
  }

  return next;
}

function validateEnvironmentInput(
  environment: ConfigEnvironment,
  options: { requireRemote?: boolean } = {},
): { success: boolean; message?: string } {
  if (!environment.localConfigPath) {
    return { success: false, message: 'localConfigPath is required' };
  }

  if (environment.kind === 'remote_copy' || options.requireRemote) {
    if (!environment.sshTarget) {
      return { success: false, message: 'sshTarget is required for remote environments' };
    }

    if (!environment.remoteConfigPath) {
      return { success: false, message: 'remoteConfigPath is required for remote environments' };
    }
  }

  return { success: true };
}

export class EnvironmentManager {
  constructor(private readonly statePath = getEnvironmentStatePath()) {}

  initialize(): ConfigEnvironmentState {
    const state = this.getPreparedState();
    const activeEnvironment = this.getActiveEnvironmentRecord(state);
    const configPath = this.applyActiveEnvironmentRuntime(activeEnvironment);
    writeEnvironmentStateFile(this.statePath, state);

    return {
      activeEnvironmentId: state.activeEnvironmentId,
      activeEnvironment,
      configPath,
      environments: state.environments,
    };
  }

  list(): ConfigEnvironmentState {
    return this.initialize();
  }

  save(input: Partial<ConfigEnvironment>): {
    state: ConfigEnvironmentState;
    environment: ConfigEnvironment;
    message: string;
  } {
    const state = this.getPreparedState();
    const requestedId = sanitizeId(input.id);
    const existingIndex = requestedId
      ? state.environments.findIndex((item) => item.id === requestedId)
      : -1;
    const existing = existingIndex >= 0 ? state.environments[existingIndex] : null;
    const normalized = normalizeEnvironment(input, existing);
    const validation = validateEnvironmentInput(normalized);

    if (!validation.success) {
      throw new Error(validation.message);
    }

    if (existing) {
      normalized.id = existing.id;
      state.environments[existingIndex] = normalized;
    } else {
      normalized.id = ensureUniqueId(state.environments, requestedId || normalized.name, normalized.name);
      state.environments.push(normalized);
    }

    if (!state.activeEnvironmentId) {
      state.activeEnvironmentId = normalized.id;
    }

    writeEnvironmentStateFile(this.statePath, state);

    return {
      state: {
        ...this.initialize(),
      },
      environment: normalized,
      message: existing ? `Environment ${normalized.id} updated` : `Environment ${normalized.id} created`,
    };
  }

  delete(environmentIdInput: string): {
    state: ConfigEnvironmentState;
    message: string;
  } {
    const environmentId = sanitizeId(environmentIdInput);
    if (!environmentId) {
      throw new Error('environmentId is required');
    }

    const state = this.getPreparedState();
    const existingIndex = state.environments.findIndex((item) => item.id === environmentId);
    if (existingIndex < 0) {
      throw new Error(`Environment ${environmentId} not found`);
    }

    state.environments.splice(existingIndex, 1);
    const ensured = ensureEnvironmentState(state);
    writeEnvironmentStateFile(this.statePath, ensured);

    return {
      state: this.initialize(),
      message: `Environment ${environmentId} deleted`,
    };
  }

  activate(environmentIdInput: string): ConfigEnvironmentState {
    const environmentId = sanitizeId(environmentIdInput);
    if (!environmentId) {
      throw new Error('environmentId is required');
    }

    const state = this.getPreparedState();
    const environment = state.environments.find((item) => item.id === environmentId) || null;
    if (!environment) {
      throw new Error(`Environment ${environmentId} not found`);
    }

    state.activeEnvironmentId = environment.id;
    this.applyActiveEnvironmentRuntime(environment);
    writeEnvironmentStateFile(this.statePath, state);
    return this.initialize();
  }

  async pull(environmentIdInput: string): Promise<{
    state: ConfigEnvironmentState;
    environment: ConfigEnvironment;
    message: string;
    stdout: string;
    stderr: string;
  }> {
    const { state, environment, index } = this.getRemoteEnvironment(environmentIdInput);
    const localDir = path.dirname(environment.localConfigPath);
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }

    const result = await runBinary('scp', [
      `${environment.sshTarget}:${environment.remoteConfigPath}`,
      environment.localConfigPath,
    ]);

    if (!result.success) {
      throw new Error(result.error || 'Failed to pull remote config');
    }

    const now = new Date().toISOString();
    state.environments[index] = {
      ...environment,
      lastPulledAt: now,
      updatedAt: now,
    };
    writeEnvironmentStateFile(this.statePath, state);

    return {
      state: this.initialize(),
      environment: state.environments[index],
      message: `Config pulled to ${environment.localConfigPath}`,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  async push(environmentIdInput: string): Promise<{
    state: ConfigEnvironmentState;
    environment: ConfigEnvironment;
    message: string;
    backupPath?: string;
    stdout: string;
    stderr: string;
  }> {
    const { state, environment, index } = this.getRemoteEnvironment(environmentIdInput);
    if (!fs.existsSync(environment.localConfigPath)) {
      throw new Error(`Local config file not found: ${environment.localConfigPath}`);
    }

    let backupPath = '';
    if (environment.backupBeforePush) {
      const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
      backupPath = `${environment.remoteConfigPath}.${timestamp}.backup`;
      const backupCommand =
        `if [ -f ${quoteRemoteShellArg(environment.remoteConfigPath)} ]; then ` +
        `cp ${quoteRemoteShellArg(environment.remoteConfigPath)} ${quoteRemoteShellArg(backupPath)}; fi`;
      const backupResult = await runBinary('ssh', [environment.sshTarget, backupCommand]);
      if (!backupResult.success) {
        throw new Error(backupResult.error || 'Failed to backup remote config before push');
      }
    }

    const result = await runBinary('scp', [
      environment.localConfigPath,
      `${environment.sshTarget}:${environment.remoteConfigPath}`,
    ]);

    if (!result.success) {
      throw new Error(result.error || 'Failed to push local config to remote server');
    }

    const now = new Date().toISOString();
    state.environments[index] = {
      ...environment,
      lastPushedAt: now,
      updatedAt: now,
    };
    writeEnvironmentStateFile(this.statePath, state);

    return {
      state: this.initialize(),
      environment: state.environments[index],
      message: backupPath
        ? `Config pushed to remote server, backup created at ${backupPath}`
        : 'Config pushed to remote server',
      backupPath: backupPath || undefined,
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  async restartGateway(environmentIdInput: string): Promise<{
    state: ConfigEnvironmentState;
    message: string;
    stdout: string;
    stderr: string;
  }> {
    const { environment } = this.getRemoteEnvironment(environmentIdInput);
    const result = await runBinary('ssh', [environment.sshTarget, 'openclaw gateway restart']);
    if (!result.success) {
      throw new Error(result.error || 'Failed to restart remote gateway');
    }

    return {
      state: this.initialize(),
      message: 'Remote gateway restarted',
      stdout: result.stdout,
      stderr: result.stderr,
    };
  }

  private getPreparedState(): { activeEnvironmentId: string; environments: ConfigEnvironment[] } {
    return ensureEnvironmentState(readEnvironmentStateFile(this.statePath));
  }

  private getActiveEnvironmentRecord(
    state: { activeEnvironmentId: string; environments: ConfigEnvironment[] },
  ): ConfigEnvironment | null {
    return state.environments.find((item) => item.id === state.activeEnvironmentId) || null;
  }

  private applyActiveEnvironmentRuntime(environment: ConfigEnvironment | null): string {
    if (isConfigPathLocked()) {
      return resolveCurrentConfigPath();
    }

    const nextPath =
      environment && typeof environment.localConfigPath === 'string'
        ? environment.localConfigPath.trim()
        : '';

    if (nextPath) {
      process.env.OPENCLAW_CONFIG_PATH = nextPath;
      return nextPath;
    }

    delete process.env.OPENCLAW_CONFIG_PATH;
    return getDefaultConfigPath();
  }

  private getRemoteEnvironment(environmentIdInput: string): {
    state: { activeEnvironmentId: string; environments: ConfigEnvironment[] };
    environment: ConfigEnvironment;
    index: number;
  } {
    const environmentId = sanitizeId(environmentIdInput);
    if (!environmentId) {
      throw new Error('environmentId is required');
    }

    const state = this.getPreparedState();
    const index = state.environments.findIndex((item) => item.id === environmentId);
    const environment = index >= 0 ? state.environments[index] : null;
    if (!environment) {
      throw new Error(`Environment ${environmentId} not found`);
    }

    const validation = validateEnvironmentInput(environment, { requireRemote: true });
    if (!validation.success) {
      throw new Error(validation.message);
    }

    return {
      state,
      environment,
      index,
    };
  }
}
