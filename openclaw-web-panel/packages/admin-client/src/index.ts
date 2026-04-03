import type {
  AdminAuthStatus,
  AboutDocument,
  AiConfigSnapshot,
  AiConnectionTestInput,
  ChannelRecentTargetsInput,
  ChannelRecentTargetsResult,
  ChannelMessageTestInput,
  ChannelMessageTestResult,
  AiProviderKeyAction,
  AiProviderKeyResult,
  AiSaveInput,
  ApiEnvelope,
  ApiErrorInfo,
  ChannelPluginActionResult,
  ChannelPluginActionStreamEvent,
  ChannelPluginUpdateResult,
  ChannelPluginsState,
  ConfigBackup,
  ConfigDiagnosticsState,
  ConfigEnvironment,
  ConfigEnvironmentState,
  ConfigSectionId,
  ConfigSectionSnapshot,
  ConfigSnapshot,
  DingtalkAutomationCreateResult,
  DingtalkAutomationCredentialResult,
  DingtalkAutomationLoginStatus,
  DingtalkAutomationOpenResult,
  FeishuChannelConfig,
  FeishuOnboardApplyOptions,
  FeishuOnboardApplyResult,
  FeishuOnboardSession,
  FeishuOnboardSessionSnapshot,
  FeishuOnboardStartOptions,
  FeishuGroupConfig,
  FeishuSettingsState,
  InstallActionResult,
  InstallHostState,
  ManualDocument,
  ManagedDingtalkChannelState,
  ManagedQqChannelState,
  ManagedWecomChannelId,
  ManagedWecomChannelState,
  PluginActionResult,
  PluginState,
  QqAutomationCreateResult,
  QqAutomationCredentialReadInput,
  QqAutomationCredentialResult,
  QqAutomationLoginStatus,
  QqAutomationOpenResult,
  RouteWorkspaceSessionsVisibility,
  RouteWorkspaceState,
  WorkspaceDocDetail,
  WorkspaceDocBuiltinTemplate,
  WorkspaceDocOverview,
  WorkspaceDocSaveInput,
  WorkspaceDocTranslateInput,
  WorkspaceDocTranslateResult,
  WechatMpChannelConfig,
  WechatMpSettingsState,
  WecomOnboardApplyOptions,
  WecomOnboardApplyResult,
  WecomOnboardSession,
  WecomOnboardSessionSnapshot,
  WeixinChannelConfig,
  WeixinSettingsState,
} from '@openclaw-web-panel/admin-contract';

export const ADMIN_CLIENT_UNAUTHORIZED_EVENT = 'openclaw-admin-unauthorized';

export class AdminApiError extends Error {
  readonly code?: string;
  readonly hints?: string[];
  readonly details?: unknown;

  constructor(
    message: string,
    public readonly status: number,
    errorInfo?: ApiErrorInfo,
  ) {
    super(message);
    this.name = 'AdminApiError';
    this.code = errorInfo?.code;
    this.hints = errorInfo?.hints;
    this.details = errorInfo?.details;
  }
}

export interface AdminMeta {
  configPath: string;
  activeEnvironmentId: string;
}

export interface AdminClient {
  getAuthStatus(): Promise<AdminAuthStatus>;
  login(username: string, password: string): Promise<AdminAuthStatus>;
  logout(): Promise<AdminAuthStatus>;
  getMeta(): Promise<AdminMeta>;
  getAboutDocument(): Promise<AboutDocument>;
  getManualDocument(): Promise<ManualDocument>;
  getConfigSnapshot(): Promise<ConfigSnapshot>;
  saveConfigRaw(raw: string): Promise<ConfigSnapshot>;
  getConfigSections(): Promise<ConfigSectionSnapshot[]>;
  saveConfigSection(sectionId: ConfigSectionId, raw: string): Promise<ConfigSectionSnapshot>;
  listConfigBackups(): Promise<ConfigBackup[]>;
  restoreConfigBackup(name: string): Promise<ConfigSnapshot>;
  getEnvironments(): Promise<ConfigEnvironmentState>;
  saveEnvironment(input: Partial<ConfigEnvironment>): Promise<ConfigEnvironmentState>;
  deleteEnvironment(environmentId: string): Promise<ConfigEnvironmentState>;
  activateEnvironment(environmentId: string): Promise<ConfigEnvironmentState>;
  pullEnvironment(environmentId: string): Promise<ConfigEnvironmentState>;
  pushEnvironment(environmentId: string): Promise<ConfigEnvironmentState>;
  restartEnvironmentGateway(environmentId: string): Promise<ConfigEnvironmentState>;
  getFeishuSettings(): Promise<FeishuSettingsState>;
  saveFeishuAccount(accountId: string, input: Partial<FeishuChannelConfig>): Promise<FeishuSettingsState>;
  deleteFeishuAccount(accountId: string): Promise<FeishuSettingsState>;
  setFeishuAccountEnabled(accountId: string, enabled: boolean): Promise<FeishuSettingsState>;
  saveFeishuGroup(accountId: string, groupId: string, input: Partial<FeishuGroupConfig>): Promise<FeishuSettingsState>;
  deleteFeishuGroup(accountId: string, groupId: string): Promise<FeishuSettingsState>;
  startFeishuOnboardSession(input?: FeishuOnboardStartOptions): Promise<FeishuOnboardSession>;
  getFeishuOnboardSession(sessionId: string, poll?: boolean): Promise<FeishuOnboardSessionSnapshot>;
  pollFeishuOnboardSession(sessionId: string): Promise<FeishuOnboardSessionSnapshot>;
  applyFeishuOnboardSession(
    sessionId: string,
    input?: FeishuOnboardApplyOptions,
  ): Promise<FeishuOnboardApplyResult>;
  cancelFeishuOnboardSession(sessionId: string): Promise<FeishuOnboardSession>;
  getManagedDingtalkChannel(): Promise<ManagedDingtalkChannelState>;
  saveManagedDingtalkChannel(input: Record<string, unknown>): Promise<ManagedDingtalkChannelState>;
  deleteManagedDingtalkChannel(): Promise<ManagedDingtalkChannelState>;
  saveManagedDingtalkAccount(accountId: string, input: Record<string, unknown>): Promise<ManagedDingtalkChannelState>;
  deleteManagedDingtalkAccount(accountId: string): Promise<ManagedDingtalkChannelState>;
  setManagedDingtalkAccountEnabled(accountId: string, enabled: boolean): Promise<ManagedDingtalkChannelState>;
  openDingtalkAutomationConsole(): Promise<DingtalkAutomationOpenResult>;
  getDingtalkAutomationLoginStatus(): Promise<DingtalkAutomationLoginStatus>;
  createDingtalkAutomationAccount(): Promise<DingtalkAutomationCreateResult>;
  readDingtalkAutomationCredentials(): Promise<DingtalkAutomationCredentialResult>;
  getManagedQqChannel(): Promise<ManagedQqChannelState>;
  saveManagedQqChannel(input: Record<string, unknown>): Promise<ManagedQqChannelState>;
  deleteManagedQqChannel(): Promise<ManagedQqChannelState>;
  saveManagedQqAccount(accountId: string, input: Record<string, unknown>): Promise<ManagedQqChannelState>;
  deleteManagedQqAccount(accountId: string): Promise<ManagedQqChannelState>;
  setManagedQqAccountEnabled(accountId: string, enabled: boolean): Promise<ManagedQqChannelState>;
  openQqAutomationConsole(): Promise<QqAutomationOpenResult>;
  getQqAutomationLoginStatus(): Promise<QqAutomationLoginStatus>;
  createQqAutomationRobot(): Promise<QqAutomationCreateResult>;
  readQqAutomationCredentials(input?: QqAutomationCredentialReadInput): Promise<QqAutomationCredentialResult>;
  getManagedWecomChannel(channelId: ManagedWecomChannelId): Promise<ManagedWecomChannelState>;
  saveManagedWecomChannel(channelId: ManagedWecomChannelId, input: Record<string, unknown>): Promise<ManagedWecomChannelState>;
  deleteManagedWecomChannel(channelId: ManagedWecomChannelId): Promise<ManagedWecomChannelState>;
  saveManagedWecomAccount(
    channelId: ManagedWecomChannelId,
    accountId: string,
    input: Record<string, unknown>,
  ): Promise<ManagedWecomChannelState>;
  deleteManagedWecomAccount(channelId: ManagedWecomChannelId, accountId: string): Promise<ManagedWecomChannelState>;
  setManagedWecomAccountEnabled(
    channelId: ManagedWecomChannelId,
    accountId: string,
    enabled: boolean,
  ): Promise<ManagedWecomChannelState>;
  startWecomOnboardSession(): Promise<WecomOnboardSession>;
  getWecomOnboardSession(sessionId: string, poll?: boolean): Promise<WecomOnboardSessionSnapshot>;
  applyWecomOnboardSession(sessionId: string, input?: WecomOnboardApplyOptions): Promise<WecomOnboardApplyResult>;
  cancelWecomOnboardSession(sessionId: string): Promise<WecomOnboardSession>;
  getWechatMpSettings(): Promise<WechatMpSettingsState>;
  saveWechatMpChannel(input: Partial<WechatMpChannelConfig>): Promise<WechatMpSettingsState>;
  deleteWechatMpChannel(): Promise<WechatMpSettingsState>;
  saveWechatMpAccount(accountId: string, input: Partial<WechatMpChannelConfig>): Promise<WechatMpSettingsState>;
  deleteWechatMpAccount(accountId: string): Promise<WechatMpSettingsState>;
  setWechatMpAccountEnabled(accountId: string, enabled: boolean): Promise<WechatMpSettingsState>;
  getWeixinSettings(): Promise<WeixinSettingsState>;
  saveWeixinDefault(input: Partial<WeixinChannelConfig>): Promise<WeixinSettingsState>;
  saveWeixinAccount(accountId: string, input: Partial<WeixinChannelConfig>): Promise<WeixinSettingsState>;
  deleteWeixinAccount(accountId: string): Promise<WeixinSettingsState>;
  setWeixinAccountEnabled(accountId: string, enabled: boolean): Promise<WeixinSettingsState>;
  sendChannelTestMessage(input: ChannelMessageTestInput): Promise<ChannelMessageTestResult>;
  getRecentChannelTargets(input: ChannelRecentTargetsInput): Promise<ChannelRecentTargetsResult>;
  getRouteWorkspaceState(): Promise<RouteWorkspaceState>;
  saveRouteWorkspaceAgent(input: {
    agentId?: string;
    name?: string;
    workspace?: string;
    modelPrimary?: string;
    modelFallbacks?: string[];
    delegationEnabled?: boolean;
    allowedSubagentIds?: string[];
  }): Promise<RouteWorkspaceState>;
  saveRouteWorkspaceCollaboration(input: {
    enabled?: boolean;
    allowPatterns?: string[];
    sessionsVisibility?: RouteWorkspaceSessionsVisibility;
  }): Promise<RouteWorkspaceState>;
  saveRouteWorkspaceBinding(input: {
    bindingId?: string;
    channelId?: string;
    agentId?: string;
    accountMode?: 'default' | 'named' | 'any';
    accountId?: string;
    peerKind?: string;
    peerId?: string;
  }): Promise<RouteWorkspaceState>;
  deleteRouteWorkspaceAgent(agentId: string): Promise<RouteWorkspaceState>;
  deleteRouteWorkspaceBinding(bindingId: string): Promise<RouteWorkspaceState>;
  getWorkspaceDocsOverview(): Promise<WorkspaceDocOverview>;
  getWorkspaceDocDetail(workspacePath: string): Promise<WorkspaceDocDetail>;
  getWorkspaceDocBuiltinTemplate(fileName: string): Promise<WorkspaceDocBuiltinTemplate>;
  saveWorkspaceDocFile(input: WorkspaceDocSaveInput): Promise<WorkspaceDocDetail>;
  translateWorkspaceDocFile(input: WorkspaceDocTranslateInput): Promise<WorkspaceDocTranslateResult>;
  getAiSnapshot(): Promise<AiConfigSnapshot>;
  saveAiModel(input: AiSaveInput): Promise<AiConfigSnapshot>;
  setDefaultAiModel(fullName: string): Promise<AiConfigSnapshot>;
  deleteAiModel(fullName: string): Promise<AiConfigSnapshot>;
  deleteAiProvider(providerId: string): Promise<AiConfigSnapshot>;
  testAiConnection(input: AiConnectionTestInput): Promise<{ success: boolean; message: string }>;
  runAiProviderKeyAction(providerId: 'volcengine' | 'kimi', action: AiProviderKeyAction): Promise<AiProviderKeyResult>;
  getPluginState(): Promise<PluginState>;
  refreshPluginState(): Promise<PluginState>;
  installPlugin(pluginName: string): Promise<PluginActionResult>;
  enablePlugin(pluginId: string): Promise<PluginActionResult>;
  disablePlugin(pluginId: string): Promise<PluginActionResult>;
  uninstallPlugin(pluginId: string, keepFiles?: boolean): Promise<PluginActionResult>;
  getConfigDiagnosticsState(): Promise<ConfigDiagnosticsState>;
  refreshConfigDiagnosticsState(): Promise<ConfigDiagnosticsState>;
  runConfigDiagnostics(checkIds?: string[]): Promise<ConfigDiagnosticsState>;
  getInstallState(): Promise<InstallHostState>;
  refreshInstallState(): Promise<InstallHostState>;
  configureInstallGitMirror(): Promise<InstallActionResult>;
  installOrUpgradeOpenClaw(useGitMirror?: boolean): Promise<InstallActionResult>;
  initializeInstallConfig(force?: boolean): Promise<InstallActionResult>;
  runInstallGatewayAction(action: 'install' | 'start' | 'stop' | 'restart'): Promise<InstallActionResult>;
  getChannelPluginsState(): Promise<ChannelPluginsState>;
  refreshChannelPluginsState(): Promise<ChannelPluginsState>;
  installChannelPlugin(packageName: string): Promise<ChannelPluginActionResult>;
  enableChannelPlugin(pluginId: string): Promise<ChannelPluginActionResult>;
  disableChannelPlugin(pluginId: string): Promise<ChannelPluginActionResult>;
  uninstallChannelPlugin(pluginId: string): Promise<ChannelPluginActionResult>;
  cleanupChannelPlugin(pluginId: string): Promise<ChannelPluginActionResult>;
  checkChannelPluginUpdate(pluginId: string): Promise<ChannelPluginUpdateResult>;
  updateChannelPlugin(pluginId: string): Promise<ChannelPluginActionResult>;
  streamUpdateChannelPlugin(
    pluginId: string,
    onEvent?: (event: ChannelPluginActionStreamEvent) => void,
  ): Promise<ChannelPluginActionResult>;
}

export class HttpAdminClient implements AdminClient {
  constructor(private readonly baseUrl = '/api') {}

  async getAuthStatus(): Promise<AdminAuthStatus> {
    return this.request<AdminAuthStatus>('/auth/status', undefined, { emitUnauthorizedEvent: false });
  }

  async login(username: string, password: string): Promise<AdminAuthStatus> {
    return this.request<AdminAuthStatus>(
      '/auth/login',
      {
        method: 'POST',
        body: JSON.stringify({ username, password }),
      },
      { emitUnauthorizedEvent: false },
    );
  }

  async logout(): Promise<AdminAuthStatus> {
    return this.request<AdminAuthStatus>(
      '/auth/logout',
      {
        method: 'POST',
      },
      { emitUnauthorizedEvent: false },
    );
  }

  async getMeta(): Promise<AdminMeta> {
    return this.request<AdminMeta>('/meta');
  }

  async getAboutDocument(): Promise<AboutDocument> {
    return this.request<AboutDocument>('/about');
  }

  async getManualDocument(): Promise<ManualDocument> {
    return this.request<ManualDocument>('/manual');
  }

  async getConfigSnapshot(): Promise<ConfigSnapshot> {
    return this.request<ConfigSnapshot>('/config/snapshot');
  }

  async saveConfigRaw(raw: string): Promise<ConfigSnapshot> {
    return this.request<ConfigSnapshot>('/config/raw', {
      method: 'POST',
      body: JSON.stringify({ raw }),
    });
  }

  async getConfigSections(): Promise<ConfigSectionSnapshot[]> {
    return this.request<ConfigSectionSnapshot[]>('/config/sections');
  }

  async saveConfigSection(sectionId: ConfigSectionId, raw: string): Promise<ConfigSectionSnapshot> {
    return this.request<ConfigSectionSnapshot>(`/config/sections/${encodeURIComponent(sectionId)}`, {
      method: 'POST',
      body: JSON.stringify({ raw }),
    });
  }

  async listConfigBackups(): Promise<ConfigBackup[]> {
    return this.request<ConfigBackup[]>('/config/backups');
  }

  async restoreConfigBackup(name: string): Promise<ConfigSnapshot> {
    return this.request<ConfigSnapshot>('/config/restore', {
      method: 'POST',
      body: JSON.stringify({ name }),
    });
  }

  async getEnvironments(): Promise<ConfigEnvironmentState> {
    return this.request<ConfigEnvironmentState>('/environments');
  }

  async saveEnvironment(input: Partial<ConfigEnvironment>): Promise<ConfigEnvironmentState> {
    return this.request<ConfigEnvironmentState>('/environments', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async deleteEnvironment(environmentId: string): Promise<ConfigEnvironmentState> {
    return this.request<ConfigEnvironmentState>(`/environments/${encodeURIComponent(environmentId)}`, {
      method: 'DELETE',
    });
  }

  async activateEnvironment(environmentId: string): Promise<ConfigEnvironmentState> {
    return this.request<ConfigEnvironmentState>(`/environments/${encodeURIComponent(environmentId)}/activate`, {
      method: 'POST',
    });
  }

  async pullEnvironment(environmentId: string): Promise<ConfigEnvironmentState> {
    return this.request<ConfigEnvironmentState>(`/environments/${encodeURIComponent(environmentId)}/pull`, {
      method: 'POST',
    });
  }

  async pushEnvironment(environmentId: string): Promise<ConfigEnvironmentState> {
    return this.request<ConfigEnvironmentState>(`/environments/${encodeURIComponent(environmentId)}/push`, {
      method: 'POST',
    });
  }

  async restartEnvironmentGateway(environmentId: string): Promise<ConfigEnvironmentState> {
    return this.request<ConfigEnvironmentState>(`/environments/${encodeURIComponent(environmentId)}/restart`, {
      method: 'POST',
    });
  }

  async getFeishuSettings(): Promise<FeishuSettingsState> {
    return this.request<FeishuSettingsState>('/feishu');
  }

  async saveFeishuAccount(
    accountId: string,
    input: Partial<FeishuChannelConfig>,
  ): Promise<FeishuSettingsState> {
    return this.request<FeishuSettingsState>(`/feishu/accounts/${encodeURIComponent(accountId)}`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async deleteFeishuAccount(accountId: string): Promise<FeishuSettingsState> {
    return this.request<FeishuSettingsState>(`/feishu/accounts/${encodeURIComponent(accountId)}`, {
      method: 'DELETE',
    });
  }

  async setFeishuAccountEnabled(accountId: string, enabled: boolean): Promise<FeishuSettingsState> {
    return this.request<FeishuSettingsState>(`/feishu/accounts/${encodeURIComponent(accountId)}/enabled`, {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    });
  }

  async saveFeishuGroup(
    accountId: string,
    groupId: string,
    input: Partial<FeishuGroupConfig>,
  ): Promise<FeishuSettingsState> {
    return this.request<FeishuSettingsState>(
      `/feishu/accounts/${encodeURIComponent(accountId)}/groups/${encodeURIComponent(groupId)}`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
  }

  async deleteFeishuGroup(accountId: string, groupId: string): Promise<FeishuSettingsState> {
    return this.request<FeishuSettingsState>(
      `/feishu/accounts/${encodeURIComponent(accountId)}/groups/${encodeURIComponent(groupId)}`,
      {
        method: 'DELETE',
      },
    );
  }

  async startFeishuOnboardSession(input: FeishuOnboardStartOptions = {}): Promise<FeishuOnboardSession> {
    return this.request<FeishuOnboardSession>('/feishu/onboard/sessions', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async getFeishuOnboardSession(
    sessionId: string,
    poll = true,
  ): Promise<FeishuOnboardSessionSnapshot> {
    const query = poll ? '' : '?poll=false';
    return this.request<FeishuOnboardSessionSnapshot>(
      `/feishu/onboard/sessions/${encodeURIComponent(sessionId)}${query}`,
    );
  }

  async pollFeishuOnboardSession(sessionId: string): Promise<FeishuOnboardSessionSnapshot> {
    return this.request<FeishuOnboardSessionSnapshot>(
      `/feishu/onboard/sessions/${encodeURIComponent(sessionId)}/poll`,
      {
        method: 'POST',
      },
    );
  }

  async applyFeishuOnboardSession(
    sessionId: string,
    input: FeishuOnboardApplyOptions = {},
  ): Promise<FeishuOnboardApplyResult> {
    return this.request<FeishuOnboardApplyResult>(
      `/feishu/onboard/sessions/${encodeURIComponent(sessionId)}/apply`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
  }

  async cancelFeishuOnboardSession(sessionId: string): Promise<FeishuOnboardSession> {
    return this.request<FeishuOnboardSession>(`/feishu/onboard/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    });
  }

  async getManagedDingtalkChannel(): Promise<ManagedDingtalkChannelState> {
    return this.request<ManagedDingtalkChannelState>('/dingtalk');
  }

  async saveManagedDingtalkChannel(input: Record<string, unknown>): Promise<ManagedDingtalkChannelState> {
    return this.request<ManagedDingtalkChannelState>('/dingtalk', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async deleteManagedDingtalkChannel(): Promise<ManagedDingtalkChannelState> {
    return this.request<ManagedDingtalkChannelState>('/dingtalk', {
      method: 'DELETE',
    });
  }

  async saveManagedDingtalkAccount(
    accountId: string,
    input: Record<string, unknown>,
  ): Promise<ManagedDingtalkChannelState> {
    return this.request<ManagedDingtalkChannelState>(`/dingtalk/accounts/${encodeURIComponent(accountId)}`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async deleteManagedDingtalkAccount(accountId: string): Promise<ManagedDingtalkChannelState> {
    return this.request<ManagedDingtalkChannelState>(`/dingtalk/accounts/${encodeURIComponent(accountId)}`, {
      method: 'DELETE',
    });
  }

  async setManagedDingtalkAccountEnabled(
    accountId: string,
    enabled: boolean,
  ): Promise<ManagedDingtalkChannelState> {
    return this.request<ManagedDingtalkChannelState>(`/dingtalk/accounts/${encodeURIComponent(accountId)}/enabled`, {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    });
  }

  async openDingtalkAutomationConsole(): Promise<DingtalkAutomationOpenResult> {
    return this.request<DingtalkAutomationOpenResult>('/dingtalk/automation/open', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  async getDingtalkAutomationLoginStatus(): Promise<DingtalkAutomationLoginStatus> {
    return this.request<DingtalkAutomationLoginStatus>('/dingtalk/automation/login');
  }

  async createDingtalkAutomationAccount(): Promise<DingtalkAutomationCreateResult> {
    return this.request<DingtalkAutomationCreateResult>('/dingtalk/automation/account', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  async readDingtalkAutomationCredentials(): Promise<DingtalkAutomationCredentialResult> {
    return this.request<DingtalkAutomationCredentialResult>('/dingtalk/automation/credentials', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  async getManagedQqChannel(): Promise<ManagedQqChannelState> {
    return this.request<ManagedQqChannelState>('/qq');
  }

  async saveManagedQqChannel(input: Record<string, unknown>): Promise<ManagedQqChannelState> {
    return this.request<ManagedQqChannelState>('/qq', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async deleteManagedQqChannel(): Promise<ManagedQqChannelState> {
    return this.request<ManagedQqChannelState>('/qq', {
      method: 'DELETE',
    });
  }

  async saveManagedQqAccount(
    accountId: string,
    input: Record<string, unknown>,
  ): Promise<ManagedQqChannelState> {
    return this.request<ManagedQqChannelState>(`/qq/accounts/${encodeURIComponent(accountId)}`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async deleteManagedQqAccount(accountId: string): Promise<ManagedQqChannelState> {
    return this.request<ManagedQqChannelState>(`/qq/accounts/${encodeURIComponent(accountId)}`, {
      method: 'DELETE',
    });
  }

  async setManagedQqAccountEnabled(accountId: string, enabled: boolean): Promise<ManagedQqChannelState> {
    return this.request<ManagedQqChannelState>(`/qq/accounts/${encodeURIComponent(accountId)}/enabled`, {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    });
  }

  async openQqAutomationConsole(): Promise<QqAutomationOpenResult> {
    return this.request<QqAutomationOpenResult>('/qq/automation/open', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  async getQqAutomationLoginStatus(): Promise<QqAutomationLoginStatus> {
    return this.request<QqAutomationLoginStatus>('/qq/automation/login');
  }

  async createQqAutomationRobot(): Promise<QqAutomationCreateResult> {
    return this.request<QqAutomationCreateResult>('/qq/automation/robot', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  async readQqAutomationCredentials(input: QqAutomationCredentialReadInput = {}): Promise<QqAutomationCredentialResult> {
    return this.request<QqAutomationCredentialResult>('/qq/automation/credentials', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async getManagedWecomChannel(channelId: ManagedWecomChannelId): Promise<ManagedWecomChannelState> {
    return this.request<ManagedWecomChannelState>(`/wecom/${encodeURIComponent(channelId)}`);
  }

  async saveManagedWecomChannel(
    channelId: ManagedWecomChannelId,
    input: Record<string, unknown>,
  ): Promise<ManagedWecomChannelState> {
    return this.request<ManagedWecomChannelState>(`/wecom/${encodeURIComponent(channelId)}`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async deleteManagedWecomChannel(channelId: ManagedWecomChannelId): Promise<ManagedWecomChannelState> {
    return this.request<ManagedWecomChannelState>(`/wecom/${encodeURIComponent(channelId)}`, {
      method: 'DELETE',
    });
  }

  async saveManagedWecomAccount(
    channelId: ManagedWecomChannelId,
    accountId: string,
    input: Record<string, unknown>,
  ): Promise<ManagedWecomChannelState> {
    return this.request<ManagedWecomChannelState>(
      `/wecom/${encodeURIComponent(channelId)}/accounts/${encodeURIComponent(accountId)}`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
  }

  async deleteManagedWecomAccount(
    channelId: ManagedWecomChannelId,
    accountId: string,
  ): Promise<ManagedWecomChannelState> {
    return this.request<ManagedWecomChannelState>(
      `/wecom/${encodeURIComponent(channelId)}/accounts/${encodeURIComponent(accountId)}`,
      {
        method: 'DELETE',
      },
    );
  }

  async setManagedWecomAccountEnabled(
    channelId: ManagedWecomChannelId,
    accountId: string,
    enabled: boolean,
  ): Promise<ManagedWecomChannelState> {
    return this.request<ManagedWecomChannelState>(
      `/wecom/${encodeURIComponent(channelId)}/accounts/${encodeURIComponent(accountId)}/enabled`,
      {
        method: 'POST',
        body: JSON.stringify({ enabled }),
      },
    );
  }

  async startWecomOnboardSession(): Promise<WecomOnboardSession> {
    return this.request<WecomOnboardSession>('/wecom/onboard/sessions', {
      method: 'POST',
      body: JSON.stringify({}),
    });
  }

  async getWecomOnboardSession(
    sessionId: string,
    poll = true,
  ): Promise<WecomOnboardSessionSnapshot> {
    const query = poll ? '' : '?poll=false';
    return this.request<WecomOnboardSessionSnapshot>(
      `/wecom/onboard/sessions/${encodeURIComponent(sessionId)}${query}`,
    );
  }

  async applyWecomOnboardSession(
    sessionId: string,
    input: WecomOnboardApplyOptions = {},
  ): Promise<WecomOnboardApplyResult> {
    return this.request<WecomOnboardApplyResult>(
      `/wecom/onboard/sessions/${encodeURIComponent(sessionId)}/apply`,
      {
        method: 'POST',
        body: JSON.stringify(input),
      },
    );
  }

  async cancelWecomOnboardSession(sessionId: string): Promise<WecomOnboardSession> {
    return this.request<WecomOnboardSession>(`/wecom/onboard/sessions/${encodeURIComponent(sessionId)}`, {
      method: 'DELETE',
    });
  }

  async getWechatMpSettings(): Promise<WechatMpSettingsState> {
    return this.request<WechatMpSettingsState>('/wechat-mp');
  }

  async saveWechatMpChannel(input: Partial<WechatMpChannelConfig>): Promise<WechatMpSettingsState> {
    return this.request<WechatMpSettingsState>('/wechat-mp', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async deleteWechatMpChannel(): Promise<WechatMpSettingsState> {
    return this.request<WechatMpSettingsState>('/wechat-mp', {
      method: 'DELETE',
    });
  }

  async saveWechatMpAccount(
    accountId: string,
    input: Partial<WechatMpChannelConfig>,
  ): Promise<WechatMpSettingsState> {
    return this.request<WechatMpSettingsState>(`/wechat-mp/accounts/${encodeURIComponent(accountId)}`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async deleteWechatMpAccount(accountId: string): Promise<WechatMpSettingsState> {
    return this.request<WechatMpSettingsState>(`/wechat-mp/accounts/${encodeURIComponent(accountId)}`, {
      method: 'DELETE',
    });
  }

  async setWechatMpAccountEnabled(accountId: string, enabled: boolean): Promise<WechatMpSettingsState> {
    return this.request<WechatMpSettingsState>(`/wechat-mp/accounts/${encodeURIComponent(accountId)}/enabled`, {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    });
  }

  async getWeixinSettings(): Promise<WeixinSettingsState> {
    return this.request<WeixinSettingsState>('/weixin');
  }

  async saveWeixinDefault(input: Partial<WeixinChannelConfig>): Promise<WeixinSettingsState> {
    return this.request<WeixinSettingsState>('/weixin/default', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async saveWeixinAccount(
    accountId: string,
    input: Partial<WeixinChannelConfig>,
  ): Promise<WeixinSettingsState> {
    return this.request<WeixinSettingsState>(`/weixin/accounts/${encodeURIComponent(accountId)}`, {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async deleteWeixinAccount(accountId: string): Promise<WeixinSettingsState> {
    return this.request<WeixinSettingsState>(`/weixin/accounts/${encodeURIComponent(accountId)}`, {
      method: 'DELETE',
    });
  }

  async setWeixinAccountEnabled(accountId: string, enabled: boolean): Promise<WeixinSettingsState> {
    return this.request<WeixinSettingsState>(`/weixin/accounts/${encodeURIComponent(accountId)}/enabled`, {
      method: 'POST',
      body: JSON.stringify({ enabled }),
    });
  }

  async sendChannelTestMessage(input: ChannelMessageTestInput): Promise<ChannelMessageTestResult> {
    return this.request<ChannelMessageTestResult>('/message/test-send', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async getRecentChannelTargets(input: ChannelRecentTargetsInput): Promise<ChannelRecentTargetsResult> {
    return this.request<ChannelRecentTargetsResult>('/message/recent-targets', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async getRouteWorkspaceState(): Promise<RouteWorkspaceState> {
    return this.request<RouteWorkspaceState>('/route-workspace');
  }

  async saveRouteWorkspaceAgent(input: {
    agentId?: string;
    name?: string;
    workspace?: string;
    modelPrimary?: string;
    modelFallbacks?: string[];
    delegationEnabled?: boolean;
    allowedSubagentIds?: string[];
  }): Promise<RouteWorkspaceState> {
    return this.request<RouteWorkspaceState>('/route-workspace/agents', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async saveRouteWorkspaceCollaboration(input: {
    enabled?: boolean;
    allowPatterns?: string[];
    sessionsVisibility?: RouteWorkspaceSessionsVisibility;
  }): Promise<RouteWorkspaceState> {
    return this.request<RouteWorkspaceState>('/route-workspace/collaboration', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async saveRouteWorkspaceBinding(input: {
    bindingId?: string;
    channelId?: string;
    agentId?: string;
    accountMode?: 'default' | 'named' | 'any';
    accountId?: string;
    peerKind?: string;
    peerId?: string;
  }): Promise<RouteWorkspaceState> {
    return this.request<RouteWorkspaceState>('/route-workspace/bindings', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async deleteRouteWorkspaceAgent(agentId: string): Promise<RouteWorkspaceState> {
    return this.request<RouteWorkspaceState>(`/route-workspace/agents/${encodeURIComponent(agentId)}`, {
      method: 'DELETE',
    });
  }

  async deleteRouteWorkspaceBinding(bindingId: string): Promise<RouteWorkspaceState> {
    return this.request<RouteWorkspaceState>(`/route-workspace/bindings/${encodeURIComponent(bindingId)}`, {
      method: 'DELETE',
    });
  }

  async getWorkspaceDocsOverview(): Promise<WorkspaceDocOverview> {
    return this.request<WorkspaceDocOverview>('/workspace-docs');
  }

  async getWorkspaceDocDetail(workspacePath: string): Promise<WorkspaceDocDetail> {
    return this.request<WorkspaceDocDetail>(`/workspace-docs/detail?workspacePath=${encodeURIComponent(workspacePath)}`);
  }

  async getWorkspaceDocBuiltinTemplate(fileName: string): Promise<WorkspaceDocBuiltinTemplate> {
    return this.request<WorkspaceDocBuiltinTemplate>(
      `/workspace-docs/builtin-template?fileName=${encodeURIComponent(fileName)}`,
    );
  }

  async saveWorkspaceDocFile(input: WorkspaceDocSaveInput): Promise<WorkspaceDocDetail> {
    return this.request<WorkspaceDocDetail>('/workspace-docs/save', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async translateWorkspaceDocFile(input: WorkspaceDocTranslateInput): Promise<WorkspaceDocTranslateResult> {
    return this.request<WorkspaceDocTranslateResult>('/workspace-docs/translate', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async getAiSnapshot(): Promise<AiConfigSnapshot> {
    return this.request<AiConfigSnapshot>('/ai');
  }

  async saveAiModel(input: AiSaveInput): Promise<AiConfigSnapshot> {
    return this.request<AiConfigSnapshot>('/ai/models', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async setDefaultAiModel(fullName: string): Promise<AiConfigSnapshot> {
    return this.request<AiConfigSnapshot>('/ai/default', {
      method: 'POST',
      body: JSON.stringify({ fullName }),
    });
  }

  async deleteAiModel(fullName: string): Promise<AiConfigSnapshot> {
    return this.request<AiConfigSnapshot>(`/ai/models/${encodeURIComponent(fullName)}`, {
      method: 'DELETE',
    });
  }

  async deleteAiProvider(providerId: string): Promise<AiConfigSnapshot> {
    return this.request<AiConfigSnapshot>(`/ai/providers/${encodeURIComponent(providerId)}`, {
      method: 'DELETE',
    });
  }

  async testAiConnection(input: AiConnectionTestInput): Promise<{ success: boolean; message: string }> {
    return this.request<{ success: boolean; message: string }>('/ai/test-connection', {
      method: 'POST',
      body: JSON.stringify(input),
    });
  }

  async runAiProviderKeyAction(
    providerId: 'volcengine' | 'kimi',
    action: AiProviderKeyAction,
  ): Promise<AiProviderKeyResult> {
    return this.request<AiProviderKeyResult>(`/ai/providers/${encodeURIComponent(providerId)}/key`, {
      method: 'POST',
      body: JSON.stringify({ action }),
    });
  }

  async getPluginState(): Promise<PluginState> {
    return this.request<PluginState>('/plugins');
  }

  async refreshPluginState(): Promise<PluginState> {
    return this.request<PluginState>('/plugins/refresh', {
      method: 'POST',
    });
  }

  async installPlugin(pluginName: string): Promise<PluginActionResult> {
    return this.request<PluginActionResult>('/plugins/install', {
      method: 'POST',
      body: JSON.stringify({ pluginName }),
    });
  }

  async enablePlugin(pluginId: string): Promise<PluginActionResult> {
    return this.request<PluginActionResult>(`/plugins/${encodeURIComponent(pluginId)}/enable`, {
      method: 'POST',
    });
  }

  async disablePlugin(pluginId: string): Promise<PluginActionResult> {
    return this.request<PluginActionResult>(`/plugins/${encodeURIComponent(pluginId)}/disable`, {
      method: 'POST',
    });
  }

  async uninstallPlugin(pluginId: string, keepFiles = false): Promise<PluginActionResult> {
    return this.request<PluginActionResult>(`/plugins/${encodeURIComponent(pluginId)}/uninstall`, {
      method: 'POST',
      body: JSON.stringify({ keepFiles }),
    });
  }

  async getConfigDiagnosticsState(): Promise<ConfigDiagnosticsState> {
    return this.request<ConfigDiagnosticsState>('/diagnostics');
  }

  async refreshConfigDiagnosticsState(): Promise<ConfigDiagnosticsState> {
    return this.request<ConfigDiagnosticsState>('/diagnostics/refresh', {
      method: 'POST',
    });
  }

  async runConfigDiagnostics(checkIds?: string[]): Promise<ConfigDiagnosticsState> {
    return this.request<ConfigDiagnosticsState>('/diagnostics/run', {
      method: 'POST',
      body: JSON.stringify({ checkIds }),
    });
  }

  async getInstallState(): Promise<InstallHostState> {
    return this.request<InstallHostState>('/install');
  }

  async refreshInstallState(): Promise<InstallHostState> {
    return this.request<InstallHostState>('/install/refresh', {
      method: 'POST',
    });
  }

  async configureInstallGitMirror(): Promise<InstallActionResult> {
    return this.request<InstallActionResult>('/install/git-mirror', {
      method: 'POST',
    });
  }

  async installOrUpgradeOpenClaw(useGitMirror = false): Promise<InstallActionResult> {
    return this.request<InstallActionResult>('/install/openclaw', {
      method: 'POST',
      body: JSON.stringify({ useGitMirror }),
    });
  }

  async initializeInstallConfig(force = false): Promise<InstallActionResult> {
    return this.request<InstallActionResult>('/install/config/init', {
      method: 'POST',
      body: JSON.stringify({ force }),
    });
  }

  async runInstallGatewayAction(
    action: 'install' | 'start' | 'stop' | 'restart',
  ): Promise<InstallActionResult> {
    return this.request<InstallActionResult>(`/install/gateway/${encodeURIComponent(action)}`, {
      method: 'POST',
    });
  }

  async getChannelPluginsState(): Promise<ChannelPluginsState> {
    return this.request<ChannelPluginsState>('/channel-plugins');
  }

  async refreshChannelPluginsState(): Promise<ChannelPluginsState> {
    return this.request<ChannelPluginsState>('/channel-plugins/refresh', {
      method: 'POST',
    });
  }

  async installChannelPlugin(packageName: string): Promise<ChannelPluginActionResult> {
    return this.request<ChannelPluginActionResult>('/channel-plugins/install', {
      method: 'POST',
      body: JSON.stringify({ packageName }),
    });
  }

  async enableChannelPlugin(pluginId: string): Promise<ChannelPluginActionResult> {
    return this.request<ChannelPluginActionResult>(
      `/channel-plugins/${encodeURIComponent(pluginId)}/enable`,
      {
        method: 'POST',
      },
    );
  }

  async disableChannelPlugin(pluginId: string): Promise<ChannelPluginActionResult> {
    return this.request<ChannelPluginActionResult>(
      `/channel-plugins/${encodeURIComponent(pluginId)}/disable`,
      {
        method: 'POST',
      },
    );
  }

  async uninstallChannelPlugin(pluginId: string): Promise<ChannelPluginActionResult> {
    return this.request<ChannelPluginActionResult>(`/channel-plugins/${encodeURIComponent(pluginId)}/uninstall`, {
      method: 'POST',
    });
  }

  async cleanupChannelPlugin(pluginId: string): Promise<ChannelPluginActionResult> {
    return this.request<ChannelPluginActionResult>(`/channel-plugins/${encodeURIComponent(pluginId)}/cleanup`, {
      method: 'POST',
    });
  }

  async checkChannelPluginUpdate(pluginId: string): Promise<ChannelPluginUpdateResult> {
    return this.request<ChannelPluginUpdateResult>(`/channel-plugins/${encodeURIComponent(pluginId)}/check-update`, {
      method: 'POST',
    });
  }

  async updateChannelPlugin(pluginId: string): Promise<ChannelPluginActionResult> {
    return this.request<ChannelPluginActionResult>(`/channel-plugins/${encodeURIComponent(pluginId)}/update`, {
      method: 'POST',
    });
  }

  async streamUpdateChannelPlugin(
    pluginId: string,
    onEvent?: (event: ChannelPluginActionStreamEvent) => void,
  ): Promise<ChannelPluginActionResult> {
    const response = await fetch(`${this.baseUrl}/channel-plugins/${encodeURIComponent(pluginId)}/update/stream`, {
      method: 'POST',
      credentials: 'include',
      headers: {
        Accept: 'application/x-ndjson',
      },
    });

    if (!response.ok) {
      let payload: ApiEnvelope<never> | null = null;
      try {
        payload = await response.json() as ApiEnvelope<never>;
      } catch {
        payload = null;
      }

      const errorInfo = payload?.errorInfo;
      throw new AdminApiError(
        errorInfo?.message || payload?.error || payload?.message || 'Request failed',
        response.status,
        errorInfo,
      );
    }

    if (!response.body) {
      throw new Error('Streaming response body is not available');
    }

    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let finalResult: ChannelPluginActionResult | null = null;
    let streamError: string | null = null;

    const processBuffer = (flush = false) => {
      const segments = buffer.split(/\r?\n/u);
      if (!flush) {
        buffer = segments.pop() || '';
      } else {
        buffer = '';
      }

      for (const segment of segments) {
        const line = segment.trim();
        if (!line) {
          continue;
        }

        const event = JSON.parse(line) as ChannelPluginActionStreamEvent;
        onEvent?.(event);

        if (event.type === 'result') {
          finalResult = event.result;
        } else if (event.type === 'error') {
          streamError = event.message;
        }
      }
    };

    while (true) {
      const { done, value } = await reader.read();
      if (done) {
        break;
      }

      buffer += decoder.decode(value, { stream: true });
      processBuffer(false);
    }

    buffer += decoder.decode();
    processBuffer(true);

    if (streamError) {
      throw new Error(streamError);
    }

    if (!finalResult) {
      throw new Error('Channel plugin update stream ended without a final result');
    }

    return finalResult;
  }

  private async request<T>(
    pathname: string,
    init?: RequestInit,
    options?: { emitUnauthorizedEvent?: boolean },
  ): Promise<T> {
    const response = await fetch(`${this.baseUrl}${pathname}`, {
      ...init,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(init?.headers || {}),
      },
    });

    let payload: ApiEnvelope<T> | null = null;
    try {
      payload = await response.json() as ApiEnvelope<T>;
    } catch {
      payload = null;
    }

    if (!response.ok || !payload?.success) {
      if (response.status === 401 && options?.emitUnauthorizedEvent !== false && typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent(ADMIN_CLIENT_UNAUTHORIZED_EVENT));
      }

      const errorInfo = payload?.errorInfo;
      throw new AdminApiError(
        errorInfo?.message || payload?.error || payload?.message || 'Request failed',
        response.status,
        errorInfo,
      );
    }

    return (payload as ApiEnvelope<T>).data as T;
  }
}
