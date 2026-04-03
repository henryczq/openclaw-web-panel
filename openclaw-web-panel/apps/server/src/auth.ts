import { randomUUID } from 'node:crypto';
import type { Request, RequestHandler, Response } from 'express';
import { fail } from './http.js';

const AUTH_COOKIE_NAME = 'openclaw_panel_session';
const DEFAULT_USERNAME = 'user';
const DEFAULT_PASSWORD = 'password';
const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const DEV_BYPASS_USERNAME = process.env.OPENCLAW_WEB_PANEL_DEV_USERNAME?.trim() || 'dev';

type PanelSession = {
  sessionId: string;
  username: string;
  expiresAt: number;
};

export type AdminAuthStatus = {
  authenticated: boolean;
  username: string | null;
  authMode?: 'bypassed' | 'default' | 'configured';
};

function parseCookieValue(cookieHeader: string | undefined, cookieName: string): string | undefined {
  if (!cookieHeader) {
    return undefined;
  }

  const cookieParts = cookieHeader.split(';');
  for (const part of cookieParts) {
    const trimmed = part.trim();
    if (!trimmed) {
      continue;
    }

    const separatorIndex = trimmed.indexOf('=');
    const key = separatorIndex >= 0 ? trimmed.slice(0, separatorIndex).trim() : trimmed;
    if (key !== cookieName) {
      continue;
    }

    const rawValue = separatorIndex >= 0 ? trimmed.slice(separatorIndex + 1) : '';
    return decodeURIComponent(rawValue);
  }

  return undefined;
}

function buildExpectedCredentials() {
  return {
    username: process.env.OPENCLAW_WEB_PANEL_USERNAME?.trim() || DEFAULT_USERNAME,
    password: process.env.OPENCLAW_WEB_PANEL_PASSWORD?.trim() || DEFAULT_PASSWORD,
  };
}

function areDefaultCredentialsActive(): boolean {
  const usernameOverridden = typeof process.env.OPENCLAW_WEB_PANEL_USERNAME === 'string'
    && process.env.OPENCLAW_WEB_PANEL_USERNAME.trim() !== '';
  const passwordOverridden = typeof process.env.OPENCLAW_WEB_PANEL_PASSWORD === 'string'
    && process.env.OPENCLAW_WEB_PANEL_PASSWORD.trim() !== '';
  return !usernameOverridden && !passwordOverridden;
}

function isDevAuthBypassed(): boolean {
  const raw = process.env.OPENCLAW_WEB_PANEL_AUTH?.trim().toLowerCase();
  if (raw === 'on' || raw === 'true' || raw === '1' || raw === 'enabled') {
    return false;
  }

  if (raw === 'off' || raw === 'false' || raw === '0' || raw === 'disabled') {
    return true;
  }

  return process.env.NODE_ENV !== 'production';
}

function isSecureCookie(req: Request): boolean {
  const forwardedProto = req.headers['x-forwarded-proto'];
  if (typeof forwardedProto === 'string') {
    return forwardedProto.split(',')[0]?.trim() === 'https';
  }

  return req.secure;
}

export class PanelAuthManager {
  private readonly sessions = new Map<string, PanelSession>();
  private readonly authBypassed = isDevAuthBypassed();

  private getAuthMode(): AdminAuthStatus['authMode'] {
    if (this.authBypassed) {
      return 'bypassed';
    }

    return areDefaultCredentialsActive() ? 'default' : 'configured';
  }

  private buildStatus(username: string | null, authenticated: boolean): AdminAuthStatus {
    return {
      authenticated,
      username,
      authMode: this.getAuthMode(),
    };
  }

  getDiagnostics(): { authMode: NonNullable<AdminAuthStatus['authMode']> } {
    return {
      authMode: this.getAuthMode() || 'configured',
    };
  }

  private pruneExpiredSessions(): void {
    const now = Date.now();
    for (const [sessionId, session] of this.sessions.entries()) {
      if (session.expiresAt <= now) {
        this.sessions.delete(sessionId);
      }
    }
  }

  private getSessionFromRequest(req: Request): PanelSession | null {
    this.pruneExpiredSessions();
    const sessionId = parseCookieValue(req.headers.cookie, AUTH_COOKIE_NAME);
    if (!sessionId) {
      return null;
    }

    const session = this.sessions.get(sessionId);
    if (!session) {
      return null;
    }

    if (session.expiresAt <= Date.now()) {
      this.sessions.delete(sessionId);
      return null;
    }

    return session;
  }

  getStatus(req: Request): AdminAuthStatus {
    if (this.authBypassed) {
      return this.buildStatus(DEV_BYPASS_USERNAME, true);
    }

    const session = this.getSessionFromRequest(req);
    return this.buildStatus(session?.username || null, Boolean(session));
  }

  login(username: string, password: string): PanelSession | null {
    if (this.authBypassed) {
      return {
        sessionId: 'dev-bypass',
        username: DEV_BYPASS_USERNAME,
        expiresAt: Date.now() + SESSION_TTL_MS,
      };
    }

    const expected = buildExpectedCredentials();
    if (username !== expected.username || password !== expected.password) {
      return null;
    }

    const session: PanelSession = {
      sessionId: randomUUID(),
      username,
      expiresAt: Date.now() + SESSION_TTL_MS,
    };
    this.sessions.set(session.sessionId, session);
    return session;
  }

  logout(req: Request): void {
    if (this.authBypassed) {
      return;
    }

    const sessionId = parseCookieValue(req.headers.cookie, AUTH_COOKIE_NAME);
    if (sessionId) {
      this.sessions.delete(sessionId);
    }
  }

  setSessionCookie(res: Response, req: Request, session: PanelSession): void {
    if (this.authBypassed) {
      return;
    }

    res.cookie(AUTH_COOKIE_NAME, session.sessionId, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isSecureCookie(req),
      path: '/',
      maxAge: SESSION_TTL_MS,
    });
  }

  clearSessionCookie(res: Response, req: Request): void {
    if (this.authBypassed) {
      return;
    }

    res.clearCookie(AUTH_COOKIE_NAME, {
      httpOnly: true,
      sameSite: 'lax',
      secure: isSecureCookie(req),
      path: '/',
    });
  }

  createRequireAuthMiddleware(): RequestHandler {
    return (req, res, next) => {
      if (this.authBypassed) {
        next();
        return;
      }

      const session = this.getSessionFromRequest(req);
      if (!session) {
        fail(res, '请先登录后再使用面板', 401);
        return;
      }

      next();
    };
  }
}
