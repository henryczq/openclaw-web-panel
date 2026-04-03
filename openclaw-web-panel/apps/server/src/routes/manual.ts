import { Router } from 'express';
import type { ManualManager } from '@openclaw-web-panel/admin-core';
import { ok } from '../http.js';

export function createManualRouter(manualManager: ManualManager): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    ok(res, manualManager.getDocument());
  });

  return router;
}
