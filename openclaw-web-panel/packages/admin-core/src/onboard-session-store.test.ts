import { describe, expect, it } from 'vitest';
import { OnboardSessionStore } from './onboard-session-store.js';

type PublicSession = {
  sessionId: string;
  status: string;
  nextPollAt: string;
  updatedAt: string;
  error?: string;
};

type StoredSession = PublicSession & {
  secretResult?: { token: string };
};

class TestSessionStore extends OnboardSessionStore<PublicSession, StoredSession> {
  protected cloneSession(session: StoredSession): PublicSession {
    return { ...session };
  }

  protected isTerminalStatus(status: string): boolean {
    return ['completed', 'applied', 'cancelled', 'expired', 'error'].includes(status);
  }

  protected async pollSessionInternal(
    _sessionId: string,
    session: StoredSession,
  ): Promise<{ session: PublicSession; changed: boolean }> {
    session.updatedAt = new Date().toISOString();
    session.status = 'completed';
    session.secretResult = { token: 'ready' };
    session.nextPollAt = session.updatedAt;
    return { session: this.cloneSession(session), changed: true };
  }

  protected buildMissingSessionMessage(sessionId: string): string {
    return `Missing test session: ${sessionId}`;
  }

  createPendingSession(): PublicSession {
    const now = new Date(Date.now() - 1000).toISOString();
    return this.storeSession({
      sessionId: 'session-1',
      status: 'pending',
      nextPollAt: now,
      updatedAt: now,
    });
  }

  getSnapshot(sessionId: string, autoPoll = true) {
    return this.getSessionSnapshot(sessionId, autoPoll);
  }

  applyReady(sessionId: string) {
    return this.applyStoredSession(
      sessionId,
      {},
      (session) => session.secretResult,
      async () => ({ ok: true }),
    );
  }

  cancel(sessionId: string) {
    return this.cancelStoredSession(sessionId);
  }
}

describe('OnboardSessionStore', () => {
  it('auto-polls pending sessions when nextPollAt is due', async () => {
    const store = new TestSessionStore();
    store.createPendingSession();

    const snapshot = await store.getSnapshot('session-1');

    expect(snapshot.session.status).toBe('completed');
    expect(snapshot.shouldPoll).toBe(false);
  });

  it('applies completed sessions through shared lifecycle', async () => {
    const store = new TestSessionStore();
    store.createPendingSession();
    await store.getSnapshot('session-1');

    const result = await store.applyReady('session-1');

    expect(result.ok).toBe(true);
    expect(result.session.status).toBe('applied');
  });

  it('cancels non-terminal sessions through shared lifecycle', () => {
    const store = new TestSessionStore();
    store.createPendingSession();

    const session = store.cancel('session-1');

    expect(session.status).toBe('cancelled');
    expect(session.error).toBe('Cancelled by user.');
  });
});
