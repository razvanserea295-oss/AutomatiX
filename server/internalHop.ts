// Trusted server-to-server hops and short-lived signed tickets.
//
// Two places make a request on a client's behalf over 127.0.0.1:
//   • the login broker (/api/auth/login) tries the credentials on every firm's
//     backend, and
//   • the /t/<slug>/ reverse proxy forwards a request to that firm's backend.
// The receiving backend then sees the peer as 127.0.0.1. Before this module the
// code handled that by exempting loopback from the login rate limit — which also
// exempted anyone who could make the server *believe* they were loopback
// (X-Forwarded-For: 127.0.0.1). Now the forwarding side proves itself with a
// shared secret and states the real client IP, and nothing is trusted by address.
//
// The same secret signs short-lived tickets for the URLs that cannot carry an
// Authorization header (EventSource, the RustDesk web client's WebSockets), so
// the long-lived session token no longer has to ride in a query string.
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import type { IncomingHttpHeaders } from 'http';

export const HOP_SECRET_HEADER = 'x-promix-hop-secret';
export const HOP_KIND_HEADER = 'x-promix-hop';
export const HOP_CLIENT_IP_HEADER = 'x-promix-client-ip';

export type HopKind = 'broker' | 'proxy';

let cached: string | null = null;

/**
 * The secret shared by every Automatix process of one installation.
 *   1. PROMIX_INTERNAL_SECRET, when set (pin it yourself on multi-host setups);
 *   2. tenants/.internal-secret, created on first use (0600) — the host server
 *      and each firm's process run from the same folder, so they all read it;
 *   3. a per-boot random value (single process: both ends are this module).
 */
export function internalSecret(): string {
  if (cached) return cached;
  const fromEnv = (process.env.PROMIX_INTERNAL_SECRET || '').trim();
  if (fromEnv.length >= 32) { cached = fromEnv; return cached; }

  const dir = path.join(process.cwd(), 'tenants');
  const file = path.join(dir, '.internal-secret');
  try {
    if (fs.existsSync(dir)) {
      try {
        // 'wx' = create only if missing, so two processes booting together can't
        // each write a different value: the loser falls through and reads.
        fs.writeFileSync(file, crypto.randomBytes(32).toString('hex'), { flag: 'wx', mode: 0o600 });
      } catch { /* already there */ }
      const v = fs.readFileSync(file, 'utf8').trim();
      if (v.length >= 32) { cached = v; return cached; }
    }
  } catch { /* unreadable → per-boot value below */ }

  cached = crypto.randomBytes(32).toString('hex');
  return cached;
}

function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  return ab.length === bb.length && crypto.timingSafeEqual(ab, bb);
}

function one(v: string | string[] | undefined): string {
  return (Array.isArray(v) ? v[0] : v) || '';
}

/** Headers the forwarding side attaches. */
export function hopHeaders(kind: HopKind, clientIp: string): Record<string, string> {
  return {
    [HOP_SECRET_HEADER]: internalSecret(),
    [HOP_KIND_HEADER]: kind,
    [HOP_CLIENT_IP_HEADER]: clientIp || '',
  };
}

/** The hop a request arrived through, or null for an ordinary client request. */
export function trustedHop(headers: IncomingHttpHeaders): { kind: HopKind; clientIp: string } | null {
  const secret = one(headers[HOP_SECRET_HEADER]);
  if (!secret || !safeEqual(secret, internalSecret())) return null;
  const kind = one(headers[HOP_KIND_HEADER]);
  if (kind !== 'broker' && kind !== 'proxy') return null;
  return { kind, clientIp: one(headers[HOP_CLIENT_IP_HEADER]).slice(0, 64) };
}

// Hop-by-hop headers (RFC 9110 §7.6.1) must not be copied onto the upstream
// request: forwarding the client's Transfer-Encoding / Connection lets the two
// servers disagree about where a request ends (request smuggling).
const HOP_BY_HOP = new Set([
  'connection', 'keep-alive', 'proxy-authenticate', 'proxy-authorization', 'proxy-connection',
  'te', 'trailer', 'transfer-encoding', 'upgrade',
]);

/**
 * Copy of the client's headers that is safe to send upstream: hop-by-hop headers
 * (and anything the client listed in Connection) are dropped, and so are our own
 * internal-hop headers — a client must never be able to supply those.
 */
export function forwardableHeaders(headers: IncomingHttpHeaders): Record<string, string | string[]> {
  const listed = one(headers.connection).split(',').map(s => s.trim().toLowerCase()).filter(Boolean);
  const out: Record<string, string | string[]> = {};
  for (const [k, v] of Object.entries(headers)) {
    if (v === undefined) continue;
    const key = k.toLowerCase();
    if (HOP_BY_HOP.has(key) || listed.includes(key)) continue;
    if (key === HOP_SECRET_HEADER || key === HOP_KIND_HEADER || key === HOP_CLIENT_IP_HEADER) continue;
    out[key] = v;
  }
  return out;
}

// ── Signed tickets ───────────────────────────────────────────────────────────
// <payload>.<hmac>, payload = base64url(JSON{p: purpose, s: subject, e: expiry ms}).
// Stateless, so a ticket minted by one firm's process verifies on the host.

function b64url(buf: Buffer): string {
  return buf.toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function sign(payload: string): string {
  return b64url(crypto.createHmac('sha256', internalSecret()).update(payload).digest());
}

export function issueTicket(purpose: string, subject: string | number, ttlMs: number): string {
  const payload = b64url(Buffer.from(JSON.stringify({ p: purpose, s: String(subject), e: Date.now() + ttlMs })));
  return `${payload}.${sign(payload)}`;
}

/** Returns the ticket's subject when it is genuine, unexpired and for this purpose. */
export function verifyTicket(purpose: string, ticket: string): string | null {
  if (typeof ticket !== 'string' || ticket.length > 512) return null;
  const dot = ticket.indexOf('.');
  if (dot <= 0) return null;
  const payload = ticket.slice(0, dot);
  if (!safeEqual(ticket.slice(dot + 1), sign(payload))) return null;
  try {
    const data = JSON.parse(Buffer.from(payload.replace(/-/g, '+').replace(/_/g, '/'), 'base64').toString('utf8'));
    if (!data || data.p !== purpose || typeof data.e !== 'number' || data.e < Date.now()) return null;
    return typeof data.s === 'string' ? data.s : null;
  } catch { return null; }
}
