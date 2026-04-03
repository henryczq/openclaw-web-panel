import type {
  ConfigDiagnosticsApi,
  DiagnosticDefinition,
  DiagnosticRunContext,
} from './config-diagnostics-shared.js';
import {
  createResultItem,
  formatBooleanLabel,
  getPluginLocation,
  isEnabledFlag,
  isPluginActive,
  normalizePluginToken,
} from './config-diagnostics-shared.js';

export async function checkFeishu(
  definition: DiagnosticDefinition,
  api: ConfigDiagnosticsApi,
  context: DiagnosticRunContext,
) {
  const pluginState = await api.getChannelPluginById(context, 'feishu');
  const state = await api.getFeishuState(context);
  const details: string[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];
  const suggestions: string[] = [];

  const pluginDiagnostic = api.applyPluginDiagnostics(pluginState, '飞书 / Lark', details, warnings, errors, suggestions);
  const defaultConfigured = Boolean(state.defaultAccount?.configured);
  const namedConfiguredCount = state.accounts.filter((account) => account.configured).length;
  const anyConfigured = defaultConfigured || namedConfiguredCount > 0;
  const channelEnabled = state.defaultAccount ? isEnabledFlag(state.defaultAccount.enabled, true) : true;

  details.push(`默认账号已配置：${formatBooleanLabel(defaultConfigured, '是', '否')}`);
  details.push(`命名账号数量：${state.accounts.length}`);
  details.push(`已配置命名账号数：${namedConfiguredCount}`);
  details.push(`渠道已启用：${formatBooleanLabel(channelEnabled, '是', '否')}`);

  if (pluginDiagnostic.shouldSkipConfigValidation) {
    details.push('插件不可用，已跳过配置检查');
  } else if (!channelEnabled) {
    warnings.push('飞书渠道已禁用');
    suggestions.push('如果需要接收消息，请启用飞书渠道');
  } else if (!anyConfigured) {
    warnings.push('未找到可用的飞书账号配置');
    suggestions.push('请填写 channels.feishu.accounts.default 或 channels.feishu.accounts.<accountId> 下的 appId 和 appSecret');
  }

  return createResultItem(definition, {
    errors,
    warnings,
    details,
    suggestions,
    successSummary: '飞书配置正常',
  });
}

export async function checkFeishuPluginConflict(
  definition: DiagnosticDefinition,
  api: ConfigDiagnosticsApi,
) {
  const details: string[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];
  const suggestions: string[] = [];

  const matches = await api.getChannelPluginMatches('feishu');
  const bundledFeishu = matches.find((record) => (
    normalizePluginToken(record.pluginId) === 'feishu'
    || getPluginLocation(record).replace(/\\/g, '/').includes('/openclaw/extensions/feishu/')
  ));
  const officialFeishu = matches.find((record) => (
    normalizePluginToken(record.pluginId) === 'openclaw-lark'
    || getPluginLocation(record).replace(/\\/g, '/').includes('/.openclaw/extensions/openclaw-lark/')
  ));
  const officialActive = isPluginActive(officialFeishu);
  const bundledActive = isPluginActive(bundledFeishu);

  details.push(`匹配到的飞书插件数量：${matches.length}`);
  details.push(`官方插件已激活：${formatBooleanLabel(officialActive, '是', '否')}`);
  details.push(`内置插件已激活：${formatBooleanLabel(bundledActive, '是', '否')}`);

  if (officialFeishu) {
    details.push(`官方插件路径：${getPluginLocation(officialFeishu)}`);
  }
  if (bundledFeishu) {
    details.push(`内置插件路径：${getPluginLocation(bundledFeishu)}`);
  }

  if (officialActive && bundledActive) {
    errors.push('外部 openclaw-lark 与内置 feishu 同时处于激活状态');
    suggestions.push('只保留一个飞书插件处于启用状态');
  } else if (officialFeishu?.installed && bundledFeishu?.installed && !officialActive && bundledActive) {
    warnings.push('已安装外部飞书插件，但当前仍在使用内置 feishu');
    suggestions.push('如果你打算使用 openclaw-lark，请停用内置 feishu');
  }

  return createResultItem(definition, {
    errors,
    warnings,
    details,
    suggestions,
    successSummary: '未发现飞书插件冲突',
  });
}

export async function checkDingtalk(
  definition: DiagnosticDefinition,
  api: ConfigDiagnosticsApi,
  context: DiagnosticRunContext,
) {
  const pluginState = await api.getChannelPluginById(context, 'dingtalk');
  const state = await api.getDingtalkState(context);
  return checkManagedChannel(definition, api, pluginState, '钉钉', {
    channelEnabled: Boolean(state.channel?.enabled ?? true),
    configured: Boolean(state.channel?.configured || state.accounts.some((account) => account.configured)),
    details: [
      `命名账号数量：${state.accounts.length}`,
      `已配置账号数：${state.accounts.filter((account) => account.configured).length}`,
      `默认账号：${state.channel?.defaultAccountId || '-'}`,
    ],
    missingConfigMessage: '未找到可用的钉钉账号配置',
    missingConfigSuggestion: '请填写 clientId 和 clientSecret',
  });
}

export async function checkQq(
  definition: DiagnosticDefinition,
  api: ConfigDiagnosticsApi,
  context: DiagnosticRunContext,
) {
  const pluginState = await api.getChannelPluginById(context, 'qqbot');
  const state = await api.getQqState(context);
  return checkManagedChannel(definition, api, pluginState, 'QQ Bot', {
    channelEnabled: Boolean(state.channel?.enabled ?? true),
    configured: state.accounts.some((account) => account.configured),
    details: [
      `账号数量：${state.accounts.length}`,
      `已配置账号数：${state.accounts.filter((account) => account.configured).length}`,
    ],
    missingConfigMessage: '未找到可用的 QQ Bot 账号配置',
    missingConfigSuggestion: '请填写 appId 和 clientSecret',
  });
}

export async function checkWechatMp(
  definition: DiagnosticDefinition,
  api: ConfigDiagnosticsApi,
  context: DiagnosticRunContext,
) {
  const pluginState = await api.getChannelPluginById(context, 'wechat-mp');
  const state = await api.getWechatMpState(context);
  return checkManagedChannel(definition, api, pluginState, '微信公众号', {
    channelEnabled: Boolean(state.channel?.enabled ?? true),
    configured: Boolean(state.channel?.configured),
    details: [
      `账号数量：${state.accounts.length}`,
      `已配置账号数：${state.accounts.filter((account) => account.configured).length}`,
      `可主动发送账号数：${state.accounts.filter((account) => account.canSendActive).length}`,
      `默认账号：${state.defaultAccountId || '-'}`,
    ],
    missingConfigMessage: '微信公众号基础配置不完整',
    missingConfigSuggestion: '请填写 appId、token 和 message mode',
  });
}

export async function checkWecomBot(
  definition: DiagnosticDefinition,
  api: ConfigDiagnosticsApi,
  context: DiagnosticRunContext,
) {
  const pluginState = await api.getChannelPluginById(context, 'wecom');
  const state = await api.getWecomState(context, 'wecom');
  return checkManagedChannel(definition, api, pluginState, '企业微信机器人', {
    channelEnabled: Boolean(state.channel?.enabled ?? true),
    configured: Boolean(state.channel?.configured),
    details: [`已配置：${formatBooleanLabel(Boolean(state.channel?.configured), '是', '否')}`],
    missingConfigMessage: '企业微信机器人缺少 botId 或 secret',
    missingConfigSuggestion: '请填写 botId 和 secret',
  });
}

export async function checkWecomApp(
  definition: DiagnosticDefinition,
  api: ConfigDiagnosticsApi,
  context: DiagnosticRunContext,
) {
  const pluginState = await api.getChannelPluginById(context, 'wecom-app');
  const state = await api.getWecomState(context, 'wecom-app');
  return checkManagedChannel(definition, api, pluginState, '企业微信应用', {
    channelEnabled: Boolean(state.channel?.enabled ?? true),
    configured: Boolean(state.channel?.configured),
    details: [
      `账号数量：${state.accounts.length}`,
      `已配置账号数：${state.accounts.filter((account) => account.configured).length}`,
      `可主动发送账号数：${state.accounts.filter((account) => account.canSendActive).length}`,
      `默认账号：${state.defaultAccountId || '-'}`,
    ],
    missingConfigMessage: '企业微信应用基础回调配置不完整',
    missingConfigSuggestion: '请填写 token、encodingAESKey 和 webhookPath',
  });
}

export async function checkWecomKf(
  definition: DiagnosticDefinition,
  api: ConfigDiagnosticsApi,
  context: DiagnosticRunContext,
) {
  const pluginState = await api.getChannelPluginById(context, 'wecom-kf');
  const state = await api.getWecomState(context, 'wecom-kf');
  return checkManagedChannel(definition, api, pluginState, '企业微信客服', {
    channelEnabled: Boolean(state.channel?.enabled ?? true),
    configured: Boolean(state.channel?.configured),
    details: [
      `账号数量：${state.accounts.length}`,
      `已配置账号数：${state.accounts.filter((account) => account.configured).length}`,
      `可主动发送账号数：${state.accounts.filter((account) => account.canSendActive).length}`,
      `默认账号：${state.defaultAccountId || '-'}`,
    ],
    missingConfigMessage: '企业微信客服基础配置不完整',
    missingConfigSuggestion: '请填写 corpId、token、encodingAESKey 和 webhookPath',
  });
}

export async function checkWeixin(
  definition: DiagnosticDefinition,
  api: ConfigDiagnosticsApi,
  context: DiagnosticRunContext,
) {
  const pluginState = await api.getChannelPluginById(context, 'openclaw-weixin');
  const state = await api.getWeixinState(context);
  return checkManagedChannel(definition, api, pluginState, '个人微信', {
    channelEnabled: state.defaultAccount ? isEnabledFlag(state.defaultAccount.enabled, true) : true,
    configured: Boolean(state.defaultAccount?.configured || state.accounts.some((account) => account.configured)),
    details: [
      `默认账号已配置：${formatBooleanLabel(Boolean(state.defaultAccount?.configured), '是', '否')}`,
      `命名账号数量：${state.accounts.length}`,
      '仅靠 openclaw.json 还不能完整验证登录状态',
    ],
    missingConfigMessage: '个人微信基础配置不完整',
    missingConfigSuggestion: '请检查 baseUrl 和其它必填字段',
  });
}

async function checkManagedChannel(
  definition: DiagnosticDefinition,
  api: ConfigDiagnosticsApi,
  pluginState: Awaited<ReturnType<ConfigDiagnosticsApi['getChannelPluginById']>>,
  channelLabel: string,
  options: {
    channelEnabled: boolean;
    configured: boolean;
    details: string[];
    missingConfigMessage: string;
    missingConfigSuggestion: string;
  },
) {
  const details = [...options.details, `渠道已启用：${formatBooleanLabel(options.channelEnabled, '是', '否')}`];
  const warnings: string[] = [];
  const errors: string[] = [];
  const suggestions: string[] = [];

  const pluginDiagnostic = api.applyPluginDiagnostics(pluginState, channelLabel, details, warnings, errors, suggestions);

  if (pluginDiagnostic.shouldSkipConfigValidation) {
    details.push('插件不可用，已跳过配置检查');
  } else if (!options.channelEnabled) {
    warnings.push(`${channelLabel} 已禁用`);
    suggestions.push(`如果 ${channelLabel} 需要接收消息，请先启用该渠道`);
  } else if (!options.configured) {
    errors.push(options.missingConfigMessage);
    suggestions.push(options.missingConfigSuggestion);
  }

  return createResultItem(definition, {
    errors,
    warnings,
    details,
    suggestions,
    successSummary: `${channelLabel} 配置正常`,
  });
}
