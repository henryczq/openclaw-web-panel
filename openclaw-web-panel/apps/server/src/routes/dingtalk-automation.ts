import { Router } from 'express';
import type { DingtalkAutomationManager } from '@openclaw-web-panel/admin-core';
import { asyncHandler, ok } from '../http.js';

export function createDingtalkAutomationRouter(dingtalkAutomationManager: DingtalkAutomationManager): Router {
  const router = Router();

  router.post('/open', asyncHandler(async (_req, res) => {
    ok(res, await dingtalkAutomationManager.openConsole());
  }));

  router.get('/login', asyncHandler(async (_req, res) => {
    ok(res, await dingtalkAutomationManager.getLoginStatus());
  }));

  router.post('/account', asyncHandler(async (_req, res) => {
    ok(res, await dingtalkAutomationManager.createAccount());
  }));

  router.post('/credentials', asyncHandler(async (_req, res) => {
    ok(res, await dingtalkAutomationManager.readCredentials());
  }));

  return router;
}
