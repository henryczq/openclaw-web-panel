import { Router } from 'express';
import type { CachedStateService, ConfigDiagnosticsManager } from '@openclaw-web-panel/admin-core';
import { asyncHandler, ok } from '../http.js';

export function createDiagnosticsRouter(
  diagnosticsManager: ConfigDiagnosticsManager,
  diagnosticsStateService: CachedStateService<import('@openclaw-web-panel/admin-contract').ConfigDiagnosticsState>,
): Router {
  const router = Router();

  router.get('/', asyncHandler(async (_req, res) => {
    ok(res, await diagnosticsStateService.getState().then((result) => ({
      ...result.data,
      cache: result.cache,
    })));
  }));

  router.post('/refresh', asyncHandler(async (_req, res) => {
    const result = await diagnosticsStateService.refreshNow(true);
    ok(res, {
      ...result.data,
      cache: result.cache,
    }, 'Diagnostics snapshot refreshed');
  }));

  router.post('/run', asyncHandler(async (req, res) => {
    const rawIds = Array.isArray(req.body?.checkIds) ? req.body.checkIds : undefined;
    const checkIds = Array.isArray(rawIds)
      ? rawIds.filter((item): item is string => typeof item === 'string')
      : undefined;
    const result = await diagnosticsManager.run(checkIds);
    const snapshot = diagnosticsStateService.saveFreshState(result);
    ok(res, {
      ...snapshot.data,
      cache: snapshot.cache,
    }, 'Diagnostics completed');
  }));

  return router;
}
