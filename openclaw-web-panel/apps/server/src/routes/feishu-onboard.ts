import { Router } from 'express';
import type { FeishuOnboardService } from '@openclaw-web-panel/admin-core';
import { asyncHandler, ok } from '../http.js';

export function createFeishuOnboardRouter(feishuOnboardService: FeishuOnboardService): Router {
  const router = Router();

  router.post('/sessions', asyncHandler(async (req, res) => {
    ok(
      res,
      await feishuOnboardService.startSession(req.body || {}),
      'Feishu onboarding session started',
    );
  }));

  router.get('/sessions/:sessionId', asyncHandler(async (req, res) => {
    const sessionId = String(req.params.sessionId || '');
    const autoPoll = String(req.query.poll || 'true').toLowerCase() !== 'false';
    ok(res, await feishuOnboardService.getSession(sessionId, autoPoll));
  }));

  router.post('/sessions/:sessionId/poll', asyncHandler(async (req, res) => {
    const sessionId = String(req.params.sessionId || '');
    await feishuOnboardService.pollSession(sessionId);
    ok(res, await feishuOnboardService.getSession(sessionId, false), 'Feishu onboarding session polled');
  }));

  router.post('/sessions/:sessionId/apply', asyncHandler(async (req, res) => {
    const sessionId = String(req.params.sessionId || '');
    ok(
      res,
      await feishuOnboardService.applySession(sessionId, req.body || {}),
      'Feishu onboarding session applied',
    );
  }));

  router.delete('/sessions/:sessionId', asyncHandler(async (req, res) => {
    const sessionId = String(req.params.sessionId || '');
    ok(
      res,
      await feishuOnboardService.cancelSession(sessionId),
      'Feishu onboarding session cancelled',
    );
  }));

  return router;
}
