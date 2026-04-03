import { Router } from 'express';
import type { QqAutomationManager } from '@openclaw-web-panel/admin-core';
import { asyncHandler, ok } from '../http.js';

export function createQqAutomationRouter(qqAutomationManager: QqAutomationManager): Router {
  const router = Router();

  router.post('/open', asyncHandler(async (_req, res) => {
    ok(res, await qqAutomationManager.openConsole());
  }));

  router.get('/login', asyncHandler(async (_req, res) => {
    ok(res, await qqAutomationManager.getLoginStatus());
  }));

  router.post('/robot', asyncHandler(async (_req, res) => {
    ok(res, await qqAutomationManager.createRobot());
  }));

  router.post('/credentials', asyncHandler(async (req, res) => {
    ok(res, await qqAutomationManager.readCredentials(req.body || {}));
  }));

  return router;
}
