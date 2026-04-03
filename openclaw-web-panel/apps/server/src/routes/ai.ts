import { Router } from 'express';
import type { ModelManager, ProviderAuthManager } from '@openclaw-web-panel/admin-core';
import type { AiProviderKeyAction } from '@openclaw-web-panel/admin-contract';
import { asyncHandler, ok } from '../http.js';

const SUPPORTED_PROVIDER_IDS = new Set(['volcengine', 'kimi']);
const SUPPORTED_KEY_ACTIONS = new Set<AiProviderKeyAction>(['create', 'fetch']);

function parseProviderId(value: string): 'volcengine' | 'kimi' {
  if (SUPPORTED_PROVIDER_IDS.has(value)) {
    return value as 'volcengine' | 'kimi';
  }

  throw new Error(`Unsupported AI provider: ${value}`);
}

function parseKeyAction(value: unknown): AiProviderKeyAction {
  const action = typeof value === 'string' ? value : '';
  if (SUPPORTED_KEY_ACTIONS.has(action as AiProviderKeyAction)) {
    return action as AiProviderKeyAction;
  }

  throw new Error(`Unsupported provider key action: ${action}`);
}

export function createAiRouter(modelManager: ModelManager, providerAuthManager: ProviderAuthManager): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    ok(res, modelManager.getSnapshot());
  });

  router.post('/models', asyncHandler(async (req, res) => {
    ok(res, modelManager.saveModel(req.body || {}), 'AI model saved');
  }));

  router.delete('/models/:fullName', asyncHandler(async (req, res) => {
    ok(res, modelManager.deleteModel(String(req.params.fullName || '')), 'AI model deleted');
  }));

  router.delete('/providers/:providerId', asyncHandler(async (req, res) => {
    ok(res, modelManager.deleteProvider(String(req.params.providerId || '')), 'AI provider deleted');
  }));

  router.post('/default', asyncHandler(async (req, res) => {
    const fullName = typeof req.body?.fullName === 'string' ? req.body.fullName : '';
    ok(res, modelManager.setDefaultModel(fullName), 'Default model updated');
  }));

  router.post('/test-connection', asyncHandler(async (req, res) => {
    ok(res, await modelManager.testConnection(req.body || {}), 'Connection tested');
  }));

  router.post('/providers/:providerId/key', asyncHandler(async (req, res) => {
    const providerId = parseProviderId(String(req.params.providerId || ''));
    const action = parseKeyAction(req.body?.action);
    ok(res, await providerAuthManager.runKeyAction(providerId, action), 'Provider key action finished');
  }));

  return router;
}
