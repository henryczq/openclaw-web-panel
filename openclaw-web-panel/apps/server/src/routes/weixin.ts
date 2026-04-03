import { Router } from 'express';
import type { WeixinManager } from '@openclaw-web-panel/admin-core';
import { asyncHandler, ok } from '../http.js';

export function createWeixinRouter(weixinManager: WeixinManager): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    ok(res, weixinManager.getSettings());
  });

  router.post('/default', asyncHandler(async (req, res) => {
    ok(res, weixinManager.saveDefaultAccount(req.body || {}), 'Weixin default config saved');
  }));

  router.post('/accounts/:accountId', asyncHandler(async (req, res) => {
    const accountId = String(req.params.accountId || '');
    ok(
      res,
      weixinManager.saveAccount(accountId, req.body || {}),
      `Weixin account ${accountId} saved`,
    );
  }));

  router.delete('/accounts/:accountId', asyncHandler(async (req, res) => {
    const accountId = String(req.params.accountId || '');
    ok(
      res,
      weixinManager.deleteAccount(accountId),
      `Weixin account ${accountId} deleted`,
    );
  }));

  router.post('/accounts/:accountId/enabled', asyncHandler(async (req, res) => {
    const accountId = String(req.params.accountId || '');
    ok(
      res,
      weixinManager.setAccountEnabled(accountId, Boolean(req.body?.enabled)),
      `Weixin account ${accountId} updated`,
    );
  }));

  return router;
}
