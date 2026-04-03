import { Router } from 'express';
import type { EnvironmentManager } from '@openclaw-web-panel/admin-core';
import { asyncHandler, ok } from '../http.js';

export function createEnvironmentsRouter(environmentManager: EnvironmentManager): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    ok(res, environmentManager.list());
  });

  router.post('/', asyncHandler(async (req, res) => {
    const result = environmentManager.save(req.body || {});
    ok(res, result.state, result.message);
  }));

  router.delete('/:environmentId', asyncHandler(async (req, res) => {
    const result = environmentManager.delete(String(req.params.environmentId || ''));
    ok(res, result.state, result.message);
  }));

  router.post('/:environmentId/activate', asyncHandler(async (req, res) => {
    ok(res, environmentManager.activate(String(req.params.environmentId || '')), 'Environment activated');
  }));

  router.post('/:environmentId/pull', asyncHandler(async (req, res) => {
    const result = await environmentManager.pull(String(req.params.environmentId || ''));
    ok(res, result.state, result.message);
  }));

  router.post('/:environmentId/push', asyncHandler(async (req, res) => {
    const result = await environmentManager.push(String(req.params.environmentId || ''));
    ok(res, result.state, result.message);
  }));

  router.post('/:environmentId/restart', asyncHandler(async (req, res) => {
    const result = await environmentManager.restartGateway(String(req.params.environmentId || ''));
    ok(res, result.state, result.message);
  }));

  return router;
}
