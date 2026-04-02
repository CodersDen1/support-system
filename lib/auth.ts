import { NextRequest, NextResponse } from 'next/server';

// Persist sessions across hot reloads using globalThis
type SessionData = { agentId: string; email: string; name: string; role: string; expiresAt: number };
const globalForSessions = globalThis as typeof globalThis & {
  _adminSessions?: Map<string, SessionData>;
  _sessionCleanupInterval?: ReturnType<typeof setInterval>;
};
if (!globalForSessions._adminSessions) {
  globalForSessions._adminSessions = new Map();
}
export const sessions = globalForSessions._adminSessions;

// Periodically clean up expired sessions to prevent memory leaks
function cleanupExpiredSessions() {
  const now = Date.now();
  for (const [token, session] of sessions) {
    if (now > session.expiresAt) {
      sessions.delete(token);
    }
  }
}
// Run cleanup every 30 minutes
if (!globalForSessions._sessionCleanupInterval) {
  globalForSessions._sessionCleanupInterval =
    setInterval(cleanupExpiredSessions, 30 * 60 * 1000);
}

export function validateSession(token: string | null) {
  if (!token) return null;
  const session = sessions.get(token);
  if (!session) return null;
  if (Date.now() > session.expiresAt) {
    sessions.delete(token);
    return null;
  }
  return session;
}

export function adminAuth(request: NextRequest) {
  const token = request.cookies.get('admin_token')?.value || null;
  const session = validateSession(token);

  if (!session) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }), session: null };
  }

  return { error: null, session };
}
