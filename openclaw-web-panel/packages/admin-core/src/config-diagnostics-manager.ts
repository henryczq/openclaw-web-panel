import type {
  AiConfigSnapshot,
  ChannelPluginState,
  ChannelPluginsState,
  ConfigDiagnosticItem,
  ConfigDiagnosticsState,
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
import { ChannelPluginManager } from './channel-plugin-manager.js';
import { ConfigStore } from './config-store.js';
import { createDiagnosticDefinitions } from './config-diagnostics-definitions.js';
import {
  createIdleItem,
  createResultItem,
  formatBooleanLabel,
  formatPluginState,
  type ConfigDiagnosticsApi,
  type DiagnosticDefinition,
  type DiagnosticRunContext,
  type MutableConfig,
  type PluginDiagnosticResult,
  trimString,
  unique,
} from './config-diagnostics-shared.js';
import { DingtalkManager } from './dingtalk-manager.js';
import { FeishuManager } from './feishu-manager.js';
import { InstallManager } from './install-manager.js';
import { ManagedQqManager } from './managed-qq-manager.js';
import { ManagedWecomManager } from './managed-wecom-manager.js';
import { ModelManager } from './model-manager.js';
import { RouteWorkspaceManager } from './route-workspace-manager.js';
import { WechatMpManager } from './wechat-mp-manager.js';
import { WeixinManager } from './weixin-manager.js';

export class ConfigDiagnosticsManager {
  private readonly lastResults = new Map<string, ConfigDiagnosticItem>();

  constructor(
    private readonly store: ConfigStore,
    private readonly modelManager: ModelManager,
    private readonly installManager: InstallManager,
    private readonly channelPluginManager: ChannelPluginManager,
    private readonly feishuManager: FeishuManager,
    private readonly dingtalkManager: DingtalkManager,
    private readonly qqManager: ManagedQqManager,
    private readonly wecomManager: ManagedWecomManager,
    private readonly wechatMpManager: WechatMpManager,
    private readonly weixinManager: WeixinManager,
    private readonly routeWorkspaceManager: RouteWorkspaceManager,
  ) {}

  getState(): ConfigDiagnosticsState {
    return this.buildState();
  }

  async run(checkIds?: string[]): Promise<ConfigDiagnosticsState> {
    const definitions = this.getDefinitions();
    const selectedIds = Array.isArray(checkIds)
      ? unique(checkIds.map((item) => trimString(item)).filter(Boolean))
      : [];

    if (selectedIds.length > 0) {
      const unknownIds = selectedIds.filter((checkId) => !definitions.some((definition) => definition.id === checkId));
      if (unknownIds.length > 0) {
        throw new Error(`未知的检测项：${unknownIds.join(', ')}`);
      }
    }

    const selectedDefinitions = selectedIds.length > 0
      ? definitions.filter((definition) => selectedIds.includes(definition.id))
      : definitions;
    const context: DiagnosticRunContext = {};

    for (const definition of selectedDefinitions) {
      const result = await this.runDefinition(definition, context);
      this.lastResults.set(definition.id, result);
    }

    return this.buildState();
  }

  private buildState(): ConfigDiagnosticsState {
    const definitions = this.getDefinitions();
    const items = definitions.map((definition) => this.lastResults.get(definition.id) || createIdleItem(definition));
    const summary = {
      total: items.length,
      idle: items.filter((item) => item.status === 'idle').length,
      success: items.filter((item) => item.status === 'success').length,
      warning: items.filter((item) => item.status === 'warning').length,
      error: items.filter((item) => item.status === 'error').length,
      notInstalled: items.filter((item) => item.status === 'not_installed').length,
      lastCheckedAt: items
        .map((item) => item.checkedAt || '')
        .filter(Boolean)
        .sort((left, right) => right.localeCompare(left))[0] || undefined,
    };

    return {
      configPath: this.store.getConfigPath(),
      items,
      summary,
    };
  }

  private getDefinitions(): DiagnosticDefinition[] {
    return createDiagnosticDefinitions(this.createApi());
  }

  private createApi(): ConfigDiagnosticsApi {
    return {
      getParsedConfig: (context) => this.getParsedConfig(context),
      getAiSnapshot: (context) => this.getAiSnapshot(context),
      getChannelPluginById: (context, pluginId) => this.getChannelPluginById(context, pluginId),
      getChannelPluginMatches: (pluginId) => this.getChannelPluginMatches(pluginId),
      getInstallState: (context) => this.getInstallState(context),
      getRouteWorkspaceState: (context) => this.getRouteWorkspaceState(context),
      getFeishuState: (context) => this.getFeishuState(context),
      getDingtalkState: (context) => this.getDingtalkState(context),
      getQqState: (context) => this.getQqState(context),
      getWecomState: (context, channelId) => this.getWecomState(context, channelId),
      getWechatMpState: (context) => this.getWechatMpState(context),
      getWeixinState: (context) => this.getWeixinState(context),
      applyPluginDiagnostics: (pluginState, channelLabel, details, warnings, errors, suggestions) =>
        this.applyPluginDiagnostics(pluginState, channelLabel, details, warnings, errors, suggestions),
    };
  }

  private async runDefinition(
    definition: DiagnosticDefinition,
    context: DiagnosticRunContext,
  ): Promise<ConfigDiagnosticItem> {
    try {
      return await definition.run(context);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error || '检测执行失败');
      return createResultItem(definition, {
        errors: [message],
        details: ['执行检测时发生未预期错误。'],
        suggestions: ['先处理上面的错误，再重新执行检测。'],
      });
    }
  }

  private async getParsedConfig(context: DiagnosticRunContext): Promise<MutableConfig> {
    if (context.parsedConfig) {
      return context.parsedConfig;
    }

    if (context.parsedConfigError) {
      throw context.parsedConfigError;
    }

    try {
      context.parsedConfig = this.store.readParsed<MutableConfig>();
      return context.parsedConfig;
    } catch (error) {
      context.parsedConfigError = error instanceof Error ? error : new Error(String(error || '解析配置失败'));
      throw context.parsedConfigError;
    }
  }

  private async getAiSnapshot(context: DiagnosticRunContext): Promise<AiConfigSnapshot> {
    if (!context.aiSnapshot) {
      context.aiSnapshot = this.modelManager.getSnapshot();
    }
    return context.aiSnapshot;
  }

  private async getChannelPluginsState(context: DiagnosticRunContext): Promise<ChannelPluginsState> {
    if (!context.channelPluginsState) {
      context.channelPluginsState = await this.channelPluginManager.getState();
    }
    return context.channelPluginsState;
  }

  private async getInstallState(context: DiagnosticRunContext): Promise<InstallHostState> {
    if (!context.installState) {
      context.installState = await this.installManager.getState();
    }
    return context.installState;
  }

  private async getRouteWorkspaceState(context: DiagnosticRunContext): Promise<RouteWorkspaceState> {
    if (!context.routeWorkspaceState) {
      context.routeWorkspaceState = this.routeWorkspaceManager.listState();
    }
    return context.routeWorkspaceState;
  }

  private async getFeishuState(context: DiagnosticRunContext): Promise<FeishuSettingsState> {
    if (!context.feishuState) {
      context.feishuState = this.feishuManager.getSettings();
    }
    return context.feishuState;
  }

  private async getDingtalkState(context: DiagnosticRunContext): Promise<ManagedDingtalkChannelState> {
    if (!context.dingtalkState) {
      context.dingtalkState = this.dingtalkManager.getChannel();
    }
    return context.dingtalkState;
  }

  private async getQqState(context: DiagnosticRunContext): Promise<ManagedQqChannelState> {
    if (!context.qqState) {
      context.qqState = this.qqManager.getChannel();
    }
    return context.qqState;
  }

  private async getWecomState(
    context: DiagnosticRunContext,
    channelId: ManagedWecomChannelId,
  ): Promise<ManagedWecomChannelState> {
    if (!context.wecomStates) {
      context.wecomStates = {};
    }
    if (!context.wecomStates[channelId]) {
      context.wecomStates[channelId] = this.wecomManager.getChannel(channelId);
    }
    return context.wecomStates[channelId] as ManagedWecomChannelState;
  }

  private async getWechatMpState(context: DiagnosticRunContext): Promise<WechatMpSettingsState> {
    if (!context.wechatMpState) {
      context.wechatMpState = this.wechatMpManager.getSettings();
    }
    return context.wechatMpState;
  }

  private async getWeixinState(context: DiagnosticRunContext): Promise<WeixinSettingsState> {
    if (!context.weixinState) {
      context.weixinState = this.weixinManager.getSettings();
    }
    return context.weixinState;
  }

  private async getChannelPluginById(
    context: DiagnosticRunContext,
    pluginId: string,
  ): Promise<ChannelPluginState | undefined> {
    const state = await this.getChannelPluginsState(context);
    return state.plugins.find((item) => item.plugin.id === pluginId);
  }

  private async getChannelPluginMatches(pluginId: string): Promise<PluginRecord[]> {
    return this.channelPluginManager.getMatchingPluginRecords(pluginId);
  }

  private applyPluginDiagnostics(
    pluginState: ChannelPluginState | undefined,
    channelLabel: string,
    details: string[],
    warnings: string[],
    errors: string[],
    suggestions: string[],
  ): PluginDiagnosticResult {
    details.push(`插件状态：${formatPluginState(pluginState)}`);

    if (!pluginState) {
      errors.push(`缺少 ${channelLabel} 插件注册信息`);
      suggestions.push(`请确认 ${channelLabel} 已出现在渠道插件注册表中`);
      return { shouldSkipConfigValidation: true };
    }

    details.push(`插件名称：${pluginState.plugin.name}`);
    details.push(`已安装：${formatBooleanLabel(pluginState.status.installed, '是', '否')}`);
    details.push(`已启用：${formatBooleanLabel(pluginState.enabled, '是', '否')}`);

    if (!pluginState.status.installed) {
      errors.push(`${channelLabel} 插件未安装`);
      suggestions.push(`请先安装 ${pluginState.plugin.name}`);
      return { shouldSkipConfigValidation: true };
    }

    if (pluginState.status.state === 'error') {
      errors.push(`${channelLabel} 插件处于异常状态`);
      suggestions.push(`请检查插件日志，必要时重新安装 ${pluginState.plugin.name}`);
    } else if (!pluginState.enabled || pluginState.status.state === 'disabled') {
      warnings.push(`${channelLabel} 插件已安装但未启用`);
      suggestions.push(`请启用 ${pluginState.plugin.name}`);
      return { shouldSkipConfigValidation: true };
    } else if (pluginState.status.state !== 'loaded') {
      warnings.push(`${channelLabel} 插件当前未加载`);
      suggestions.push('如果该插件应该生效，请重启 gateway');
    }

    return { shouldSkipConfigValidation: false };
  }
}
