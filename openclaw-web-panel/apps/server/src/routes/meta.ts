import { Router } from 'express';
import type { EnvironmentManager } from '@openclaw-web-panel/admin-core';
import { ok } from '../http.js';

export function createMetaRouter(environmentManager: EnvironmentManager): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    const state = environmentManager.list();
    ok(res, {
      configPath: state.configPath,
      activeEnvironmentId: state.activeEnvironmentId,
    });
  });

  return router;
}
