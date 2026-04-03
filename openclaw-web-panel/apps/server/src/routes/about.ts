import { Router } from 'express';
import type { AboutManager } from '@openclaw-web-panel/admin-core';
import { ok } from '../http.js';

export function createAboutRouter(aboutManager: AboutManager): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    ok(res, aboutManager.getDocument());
  });

  return router;
}
