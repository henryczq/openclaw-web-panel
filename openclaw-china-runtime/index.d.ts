export interface SyncCommandRunOptions {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  timeoutMs?: number;
  maxBuffer?: number;
}

export interface CommandRunOptions {
  cwd?: string;
  env?: NodeJS.ProcessEnv;
  timeoutMs?: number;
}

export interface CommandRunResult {
  success: boolean;
  code: number | null;
  stdout: string;
  stderr: string;
  error?: string;
}

export function normalizeText(value: unknown): string;
export function extractJsonPayload<T = unknown>(text: string): T | null;
export function isObject(value: unknown): boolean;
export function buildConfigPath(
  entry: unknown,
  fieldPath: string | undefined,
  options: { account?: string; group?: string },
  primaryChannelKey: (entry: unknown) => string,
): string;
export function expandHomePath(inputPath: string): string;
export function getDefaultConfigPath(): string;
export function resolveCurrentConfigPath(): string;
export function getEnvironmentStatePath(): string;
export function runCommand(
  command: string,
  args?: string[],
  options?: SyncCommandRunOptions,
): CommandRunResult;
export interface GatewayStatusSummary {
  installed: boolean;
  running: boolean;
  detail?: string;
  configPath?: string;
  runtimeVersion?: string;
  port?: number;
  raw?: unknown;
}

export interface DependencyStatus {
  installed: boolean;
  version?: string;
  needUpdate?: boolean;
  detail?: string;
}

export interface ManualCommandHint {
  id: string;
  label: string;
  command: string;
  description: string;
}

export interface HostEnvironmentSummary {
  platform: string;
  arch: string;
  configPath: string;
  configExists: boolean;
  node: DependencyStatus;
  npm: DependencyStatus;
  git: DependencyStatus;
  openclaw: DependencyStatus;
  gateway: GatewayStatusSummary;
  manualCommands: ManualCommandHint[];
}

export function runCommandAsync(
  command: string,
  args?: string[],
  options?: CommandRunOptions,
): Promise<CommandRunResult>;
export function parseGatewayStatusResult(result: CommandRunResult): GatewayStatusSummary;
export function checkHostEnvironment(): Promise<HostEnvironmentSummary>;
