import { Router } from 'express';
import type { WorkspaceDocsManager } from '@openclaw-web-panel/admin-core';
import { asyncHandler, ok } from '../http.js';

export function createWorkspaceDocsRouter(workspaceDocsManager: WorkspaceDocsManager): Router {
  const router = Router();

  router.get('/', (_req, res) => {
    ok(res, workspaceDocsManager.listState());
  });

  router.get('/detail', asyncHandler(async (req, res) => {
    ok(res, workspaceDocsManager.getWorkspace(String(req.query.workspacePath || '')));
  }));

  router.get('/builtin-template', asyncHandler(async (req, res) => {
    ok(res, workspaceDocsManager.getBuiltinTemplate(String(req.query.fileName || '')));
  }));

  router.post('/save', asyncHandler(async (req, res) => {
    ok(res, workspaceDocsManager.saveWorkspaceFile(req.body || {}), 'Workspace file saved');
  }));

  router.post('/translate', asyncHandler(async (req, res) => {
    ok(res, await workspaceDocsManager.translateWorkspaceFile(req.body || {}), 'Workspace file translated');
  }));

  return router;
}
