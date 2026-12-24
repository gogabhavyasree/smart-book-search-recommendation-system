import { useEffect, useRef, useState } from 'react';
import { api, getAuthToken } from '../services/api';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://127.0.0.1:8001/api';
function createConnectionSessionId() {
  return `tab-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function buildWebSocketUrl(token, sessionId) {
  const wsBase = API_BASE_URL.replace(/^http/i, 'ws').replace(/\/+$/, '');
  return `${wsBase}/ws/live-users?token=${encodeURIComponent(token)}&session_id=${encodeURIComponent(sessionId)}`;
}

const EMPTY_PRESENCE = {
  totalOnline: 0,
  studentsOnline: 0,
  facultyOnline: 0,
  activeUsers: [],
};

export function useLiveUsers(isAuthenticated) {
  const [presence, setPresence] = useState(EMPTY_PRESENCE);
  const [connectionState, setConnectionState] = useState('disconnected'); // connected | connecting | reconnecting | error | disconnected
  const wsRef = useRef(null);
  const reconnectTimerRef = useRef(null);
  const heartbeatTimerRef = useRef(null);
  const retryAttemptRef = useRef(0);

  useEffect(() => {
    const token = isAuthenticated ? getAuthToken() : '';
    if (!isAuthenticated || !token) {
      return undefined;
    }

    let unmounted = false;

    const clearTimers = () => {
      if (heartbeatTimerRef.current) {
        clearInterval(heartbeatTimerRef.current);
        heartbeatTimerRef.current = null;
      }
      if (reconnectTimerRef.current) {
        clearTimeout(reconnectTimerRef.current);
        reconnectTimerRef.current = null;
      }
    };

    // Hydrate initial state via REST while WS establishes
    api
      .getLiveUsers()
      .then((data) => {
        if (!unmounted && data && typeof data.totalOnline === 'number') {
          setPresence({
            totalOnline: data.totalOnline,
            studentsOnline: data.studentsOnline || 0,
            facultyOnline: data.facultyOnline || 0,
            activeUsers: Array.isArray(data.activeUsers) ? data.activeUsers : [],
          });
        }
      })
      .catch(() => {
        // WebSocket connection will handle updates
      });

    const connect = () => {
      if (unmounted) return;
      const latestToken = getAuthToken();
      if (!latestToken) return;

      setConnectionState(retryAttemptRef.current > 0 ? 'reconnecting' : 'connecting');

      const connSessionId = createConnectionSessionId();
      const ws = new WebSocket(buildWebSocketUrl(latestToken, connSessionId));
      wsRef.current = ws;

      ws.onopen = () => {
        if (unmounted) {
          ws.close();
          return;
        }
        retryAttemptRef.current = 0;
        setConnectionState('connected');

        heartbeatTimerRef.current = setInterval(() => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ type: 'ping' }));
          }
        }, 15000);
      };

      ws.onmessage = (event) => {
        if (unmounted) return;
        try {
          const payload = JSON.parse(event.data);
          if (payload?.type === 'presence_update') {
            setPresence({
              totalOnline: payload.totalOnline ?? 0,
              studentsOnline: payload.studentsOnline ?? 0,
              facultyOnline: payload.facultyOnline ?? 0,
              activeUsers: Array.isArray(payload.activeUsers) ? payload.activeUsers : [],
            });
          }
        } catch {
          // ignore malformed messages
        }
      };

      ws.onerror = () => {
        if (!unmounted) {
          setConnectionState('error');
        }
      };

      ws.onclose = (event) => {
        clearTimers();
        if (unmounted) return;
        // Do not auto-reconnect on intentional logout (1000) or auth rejection (1008)
        if (event.code === 1000 || event.code === 1008 || !getAuthToken()) {
          setConnectionState('disconnected');
          return;
        }
        setConnectionState('reconnecting');
        const delayMs = Math.min(15000, 1000 * Math.pow(2, retryAttemptRef.current));
        retryAttemptRef.current += 1;
        reconnectTimerRef.current = setTimeout(connect, delayMs);
      };
    };

    connect();

    return () => {
      unmounted = true;
      clearTimers();
      if (wsRef.current) {
        try {
          wsRef.current.close(1000, 'Client cleanup');
        } catch {
          // ignore
        }
        wsRef.current = null;
      }
    };
  }, [isAuthenticated]);

  if (!isAuthenticated) {
    return {
      ...EMPTY_PRESENCE,
      connectionState: 'disconnected',
    };
  }

  return {
    ...presence,
    connectionState,
  };
}
