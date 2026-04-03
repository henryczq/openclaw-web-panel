import { isPlainObject } from './shared.js';
import type {
  ConfigDiagnosticsApi,
  DiagnosticDefinition,
  DiagnosticRunContext,
} from './config-diagnostics-shared.js';
import {
  createResultItem,
  formatBooleanLabel,
  getConfiguredModelRefs,
  getModelBindingRefs,
  hasModelBinding,
  normalizeModelRef,
  trimString,
} from './config-diagnostics-shared.js';

export async function checkAiModels(
  definition: DiagnosticDefinition,
  api: ConfigDiagnosticsApi,
  context: DiagnosticRunContext,
) {
  const config = await api.getParsedConfig(context);
  const snapshot = await api.getAiSnapshot(context);
  const details: string[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];
  const suggestions: string[] = [];

  const providers = isPlainObject(config.models?.providers) ? config.models.providers : {};
  const providerEntries = Object.entries(providers).filter(([, value]) => isPlainObject(value));
  const defaultModel = snapshot.defaultModel;
  const configuredModels = snapshot.models;
  const defaultModelBindings = isPlainObject(config.agents?.defaults?.models)
    ? config.agents?.defaults?.models as Record<string, unknown>
    : {};
  const modelBindingRefs = getModelBindingRefs(defaultModelBindings);
  const configuredModelRefs = getConfiguredModelRefs(snapshot, defaultModelBindings);
  const defaultModelInProviders = Boolean(defaultModel)
    && configuredModels.some((item) => normalizeModelRef(item.fullName) === normalizeModelRef(defaultModel));
  const defaultModelInBindings = defaultModel ? hasModelBinding(defaultModelBindings, defaultModel) : false;

  details.push(`服务商数量：${providerEntries.length}`);
  details.push(`服务商下模型数量：${configuredModels.length}`);
  details.push(`agents.defaults.models 条目数：${modelBindingRefs.length}`);
  details.push(`模型目录数量：${configuredModelRefs.length}`);
  details.push(`默认模型：${defaultModel || '-'}`);

  if (defaultModel) {
    const sources = [
      defaultModelInProviders ? 'providers' : '',
      defaultModelInBindings ? '代理绑定' : '',
    ].filter(Boolean);
    details.push(`默认模型来源：${sources.join(' + ') || '缺失'}`);
  }

  if (providerEntries.length === 0 && modelBindingRefs.length === 0) {
    errors.push('未找到 AI 服务商配置');
    suggestions.push('至少添加一个服务商和一个模型');
  } else if (providerEntries.length === 0) {
    warnings.push('models.providers 为空，目前只发现代理模型绑定');
    suggestions.push('如果需要在面板侧维护服务商，请补充 models.providers');
  }

  if (configuredModelRefs.length === 0) {
    errors.push('未找到可用模型');
    suggestions.push('请在服务商下补充 models，或补充代理默认模型绑定');
  }

  if (!defaultModel) {
    errors.push('缺少 agents.defaults.model.primary');
    suggestions.push('请设置默认模型');
  } else if (!configuredModelRefs.includes(normalizeModelRef(defaultModel))) {
    errors.push(`默认模型 ${defaultModel} 不在当前模型目录中`);
    suggestions.push('请检查默认模型名称和模型目录');
  }

  if (defaultModel && !defaultModelInBindings) {
    warnings.push(`默认模型 ${defaultModel} 没有写回 agents.defaults.models`);
    suggestions.push('重新保存默认模型，让绑定信息回写');
  }

  for (const [providerId, rawProvider] of providerEntries) {
    const provider = rawProvider as Record<string, unknown>;
    const baseUrl = trimString(provider.baseUrl);
    const apiKey = trimString(provider.apiKey);
    const models = Array.isArray(provider.models) ? provider.models.filter((item) => isPlainObject(item)) : [];

    details.push(`${providerId}：${models.length} 个模型`);

    if (models.length === 0) {
      warnings.push(`服务商 ${providerId} 下没有模型`);
      suggestions.push(`请至少在 ${providerId} 下添加一个模型`);
    }

    if (models.length > 0 && !baseUrl) {
      errors.push(`服务商 ${providerId} 缺少 baseUrl`);
      suggestions.push(`请为 ${providerId} 填写 baseUrl`);
    }

    if (models.length > 0 && !apiKey) {
      errors.push(`服务商 ${providerId} 缺少 apiKey`);
      suggestions.push(`请为 ${providerId} 填写 apiKey`);
    }

    for (const rawModel of models) {
      const model = rawModel as Record<string, unknown>;
      if (!trimString(model.id)) {
        warnings.push(`服务商 ${providerId} 存在未填写 model.id 的模型条目`);
        suggestions.push(`请检查 ${providerId} 下的 model.id`);
      }
    }
  }

  return createResultItem(definition, {
    errors,
    warnings,
    details,
    suggestions,
    successSummary: 'AI 模型配置正常',
  });
}

export async function checkAgents(
  definition: DiagnosticDefinition,
  api: ConfigDiagnosticsApi,
  context: DiagnosticRunContext,
) {
  const config = await api.getParsedConfig(context);
  const routeState = await api.getRouteWorkspaceState(context);
  const aiSnapshot = await api.getAiSnapshot(context);
  const details: string[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];
  const suggestions: string[] = [];

  const defaultModel = aiSnapshot.defaultModel;
  const defaultWorkspace = trimString(config.agents?.defaults?.workspace);
  const modelBindings = isPlainObject(config.agents?.defaults?.models)
    ? config.agents?.defaults?.models as Record<string, unknown>
    : {};
  const configuredModelRefs = getConfiguredModelRefs(aiSnapshot, modelBindings);
  const missingAgentBindings = routeState.bindings.filter((binding) => !binding.agentExists);

  details.push(`默认代理：${routeState.defaultAgentId}`);
  details.push(`代理数量：${routeState.agents.length}`);
  details.push(`路由绑定数量：${routeState.bindings.length}`);
  details.push(`默认模型：${defaultModel || '-'}`);
  details.push(`默认工作空间：${defaultWorkspace || '-'}`);

  if (!defaultModel) {
    errors.push('缺少默认代理模型');
    suggestions.push('请在 AI 配置里设置默认模型');
  } else if (!configuredModelRefs.includes(normalizeModelRef(defaultModel))) {
    errors.push(`默认代理模型 ${defaultModel} 不存在于当前模型目录`);
    suggestions.push('请检查 agents.defaults.model.primary 和模型目录');
  }

  if (defaultModel && !hasModelBinding(modelBindings, defaultModel)) {
    warnings.push(`agents.defaults.models 中缺少 ${defaultModel}`);
    suggestions.push('重新保存默认模型以重写代理绑定');
  }

  if (!defaultWorkspace) {
    warnings.push('agents.defaults.workspace 为空');
    suggestions.push('请在路由与工作空间中设置默认工作空间');
  }

  if (missingAgentBindings.length > 0) {
    errors.push(`${missingAgentBindings.length} 条路由规则引用了不存在的代理`);
    suggestions.push('请修复指向不存在代理的路由规则');
  }

  if (routeState.bindings.length === 0) {
    details.push('未找到显式路由绑定；后续会回退到默认代理');
  }

  return createResultItem(definition, {
    errors,
    warnings,
    details,
    suggestions,
    successSummary: '代理配置正常',
  });
}

export async function checkGateway(
  definition: DiagnosticDefinition,
  api: ConfigDiagnosticsApi,
  context: DiagnosticRunContext,
) {
  const installState = await api.getInstallState(context);
  const details: string[] = [];
  const warnings: string[] = [];
  const errors: string[] = [];
  const suggestions: string[] = [];
  let config = null;

  try {
    config = await api.getParsedConfig(context);
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error || '解析配置失败');
    warnings.push(`由于配置解析失败，Gateway 相关检查未能完整执行：${message}`);
  }

  details.push(`OpenClaw CLI 已安装：${formatBooleanLabel(installState.openclaw.installed, '是', '否')}`);
  details.push(`Gateway 已安装：${formatBooleanLabel(installState.gateway.installed, '是', '否')}`);
  details.push(`Gateway 正在运行：${formatBooleanLabel(installState.gateway.running, '是', '否')}`);
  details.push(`Gateway 端口：${installState.gateway.port || '-'}`);
  details.push(`面板配置路径：${installState.configPath}`);
  details.push(`Gateway 配置路径：${installState.gateway.configPath || '-'}`);

  if (!installState.openclaw.installed) {
    errors.push('未安装 OpenClaw CLI');
    suggestions.push('请先安装或升级 OpenClaw CLI');
  }

  if (!installState.configExists) {
    errors.push('当前环境不存在 openclaw.json');
    suggestions.push('请先创建或挂载正确的 openclaw.json，再检查 Gateway');
  }

  if (!installState.gateway.installed) {
    warnings.push('Gateway 尚未安装');
    suggestions.push('请执行 openclaw gateway install');
  } else if (!installState.gateway.running) {
    warnings.push('Gateway 已安装但未运行');
    suggestions.push('请执行 openclaw gateway start 或 openclaw gateway restart');
  }

  if (installState.gateway.configPath && installState.gateway.configPath !== installState.configPath) {
    warnings.push('Gateway 使用的配置路径与面板当前路径不一致');
    suggestions.push('如有需要，请使用当前配置重启 Gateway');
  }

  if (config && !isPlainObject(config.gateway)) {
    warnings.push('openclaw.json 中缺少 gateway 配置段');
    suggestions.push('请补充 gateway.port 和 gateway.auth 设置');
  } else if (config) {
    const port = config.gateway?.port;
    const auth = isPlainObject(config.gateway?.auth) ? config.gateway?.auth : {};
    if (typeof port !== 'number' || !Number.isFinite(port)) {
      warnings.push('gateway.port 不是有效数字');
      suggestions.push('请在 openclaw.json 中设置 gateway.port');
    }
    if (!trimString(auth.mode)) {
      warnings.push('缺少 gateway.auth.mode');
      suggestions.push('请设置 gateway.auth.mode 及相关认证字段');
    }
  }

  return createResultItem(definition, {
    errors,
    warnings,
    details,
    suggestions,
    successSummary: 'Gateway 配置正常',
  });
}
