import type { AiConfigSnapshot, AiConnectionTestInput, AiModelInfo, AiSaveInput } from '@openclaw-web-panel/admin-contract';
import { ConfigStore } from './config-store.js';
import { isPlainObject } from './shared.js';

type ProviderRecord = {
  baseUrl?: string;
  apiKey?: string;
  api?: string;
  headers?: Record<string, string>;
  models?: Array<Record<string, unknown>>;
};

type MutableConfig = Record<string, unknown> & {
  models?: {
    mode?: string;
    providers?: Record<string, ProviderRecord>;
  };
  agents?: {
    defaults?: {
      models?: Record<string, unknown>;
      model?: {
        primary?: string;
      };
    };
  };
};

function normalizeBaseUrl(baseUrl: string): string {
  return String(baseUrl || '').trim().replace(/\/+$/, '');
}

function createDefaultModelConfig(modelId: string, modelName: string, api = 'openai-completions'): Record<string, unknown> {
  return {
    id: modelId,
    name: modelName || modelId,
    api,
    reasoning: false,
    input: ['text'],
    cost: {
      input: 0,
      output: 0,
      cacheRead: 0,
      cacheWrite: 0,
    },
    contextWindow: 32000,
    maxTokens: 4096,
  };
}

function ensureConfigShape(config: MutableConfig): void {
  if (!isPlainObject(config.models)) {
    config.models = {};
  }
  const modelsRoot = config.models as NonNullable<MutableConfig['models']>;
  if (!isPlainObject(modelsRoot.providers)) {
    modelsRoot.providers = {};
  }
  if (!modelsRoot.mode) {
    modelsRoot.mode = 'merge';
  }
  if (!isPlainObject(config.agents)) {
    config.agents = {};
  }
  const agentsRoot = config.agents as NonNullable<MutableConfig['agents']>;
  if (!isPlainObject(agentsRoot.defaults)) {
    agentsRoot.defaults = {};
  }
  const defaultsRoot = agentsRoot.defaults as NonNullable<NonNullable<MutableConfig['agents']>['defaults']>;
  if (!isPlainObject(defaultsRoot.models)) {
    defaultsRoot.models = {};
  }
  if (!isPlainObject(defaultsRoot.model)) {
    defaultsRoot.model = {};
  }
}

function listModelsFromConfig(config: MutableConfig): AiModelInfo[] {
  const providers = isPlainObject(config.models?.providers) ? config.models.providers : {};
  const defaultModel = getDefaultModelFromConfig(config);
  const result: AiModelInfo[] = [];

  for (const [providerId, rawProvider] of Object.entries(providers)) {
    if (!isPlainObject(rawProvider)) {
      continue;
    }

    const provider = rawProvider as ProviderRecord;
    const models = Array.isArray(provider.models) ? provider.models : [];
    for (const model of models) {
      const modelId = typeof model.id === 'string' ? model.id : '';
      if (!modelId) {
        continue;
      }

      const fullName = `${providerId}/${modelId}`;
      result.push({
        providerId,
        modelId,
        fullName,
        name: typeof model.name === 'string' ? model.name : modelId,
        api: typeof model.api === 'string' ? model.api : provider.api,
        baseUrl: typeof provider.baseUrl === 'string' ? provider.baseUrl : '',
        apiKey: typeof provider.apiKey === 'string' ? provider.apiKey : '',
        contextWindow: typeof model.contextWindow === 'number' ? model.contextWindow : undefined,
        maxTokens: typeof model.maxTokens === 'number' ? model.maxTokens : undefined,
        reasoning: typeof model.reasoning === 'boolean' ? model.reasoning : undefined,
        input: Array.isArray(model.input) ? model.input.filter((item) => typeof item === 'string') as string[] : undefined,
        isDefault: defaultModel === fullName,
      });
    }
  }

  return result.sort((left, right) => left.fullName.localeCompare(right.fullName));
}

function getDefaultModelFromConfig(config: MutableConfig): string {
  const primary = config.agents?.defaults?.model?.primary;
  return typeof primary === 'string' ? primary.trim().replace(':', '/') : '';
}

function extractTextFromChatPayload(payload: unknown): string {
  if (!isPlainObject(payload) || !Array.isArray(payload.choices) || payload.choices.length === 0) {
    return '';
  }

  const firstChoice = payload.choices[0];
  if (!isPlainObject(firstChoice) || !isPlainObject(firstChoice.message)) {
    return '';
  }

  const content = firstChoice.message.content;
  if (typeof content === 'string') {
    return content.trim();
  }

  if (!Array.isArray(content)) {
    return '';
  }

  return content
    .map((item) => {
      if (typeof item === 'string') {
        return item;
      }
      if (isPlainObject(item) && typeof item.text === 'string') {
        return item.text;
      }
      return '';
    })
    .join('\n')
    .trim();
}

function extractTextFromResponsesPayload(payload: unknown): string {
  if (!isPlainObject(payload)) {
    return '';
  }

  if (typeof payload.output_text === 'string' && payload.output_text.trim()) {
    return payload.output_text.trim();
  }

  if (!Array.isArray(payload.output)) {
    return '';
  }

  const chunks: string[] = [];
  for (const outputItem of payload.output) {
    if (!isPlainObject(outputItem) || !Array.isArray(outputItem.content)) {
      continue;
    }

    for (const contentItem of outputItem.content) {
      if (isPlainObject(contentItem) && typeof contentItem.text === 'string' && contentItem.text.trim()) {
        chunks.push(contentItem.text.trim());
      }
    }
  }

  return chunks.join('\n').trim();
}

function buildAuthHeaders(apiKey: string, extraHeaders?: Record<string, string>): Record<string, string> {
  return {
    Authorization: `Bearer ${apiKey}`,
    'Content-Type': 'application/json',
    ...(extraHeaders || {}),
  };
}

export class ModelManager {
  constructor(private readonly store = new ConfigStore()) {}

  getSnapshot(): AiConfigSnapshot {
    const config = this.store.readParsed<MutableConfig>();
    return {
      configPath: this.store.getConfigPath(),
      defaultModel: getDefaultModelFromConfig(config),
      models: listModelsFromConfig(config),
    };
  }

  saveModel(input: AiSaveInput): AiConfigSnapshot {
    const providerId = String(input.providerId || '').trim();
    const modelId = String(input.modelId || '').trim();
    const baseUrl = normalizeBaseUrl(input.baseUrl);
    const apiKey = String(input.apiKey || '').trim();
    const modelName = String(input.modelName || modelId).trim();
    const api = String(input.api || 'openai-completions').trim();
    const contextWindow = typeof input.contextWindow === 'number' ? input.contextWindow : undefined;
    const maxTokens = typeof input.maxTokens === 'number' ? input.maxTokens : undefined;
    const reasoning = typeof input.reasoning === 'boolean' ? input.reasoning : undefined;
    const inputModes = Array.isArray(input.input)
      ? input.input.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
      : undefined;

    if (!providerId || !modelId || !baseUrl) {
      throw new Error('缺少服务商 ID、模型 ID 或 Base URL');
    }

    const config = this.store.readParsed<MutableConfig>();
    ensureConfigShape(config);

    const providers = config.models!.providers as Record<string, ProviderRecord>;
    const provider = isPlainObject(providers[providerId])
      ? { ...providers[providerId] }
      : { models: [] as Array<Record<string, unknown>> };
    provider.baseUrl = baseUrl;
    provider.apiKey = apiKey;
    provider.api = api;
    provider.models = Array.isArray(provider.models) ? [...provider.models] : [];

    const modelIndex = provider.models.findIndex((item) => item.id === modelId);
    const modelRecord = modelIndex >= 0
      ? {
          ...provider.models[modelIndex],
          name: modelName || modelId,
          api,
        }
      : createDefaultModelConfig(modelId, modelName, api);

    if (contextWindow !== undefined) {
      modelRecord.contextWindow = contextWindow;
    }
    if (maxTokens !== undefined) {
      modelRecord.maxTokens = maxTokens;
    }
    if (reasoning !== undefined) {
      modelRecord.reasoning = reasoning;
    }
    if (inputModes !== undefined) {
      modelRecord.input = inputModes;
    }

    if (modelIndex >= 0) {
      provider.models[modelIndex] = modelRecord;
    } else {
      provider.models.push(modelRecord);
    }

    providers[providerId] = provider;

    const modelKey = `${providerId}/${modelId}`;
    (config.agents!.defaults!.models as Record<string, unknown>)[modelKey] =
      (config.agents!.defaults!.models as Record<string, unknown>)[modelKey] || {};

    if (input.setDefault !== false) {
      (config.agents!.defaults!.model as Record<string, unknown>).primary = modelKey;
    }

    this.store.saveParsed(config);
    return this.getSnapshot();
  }

  deleteProvider(providerIdInput: string): AiConfigSnapshot {
    const providerId = String(providerIdInput || '').trim();
    if (!providerId) {
      throw new Error('缺少服务商 ID');
    }

    const config = this.store.readParsed<MutableConfig>();
    ensureConfigShape(config);
    const providers = config.models!.providers as Record<string, ProviderRecord>;
    const provider = providers[providerId];

    if (!isPlainObject(provider)) {
      throw new Error(`未找到服务商 ${providerId}`);
    }

    delete providers[providerId];

    const defaultsModels = config.agents!.defaults!.models as Record<string, unknown>;
    const prefix = `${providerId}/`;
    for (const key of Object.keys(defaultsModels)) {
      if (key.startsWith(prefix)) {
        delete defaultsModels[key];
      }
    }

    this.store.saveParsed(config);
    return this.getSnapshot();
  }

  setDefaultModel(fullNameInput: string): AiConfigSnapshot {
    const fullName = String(fullNameInput || '').trim().replace(':', '/');
    if (!fullName.includes('/')) {
      throw new Error('缺少模型全名');
    }

    const config = this.store.readParsed<MutableConfig>();
    ensureConfigShape(config);
    const existing = listModelsFromConfig(config).some((item) => item.fullName === fullName);
    if (!existing) {
      throw new Error(`未找到模型 ${fullName}`);
    }

    (config.agents!.defaults!.model as Record<string, unknown>).primary = fullName;
    (config.agents!.defaults!.models as Record<string, unknown>)[fullName] =
      (config.agents!.defaults!.models as Record<string, unknown>)[fullName] || {};
    this.store.saveParsed(config);
    return this.getSnapshot();
  }

  deleteModel(fullNameInput: string): AiConfigSnapshot {
    const fullName = String(fullNameInput || '').trim().replace(':', '/');
    const [providerId, modelId] = fullName.split('/');
    if (!providerId || !modelId) {
      throw new Error('缺少模型全名');
    }

    const config = this.store.readParsed<MutableConfig>();
    ensureConfigShape(config);
    const providers = config.models!.providers as Record<string, ProviderRecord>;
    const provider = providers[providerId];
    if (!isPlainObject(provider) || !Array.isArray(provider.models)) {
      throw new Error(`未找到服务商 ${providerId}`);
    }

    const modelIndex = provider.models.findIndex((item) => item.id === modelId);
    if (modelIndex < 0) {
      throw new Error(`未找到模型 ${fullName}`);
    }

    const totalModels = listModelsFromConfig(config).length;
    if (totalModels <= 1) {
      throw new Error('不能删除最后一个已配置模型');
    }

    if (getDefaultModelFromConfig(config) === fullName) {
      throw new Error('不能删除当前默认模型');
    }

    provider.models.splice(modelIndex, 1);
    if (provider.models.length === 0) {
      delete providers[providerId];
    }

    delete (config.agents!.defaults!.models as Record<string, unknown>)[fullName];
    this.store.saveParsed(config);
    return this.getSnapshot();
  }

  async testConnection(input: AiConnectionTestInput): Promise<{ success: boolean; message: string }> {
    const baseUrl = normalizeBaseUrl(input.baseUrl);
    const model = String(input.model || '').trim();
    const apiKey = String(input.apiKey || '').trim();
    const api = String(input.api || 'openai-completions').trim();

    if (!baseUrl || !model) {
      throw new Error('缺少 Base URL 或模型名称');
    }

    const endpoint = api === 'openai-responses' ? `${baseUrl}/responses` : `${baseUrl}/chat/completions`;
    const body = api === 'openai-responses'
      ? {
          model,
          input: 'ping',
          max_output_tokens: 16,
          stream: false,
        }
      : {
          model,
          messages: [{ role: 'user', content: 'ping' }],
          max_tokens: 16,
          stream: false,
        };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: buildAuthHeaders(apiKey),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(10000),
    });

    if (!response.ok) {
      const payload = await response.json().catch(() => ({}));
      const message =
        (isPlainObject(payload) && isPlainObject(payload.error) && typeof payload.error.message === 'string'
          ? payload.error.message
          : '') || `HTTP ${response.status}: ${response.statusText}`;
      throw new Error(message);
    }

    await response.json().catch(() => ({}));
    return {
      success: true,
      message: `模型 ${model} 连通性测试成功`,
    };
  }

  async translateToChinese(markdown: string, fileName: string): Promise<{ content: string; model: string }> {
    const config = this.store.readParsed<MutableConfig>();
    const defaultModel = getDefaultModelFromConfig(config);
    if (!defaultModel) {
      throw new Error('未配置默认模型，无法执行在线转中文');
    }

    const [providerId, modelId] = defaultModel.split('/');
    if (!providerId || !modelId) {
      throw new Error(`默认模型配置无效: ${defaultModel}`);
    }

    const providers = isPlainObject(config.models?.providers) ? config.models.providers : {};
    const provider = providers[providerId];
    if (!isPlainObject(provider)) {
      throw new Error(`未找到默认模型对应的服务商: ${providerId}`);
    }

    const baseUrl = normalizeBaseUrl(typeof provider.baseUrl === 'string' ? provider.baseUrl : '');
    const apiKey = typeof provider.apiKey === 'string' ? provider.apiKey.trim() : '';
    const configuredModels = Array.isArray(provider.models) ? provider.models : [];
    const modelConfig = configuredModels.find((item) => isPlainObject(item) && item.id === modelId);
    const api = typeof modelConfig?.api === 'string'
      ? modelConfig.api
      : typeof provider.api === 'string'
        ? provider.api
        : 'openai-completions';

    if (!baseUrl || !apiKey) {
      throw new Error(`默认模型 ${defaultModel} 缺少 Base URL 或 API Key`);
    }

    const systemPrompt = [
      '你是一个专业的 Markdown 文档本地化助手。',
      '请把用户提供的工作空间文档翻译成自然、准确、简洁的中文。',
      '必须保留原始 Markdown 结构，包括标题层级、列表、表格、代码块、引用块、链接、文件名、命令、路径、环境变量和占位符。',
      '不要删除信息，不要补充额外解释，不要输出任何前言或后记，只返回翻译后的 Markdown 正文。',
      '如果原文里已经是中文，就保留原意并做必要润色。',
      `当前文件名: ${fileName}`,
    ].join('\n');

    const userPrompt = `请将下面的 Markdown 内容转换为中文：\n\n${markdown}`;
    const endpoint = api === 'openai-responses' ? `${baseUrl}/responses` : `${baseUrl}/chat/completions`;
    const body = api === 'openai-responses'
      ? {
          model: modelId,
          input: [
            {
              role: 'system',
              content: [{ type: 'input_text', text: systemPrompt }],
            },
            {
              role: 'user',
              content: [{ type: 'input_text', text: userPrompt }],
            },
          ],
          max_output_tokens: 4096,
        }
      : {
          model: modelId,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: userPrompt },
          ],
          temperature: 0.2,
          max_tokens: 4096,
          stream: false,
        };

    const response = await fetch(endpoint, {
      method: 'POST',
      headers: buildAuthHeaders(apiKey, provider.headers),
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(30000),
    });

    const payload = await response.json().catch(() => ({}));
    if (!response.ok) {
      const message =
        (isPlainObject(payload) && isPlainObject(payload.error) && typeof payload.error.message === 'string'
          ? payload.error.message
          : '') || `HTTP ${response.status}: ${response.statusText}`;
      throw new Error(message);
    }

    const translated = api === 'openai-responses'
      ? extractTextFromResponsesPayload(payload)
      : extractTextFromChatPayload(payload);

    if (!translated) {
      throw new Error('在线转中文失败：模型未返回可用内容');
    }

    return {
      content: translated.replace(/\r\n/g, '\n'),
      model: defaultModel,
    };
  }
}
