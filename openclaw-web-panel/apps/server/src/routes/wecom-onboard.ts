import { Router } from 'express';
import type { WecomOnboardService } from '@openclaw-web-panel/admin-core';
import { asyncHandler, ok } from '../http.js';

export function createWecomOnboardRouter(wecomOnboardService: WecomOnboardService): Router {
  const router = Router();

  router.post('/sessions', asyncHandler(async (_req, res) => {
    ok(res, await wecomOnboardService.startSession(), 'WeCom onboarding session started');
  }));

  router.get('/sessions/:sessionId', asyncHandler(async (req, res) => {
    const sessionId = String(req.params.sessionId || '');
    const autoPoll = String(req.query.poll || 'true').toLowerCase() !== 'false';
    ok(res, await wecomOnboardService.getSession(sessionId, autoPoll));
  }));

  router.post('/sessions/:sessionId/apply', asyncHandler(async (req, res) => {
    const sessionId = String(req.params.sessionId || '');
    ok(
      res,
      await wecomOnboardService.applySession(sessionId, req.body || {}),
      'WeCom onboarding session applied',
    );
  }));

  router.delete('/sessions/:sessionId', asyncHandler(async (req, res) => {
    const sessionId = String(req.params.sessionId || '');
    ok(
      res,
      await wecomOnboardService.cancelSession(sessionId),
      'WeCom onboarding session cancelled',
    );
  }));

  return router;
}
