// Tests for AuthService — the module that guards login and, via validateSession,
// every privileged endpoint (e.g. the admin-only /api/auto-backup download).
// Mirrors the sandbox-DB pattern used by remoteSupportService.test.ts: a fresh
// sql.js database with a hand-written minimal schema, seeded with one user.
import { describe, it, expect, beforeAll, beforeEach, afterEach, vi } from 'vitest';
import * as OTPAuth from 'otpauth';
import initSqlJs, { type Database } from 'sql.js';
import { AuthService } from './authService';
import { hashPassword } from '../security/password';
import { CommandError } from '../middleware/errors';

let SQL: Awaited<ReturnType<typeof initSqlJs>>;
let adminHash: string;

beforeAll(async () => {
  SQL = await initSqlJs();
  adminHash = await hashPassword('S3cret!pw');
});

function makeDb(passwordHash: string): Database {
  const db = new SQL.Database();
  db.run(`
    CREATE TABLE roles (id INTEGER PRIMARY KEY, name TEXT NOT NULL, description TEXT);
    CREATE TABLE users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      email TEXT,
      password_hash TEXT,
      full_name TEXT,
      role_id INTEGER NOT NULL,
      active INTEGER NOT NULL DEFAULT 1,
      last_login TEXT,
      custom_pages TEXT,
      must_change_password INTEGER DEFAULT 0,
      job_title TEXT,
      avatar_path TEXT,
      failed_login_attempts INTEGER DEFAULT 0,
      locked_until TEXT,
      totp_secret TEXT,
      totp_enabled INTEGER NOT NULL DEFAULT 0,
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );
    CREATE TABLE sessions (
      id TEXT PRIMARY KEY,
      user_id INTEGER NOT NULL,
      token_hash TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      ip_address TEXT
    );
    CREATE TABLE audit_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      user_id INTEGER, action TEXT, entity_type TEXT, entity_id INTEGER,
      details TEXT, ip_address TEXT, created_at TEXT DEFAULT (datetime('now'))
    );
    INSERT INTO roles (id, name, description) VALUES (1, 'admin', 'Administrator');
  `);
  db.run(
    `INSERT INTO users (id, username, email, password_hash, full_name, role_id, active)
     VALUES (1, 'admin', 'a@x.io', ?, 'Admin', 1, 1)`,
    [passwordHash],
  );
  return db;
}

describe('AuthService.login', () => {
  let db: Database;
  beforeEach(() => { db = makeDb(adminHash); });

  it('issues a session token for valid credentials', async () => {
    const res: any = await AuthService.login(db, 'admin', 'S3cret!pw');
    expect(res.token).toMatch(/^[^:]+:[^:]+$/); // "sessionId:secret"
    expect(res.user.username).toBe('admin');
    expect(res.user.role_name).toBe('admin');
    expect(res.user.password_hash).toBeUndefined(); // never leak the hash
    // A session row was persisted.
    const stmt = db.prepare('SELECT COUNT(*) FROM sessions');
    stmt.step();
    expect(stmt.get()[0]).toBe(1);
    stmt.free();
  });

  it('rejects a wrong password', async () => {
    await expect(AuthService.login(db, 'admin', 'wrong')).rejects.toBeInstanceOf(CommandError);
  });

  it('rejects an unknown user', async () => {
    await expect(AuthService.login(db, 'ghost', 'whatever')).rejects.toBeInstanceOf(CommandError);
  });

  it('rejects missing credentials', async () => {
    await expect(AuthService.login(db, '', '')).rejects.toBeInstanceOf(CommandError);
  });

  it('does not authenticate an inactive user', async () => {
    db.run('UPDATE users SET active = 0 WHERE id = 1');
    await expect(AuthService.login(db, 'admin', 'S3cret!pw')).rejects.toBeInstanceOf(CommandError);
  });
});

describe('AuthService.validateSession', () => {
  let db: Database;
  let token: string;
  beforeEach(async () => {
    db = makeDb(adminHash);
    token = (await AuthService.login(db, 'admin', 'S3cret!pw') as any).token;
  });

  it('returns the user for a valid token', () => {
    const user = AuthService.validateSession(db, token);
    expect(user.username).toBe('admin');
    expect(user.role_name).toBe('admin');
    expect((user as any).password_hash).toBeUndefined();
  });

  it('rejects a malformed token (no colon)', () => {
    expect(() => AuthService.validateSession(db, 'garbage')).toThrow(CommandError);
  });

  it('rejects a token with a tampered secret', () => {
    const [sessionId] = token.split(':');
    expect(() => AuthService.validateSession(db, `${sessionId}:tampered`)).toThrow(CommandError);
  });

  it('rejects an expired session', () => {
    db.run("UPDATE sessions SET expires_at = datetime('now', '-1 hour')");
    expect(() => AuthService.validateSession(db, token)).toThrow(CommandError);
  });

  it('rejects after logout (session deleted)', () => {
    AuthService.logout(db, token);
    expect(() => AuthService.validateSession(db, token)).toThrow(CommandError);
  });

  it('rejects once the user is deactivated', () => {
    db.run('UPDATE users SET active = 0 WHERE id = 1');
    expect(() => AuthService.validateSession(db, token)).toThrow(CommandError);
  });
});

// ── Regression: lockout and 2FA were dead code ───────────────────────────────
// The login SELECT did not read failed_login_attempts / locked_until /
// totp_enabled / totp_secret, so the account never locked and a 2FA-enabled
// account got a session with the password alone.
describe('AuthService.login — lockout', () => {
  let db: Database;
  beforeEach(() => { db = makeDb(adminHash); });

  it('locks the account after 5 wrong passwords, even for the right password', async () => {
    for (let i = 0; i < 5; i++) {
      await expect(AuthService.login(db, 'admin', `wrong-${i}`)).rejects.toBeInstanceOf(CommandError);
    }
    const row = db.exec('SELECT failed_login_attempts, locked_until FROM users WHERE id = 1')[0].values[0];
    expect(row[0]).toBe(5);
    expect(row[1]).toBeTruthy();
    await expect(AuthService.login(db, 'admin', 'S3cret!pw')).rejects.toThrow(/blocat/);
  });

  it('clears the counter on a successful login', async () => {
    for (let i = 0; i < 3; i++) {
      await expect(AuthService.login(db, 'admin', 'nope')).rejects.toBeInstanceOf(CommandError);
    }
    await AuthService.login(db, 'admin', 'S3cret!pw');
    const row = db.exec('SELECT failed_login_attempts, locked_until FROM users WHERE id = 1')[0].values[0];
    expect(row[0]).toBe(0);
    expect(row[1]).toBeNull();
  });

  it('lets the user back in once the lock has expired', async () => {
    db.run("UPDATE users SET failed_login_attempts = 5, locked_until = '2000-01-01T00:00:00.000Z' WHERE id = 1");
    const res: any = await AuthService.login(db, 'admin', 'S3cret!pw');
    expect(res.token).toBeTruthy();
  });
});

describe('AuthService — 2FA at login', () => {
  const SECRET = 'JBSWY3DPEHPK3PXP';
  const T0 = 1_800_000_000_000; // fixed clock so codes are deterministic
  const codeAt = (ms: number) => new OTPAuth.TOTP({
    algorithm: 'SHA1', digits: 6, period: 30, secret: OTPAuth.Secret.fromBase32(SECRET),
  }).generate({ timestamp: ms });

  let db: Database;
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(T0);
    db = makeDb(adminHash);
    db.run('UPDATE users SET totp_secret = ?, totp_enabled = 1 WHERE id = 1', [SECRET]);
  });
  afterEach(() => { vi.useRealTimers(); });

  it('does NOT issue a session for the password alone', async () => {
    const res: any = await AuthService.login(db, 'admin', 'S3cret!pw', '1.2.3.4');
    expect(res.token).toBeUndefined();
    expect(res.requires_2fa).toBe(true);
    expect(res.challenge).toMatch(/^[0-9a-f]{64}$/);
    expect(db.exec('SELECT COUNT(*) FROM sessions')[0].values[0][0]).toBe(0);
  });

  it('issues the session after a valid code and never leaks the secret', async () => {
    const ch: any = await AuthService.login(db, 'admin', 'S3cret!pw', '1.2.3.4');
    const res: any = await AuthService.loginVerify2FA(db, ch.challenge, codeAt(T0), '1.2.3.4');
    expect(res.token).toMatch(/^[^:]+:[^:]+$/);
    expect(res.user.totp_secret).toBeUndefined();
    expect(res.user.password_hash).toBeUndefined();
    expect(res.user.totp_enabled).toBe(true);
    const viaSession: any = AuthService.validateSession(db, res.token);
    expect(viaSession.totp_secret).toBeUndefined();
    expect(viaSession.locked_until).toBeUndefined();
  });

  it('refuses a code that was already used (replay)', async () => {
    vi.setSystemTime(T0 + 10 * 60_000);
    const now = T0 + 10 * 60_000;
    const first: any = await AuthService.login(db, 'admin', 'S3cret!pw', '1.2.3.4');
    await AuthService.loginVerify2FA(db, first.challenge, codeAt(now), '1.2.3.4');
    const second: any = await AuthService.login(db, 'admin', 'S3cret!pw', '1.2.3.4');
    await expect(AuthService.loginVerify2FA(db, second.challenge, codeAt(now), '1.2.3.4'))
      .rejects.toThrow(/2FA invalid/);
  });

  it('counts wrong codes toward the lockout', async () => {
    vi.setSystemTime(T0 + 20 * 60_000);
    for (let i = 0; i < 5; i++) {
      const ch: any = await AuthService.login(db, 'admin', 'S3cret!pw', '1.2.3.4');
      await expect(AuthService.loginVerify2FA(db, ch.challenge, '000000', '1.2.3.4'))
        .rejects.toBeInstanceOf(CommandError);
    }
    await expect(AuthService.login(db, 'admin', 'S3cret!pw', '1.2.3.4')).rejects.toThrow(/blocat/);
  });

  it('rejects a challenge presented from a different IP', async () => {
    vi.setSystemTime(T0 + 30 * 60_000);
    const ch: any = await AuthService.login(db, 'admin', 'S3cret!pw', '1.2.3.4');
    await expect(AuthService.loginVerify2FA(db, ch.challenge, codeAt(T0 + 30 * 60_000), '9.9.9.9'))
      .rejects.toThrow(/Challenge/);
  });
});
