type SessionShape = {
  sessionId: string;
  status: string;
  nextPollAt: string;
  updatedAt: string;
  error?: string;
};

type PollOutcome<PublicSession> = {
  session: PublicSession;
  changed: boolean;
};

export abstract class OnboardSessionStore<
  PublicSession extends SessionShape,
  StoredSession extends PublicSession,
> {
  private readonly sessions = new Map<string, StoredSession>();

  constructor(private readonly sessionTtlMs = 30 * 60 * 1000) {}

  protected storeSession(session: StoredSession): PublicSession {
    this.cleanupExpiredSessions();
    this.sessions.set(session.sessionId, session);
    return this.cloneSession(session);
  }

  protected getStoredSession(sessionId: string): StoredSession {
    this.cleanupExpiredSessions();
    const normalizedId = sessionId.trim();
    const session = this.sessions.get(normalizedId);
    if (!session) {
      throw new Error(this.buildMissingSessionMessage(sessionId));
    }

    return session;
  }

  protected async getSessionSnapshot(
    sessionId: string,
    autoPoll = true,
  ): Promise<{ session: PublicSession; shouldPoll: boolean }> {
    const session = this.getStoredSession(sessionId);
    if (autoPoll && this.shouldPollNow(session)) {
      const outcome = await this.pollStoredSession(sessionId);
      return {
        session: outcome.session,
        shouldPoll: this.shouldPollNow(this.getStoredSession(sessionId)),
      };
    }

    return {
      session: this.cloneSession(session),
      shouldPoll: this.shouldPollNow(session),
    };
  }

  protected async pollStoredSession(sessionId: string): Promise<PollOutcome<PublicSession>> {
    const session = this.getStoredSession(sessionId);
    return this.pollSessionInternal(sessionId, session);
  }

  protected async applyStoredSession<ApplyOptions, SecretResult, ApplySummary extends object>(
    sessionId: string,
    options: ApplyOptions,
    resolveSecret: (session: StoredSession) => SecretResult | undefined,
    apply: (secret: SecretResult, options: ApplyOptions) => Promise<ApplySummary>,
  ): Promise<ApplySummary & { session: PublicSession }> {
    const session = this.getStoredSession(sessionId);
    const secret = resolveSecret(session);
    if (session.status !== 'completed' || !secret) {
      throw new Error(this.buildNotReadyMessage(sessionId, session.status));
    }

    const summary = await apply(secret, options);
    session.status = 'applied';
    session.updatedAt = new Date().toISOString();

    return {
      ...summary,
      session: this.cloneSession(session),
    };
  }

  protected cancelStoredSession(sessionId: string): PublicSession {
    const session = this.getStoredSession(sessionId);
    if (!this.isTerminalStatus(session.status)) {
      session.status = 'cancelled';
      session.error = 'Cancelled by user.';
      session.updatedAt = new Date().toISOString();
    }
    return this.cloneSession(session);
  }

  protected shouldPollNow(session: StoredSession): boolean {
    return session.status === 'pending' && Date.now() >= new Date(session.nextPollAt).getTime();
  }

  protected markSessionUpdated(session: StoredSession, updatedAt = new Date().toISOString()): string {
    session.updatedAt = updatedAt;
    return updatedAt;
  }

  protected isExpired(session: StoredSession, now = Date.now()): boolean {
    return 'expiresAt' in session
      && typeof session.expiresAt === 'string'
      && now > new Date(session.expiresAt).getTime();
  }

  protected expireSession(
    session: StoredSession,
    error: string,
    updatedAt = new Date().toISOString(),
  ): PollOutcome<PublicSession> {
    session.status = 'expired' as StoredSession['status'];
    session.error = error;
    session.updatedAt = updatedAt;
    session.nextPollAt = updatedAt;
    return {
      session: this.cloneSession(session),
      changed: true,
    };
  }

  protected completeSession(
    session: StoredSession,
    apply: (session: StoredSession) => void,
    updatedAt = new Date().toISOString(),
  ): PollOutcome<PublicSession> {
    session.status = 'completed' as StoredSession['status'];
    session.error = undefined;
    session.updatedAt = updatedAt;
    session.nextPollAt = updatedAt;
    apply(session);
    return {
      session: this.cloneSession(session),
      changed: true,
    };
  }

  protected reschedulePendingSession(
    session: StoredSession,
    nextPollAt: string,
    updatedAt = new Date().toISOString(),
  ): PollOutcome<PublicSession> {
    session.updatedAt = updatedAt;
    session.nextPollAt = nextPollAt;
    return {
      session: this.cloneSession(session),
      changed: true,
    };
  }

  protected failSession(
    session: StoredSession,
    status: StoredSession['status'],
    error: string,
    updatedAt = new Date().toISOString(),
  ): PollOutcome<PublicSession> {
    session.status = status;
    session.error = error;
    session.updatedAt = updatedAt;
    session.nextPollAt = updatedAt;
    return {
      session: this.cloneSession(session),
      changed: true,
    };
  }

  protected cleanupExpiredSessions(): void {
    const now = Date.now();
    for (const [sessionId, session] of this.sessions.entries()) {
      const updatedAt = new Date(session.updatedAt).getTime();
      if (Number.isNaN(updatedAt) || now - updatedAt > this.sessionTtlMs) {
        this.sessions.delete(sessionId);
      }
    }
  }

  protected abstract cloneSession(session: StoredSession): PublicSession;

  protected abstract isTerminalStatus(status: StoredSession['status']): boolean;

  protected abstract pollSessionInternal(
    sessionId: string,
    session: StoredSession,
  ): Promise<PollOutcome<PublicSession>>;

  protected abstract buildMissingSessionMessage(sessionId: string): string;

  protected buildNotReadyMessage(sessionId: string, status: string): string {
    return `Session ${sessionId} is not ready to apply. Current status: ${status}.`;
  }
}
