import { Router } from 'express';
import type { CachedStateService, PluginManager } from '@openclaw-web-panel/admin-core';
import { asyncHandler, ok } from '../http.js';

export function createPluginsRouter(
  pluginManager: PluginManager,
  pluginStateService: CachedStateService<import('@openclaw-web-panel/admin-contract').PluginState>,
): Router {
  const router = Router();

  router.get('/', asyncHandler(async (_req, res) => {
    ok(res, await pluginStateService.getState().then((result) => ({
      ...result.data,
      cache: result.cache,
    })));
  }));

  router.post('/refresh', asyncHandler(async (_req, res) => {
    const result = await pluginStateService.refreshNow(true);
    ok(res, {
      ...result.data,
      cache: result.cache,
    }, 'Plugin state refreshed');
  }));

  router.post('/install', asyncHandler(async (req, res) => {
    const pluginName = typeof req.body?.pluginName === 'string' ? req.body.pluginName : '';
    const result = await pluginManager.install(pluginName);
    pluginStateService.markStale();
    void pluginStateService.refreshInBackground(true);
    ok(res, result, 'Plugin installed');
  }));

  router.post('/:pluginId/enable', asyncHandler(async (req, res) => {
    const result = await pluginManager.enable(String(req.params.pluginId || ''));
    pluginStateService.markStale();
    void pluginStateService.refreshInBackground(true);
    ok(res, result, 'Plugin enabled');
  }));

  router.post('/:pluginId/disable', asyncHandler(async (req, res) => {
    const result = await pluginManager.disable(String(req.params.pluginId || ''));
    pluginStateService.markStale();
    void pluginStateService.refreshInBackground(true);
    ok(res, result, 'Plugin disabled');
  }));

  router.post('/:pluginId/uninstall', asyncHandler(async (req, res) => {
    const keepFiles = Boolean(req.body?.keepFiles);
    const result = await pluginManager.uninstall(String(req.params.pluginId || ''), keepFiles);
    pluginStateService.markStale();
    void pluginStateService.refreshInBackground(true);
    ok(
      res,
      result,
      keepFiles ? 'Plugin config removed' : 'Plugin uninstalled',
    );
  }));

  return router;
}
