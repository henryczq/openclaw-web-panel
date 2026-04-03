import { Router } from 'express';
import type { MessageTargetManager, MessageTestManager } from '@openclaw-web-panel/admin-core';
import { asyncHandler, ok } from '../http.js';

export function createMessageRouter(
  messageTestManager: MessageTestManager,
  messageTargetManager: MessageTargetManager,
): Router {
  const router = Router();

  router.post('/test-send', asyncHandler(async (req, res) => {
    ok(res, await messageTestManager.send(req.body || {}), 'Channel test message sent');
  }));

  router.post('/recent-targets', asyncHandler(async (req, res) => {
    ok(res, await messageTargetManager.listRecentTargets(req.body || {}), 'Recent channel targets loaded');
  }));

  return router;
}
