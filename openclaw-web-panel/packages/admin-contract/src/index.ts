export interface ApiErrorInfo {
  code: string;
  message: string;
  hints?: string[];
  details?: unknown;
  status?: number;
}

export interface ApiEnvelope<T> {
  success: boolean;
  message?: string;
  error?: string;
  errorInfo?: ApiErrorInfo;
  data?: T;
}

export interface AdminAuthStatus {
  authenticated: boolean;
  username: string | null;
  authMode?: 'bypassed' | 'default' | 'configured';
}

export interface ConfigBackup {
  name: string;
  path: string;
  createdAt: string;
  size: number;
}

export interface AboutDocument {
  title: string;
  sourcePath: string;
  markdown: string;
  updatedAt?: string;
}

export interface ManualSectionDocument {
  id: string;
  title: string;
  description: string;
  sourcePath: string;
  markdown: string;
  updatedAt?: string;
  keywords?: string[];
}

export interface ManualDocument {
  title: string;
  description: string;
  sections: ManualSectionDocument[];
  updatedAt?: string;
}

export interface ConfigSnapshot {
  path: string;
  exists: boolean;
  raw: string;
  parsed: unknown;
  updatedAt?: string;
}

export interface CachedStateMeta {
  resource: string;
  source: 'fresh' | 'cache' | 'empty';
  refreshing: boolean;
  stale: boolean;
  refreshedAt?: string;
  expiresAt?: string;
  lastError?: string;
}

export type ConfigSectionId = 'all' | 'channels' | 'ai' | 'agents' | 'plugins';

export interface ConfigSectionSnapshot {
  id: ConfigSectionId;
  title: string;
  description: string;
  path: string;
  raw: string;
  parsed: unknown;
  updatedAt?: string;
}

export interface ConfigEnvironment {
  id: string;
  name: string;
  kind: 'local' | 'remote_copy';
  localConfigPath: string;
  sshTarget: string;
  remoteConfigPath: string;
  backupBeforePush: boolean;
  description: string;
  lastPulledAt: string;
  lastPushedAt: string;
  updatedAt: string;
}

export interface ConfigEnvironmentState {
  activeEnvironmentId: string;
  activeEnvironment: ConfigEnvironment | null;
  configPath: string;
  environments: ConfigEnvironment[];
}

export interface PolicyOption {
  value: string;
  label: string;
  description: string;
  requireWildcard?: boolean;
}

export interface PolicyOptionGroup {
  dmPolicy: PolicyOption[];
  groupPolicy: PolicyOption[];
  connectionMode: PolicyOption[];
  replyMode: PolicyOption[];
  chunkMode: PolicyOption[];
}

export interface FeishuToolPolicy {
  allow?: string[];
  deny?: string[];
}

export interface FeishuGroupConfig {
  enabled?: boolean;
  requireMention?: boolean;
  groupPolicy?: string;
  allowFrom?: string[];
  systemPrompt?: string;
  skills?: string[];
  tools?: FeishuToolPolicy;
  [key: string]: unknown;
}

export interface FeishuGroupRecord extends FeishuGroupConfig {
  groupId: string;
  isDefaultGroup: boolean;
}

export interface FeishuChannelConfig {
  enabled?: boolean;
  name?: string;
  botName?: string;
  appId?: string;
  appSecret?: string;
  encryptKey?: string;
  verificationToken?: string;
  domain?: string;
  connectionMode?: string;
  webhookPath?: string;
  webhookPort?: number;
  threadSession?: boolean;
  requireMention?: boolean;
  dmPolicy?: string;
  groupPolicy?: string;
  allowFrom?: string[];
  groupAllowFrom?: string[];
  streaming?: boolean;
  replyMode?: string;
  blockStreaming?: boolean;
  chunkMode?: string;
  historyLimit?: number;
  dmHistoryLimit?: number;
  mediaMaxMb?: number;
  configWrites?: boolean;
  groups?: Record<string, FeishuGroupConfig>;
  [key: string]: unknown;
}

export interface FeishuAccount extends FeishuChannelConfig {
  accountId: string;
  configured: boolean;
  groupOverrides?: FeishuGroupRecord[];
  inheritsDefaultGroups?: boolean;
}

export interface FeishuSettingsState {
  channelId: 'feishu';
  configPath: string;
  defaultAccount: FeishuAccount | null;
  accounts: FeishuAccount[];
  policyOptions: PolicyOptionGroup;
  cache?: CachedStateMeta;
}

export type FeishuAccountEnv = 'prod' | 'boe' | 'pre';

export type FeishuOnboardSessionStatus =
  | 'pending'
  | 'completed'
  | 'applied'
  | 'expired'
  | 'denied'
  | 'cancelled'
  | 'error';

export interface FeishuOnboardUserInfo {
  openId?: string;
  tenantBrand?: 'feishu' | 'lark';
}

export interface FeishuOnboardResult {
  appId: string;
  appSecret?: string;
  domain: 'feishu' | 'lark';
  userInfo?: FeishuOnboardUserInfo;
}

export interface FeishuOnboardSession {
  sessionId: string;
  status: FeishuOnboardSessionStatus;
  env: FeishuAccountEnv;
  lane?: string;
  qrUrl: string;
  verificationUrl: string;
  intervalSeconds: number;
  expiresAt: string;
  nextPollAt: string;
  createdAt: string;
  updatedAt: string;
  domainHint: 'feishu' | 'lark';
  result?: FeishuOnboardResult;
  error?: string;
}

export interface FeishuOnboardSessionSnapshot {
  session: FeishuOnboardSession;
  shouldPoll: boolean;
}

export interface FeishuOnboardStartOptions {
  env?: FeishuAccountEnv;
  lane?: string;
  debug?: boolean;
}

export interface FeishuOnboardApplyOptions {
  installPlugin?: boolean;
  restartGateway?: boolean;
  disableBundledFeishu?: boolean;
  accountId?: string;
}

export interface FeishuOnboardApplyResult {
  session: FeishuOnboardSession;
  pluginInstalled: boolean;
  gatewayRestarted: boolean;
  configPath: string;
  messages: string[];
}

export type ManagedWecomChannelId = 'wecom' | 'wecom-app' | 'wecom-kf';

export interface ManagedWecomChannelRecord {
  channelId: ManagedWecomChannelId;
  title: string;
  supportsAccounts: boolean;
  enabled: boolean;
  configured: boolean;
  defaultAccountId: string;
  accountCount: number;
  canSendActive?: boolean;
  raw: Record<string, unknown>;
}

export interface ManagedWecomAccountRecord {
  channelId: ManagedWecomChannelId;
  accountId: string;
  isDefault: boolean;
  defaultSelected: boolean;
  configured: boolean;
  canSendActive?: boolean;
  raw: Record<string, unknown>;
  effective: Record<string, unknown>;
}

export interface ManagedWecomChannelState {
  channelId: ManagedWecomChannelId;
  channel: ManagedWecomChannelRecord | null;
  defaultAccountId: string;
  accounts: ManagedWecomAccountRecord[];
  cache?: CachedStateMeta;
}

export type WecomOnboardSessionStatus =
  | 'pending'
  | 'completed'
  | 'applied'
  | 'expired'
  | 'cancelled'
  | 'error';

export interface WecomOnboardResult {
  botId: string;
  secret?: string;
}

export interface WecomOnboardSession {
  sessionId: string;
  status: WecomOnboardSessionStatus;
  qrUrl: string;
  verificationUrl: string;
  scode: string;
  expiresAt: string;
  nextPollAt: string;
  createdAt: string;
  updatedAt: string;
  result?: WecomOnboardResult;
  error?: string;
}

export interface WecomOnboardSessionSnapshot {
  session: WecomOnboardSession;
  shouldPoll: boolean;
}

export interface WecomOnboardApplyOptions {
  installPlugin?: boolean;
  restartGateway?: boolean;
}

export interface WecomOnboardApplyResult {
  session: WecomOnboardSession;
  pluginInstalled: boolean;
  gatewayRestarted: boolean;
  configPath: string;
  messages: string[];
}

export type ManagedQqChannelId = 'qqbot';

export interface ManagedQqChannelRecord {
  channelId: ManagedQqChannelId;
  title: string;
  supportsAccounts: boolean;
  enabled: boolean;
  configured: boolean;
  defaultConfigured: boolean;
  accountCount: number;
  raw: Record<string, unknown>;
}

export interface ManagedQqAccountRecord {
  channelId: ManagedQqChannelId;
  accountId: string;
  isDefault: boolean;
  configured: boolean;
  raw: Record<string, unknown>;
  effective: Record<string, unknown>;
}

export interface ManagedQqChannelState {
  channelId: ManagedQqChannelId;
  channel: ManagedQqChannelRecord | null;
  accounts: ManagedQqAccountRecord[];
  cache?: CachedStateMeta;
}

export interface QqAutomationOpenResult {
  opened: boolean;
  url: string;
  pageUrl: string;
  message: string;
}

export interface QqAutomationLoginStatus {
  loggedIn: boolean;
  hasCreateButton: boolean;
  hasRobotCards: boolean;
  pageUrl: string;
  message: string;
}

export interface QqAutomationCreateResult {
  created: boolean;
  message: string;
}

export interface QqAutomationCredentialReadInput {
  robotIndex?: number;
}

export interface QqAutomationCredentialResult {
  appId: string;
  clientSecret?: string;
  needManualInput: boolean;
  message: string;
  logs: string[];
}

export type ManagedDingtalkChannelId = 'dingtalk-connector';

export interface ManagedDingtalkChannelRecord {
  channelId: ManagedDingtalkChannelId;
  title: string;
  supportsAccounts: boolean;
  enabled: boolean;
  configured: boolean;
  defaultAccountId: string;
  accountCount: number;
  raw: Record<string, unknown>;
}

export interface ManagedDingtalkAccountRecord {
  channelId: ManagedDingtalkChannelId;
  accountId: string;
  defaultSelected: boolean;
  configured: boolean;
  raw: Record<string, unknown>;
  effective: Record<string, unknown>;
}

export interface ManagedDingtalkChannelState {
  channelId: ManagedDingtalkChannelId;
  channel: ManagedDingtalkChannelRecord | null;
  defaultAccountId: string;
  accounts: ManagedDingtalkAccountRecord[];
  cache?: CachedStateMeta;
}

export interface DingtalkAutomationOpenResult {
  opened: boolean;
  url: string;
  pageUrl: string;
  message: string;
}

export interface DingtalkAutomationLoginStatus {
  loggedIn: boolean;
  hasCreateButton: boolean;
  pageUrl: string;
  message: string;
}

export interface DingtalkAutomationCreateResult {
  created: boolean;
  message: string;
  logs: string[];
}

export interface DingtalkAutomationCredentialResult {
  clientId: string;
  clientSecret?: string;
  message: string;
  logs: string[];
}

export type WechatMpChannelId = 'wechat-mp';

export interface WechatMpChannelConfig {
  enabled?: boolean;
  name?: string;
  appId?: string;
  appSecret?: string;
  encodingAESKey?: string;
  token?: string;
  webhookPath?: string;
  messageMode?: string;
  replyMode?: string;
  activeDeliveryMode?: string;
  renderMarkdown?: boolean;
  welcomeText?: string;
  dmPolicy?: string;
  allowFrom?: string[];
  defaultAccount?: string;
  retryConfig?: {
    maxRetries?: number;
    initialDelay?: number;
    maxDelay?: number;
    backoffMultiplier?: number;
  };
  asr?: {
    enabled?: boolean;
    appId?: string;
    secretId?: string;
    secretKey?: string;
    engineType?: string;
    timeoutMs?: number;
  };
  [key: string]: unknown;
}

export interface WechatMpAccountRecord {
  channelId: WechatMpChannelId;
  accountId: string;
  isDefault: boolean;
  defaultSelected: boolean;
  configured: boolean;
  canSendActive: boolean;
  raw: Record<string, unknown>;
  effective: Record<string, unknown>;
}

export interface WechatMpSettingsState {
  channelId: WechatMpChannelId;
  channel: {
    channelId: WechatMpChannelId;
    title: string;
    enabled: boolean;
    configured: boolean;
    defaultAccountId: string;
    accountCount: number;
    raw: Record<string, unknown>;
  } | null;
  defaultAccountId: string;
  accounts: WechatMpAccountRecord[];
  cache?: CachedStateMeta;
}

export type WeixinChannelId = 'openclaw-weixin';

export interface WeixinChannelConfig {
  enabled?: boolean;
  name?: string;
  baseUrl?: string;
  cdnBaseUrl?: string;
  routeTag?: number;
  logUploadUrl?: string;
  [key: string]: unknown;
}

export interface WeixinAccount extends WeixinChannelConfig {
  accountId: string;
  configured: boolean;
}

export interface WeixinSettingsState {
  channelId: WeixinChannelId;
  configPath: string;
  defaultAccount: WeixinAccount | null;
  accounts: WeixinAccount[];
  cache?: CachedStateMeta;
}

export type PluginStatus = 'loaded' | 'disabled' | 'error' | 'configured' | 'uninstalled';

export interface PluginRecord {
  pluginId: string;
  name: string;
  version?: string;
  description?: string;
  status: PluginStatus;
  enabled: boolean;
  installed: boolean;
  source?: string;
  origin?: string;
  installSpec?: string;
  installSource?: string;
  installPath?: string;
  error?: string;
}

export interface PluginStats {
  total: number;
  loaded: number;
  disabled: number;
  error: number;
  configuredOnly: number;
  uninstalled: number;
}

export interface PluginState {
  configPath: string;
  pluginsDir: string;
  customPluginsDirs: string[];
  sourceMode: 'cli' | 'fallback';
  warnings: string[];
  plugins: PluginRecord[];
  stats: PluginStats;
  cache?: CachedStateMeta;
}

export interface PluginActionResult {
  state: PluginState;
  message: string;
  stdout?: string;
  stderr?: string;
}

export interface AccountOption {
  accountId: string;
  label: string;
}

export interface RouteWorkspaceAgent {
  agentId: string;
  name: string;
  isDefault: boolean;
  exists: boolean;
  workspace: string;
  effectiveWorkspace: string;
  workspaceSource: 'explicit' | 'default' | 'runtime';
  modelPrimary: string;
  effectiveModelPrimary: string;
  modelFallbacks: string[];
  effectiveModelFallbacks: string[];
  modelSource: 'explicit' | 'default' | 'runtime';
  delegationEnabled: boolean;
  allowedSubagentIds: string[];
}

export interface RouteWorkspacePeer {
  kind: 'direct' | 'group' | 'channel';
  id: string;
}

export interface RouteWorkspaceBinding {
  bindingId: string;
  channelId: string;
  accountMode: 'default' | 'named' | 'any';
  accountId: string;
  accountSpecified: boolean;
  peer?: RouteWorkspacePeer;
  agentId: string;
  agentName: string;
  agentExists: boolean;
  workspace: string;
  effectiveWorkspace: string;
  workspaceSource: 'explicit' | 'default' | 'runtime';
  isDefaultAgent: boolean;
}

export type RouteWorkspaceSessionsVisibility = 'self' | 'tree' | 'agent' | 'all';

export interface RouteWorkspaceCollaboration {
  enabled: boolean;
  allowPatterns: string[];
  sessionsVisibility: RouteWorkspaceSessionsVisibility;
}

export interface RouteWorkspaceState {
  channels: string[];
  accountsByChannel: Record<string, AccountOption[]>;
  defaultAgentId: string;
  defaultWorkspace: string;
  collaboration: RouteWorkspaceCollaboration;
  agents: RouteWorkspaceAgent[];
  bindings: RouteWorkspaceBinding[];
}

export type WorkspaceDocFileName =
  | 'AGENTS.md'
  | 'SOUL.md'
  | 'TOOLS.md'
  | 'IDENTITY.md'
  | 'USER.md'
  | 'HEARTBEAT.md'
  | 'BOOTSTRAP.md';

export type WorkspaceDiscoverySource = 'config-default' | 'config-agent' | 'home-scan';

export interface WorkspaceDocFileSummary {
  name: WorkspaceDocFileName;
  path: string;
  exists: boolean;
  size?: number;
  updatedAt?: string;
}

export interface WorkspaceSummary {
  workspacePath: string;
  displayName: string;
  sources: WorkspaceDiscoverySource[];
  agentIds: string[];
  exists: boolean;
  bootstrapPresent: boolean;
  setupCompleted: boolean;
  fileCount: number;
  files: WorkspaceDocFileSummary[];
}

export interface WorkspaceDocOverview {
  rootHint: string;
  workspaces: WorkspaceSummary[];
}

export interface WorkspaceDocFileContent extends WorkspaceDocFileSummary {
  content: string;
}

export interface WorkspaceDocDetail {
  workspace: WorkspaceSummary;
  files: WorkspaceDocFileContent[];
}

export interface WorkspaceDocSaveInput {
  workspacePath: string;
  fileName: WorkspaceDocFileName;
  content: string;
}

export interface WorkspaceDocTranslateInput {
  workspacePath: string;
  fileName: WorkspaceDocFileName;
  content: string;
}

export interface WorkspaceDocTranslateResult {
  fileName: WorkspaceDocFileName;
  content: string;
  model: string;
  message: string;
}

export interface WorkspaceDocBuiltinTemplate {
  fileName: WorkspaceDocFileName;
  content: string;
  sourcePath: string;
  updatedAt?: string;
}

export interface AiModelInfo {
  providerId: string;
  modelId: string;
  fullName: string;
  name: string;
  api?: string;
  baseUrl?: string;
  apiKey?: string;
  contextWindow?: number;
  maxTokens?: number;
  reasoning?: boolean;
  input?: string[];
  isDefault?: boolean;
}

export interface AiConfigSnapshot {
  configPath: string;
  defaultModel: string;
  models: AiModelInfo[];
}

export type AiProviderPresetId = 'volcengine' | 'kimi' | 'custom';

export type AiProviderKeyAction = 'create' | 'fetch';

export interface AiProviderKeyResult {
  providerId: AiProviderPresetId;
  action: AiProviderKeyAction;
  apiKey?: string;
  opened?: boolean;
  needLogin?: boolean;
  noKeys?: boolean;
  message: string;
}

export interface AiSaveInput {
  providerId: string;
  baseUrl: string;
  apiKey: string;
  modelId: string;
  modelName?: string;
  api?: string;
  contextWindow?: number;
  maxTokens?: number;
  reasoning?: boolean;
  input?: string[];
  setDefault?: boolean;
}

export interface AiConnectionTestInput {
  model: string;
  apiKey: string;
  baseUrl: string;
  api?: string;
}

export interface ChannelMessageTestInput {
  channel: string;
  target: string;
  accountId?: string;
  message: string;
}

export interface ChannelMessageTestResult {
  success: boolean;
  message: string;
  stdout?: string;
  stderr?: string;
}

export interface ChannelRecentTargetsInput {
  channel: string;
  accountId?: string;
  limit?: number;
}

export interface ChannelRecentTargetRecord {
  channel: string;
  target: string;
  accountId?: string;
  updatedAt?: number;
  agentId?: string;
  sessionKey?: string;
}

export interface ChannelRecentTargetsResult {
  channel: string;
  accountId?: string;
  items: ChannelRecentTargetRecord[];
  warning?: string;
}

export interface InstallDependencyStatus {
  installed: boolean;
  version?: string;
  needUpdate?: boolean;
  detail?: string;
}

export interface InstallGatewayStatus {
  installed: boolean;
  running: boolean;
  detail?: string;
  configPath?: string;
  runtimeVersion?: string;
  port?: number;
  raw?: unknown;
}

export interface InstallCommandHint {
  id: string;
  label: string;
  command: string;
  description: string;
}

export interface InstallHostState {
  platform: string;
  arch: string;
  configPath: string;
  configExists: boolean;
  node: InstallDependencyStatus;
  npm: InstallDependencyStatus;
  git: InstallDependencyStatus;
  openclaw: InstallDependencyStatus;
  gateway: InstallGatewayStatus;
  manualCommands: InstallCommandHint[];
  cache?: CachedStateMeta;
}

export interface InstallActionResult {
  state: InstallHostState;
  message: string;
  stdout?: string;
  stderr?: string;
}

export type ConfigDiagnosticScope = 'ai' | 'channels' | 'agents' | 'gateway';

export type ConfigDiagnosticStatus = 'idle' | 'success' | 'warning' | 'error' | 'not_installed';

export interface ConfigDiagnosticItem {
  id: string;
  scope: ConfigDiagnosticScope;
  title: string;
  description: string;
  status: ConfigDiagnosticStatus;
  summary: string;
  details: string[];
  suggestions: string[];
  checkedAt?: string;
}

export interface ConfigDiagnosticsSummary {
  total: number;
  idle: number;
  success: number;
  warning: number;
  error: number;
  notInstalled: number;
  lastCheckedAt?: string;
}

export interface ConfigDiagnosticsState {
  configPath: string;
  items: ConfigDiagnosticItem[];
  summary: ConfigDiagnosticsSummary;
  cache?: CachedStateMeta;
}

export type ChannelPluginSettingsMenuKey = 'channels' | 'config';

export interface ChannelPluginSettingsTarget {
  menuKey: ChannelPluginSettingsMenuKey;
  tabKey: string;
  label: string;
}

export interface ChannelPlugin {
  id: string;
  order: number;
  name: string;
  packageName: string;
  installUrl: string;
  adminUrl?: string;
  installSourceType?: string;
  sourceDir?: string;
  isEnterprise: boolean;
  description?: string;
  channelKeys: string[];
  settingsTarget?: ChannelPluginSettingsTarget;
  detailDocId?: string;
  summary?: string;
  tags?: string[];
}

export interface ChannelPluginInstallStatus {
  installed: boolean;
  version?: string;
  latestVersion?: string;
  needUpdate?: boolean;
  pluginId?: string;
  state?: PluginStatus;
}

export interface ChannelPluginState {
  plugin: ChannelPlugin;
  status: ChannelPluginInstallStatus;
  enabled: boolean;
  configurable: boolean;
}

export interface ChannelPluginsState {
  plugins: ChannelPluginState[];
  cache?: CachedStateMeta;
}

export interface ChannelPluginActionResult {
  success: boolean;
  message: string;
  stdout?: string;
  stderr?: string;
}

export type ChannelPluginActionStreamEvent =
  | {
    type: 'status';
    message: string;
    timestamp: string;
  }
  | {
    type: 'stdout';
    chunk: string;
    timestamp: string;
  }
  | {
    type: 'stderr';
    chunk: string;
    timestamp: string;
  }
  | {
    type: 'result';
    result: ChannelPluginActionResult;
    timestamp: string;
  }
  | {
    type: 'error';
    message: string;
    timestamp: string;
  };

export interface ChannelPluginUpdateResult {
  hasUpdate: boolean;
  currentVersion?: string;
  latestVersion?: string;
  message: string;
}
