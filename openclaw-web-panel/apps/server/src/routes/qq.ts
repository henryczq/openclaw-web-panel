import { Router } from 'express';
import type { ManagedQqManager } from '@openclaw-web-panel/admin-core';
import { asyncHandler, ok } from '../http.js';

export function createQqRouter(qqManager: ManagedQqManager): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    ok(res, qqManager.getChannel());
  });

  router.post('/', asyncHandler(async (req, res) => {
    ok(res, qqManager.saveChannel(req.body || {}), 'QQ channel saved');
  }));

  router.delete('/', asyncHandler(async (_req, res) => {
    ok(res, qqManager.deleteChannel(), 'QQ channel deleted');
  }));

  router.post('/accounts/:accountId', asyncHandler(async (req, res) => {
    ok(res, qqManager.saveAccount(String(req.params.accountId || ''), req.body || {}), 'QQ account saved');
  }));

  router.delete('/accounts/:accountId', asyncHandler(async (req, res) => {
    ok(res, qqManager.deleteAccount(String(req.params.accountId || '')), 'QQ account deleted');
  }));

  router.post('/accounts/:accountId/enabled', asyncHandler(async (req, res) => {
    ok(
      res,
      qqManager.setAccountEnabled(String(req.params.accountId || ''), Boolean(req.body?.enabled)),
      'QQ account updated',
    );
  }));

  return router;
}
