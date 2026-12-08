import { API_BASE_URL } from '../services/apiClient';

export type SocketConnectionStatus = 'connecting' | 'connected' | 'reconnecting';

export interface SocketMessage {
  type: string;
  payload?: unknown;
}

export class RealtimeSocketClient {
  private ws: WebSocket | null = null;
  private queue: string[] = [];
  private reconnectTimer: number | null = null;
  private disposed = false;
  private onMessage: (msg: SocketMessage) => void;
  private onStatus: (status: SocketConnectionStatus) => void;

  constructor(
    onMessage: (msg: SocketMessage) => void,
    onStatus: (status: SocketConnectionStatus) => void
  ) {
    this.onMessage = onMessage;
    this.onStatus = onStatus;
  }

  connect() {
    if (this.disposed || typeof window === 'undefined') return;
    const url = new URL('/ws', API_BASE_URL || window.location.origin);
    url.protocol = url.protocol === 'https:' ? 'wss:' : 'ws:';

    try {
      this.onStatus(this.ws ? 'reconnecting' : 'connecting');
      const socket = new WebSocket(url.toString());
      this.ws = socket;

      socket.onopen = () => {
        if (this.disposed) {
          socket.close();
          return;
        }
        this.onStatus('connected');
        while (this.queue.length > 0 && socket.readyState === WebSocket.OPEN) {
          const item = this.queue.shift();
          if (item) socket.send(item);
        }
      };

      socket.onmessage = (event) => {
        try {
          const parsed = JSON.parse(String(event.data)) as SocketMessage;
          this.onMessage(parsed);
        } catch {
          // Ignore malformed server payload
        }
      };

      socket.onclose = () => {
        if (this.disposed) return;
        this.onStatus('reconnecting');
        if (this.reconnectTimer !== null) {
          window.clearTimeout(this.reconnectTimer);
        }
        this.reconnectTimer = window.setTimeout(() => this.connect(), 1600);
      };

      socket.onerror = () => {
        // Error triggers onclose reconnect cleanly
      };
    } catch {
      this.onStatus('reconnecting');
    }
  }

  send(type: string, payload?: unknown) {
    const serialized = JSON.stringify({ type, payload });
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(serialized);
    } else {
      this.queue.push(serialized);
    }
  }

  disconnect() {
    this.disposed = true;
    if (this.reconnectTimer !== null) {
      window.clearTimeout(this.reconnectTimer);
    }
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

export function playSubtleAdminChime() {
  if (typeof window === 'undefined') return;
  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    osc.frequency.exponentialRampToValueAtTime(1174.66, ctx.currentTime + 0.12);
    gain.gain.setValueAtTime(0.06, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.26);
  } catch {
    // Ignore autoplay restriction errors
  }
}

export async function requestNativeNotificationPermission(): Promise<
  NotificationPermission | 'unsupported'
> {
  if (typeof window === 'undefined' || !('Notification' in window)) {
    return 'unsupported';
  }
  try {
    return await Notification.requestPermission();
  } catch {
    return 'denied';
  }
}

export function dispatchNativeNotification(
  title: string,
  body: string,
  icon?: string
) {
  if (
    typeof window === 'undefined' ||
    !('Notification' in window) ||
    Notification.permission !== 'granted'
  ) {
    return;
  }
  try {
    new Notification(title, { body, icon });
  } catch {
    // Ignore restricted notification contexts (e.g. headless)
  }
}
