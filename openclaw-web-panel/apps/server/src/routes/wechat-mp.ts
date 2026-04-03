import { Router } from 'express';
import type { WechatMpManager } from '@openclaw-web-panel/admin-core';
import { asyncHandler, ok } from '../http.js';

export function createWechatMpRouter(wechatMpManager: WechatMpManager): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    ok(res, wechatMpManager.getSettings());
  });

  router.post('/', asyncHandler(async (req, res) => {
    ok(res, wechatMpManager.saveChannel(req.body || {}), 'WeChat MP channel saved');
  }));

  router.delete('/', asyncHandler(async (_req, res) => {
    ok(res, wechatMpManager.deleteChannel(), 'WeChat MP channel deleted');
  }));

  router.post('/accounts/:accountId', asyncHandler(async (req, res) => {
    const accountId = String(req.params.accountId || '');
    ok(res, wechatMpManager.saveAccount(accountId, req.body || {}), `WeChat MP account ${accountId} saved`);
  }));

  router.delete('/accounts/:accountId', asyncHandler(async (req, res) => {
    const accountId = String(req.params.accountId || '');
    ok(res, wechatMpManager.deleteAccount(accountId), `WeChat MP account ${accountId} deleted`);
  }));

  router.post('/accounts/:accountId/enabled', asyncHandler(async (req, res) => {
    const accountId = String(req.params.accountId || '');
    ok(
      res,
      wechatMpManager.setAccountEnabled(accountId, Boolean(req.body?.enabled)),
      `WeChat MP account ${accountId} updated`,
    );
  }));

  return router;
}
