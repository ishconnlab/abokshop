import crypto from 'crypto';

export type SessionRole = 'admin' | 'customer';

export interface ServerSessionRecord {
  tokenHash: string;
  role: SessionRole;
  userId: string;
  email?: string;
  contact?: string;
  expiresAt: number;
}

const SESSION_TTL_MS = 1000 * 60 * 60 * 12; // 12 hours

export function validateEmailAddress(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim());
}

export function validatePasswordStrength(password: string): string | null {
  if (typeof password !== 'string' || password.length < 6) {
    return 'Password must be at least 6 characters.';
  }
  if (password.length > 128) {
    return 'Password must be 128 characters or fewer.';
  }
  return null;
}

export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  if (typeof password !== 'string' || typeof storedHash !== 'string') {
    return false;
  }
  const parts = storedHash.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(password, salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

export function hashSessionToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export class SessionStore {
  private sessions = new Map<string, ServerSessionRecord>();

  issue(params: {
    role: SessionRole;
    userId: string;
    email?: string;
    contact?: string;
  }): { token: string; record: ServerSessionRecord } {
    this.pruneExpired();
    const token = crypto.randomBytes(32).toString('hex');
    const tokenHash = hashSessionToken(token);
    const record: ServerSessionRecord = {
      tokenHash,
      role: params.role,
      userId: params.userId,
      email: params.email,
      contact: params.contact,
      expiresAt: Date.now() + SESSION_TTL_MS,
    };
    this.sessions.set(tokenHash, record);
    return { token, record };
  }

  verify(token: string | undefined | null): ServerSessionRecord | null {
    if (!token || typeof token !== 'string' || token.trim().length < 16) {
      return null;
    }
    const tokenHash = hashSessionToken(token.trim());
    const record = this.sessions.get(tokenHash);
    if (!record) return null;
    if (Date.now() > record.expiresAt) {
      this.sessions.delete(tokenHash);
      return null;
    }
    return record;
  }

  revoke(token: string | undefined | null): boolean {
    if (!token || typeof token !== 'string') return false;
    return this.sessions.delete(hashSessionToken(token.trim()));
  }

  revokeUserSessions(role: SessionRole, userId: string): void {
    for (const [key, record] of this.sessions.entries()) {
      if (record.role === role && record.userId === userId) {
        this.sessions.delete(key);
      }
    }
  }

  private pruneExpired(): void {
    const now = Date.now();
    for (const [key, record] of this.sessions.entries()) {
      if (now > record.expiresAt) {
        this.sessions.delete(key);
      }
    }
  }
}

export function extractBearerToken(
  authorizationHeader?: string | string[]
): string | null {
  if (typeof authorizationHeader !== 'string') return null;
  const match = authorizationHeader.match(/^Bearer\s+(.+)$/i);
  return match ? match[1].trim() : null;
}
