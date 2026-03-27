'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

type LogEntry = {
  id: number;
  label: string;
  detail: string;
};

type ConnectedPayload = {
  connectionId: number;
  startedAt: string;
  note: string;
};

type TickPayload = {
  connectionId: number;
  tick: number;
  sentAt: string;
};

const shellStyle = {
  minHeight: '100vh',
  display: 'grid',
  placeItems: 'center',
  padding: '32px 16px',
} as const;

const cardStyle = {
  width: '100%',
  maxWidth: '760px',
  background: '#111a2b',
  border: '1px solid #233252',
  borderRadius: '20px',
  padding: '24px',
  boxShadow: '0 24px 60px rgba(0, 0, 0, 0.25)',
} as const;

const buttonRowStyle = {
  display: 'flex',
  gap: '12px',
  flexWrap: 'wrap',
  marginBottom: '20px',
} as const;

const buttonStyle = {
  border: 0,
  borderRadius: '999px',
  padding: '10px 16px',
  cursor: 'pointer',
  fontSize: '0.95rem',
  fontWeight: 700,
} as const;

const panelStyle = {
  background: '#0b1220',
  border: '1px solid #233252',
  borderRadius: '16px',
  padding: '16px',
} as const;

export default function HomePage() {
  const sourceRef = useRef<EventSource | null>(null);
  const nextLogIdRef = useRef(1);
  const [status, setStatus] = useState<'idle' | 'connecting' | 'open' | 'closed'>('idle');
  const [connectionId, setConnectionId] = useState<number | null>(null);
  const [heartbeatCount, setHeartbeatCount] = useState(0);
  const [serverNote, setServerNote] = useState('');
  const [logEntries, setLogEntries] = useState<LogEntry[]>([]);

  const appendLog = useCallback((label: string, detail: string) => {
    const id = nextLogIdRef.current;
    nextLogIdRef.current += 1;

    setLogEntries((current) => [{ id, label, detail }, ...current].slice(0, 8));
  }, []);

  const disconnect = useCallback((reason: string) => {
    const source = sourceRef.current;

    if (!source) {
      return;
    }

    sourceRef.current = null;
    source.close();
    setStatus('closed');
    appendLog('client', `Disconnected (${reason}). Server should log cleanup(request-abort) once.`);
  }, [appendLog]);

  const connect = useCallback(() => {
    disconnect('reconnect');
    setStatus('connecting');
    setConnectionId(null);
    setHeartbeatCount(0);
    setServerNote('');
    appendLog('client', 'Opening EventSource to /api/events');

    const source = new EventSource('/api/events');
    sourceRef.current = source;

    source.onopen = () => {
      setStatus('open');
      appendLog('client', 'EventSource connection opened');
    };

    source.addEventListener('connected', (event) => {
      const payload = JSON.parse((event as MessageEvent<string>).data) as ConnectedPayload;

      setConnectionId(payload.connectionId);
      setServerNote(payload.note);
      appendLog('server', `connected #${payload.connectionId} at ${payload.startedAt}`);
    });

    source.addEventListener('tick', (event) => {
      const payload = JSON.parse((event as MessageEvent<string>).data) as TickPayload;

      setHeartbeatCount(payload.tick);
      appendLog('server', `tick ${payload.tick} for #${payload.connectionId} at ${payload.sentAt}`);
    });

    source.onerror = () => {
      if (sourceRef.current !== source) {
        return;
      }

      sourceRef.current = null;
      source.close();
      setStatus('closed');
      appendLog('client', 'Connection closed or errored. This is expected after a manual disconnect.');
    };
  }, [appendLog, disconnect]);

  useEffect(() => {
    return () => disconnect('page-unmount');
  }, [disconnect]);

  return (
    <main style={shellStyle}>
      <section style={cardStyle}>
        <p style={{ margin: '0 0 8px', color: '#8fb4ff', fontWeight: 700 }}>Local proof repo</p>
        <h1 style={{ margin: '0 0 12px', fontSize: 'clamp(2rem, 4vw, 3rem)' }}>
          Next.js SSE disconnect cleanup
        </h1>
        <p style={{ margin: '0 0 24px', lineHeight: 1.6, color: '#c7d6f5' }}>
          This page intentionally does almost nothing: it opens one SSE connection, shows live heartbeats,
          and lets you close the client so the route can exit through `request.signal` cleanup instead of
          noisy abort handling.
        </p>

        <div style={buttonRowStyle}>
          <button
            type="button"
            onClick={connect}
            style={{ ...buttonStyle, background: '#8fb4ff', color: '#0b1220' }}
          >
            Connect
          </button>
          <button
            type="button"
            onClick={() => disconnect('button-click')}
            style={{ ...buttonStyle, background: '#233252', color: '#e5eefb' }}
          >
            Disconnect
          </button>
        </div>

        <div
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
            gap: '12px',
            marginBottom: '20px',
          }}
        >
          <div style={panelStyle}>
            <strong>Status</strong>
            <div>{status}</div>
          </div>
          <div style={panelStyle}>
            <strong>Connection</strong>
            <div>{connectionId === null ? '—' : `#${connectionId}`}</div>
          </div>
          <div style={panelStyle}>
            <strong>Heartbeats</strong>
            <div>{heartbeatCount}</div>
          </div>
        </div>

        <div style={{ ...panelStyle, marginBottom: '20px' }}>
          <strong>What to look for</strong>
          <p style={{ margin: '10px 0 0', lineHeight: 1.6, color: '#c7d6f5' }}>
            {serverNote || 'Connect first, then disconnect and watch the server terminal for cleanup(request-abort).'}
          </p>
        </div>

        <div style={panelStyle}>
          <strong>Event log</strong>
          <ul style={{ margin: '12px 0 0', paddingLeft: '18px', lineHeight: 1.7 }}>
            {logEntries.length === 0 ? <li>No activity yet.</li> : null}
            {logEntries.map((entry) => (
              <li key={entry.id}>
                <strong>{entry.label}:</strong> {entry.detail}
              </li>
            ))}
          </ul>
        </div>
      </section>
    </main>
  );
}
