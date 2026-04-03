import { Router } from 'express';
import type { CachedStateService, InstallManager } from '@openclaw-web-panel/admin-core';
import { asyncHandler, ok } from '../http.js';

const GATEWAY_ACTIONS = new Set(['install', 'start', 'stop', 'restart']);

export function createInstallRouter(
  installManager: InstallManager,
  installStateService: CachedStateService<import('@openclaw-web-panel/admin-contract').InstallHostState>,
): Router {
  const router = Router();

  router.get('/', asyncHandler(async (_req, res) => {
    ok(res, await installStateService.getState().then((result) => ({
      ...result.data,
      cache: result.cache,
    })));
  }));

  router.post('/refresh', asyncHandler(async (_req, res) => {
    const result = await installStateService.refreshNow(true);
    ok(res, {
      ...result.data,
      cache: result.cache,
    }, 'Install state refreshed');
  }));

  router.post('/git-mirror', asyncHandler(async (_req, res) => {
    const result = await installManager.configureGitMirror();
    installStateService.saveFreshState(result.state);
    ok(res, result, 'Git mirror configured');
  }));

  router.post('/openclaw', asyncHandler(async (req, res) => {
    const result = await installManager.installOrUpgradeOpenClaw(Boolean(req.body?.useGitMirror));
    installStateService.saveFreshState(result.state);
    ok(
      res,
      result,
      'OpenClaw installed',
    );
  }));

  router.post('/config/init', asyncHandler(async (req, res) => {
    const result = await installManager.initializeConfig(Boolean(req.body?.force));
    installStateService.saveFreshState(result.state);
    ok(res, result, 'Config initialized');
  }));

  router.post('/gateway/:action', asyncHandler(async (req, res) => {
    const action = String(req.params.action || '');
    if (!GATEWAY_ACTIONS.has(action)) {
      throw new Error(`Unsupported gateway action: ${action}`);
    }

    ok(
      res,
      await installManager.runGatewayAction(action as 'install' | 'start' | 'stop' | 'restart').then((result) => {
        installStateService.saveFreshState(result.state);
        return result;
      }),
      `Gateway ${action} completed`,
    );
  }));

  return router;
}
