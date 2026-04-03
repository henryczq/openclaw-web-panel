import { beforeEach, describe, expect, it } from 'vitest';
import { PanelAuthManager } from './auth.js';
import { createLogger } from './logger.js';

const logger = createLogger('PanelAuthManager.test');

class MockRequest {
  headers: Record<string, string | string[] | undefined> = {};
  secure = false;
}

class MockResponse {
  cookies: Record<string, { value: string; options: unknown }> = {};
  clearedCookies: string[] = [];

  cookie(name: string, value: string, options: unknown) {
    this.cookies[name] = { value, options };
  }

  clearCookie(name: string) {
    this.clearedCookies.push(name);
  }
}

function resetAuthEnv() {
  delete process.env.OPENCLAW_WEB_PANEL_AUTH;
  delete process.env.OPENCLAW_WEB_PANEL_USERNAME;
  delete process.env.OPENCLAW_WEB_PANEL_PASSWORD;
  delete process.env.NODE_ENV;
}

function createAuthRequiredManager() {
  process.env.OPENCLAW_WEB_PANEL_AUTH = 'on';
  return new PanelAuthManager();
}

describe('PanelAuthManager', () => {
  beforeEach(() => {
    resetAuthEnv();
  });

  it('uses default credentials when auth is explicitly enabled', () => {
    const authManager = createAuthRequiredManager();
    const session = authManager.login('user', 'password');

    expect(session).not.toBeNull();
    expect(session?.username).toBe('user');
    logger.info('Default credential login passed');
  });

  it('rejects invalid credentials when auth is enabled', () => {
    const authManager = createAuthRequiredManager();

    expect(authManager.login('user', 'wrongpassword')).toBeNull();
    expect(authManager.login('wronguser', 'password')).toBeNull();
  });

  it('marks auth mode as configured when credentials come from env vars', () => {
    process.env.OPENCLAW_WEB_PANEL_AUTH = 'on';
    process.env.OPENCLAW_WEB_PANEL_USERNAME = 'admin';
    process.env.OPENCLAW_WEB_PANEL_PASSWORD = 'secret';
    const authManager = new PanelAuthManager();

    expect(authManager.login('user', 'password')).toBeNull();
    expect(authManager.login('admin', 'secret')).not.toBeNull();

    const status = authManager.getStatus(new MockRequest() as unknown as any);
    expect(status.authMode).toBe('configured');
  });

  it('bypasses auth by default in non-production development mode', () => {
    const authManager = new PanelAuthManager();

    const status = authManager.getStatus(new MockRequest() as unknown as any);
    expect(status.authenticated).toBe(true);
    expect(status.username).toBe('dev');
    expect(status.authMode).toBe('bypassed');
  });

  it('maintains session state when auth is enabled', () => {
    const authManager = createAuthRequiredManager();
    const session = authManager.login('user', 'password');
    const req = new MockRequest() as unknown as any;
    req.headers.cookie = `openclaw_panel_session=${session?.sessionId}`;

    const status = authManager.getStatus(req);
    expect(status.authenticated).toBe(true);
    expect(status.username).toBe('user');
    expect(status.authMode).toBe('default');
  });

  it('clears session state on logout when auth is enabled', () => {
    const authManager = createAuthRequiredManager();
    const session = authManager.login('user', 'password');
    const req = new MockRequest() as unknown as any;
    req.headers.cookie = `openclaw_panel_session=${session?.sessionId}`;

    authManager.logout(req);
    const status = authManager.getStatus(req);
    expect(status.authenticated).toBe(false);
    expect(status.username).toBeNull();
  });

  it('sets and clears session cookies when auth is enabled', () => {
    const authManager = createAuthRequiredManager();
    const session = authManager.login('user', 'password');
    const req = new MockRequest() as unknown as any;
    const res = new MockResponse() as unknown as any;

    authManager.setSessionCookie(res, req, session!);
    expect(res.cookies.openclaw_panel_session).toBeDefined();

    authManager.clearSessionCookie(res, req);
    expect(res.clearedCookies).toContain('openclaw_panel_session');
  });

  it('does not force secure cookies for plain HTTP access', () => {
    process.env.OPENCLAW_WEB_PANEL_AUTH = 'on';
    process.env.NODE_ENV = 'production';
    const authManager = new PanelAuthManager();
    const session = authManager.login('user', 'password');
    const req = new MockRequest() as unknown as any;
    const res = new MockResponse() as unknown as any;

    authManager.setSessionCookie(res, req, session!);

    expect(res.cookies.openclaw_panel_session).toBeDefined();
    expect((res.cookies.openclaw_panel_session.options as { secure?: boolean }).secure).toBe(false);
  });

  it('keeps secure cookies when the request is served over https', () => {
    process.env.OPENCLAW_WEB_PANEL_AUTH = 'on';
    process.env.NODE_ENV = 'production';
    const authManager = new PanelAuthManager();
    const session = authManager.login('user', 'password');
    const req = new MockRequest();
    req.headers['x-forwarded-proto'] = 'https';
    const res = new MockResponse() as unknown as any;

    authManager.setSessionCookie(res, req as unknown as any, session!);

    expect(res.cookies.openclaw_panel_session).toBeDefined();
    expect((res.cookies.openclaw_panel_session.options as { secure?: boolean }).secure).toBe(true);
  });

  it('middleware allows authenticated requests and blocks anonymous ones when auth is enabled', () => {
    const authManager = createAuthRequiredManager();
    const middleware = authManager.createRequireAuthMiddleware();

    const session = authManager.login('user', 'password');
    const authedReq = new MockRequest() as unknown as any;
    authedReq.headers.cookie = `openclaw_panel_session=${session?.sessionId}`;

    let authedNextCalled = false;
    middleware(authedReq, {} as any, () => {
      authedNextCalled = true;
    });
    expect(authedNextCalled).toBe(true);

    const anonymousReq = new MockRequest() as unknown as any;
    const anonymousRes = {
      statusCode: 0,
      payload: null as unknown,
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(payload: unknown) {
        this.payload = payload;
        return this;
      },
    };

    let anonymousNextCalled = false;
    middleware(anonymousReq, anonymousRes as any, () => {
      anonymousNextCalled = true;
    });

    expect(anonymousNextCalled).toBe(false);
    expect(anonymousRes.statusCode).toBe(401);
  });
});
