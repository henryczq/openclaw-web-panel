import { Router } from 'express';
import type { FeishuManager } from '@openclaw-web-panel/admin-core';
import { asyncHandler, ok } from '../http.js';

export function createFeishuRouter(feishuManager: FeishuManager): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    ok(res, feishuManager.getSettings());
  });

  router.post('/accounts/:accountId', asyncHandler(async (req, res) => {
    const accountId = String(req.params.accountId || '');
    ok(
      res,
      feishuManager.saveAccount(accountId, req.body || {}),
      `Feishu account ${accountId} saved`,
    );
  }));

  router.delete('/accounts/:accountId', asyncHandler(async (req, res) => {
    const accountId = String(req.params.accountId || '');
    ok(
      res,
      feishuManager.deleteAccount(accountId),
      `Feishu account ${accountId} deleted`,
    );
  }));

  router.post('/accounts/:accountId/enabled', asyncHandler(async (req, res) => {
    const accountId = String(req.params.accountId || '');
    ok(
      res,
      feishuManager.setAccountEnabled(accountId, Boolean(req.body?.enabled)),
      `Feishu account ${accountId} updated`,
    );
  }));

  router.post('/accounts/:accountId/groups/:groupId', asyncHandler(async (req, res) => {
    const accountId = String(req.params.accountId || '');
    const groupId = String(req.params.groupId || '');
    ok(
      res,
      feishuManager.saveGroup(accountId, groupId, req.body || {}),
      `Feishu group ${groupId} saved`,
    );
  }));

  router.delete('/accounts/:accountId/groups/:groupId', asyncHandler(async (req, res) => {
    const accountId = String(req.params.accountId || '');
    const groupId = String(req.params.groupId || '');
    ok(
      res,
      feishuManager.deleteGroup(accountId, groupId),
      `Feishu group ${groupId} deleted`,
    );
  }));

  return router;
}
