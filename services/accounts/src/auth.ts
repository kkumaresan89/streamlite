import { randomBytes, randomUUID, scryptSync, timingSafeEqual } from 'node:crypto';
import type { DatabaseSync } from 'node:sqlite';
import { bearerToken, HttpError, KIDS_MAX_RATING } from '../../../packages/shared/src/index.ts';
import type { Context, Rating } from '../../../packages/shared/src/index.ts';

export type ProfileKind = 'adult' | 'kids';

export interface User {
  id: string;
  email: string;
  name: string;
}

export interface Profile {
  id: string;
  userId: string;
  name: string;
  kind: ProfileKind;
  maxRating: Rating;
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 32).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, stored: string): boolean {
  const [salt, hash] = stored.split(':');
  if (!salt || !hash) return false;
  const candidate = scryptSync(password, salt, 32);
  return timingSafeEqual(candidate, Buffer.from(hash, 'hex'));
}

export function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export function maxRatingFor(kind: ProfileKind): Rating {
  return kind === 'kids' ? KIDS_MAX_RATING : 'TV-MA';
}

export function toProfile(row: Record<string, unknown>): Profile {
  const kind = row.kind as ProfileKind;
  return {
    id: row.id as string,
    userId: row.user_id as string,
    name: row.name as string,
    kind,
    maxRating: maxRatingFor(kind),
  };
}

export function createProfile(db: DatabaseSync, userId: string, name: string, kind: ProfileKind): Profile {
  const id = randomUUID();
  db.prepare('INSERT INTO profiles (id, user_id, name, kind, created_at) VALUES (?, ?, ?, ?, ?)').run(
    id,
    userId,
    name,
    kind,
    new Date().toISOString(),
  );
  return { id, userId, name, kind, maxRating: maxRatingFor(kind) };
}

export function listProfiles(db: DatabaseSync, userId: string): Profile[] {
  const rows = db.prepare('SELECT * FROM profiles WHERE user_id = ? ORDER BY created_at, rowid').all(userId);
  return (rows as Record<string, unknown>[]).map(toProfile);
}

export function createUser(db: DatabaseSync, email: string, password: string, name: string): User {
  const id = randomUUID();
  const normalized = normalizeEmail(email);
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(normalized);
  if (existing) throw new HttpError(409, 'email_taken', 'An account with this email already exists');
  db.prepare('INSERT INTO users (id, email, name, password_hash, created_at) VALUES (?, ?, ?, ?, ?)').run(
    id,
    normalized,
    name,
    hashPassword(password),
    new Date().toISOString(),
  );
  createProfile(db, id, name, 'adult');
  return { id, email: normalized, name };
}

export function issueToken(db: DatabaseSync, userId: string): string {
  const token = randomBytes(24).toString('hex');
  db.prepare('INSERT INTO tokens (token, user_id, created_at) VALUES (?, ?, ?)').run(
    token,
    userId,
    new Date().toISOString(),
  );
  return token;
}

export function authenticate(db: DatabaseSync, email: string, password: string): User {
  const row = db.prepare('SELECT * FROM users WHERE email = ?').get(normalizeEmail(email)) as
    | Record<string, string>
    | undefined;
  if (!row || !verifyPassword(password, row.password_hash)) {
    throw new HttpError(401, 'invalid_credentials', 'Email or password is incorrect');
  }
  return { id: row.id, email: row.email, name: row.name };
}

export function requireUser(db: DatabaseSync, ctx: Context): User {
  const token = bearerToken(ctx.req);
  if (!token) throw new HttpError(401, 'unauthorized', 'Missing bearer token');
  const row = db
    .prepare('SELECT u.id, u.email, u.name FROM tokens t JOIN users u ON u.id = t.user_id WHERE t.token = ?')
    .get(token) as User | undefined;
  if (!row) throw new HttpError(401, 'unauthorized', 'Invalid or expired token');
  return { id: row.id, email: row.email, name: row.name };
}
