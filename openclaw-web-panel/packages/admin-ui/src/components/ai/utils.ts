import type { AiModelInfo } from '@openclaw-web-panel/admin-contract';
import type { AiProviderRow } from './types.js';

export function buildProviderRows(models: AiModelInfo[], defaultModel: string): AiProviderRow[] {
  const grouped = new Map<string, AiProviderRow>();

  for (const model of models) {
    const existing = grouped.get(model.providerId);
    if (existing) {
      existing.modelCount += 1;
      existing.models.push(model.modelId);
      existing.containsDefaultModel = existing.containsDefaultModel || model.fullName === defaultModel;
      if (!existing.baseUrl && model.baseUrl) {
        existing.baseUrl = model.baseUrl;
      }
      if (!existing.apiKey && model.apiKey) {
        existing.apiKey = model.apiKey;
      }
      continue;
    }

    grouped.set(model.providerId, {
      providerId: model.providerId,
      baseUrl: model.baseUrl || '',
      apiKey: model.apiKey,
      modelCount: 1,
      models: [model.modelId],
      containsDefaultModel: model.fullName === defaultModel,
      isOnlyProvider: false,
    });
  }

  const providers = Array.from(grouped.values()).sort((left, right) => left.providerId.localeCompare(right.providerId));
  const isOnlyProvider = providers.length <= 1;
  return providers.map((provider) => ({
    ...provider,
    models: provider.models.sort((left, right) => left.localeCompare(right)),
    isOnlyProvider,
  }));
}
