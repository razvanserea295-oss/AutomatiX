











import { useEffect } from 'react';
import { isServerMode, getServerUrl } from '@/config/server';
import { getPromixToken } from '@/lib/session';
import { useHandoffStore } from '@/store/handoffStore';
import { useProjectStore } from '@/store/projectStore';
import { useDashboardStore } from '@/store/dashboardStore';
import { useAlertStore } from '@/store/alertStore';

interface AppEvent {
  topic:
    | 'handoff.created' | 'handoff.updated'
    | 'project.created' | 'project.updated'
    | 'piece.updated'
    | 'alert.created'   | 'alert.acknowledged'
    | 'briefing.updated';
  payload?: Record<string, unknown>;
  ts: number;
}

export function useLiveEvents(): void {
  useEffect(() => {
    if (!isServerMode()) return;
    const token = getPromixToken();
    if (!token) return;

    const base = getServerUrl().replace(/\/+$/, '');
    let es: EventSource | null = null;
    let cancelled = false;
    let retry: number | undefined;

    
    
    
    const pending: Partial<Record<AppEvent['topic'], number>> = {};
    const schedule = (topic: AppEvent['topic'], fn: () => void) => {
      if (pending[topic]) window.clearTimeout(pending[topic]!);
      pending[topic] = window.setTimeout(() => { fn(); delete pending[topic]; }, 250);
    };

    const onMessage = (e: MessageEvent) => {
      let evt: AppEvent;
      try { evt = JSON.parse(e.data) as AppEvent; }
      catch { return; }

      switch (evt.topic) {
        case 'handoff.created':
        case 'handoff.updated':
          schedule(evt.topic, () => {
            void useHandoffStore.getState().fetchPending(true);
            void useDashboardStore.getState().invalidate();
          });
          break;
        case 'project.created':
        case 'project.updated':
          schedule(evt.topic, () => {
            void useProjectStore.getState().refreshAll();
            void useDashboardStore.getState().invalidate();
          });
          break;
        case 'piece.updated':
          
          // global refresh; PartsTreePage / KanbanPage will re-fetch when
          
          schedule('piece.updated', () => useDashboardStore.getState().invalidate());
          break;
        case 'alert.created':
        case 'alert.acknowledged':
          schedule(evt.topic, () => {
            void useAlertStore.getState().fetchAlerts();
            void useDashboardStore.getState().invalidate();
          });
          break;
        case 'briefing.updated':
          
          
          break;
      }
    };

    // EventSource can't send headers, so the stream used to put the session
    // token in the URL (where it lands in proxy logs and browser history).
    // Instead the session, sent in a header, is traded for a one-minute ticket
    // each time the stream is opened.
    const open = async () => {
      if (cancelled) return;
      try {
        const r = await fetch(`${base}/api/events/ticket`, {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (r.status === 401) return; // session gone — the app handles re-login
        if (!r.ok) throw new Error(`ticket ${r.status}`);
        const { ticket } = await r.json() as { ticket: string };
        if (cancelled) return;
        es = new EventSource(`${base}/api/events?ticket=${encodeURIComponent(ticket)}`);
        es.onmessage = onMessage;
        es.onerror = () => {
          // The ticket in the URL expires, so the browser's built-in reconnect
          // would retry with a dead one: close and reconnect with a fresh ticket.
          es?.close();
          es = null;
          if (!cancelled) retry = window.setTimeout(() => { void open(); }, 5_000);
        };
      } catch {
        if (!cancelled) retry = window.setTimeout(() => { void open(); }, 15_000);
      }
    };
    void open();

    return () => {
      cancelled = true;
      if (retry) window.clearTimeout(retry);
      Object.values(pending).forEach((id) => id && window.clearTimeout(id));
      es?.close();
    };
  }, []);
}
