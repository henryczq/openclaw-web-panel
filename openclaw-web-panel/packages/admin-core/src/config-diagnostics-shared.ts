import type {
  AiConfigSnapshot,
  ChannelPluginState,
  ChannelPluginsState,
  ConfigDiagnosticItem,
  ConfigDiagnosticScope,
  ConfigDiagnosticStatus,
  FeishuSettingsState,
  InstallHostState,
  ManagedDingtalkChannelState,
  ManagedQqChannelState,
  ManagedWecomChannelId,
  ManagedWecomChannelState,
  PluginRecord,
  RouteWorkspaceState,
  WechatMpSettingsState,
  WeixinSettingsState,
} from '@openclaw-web-panel/admin-contract';

export type MutableConfig = Record<string, unknown> & {
  models?: {
    providers?: Record<string, unknown>;
  };
  agents?: {
    list?: Array<Record<string, unknown>>;
    defaults?: {
      workspace?: unknown;
      model?: {
        primary?: unknown;
      };
      models?: Record<string, unknown>;
    };
  };
  gateway?: Record<string, unknown>;
};

export type DiagnosticDefinition = {
  id: string;
  scope: ConfigDiagnosticScope;
  title: string;
  description: string;
  run: (context: DiagnosticRunContext) => Promise<ConfigDiagnosticItem>;
};

export type DiagnosticRunContext = {
  parsedConfig?: MutableConfig;
  parsedConfigError?: Error;
  aiSnapshot?: AiConfigSnapshot;
  channelPluginsState?: ChannelPluginsState;
  installState?: InstallHostState;
  routeWorkspaceState?: RouteWorkspaceState;
  feishuState?: FeishuSettingsState;
  dingtalkState?: ManagedDingtalkChannelState;
  qqState?: ManagedQqChannelState;
  wecomStates?: Partial<Record<ManagedWecomChannelId, ManagedWecomChannelState>>;
  wechatMpState?: WechatMpSettingsState;
  weixinState?: WeixinSettingsState;
};

export type PluginDiagnosticResult = {
  shouldSkipConfigValidation: boolean;
  status?: ConfigDiagnosticStatus;
};

export type ConfigDiagnosticsApi = {
  getParsedConfig: (context: DiagnosticRunContext) => Promise<MutableConfig>;
  getAiSnapshot: (context: DiagnosticRunContext) => Promise<AiConfigSnapshot>;
  getChannelPluginById: (
    context: DiagnosticRunContext,
    pluginId: string,
  ) => Promise<ChannelPluginState | undefined>;
  getChannelPluginMatches: (pluginId: string) => Promise<PluginRecord[]>;
  getInstallState: (context: DiagnosticRunContext) => Promise<InstallHostState>;
  getRouteWorkspaceState: (context: DiagnosticRunContext) => Promise<RouteWorkspaceState>;
  getFeishuState: (context: DiagnosticRunContext) => Promise<FeishuSettingsState>;
  getDingtalkState: (context: DiagnosticRunContext) => Promise<ManagedDingtalkChannelState>;
  getQqState: (context: DiagnosticRunContext) => Promise<ManagedQqChannelState>;
  getWecomState: (
    context: DiagnosticRunContext,
    channelId: ManagedWecomChannelId,
  ) => Promise<ManagedWecomChannelState>;
  getWechatMpState: (context: DiagnosticRunContext) => Promise<WechatMpSettingsState>;
  getWeixinState: (context: DiagnosticRunContext) => Promise<WeixinSettingsState>;
  applyPluginDiagnostics: (
    pluginState: ChannelPluginState | undefined,
    channelLabel: string,
    details: string[],
    warnings: string[],
    errors: string[],
    suggestions: string[],
  ) => PluginDiagnosticResult;
};

export function trimString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function isEnabledFlag(value: unknown, fallback = true): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

export function unique(values: string[]): string[] {
  return values.filter((value, index) => Boolean(value) && values.indexOf(value) === index);
}

export function normalizeModelRef(value: unknown): string {
  return trimString(value).replace(':', '/').toLowerCase();
}

export function getModelBindingRefs(modelBindings: Record<string, unknown>): string[] {
  return unique(Object.keys(modelBindings).map((key) => normalizeModelRef(key)).filter(Boolean));
}

export function hasModelBinding(modelBindings: Record<string, unknown>, modelRef: string): boolean {
  const normalized = normalizeModelRef(modelRef);
  return Boolean(normalized) && Object.keys(modelBindings).some((key) => normalizeModelRef(key) === normalized);
}

export function getConfiguredModelRefs(snapshot: AiConfigSnapshot, modelBindings: Record<string, unknown>): string[] {
  return unique([
    ...snapshot.models.map((item) => normalizeModelRef(item.fullName)).filter(Boolean),
    ...getModelBindingRefs(modelBindings),
  ]);
}

export function createIdleItem(
  definition: Pick<DiagnosticDefinition, 'id' | 'scope' | 'title' | 'description'>,
): ConfigDiagnosticItem {
  return {
    id: definition.id,
    scope: definition.scope,
    title: definition.title,
    description: definition.description,
    status: 'idle',
    summary: '尚未检测',
    details: [],
    suggestions: [],
  };
}

export function createResultItem(
  definition: Pick<DiagnosticDefinition, 'id' | 'scope' | 'title' | 'description'>,
  options: {
    errors?: string[];
    warnings?: string[];
    details?: string[];
    suggestions?: string[];
    successSummary?: string;
    status?: ConfigDiagnosticStatus;
  },
): ConfigDiagnosticItem {
  const errors = unique(options.errors || []);
  const warnings = unique(options.warnings || []);
  const details = unique(options.details || []);
  const suggestions = unique(options.suggestions || []);

  let status: ConfigDiagnosticStatus = 'success';
  let summary = options.successSummary || '检查通过';

  if (errors.some((item) => item.includes('插件未安装'))) {
    status = 'not_installed';
    summary = errors[0];
  } else if (errors.length > 0) {
    status = 'error';
    summary = errors[0];
  } else if (warnings.length > 0) {
    status = 'warning';
    summary = warnings[0];
  }

  if (options.status) {
    status = options.status;
  }

  return {
    id: definition.id,
    scope: definition.scope,
    title: definition.title,
    description: definition.description,
    status,
    summary,
    details,
    suggestions,
    checkedAt: new Date().toISOString(),
  };
}

export function formatPluginState(pluginState: ChannelPluginState | undefined): string {
  if (!pluginState) {
    return '未注册';
  }

  if (!pluginState.status.installed) {
    return '未安装';
  }

  switch (pluginState.status.state) {
    case 'loaded':
      return '已加载';
    case 'disabled':
      return '已禁用';
    case 'configured':
      return '仅已配置';
    case 'error':
      return '异常';
    case 'uninstalled':
      return '未安装';
    default:
      return '未知';
  }
}

export function formatBooleanLabel(value: boolean, successText: string, failText: string): string {
  return value ? successText : failText;
}

export function normalizePluginToken(value: unknown): string {
  return trimString(value).toLowerCase();
}

export function isPluginActive(record: PluginRecord | undefined): boolean {
  if (!record || !record.installed) {
    return false;
  }

  return record.enabled || record.status === 'loaded';
}

export function getPluginLocation(record: PluginRecord | undefined): string {
  return trimString(record?.source) || trimString(record?.installPath) || trimString(record?.installSource) || '-';
}
