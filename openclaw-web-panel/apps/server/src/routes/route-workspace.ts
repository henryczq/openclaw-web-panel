import { Router } from 'express';
import type { RouteWorkspaceManager } from '@openclaw-web-panel/admin-core';
import { asyncHandler, ok } from '../http.js';

export function createRouteWorkspaceRouter(routeWorkspaceManager: RouteWorkspaceManager): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    ok(res, routeWorkspaceManager.listState());
  });

  router.post('/agents', asyncHandler(async (req, res) => {
    ok(res, routeWorkspaceManager.saveAgent(req.body || {}), 'Agent saved');
  }));

  router.delete('/agents/:agentId', asyncHandler(async (req, res) => {
    ok(res, routeWorkspaceManager.deleteAgent(String(req.params.agentId || '')), 'Agent deleted');
  }));

  router.post('/collaboration', asyncHandler(async (req, res) => {
    ok(res, routeWorkspaceManager.saveCollaboration(req.body || {}), 'Collaboration settings saved');
  }));

  router.post('/bindings', asyncHandler(async (req, res) => {
    ok(res, routeWorkspaceManager.saveBinding(req.body || {}), 'Binding saved');
  }));

  router.delete('/bindings/:bindingId', asyncHandler(async (req, res) => {
    ok(res, routeWorkspaceManager.deleteBinding(String(req.params.bindingId || '')), 'Binding deleted');
  }));

  return router;
}
