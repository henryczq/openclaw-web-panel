import { Router } from 'express';
import { asyncHandler, fail, ok } from '../http.js';
import type { PanelAuthManager } from '../auth.js';
import { createLogger } from '../logger.js';

const logger = createLogger('AuthRouter');

export function createAuthRouter(authManager: PanelAuthManager): Router {
  const router = Router();

  router.get('/status', (req, res) => {
    const status = authManager.getStatus(req);
    logger.debug(
      {
        authenticated: status.authenticated,
        username: status.username,
        authMode: status.authMode,
      },
      'Auth status check',
    );
    ok(res, status);
  });

  router.post(
    '/login',
    asyncHandler(async (req, res) => {
      const username = typeof req.body?.username === 'string' ? req.body.username.trim() : '';
      const password = typeof req.body?.password === 'string' ? req.body.password : '';

      if (!username || !password) {
        logger.warn('Login attempt with missing credentials');
        fail(res, '请输入用户名和密码', 400);
        return;
      }

      const session = authManager.login(username, password);
      if (!session) {
        logger.warn({ username }, 'Login failed for user');
        fail(res, '用户名或密码错误', 401);
        return;
      }

      authManager.setSessionCookie(res, req, session);
      logger.info({ username }, 'User logged in successfully');
      ok(
        res,
        {
          authenticated: true,
          username: session.username,
          authMode: authManager.getStatus(req).authMode,
        },
        '登录成功',
      );
    }),
  );

  router.post('/logout', (req, res) => {
    const status = authManager.getStatus(req);
    authManager.logout(req);
    authManager.clearSessionCookie(res, req);
    logger.info({ username: status.username }, 'User logged out');
    ok(res, authManager.getStatus(req), '已更新登录状态');
  });

  return router;
}
