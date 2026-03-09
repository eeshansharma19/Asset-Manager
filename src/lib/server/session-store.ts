import { randomUUID } from "crypto";
import { SessionState } from "@/lib/types";

const SESSION_TTL_MS = 1000 * 60 * 60 * 6;
const store = new Map<string, SessionState>();

function nowIso() {
  return new Date().toISOString();
}

function gcExpired() {
  const now = Date.now();
  for (const [sessionId, session] of store.entries()) {
    if (now - new Date(session.updatedAt).getTime() > SESSION_TTL_MS) {
      store.delete(sessionId);
    }
  }
}

export function createSession(forceSessionId?: string): SessionState {
  gcExpired();
  const sessionId = forceSessionId ?? randomUUID();
  const session: SessionState = {
    sessionId,
    createdAt: nowIso(),
    updatedAt: nowIso(),
    messages: [],
    files: [],
    rawExtractions: [],
    demoMode: false,
  };
  store.set(sessionId, session);
  return session;
}

export function getSession(sessionId: string): SessionState {
  gcExpired();
  const existing = store.get(sessionId);
  if (existing) {
    return existing;
  }
  return createSession(sessionId);
}

export function updateSession(sessionId: string, updater: (session: SessionState) => void): SessionState {
  const session = getSession(sessionId);
  updater(session);
  session.updatedAt = nowIso();
  store.set(sessionId, session);
  return session;
}
