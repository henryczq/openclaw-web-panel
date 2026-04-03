import { Router } from 'express';
import type { DingtalkManager } from '@openclaw-web-panel/admin-core';
import { asyncHandler, ok } from '../http.js';

export function createDingtalkRouter(dingtalkManager: DingtalkManager): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    ok(res, dingtalkManager.getChannel());
  });

  router.post('/', asyncHandler(async (req, res) => {
    ok(res, dingtalkManager.saveChannel(req.body || {}), 'DingTalk channel saved');
  }));

  router.delete('/', asyncHandler(async (_req, res) => {
    ok(res, dingtalkManager.deleteChannel(), 'DingTalk channel deleted');
  }));

  router.post('/accounts/:accountId', asyncHandler(async (req, res) => {
    const accountId = String(req.params.accountId || '');
    ok(res, dingtalkManager.saveAccount(accountId, req.body || {}), `DingTalk account ${accountId} saved`);
  }));

  router.delete('/accounts/:accountId', asyncHandler(async (req, res) => {
    const accountId = String(req.params.accountId || '');
    ok(res, dingtalkManager.deleteAccount(accountId), `DingTalk account ${accountId} deleted`);
  }));

  router.post('/accounts/:accountId/enabled', asyncHandler(async (req, res) => {
    const accountId = String(req.params.accountId || '');
    ok(
      res,
      dingtalkManager.setAccountEnabled(accountId, Boolean(req.body?.enabled)),
      `DingTalk account ${accountId} updated`,
    );
  }));

  return router;
}
