import type { Server as HttpServer } from 'http';
import type { IncomingMessage } from 'http';
import type { Socket } from 'net';
import { WebSocket, WebSocketServer, type RawData } from 'ws';
import { verifyTicket } from './internalHop';

const HBBS_WS = process.env.PROMIX_RUSTDESK_HBBS_WS || 'ws://127.0.0.1:21118';
const HBBR_WS = process.env.PROMIX_RUSTDESK_HBBR_WS || 'ws://127.0.0.1:21119';

export const RUSTDESK_WS_TICKET_PURPOSE = 'rustdesk-ws';
/** How long a viewer ticket can be used to OPEN the two sockets (id, then relay). */
export const RUSTDESK_WS_TICKET_TTL_MS = 5 * 60_000;

// Frames above this are dropped by `ws` (a remote-desktop frame is far smaller).
const MAX_FRAME_BYTES = 16 * 1024 * 1024;
// Bytes a client may queue while the upstream socket is still connecting.
const MAX_PENDING_BYTES = 1024 * 1024;

/**
 * /wsk/<ticket>/ws/(id|relay), optionally under /t/<slug>/.
 *
 * The RustDesk web client builds its URLs as `wss://${host}/ws/id` and
 * `wss://${host}/ws/relay` and cannot send custom headers, so the viewer page
 * passes `<hostname>/wsk/<ticket>` as the host and the ticket rides in the path.
 * The old un-ticketed /ws/id and /ws/relay no longer match: they were an open,
 * unauthenticated relay into the RustDesk server for anyone on the internet.
 */
function matchWsPath(url: string): { relay: boolean; path: string; ticket: string } | null {
  const m = url.match(/^(?:\/t\/[^/]+)?\/wsk\/([A-Za-z0-9._-]{16,512})\/ws\/(id|relay)(\?.*)?$/);
  if (!m) return null;
  return { relay: m[2] === 'relay', path: `/ws/${m[2]}${m[3] || ''}`, ticket: m[1] };
}

function pipeRelay(client: WebSocket, upstreamUrl: string, req: IncomingMessage): void {
  const upstream = new WebSocket(upstreamUrl, {
    headers: {
      Connection: 'Upgrade',
      Upgrade: 'websocket',
      Host: new URL(upstreamUrl).host,
      'Sec-WebSocket-Version': req.headers['sec-websocket-version'] as string || '13',
      'Sec-WebSocket-Key': req.headers['sec-websocket-key'] as string || '',
    },
  });

  const pending: { data: RawData; isBinary: boolean }[] = [];
  let pendingBytes = 0;

  client.on('message', (data, isBinary) => {
    if (upstream.readyState === WebSocket.OPEN) {
      upstream.send(data, { binary: isBinary });
    } else {
      pendingBytes += Array.isArray(data)
        ? data.reduce((n, b) => n + b.length, 0)
        : (data as Buffer | ArrayBuffer).byteLength;
      if (pendingBytes > MAX_PENDING_BYTES) { closeBoth('client flooded before upstream opened'); return; }
      pending.push({ data, isBinary });
    }
  });

  upstream.on('open', () => {
    for (const msg of pending) {
      upstream.send(msg.data, { binary: msg.isBinary });
    }
    pending.length = 0;

    upstream.on('message', (data, isBinary) => {
      if (client.readyState === WebSocket.OPEN) client.send(data, { binary: isBinary });
    });
  });

  const closeBoth = (reason?: string) => {
    if (reason) console.warn('[rustdesk-ws]', reason);
    try { client.close(); } catch { /* ignore */ }
    try { upstream.close(); } catch { /* ignore */ }
  };
  client.on('close', () => closeBoth());
  client.on('error', (e) => closeBoth(`client error: ${e.message}`));
  upstream.on('close', () => closeBoth());
  upstream.on('error', (e) => closeBoth(`upstream error: ${e.message}`));
}

/**
 * Proxies RustDesk web viewer WebSockets through the Automatix HTTPS origin so
 * browsers on app.automatix.online can use wss://<app-host>/ws/id and /ws/relay
 * without mixed-content or extra DNS.
 */
export function attachRustDeskWsProxy(
  server: HttpServer,
  opts: { isAllowedOrigin: (origin: string, hostHeader: string) => boolean },
): void {
  const wss = new WebSocketServer({ noServer: true, maxPayload: MAX_FRAME_BYTES });
  const refuse = (socket: Socket, status: string) => {
    try { socket.write(`HTTP/1.1 ${status}\r\nConnection: close\r\nContent-Length: 0\r\n\r\n`); } catch { /* ignore */ }
    socket.destroy();
  };
  server.on('upgrade', (req: IncomingMessage, socket: Socket, head: Buffer) => {
    const matched = matchWsPath(req.url || '');
    // Nothing else on this server speaks WebSocket: close instead of leaving the
    // socket open forever.
    if (!matched) { refuse(socket, '404 Not Found'); return; }

    // Cross-site WebSocket hijacking: browsers do not apply CORS to WebSockets,
    // so the Origin header is the only thing telling us which page opened this.
    // (A non-browser client can omit or forge it — the ticket covers that.)
    const origin = String(req.headers.origin || '');
    if (origin && !opts.isAllowedOrigin(origin, String(req.headers.host || ''))) {
      refuse(socket, '403 Forbidden'); return;
    }
    // Only a logged-in user can obtain a ticket (get_remote_ws_ticket).
    if (!verifyTicket(RUSTDESK_WS_TICKET_PURPOSE, matched.ticket)) {
      refuse(socket, '401 Unauthorized'); return;
    }

    const targetBase = matched.relay ? HBBR_WS : HBBS_WS;
    const upstreamUrl = `${targetBase.replace(/\/+$/, '')}${matched.path}`;
    wss.handleUpgrade(req, socket, head, (ws) => {
      pipeRelay(ws, upstreamUrl, req);
    });
  });
}

export function rustdeskViewerHost(): string | null {
  const explicit = (process.env.PROMIX_RUSTDESK_VIEWER_HOST || '').trim();
  if (explicit) return explicit.replace(/^https?:\/\//, '').replace(/\/+$/, '');

  const appHost = (process.env.PROMIX_APP_HOST || '').trim();
  if (appHost) return appHost.replace(/^https?:\/\//, '').replace(/\/+$/, '');

  const publicUrl = (process.env.PROMIX_PUBLIC_URL || '').trim();
  if (publicUrl) {
    try {
      return new URL(publicUrl).hostname;
    } catch { /* fall through */ }
  }
  return null;
}
