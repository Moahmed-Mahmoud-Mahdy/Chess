import Peer, { type DataConnection } from 'peerjs';
import type { OnlinePacket } from '../types/game';

export type TransportCallbacks = {
  onWaiting: (roomId: string) => void;
  onConnected: () => void;
  onDisconnected: () => void;
  onError: (reason: string) => void;
  onPacket: (packet: OnlinePacket) => void;
};

interface BroadcastEnvelope {
  senderInstance: string;
  kind: 'JOIN_REQ' | 'JOIN_ACK' | 'PACKET' | 'LEAVE';
  packet?: OnlinePacket;
}

export function normalizeRoomId(raw: string): string {
  return raw
    .trim()
    .toUpperCase()
    .replace(/[^A-Z0-9_-]/g, '')
    .slice(0, 16);
}

export function generateRoomId(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 5; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

/**
 * Hybrid P2P Online Transport:
 * - Uses PeerJS WebRTC over the internet so two friends on different devices connect by Room ID.
 * - Simultaneously bridges same-browser tabs via BroadcastChannel so local 2-tab testing
 *   or LAN/offline fallback works instantaneously with zero latency!
 */
export class OnlineRoomTransport {
  private peer: Peer | null = null;
  private conn: DataConnection | null = null;
  private bc: BroadcastChannel | null = null;
  private activeMode: 'none' | 'peerjs' | 'broadcast' = 'none';
  private instanceId = `inst-${Math.random().toString(36).slice(2, 10)}`;
  private callbacks: TransportCallbacks;
  private closed = false;
  private joinTimer: number | null = null;

  constructor(callbacks: TransportCallbacks) {
    this.callbacks = callbacks;
  }

  private peerIdForRoom(roomId: string): string {
    return `bosschess-v1-${roomId.toLowerCase()}`;
  }

  createRoom(rawRoomId: string): string {
    this.disconnect();
    this.closed = false;
    const roomId = normalizeRoomId(rawRoomId) || generateRoomId();
    const peerId = this.peerIdForRoom(roomId);

    // 1. Open same-browser BroadcastChannel listener (instant local multi-tab support!)
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(peerId);
      this.bc = bc;
      bc.onmessage = (ev: MessageEvent<BroadcastEnvelope>) => {
        const msg = ev.data;
        if (!msg || msg.senderInstance === this.instanceId) return;
        if (msg.kind === 'JOIN_REQ' && this.activeMode === 'none') {
          this.activeMode = 'broadcast';
          bc.postMessage({ senderInstance: this.instanceId, kind: 'JOIN_ACK' } satisfies BroadcastEnvelope);
          this.callbacks.onConnected();
        } else if (msg.kind === 'PACKET' && this.activeMode === 'broadcast' && msg.packet) {
          this.callbacks.onPacket(msg.packet);
        } else if (msg.kind === 'LEAVE' && this.activeMode === 'broadcast') {
          this.activeMode = 'none';
          this.callbacks.onDisconnected();
        }
      };
    }

    // 2. Open PeerJS WebRTC Host Peer for real cross-device internet play!
    try {
      const peer = new Peer(peerId, {
        debug: 0,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
          ],
        },
      });
      this.peer = peer;

      peer.on('open', () => {
        if (!this.closed && this.activeMode === 'none') {
          this.callbacks.onWaiting(roomId);
        }
      });

      peer.on('connection', (connection) => {
        if (this.closed || this.activeMode !== 'none') {
          connection.close();
          return;
        }
        this.conn = connection;
        this.activeMode = 'peerjs';
        this.bindPeerConnection(connection);
      });

      peer.on('error', (err) => {
        if (this.closed) return;
        // If PeerJS cloud signaling is unavailable or ID taken, still keep waiting cleanly via BroadcastChannel
        // unless ID is genuinely already taken on PeerJS!
        if (err.type === 'unavailable-id') {
          this.callbacks.onError('ROOM_ID_TAKEN');
        } else if (this.activeMode === 'none') {
          // Stay in waiting state so local same-browser testing or retry still works smoothly
          this.callbacks.onWaiting(roomId);
        }
      });
    } catch {
      this.callbacks.onWaiting(roomId);
    }

    // Immediately show waiting state while PeerJS registers
    this.callbacks.onWaiting(roomId);
    return roomId;
  }

  joinRoom(rawRoomId: string): void {
    this.disconnect();
    this.closed = false;
    const roomId = normalizeRoomId(rawRoomId);
    if (!roomId) {
      this.callbacks.onError('INVALID_ROOM_ID');
      return;
    }

    const targetPeerId = this.peerIdForRoom(roomId);

    // 1. Try instant same-browser BroadcastChannel handshake first
    if (typeof BroadcastChannel !== 'undefined') {
      const bc = new BroadcastChannel(targetPeerId);
      this.bc = bc;
      bc.onmessage = (ev: MessageEvent<BroadcastEnvelope>) => {
        const msg = ev.data;
        if (!msg || msg.senderInstance === this.instanceId) return;
        if (msg.kind === 'JOIN_ACK' && this.activeMode === 'none') {
          this.clearJoinTimer();
          this.activeMode = 'broadcast';
          this.callbacks.onConnected();
        } else if (msg.kind === 'PACKET' && this.activeMode === 'broadcast' && msg.packet) {
          this.callbacks.onPacket(msg.packet);
        } else if (msg.kind === 'LEAVE' && this.activeMode === 'broadcast') {
          this.activeMode = 'none';
          this.callbacks.onDisconnected();
        }
      };
      bc.postMessage({ senderInstance: this.instanceId, kind: 'JOIN_REQ' } satisfies BroadcastEnvelope);
    }

    // 2. Simultaneously initiate PeerJS WebRTC connection for cross-device online friends
    try {
      const peer = new Peer({
        debug: 0,
        config: {
          iceServers: [
            { urls: 'stun:stun.l.google.com:19302' },
            { urls: 'stun:stun1.l.google.com:19302' },
          ],
        },
      });
      this.peer = peer;

      peer.on('open', () => {
        if (this.closed || this.activeMode !== 'none') return;
        const connection = peer.connect(targetPeerId, { reliable: true });
        this.conn = connection;
        this.bindPeerConnection(connection, true);
      });

      peer.on('error', (err) => {
        if (this.closed || this.activeMode !== 'none') return;
        if (err.type === 'peer-unavailable') {
          this.clearJoinTimer();
          this.callbacks.onError('ROOM_NOT_FOUND');
        }
      });
    } catch {
      // BroadcastChannel path still active
    }

    // Timeout after 12s if neither PeerJS nor BroadcastChannel connected
    this.joinTimer = window.setTimeout(() => {
      if (!this.closed && this.activeMode === 'none') {
        this.callbacks.onError('ROOM_NOT_FOUND');
      }
    }, 12000);
  }

  private bindPeerConnection(connection: DataConnection, isInitiator = false): void {
    connection.on('open', () => {
      if (this.closed) return;
      if (this.activeMode !== 'none' && this.activeMode !== 'peerjs') {
        connection.close();
        return;
      }
      this.clearJoinTimer();
      this.activeMode = 'peerjs';
      this.callbacks.onConnected();
    });

    connection.on('data', (raw) => {
      if (this.closed || this.activeMode !== 'peerjs') return;
      this.callbacks.onPacket(raw as OnlinePacket);
    });

    connection.on('close', () => {
      if (this.closed) return;
      if (this.activeMode === 'peerjs') {
        this.activeMode = 'none';
        this.callbacks.onDisconnected();
      }
    });

    connection.on('error', () => {
      if (this.closed || this.activeMode !== 'none') return;
      if (isInitiator) {
        this.clearJoinTimer();
        this.callbacks.onError('ROOM_NOT_FOUND');
      }
    });
  }

  send(packet: OnlinePacket): void {
    if (this.closed) return;
    if (this.activeMode === 'peerjs' && this.conn?.open) {
      this.conn.send(packet);
    } else if (this.activeMode === 'broadcast' && this.bc) {
      this.bc.postMessage({
        senderInstance: this.instanceId,
        kind: 'PACKET',
        packet,
      } satisfies BroadcastEnvelope);
    }
  }

  private clearJoinTimer(): void {
    if (this.joinTimer !== null) {
      window.clearTimeout(this.joinTimer);
      this.joinTimer = null;
    }
  }

  disconnect(): void {
    this.closed = true;
    this.clearJoinTimer();
    if (this.activeMode === 'broadcast' && this.bc) {
      try {
        this.bc.postMessage({ senderInstance: this.instanceId, kind: 'LEAVE' } satisfies BroadcastEnvelope);
      } catch {
        // ignore
      }
    }
    try {
      this.conn?.close();
    } catch {
      // ignore
    }
    try {
      this.peer?.destroy();
    } catch {
      // ignore
    }
    try {
      this.bc?.close();
    } catch {
      // ignore
    }
    this.conn = null;
    this.peer = null;
    this.bc = null;
    this.activeMode = 'none';
  }
}
