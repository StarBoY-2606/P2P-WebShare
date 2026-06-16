import { io, Socket } from 'socket.io-client';
import { useTransferStore } from '../store/useTransferStore';
import { CHUNK_SIZE, encryptChunk, decryptChunk, deriveKey, computeHash } from '../utils/cryptoChunker';

export interface ChunkMetadata {
  id: string;
  fileName: string;
  fileSize: number;
  fileType: string;
  totalChunks: number;
  chunkIndex: number;
  checksum?: string;
  iv?: string;
  salt?: string;
}

class WebRTCManager {
  private socket: Socket | null = null;
  private peerConnection: RTCPeerConnection | null = null;
  private dataChannel: RTCDataChannel | null = null;
  private currentRoomId: string = '';
  private secretKey: string | null = null;
  private isInitiator: boolean = false;
  private initialized: boolean = false;

  private pendingIceCandidates: RTCIceCandidateInit[] = [];
  private remoteDescriptionSet: boolean = false;

  private incomingTransfers: Map<string, {
    meta: ChunkMetadata;
    chunks: ArrayBuffer[];
    cryptoKey?: CryptoKey;
  }> = new Map();

  // FIX (Bug 1): Use a FIFO queue instead of a single shared closure variable.
  // Each [meta-string, binary] pair enqueues a meta first; the binary handler
  // dequeues it. This is safe because messages on a single ordered data channel
  // are always processed sequentially and in order.
  private pendingMetaQueue: ChunkMetadata[] = [];

  // FIX (Bug 6): TURN server support via environment variables.
  // Set VITE_TURN_URL, VITE_TURN_USERNAME, VITE_TURN_CREDENTIAL in .env
  // to enable relay for peers behind symmetric NAT / corporate firewalls.
  private rtcConfig: RTCConfiguration = (() => {
    const iceServers: RTCIceServer[] = [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
    ];

    const turnUrl = import.meta.env.VITE_TURN_URL;
    const turnUsername = import.meta.env.VITE_TURN_USERNAME;
    const turnCredential = import.meta.env.VITE_TURN_CREDENTIAL;

    if (turnUrl && turnUsername && turnCredential) {
      iceServers.push({
        urls: turnUrl,
        username: turnUsername,
        credential: turnCredential,
      });
    }

    return { iceServers };
  })();

  constructor() {
    const signalServerUrl = import.meta.env.VITE_SIGNAL_SERVER_URL || 'http://localhost:5000';
    this.socket = io(signalServerUrl, {
      reconnection: true,
      reconnectionAttempts: Infinity,
      reconnectionDelay: 1000,
    });
    this.setupSignalListeners();

    this.socket.on('reconnect', () => {
      console.log('[WebRTC] socket reconnected — re-joining room:', this.currentRoomId);
      if (this.currentRoomId) {
        this.socket!.emit('join-room', { roomId: this.currentRoomId });
      }
    });
  }

  // ─── Public API ──────────────────────────────────────────────────────────────

  // FIX (Bug 11): Guard against double-invocation (e.g. React StrictMode
  // double-mount). Once initialized, subsequent calls are no-ops.
  public initRoom(roomId: string) {
    if (this.initialized && this.currentRoomId === roomId) return;
    this.initialized = true;
    this.currentRoomId = roomId;
    if (this.socket) {
      this.socket.emit('create-room', { roomId });
      console.log('[WebRTC] create-room emitted:', roomId);
    }
  }

  public joinRoom(roomId: string, secretKey: string | null) {
    if (this.initialized && this.currentRoomId === roomId) return;
    this.initialized = true;
    this.currentRoomId = roomId;
    this.secretKey = secretKey;
    if (this.socket) {
      this.socket.emit('join-room', { roomId });
      console.log('[WebRTC] join-room emitted:', roomId);
    }
  }

  public setSecretKey(key: string) {
    this.secretKey = key;
  }

  // ─── File Sending ───────────────────────────────────────────────────────────

  public async sendFile(file: File) {
    if (!this.dataChannel || this.dataChannel.readyState !== 'open') {
      console.error('Data channel is not open yet.');
      return;
    }

    const fileId = crypto.randomUUID();
    const totalChunks = Math.ceil(file.size / CHUNK_SIZE);
    const store = useTransferStore.getState();

    let cryptoKey: CryptoKey | null = null;
    // FIX (Bug 7): Generate a random salt per file rather than using the
    // static default. The salt is included in each chunk's metadata so the
    // receiver can derive the identical key without a pre-shared salt.
    let saltBase64: string | undefined;
    if (this.secretKey) {
      const saltBytes = crypto.getRandomValues(new Uint8Array(16));
      saltBase64 = btoa(String.fromCharCode(...saltBytes));
      cryptoKey = await deriveKey(this.secretKey, saltBase64);
    }

    store.addTransfer({
      id: fileId,
      name: file.name,
      size: file.size,
      progress: 0,
      speed: 0,
      status: 'Transferring',
      isIncoming: false,
      timestamp: Date.now(),
    });

    const arrayBuffer = await file.arrayBuffer();
    let startTime = Date.now();
    let bytesSent = 0;

    for (let i = 0; i < totalChunks; i++) {
      const start = i * CHUNK_SIZE;
      const end = Math.min(start + CHUNK_SIZE, file.size);
      const rawChunk = arrayBuffer.slice(start, end);

      let chunkToSend: ArrayBuffer = rawChunk;
      let ivBase64: string | undefined;

      if (cryptoKey) {
        const { encryptedData, iv } = await encryptChunk(rawChunk, cryptoKey);
        chunkToSend = encryptedData;
        ivBase64 = btoa(String.fromCharCode(...iv));
      }

      const checksum = await computeHash(rawChunk);

      const meta: ChunkMetadata = {
        id: fileId,
        fileName: file.name,
        fileSize: file.size,
        fileType: file.type || 'application/octet-stream',
        totalChunks,
        chunkIndex: i,
        checksum,
        iv: ivBase64,
        salt: saltBase64,
      };

      this.dataChannel.send(JSON.stringify(meta));
      this.dataChannel.send(chunkToSend);

      bytesSent += rawChunk.byteLength;
      const elapsed = (Date.now() - startTime) / 1000 || 0.001;
      const speed = Math.round(bytesSent / elapsed);
      const progress = Math.round(((i + 1) / totalChunks) * 100);

      store.updateTransfer(fileId, { progress, speed });

      await this.waitForBuffer();
    }

    store.updateTransfer(fileId, { progress: 100, status: 'Completed', speed: 0 });
    console.log('[WebRTC] File sent:', file.name);
  }

  private waitForBuffer(): Promise<void> {
    return new Promise((resolve) => {
      if (!this.dataChannel) { resolve(); return; }
      const check = () => {
        if (this.dataChannel && this.dataChannel.bufferedAmount < 1024 * 1024) {
          resolve();
        } else {
          setTimeout(check, 50);
        }
      };
      check();
    });
  }

  // ─── Signal Listeners ────────────────────────────────────────────────────────

  private setupSignalListeners() {
    if (!this.socket) return;

    this.socket.on('peer-connected', async ({ isInitiator }: { peerId: string; isInitiator: boolean }) => {
      console.log('[WebRTC] peer-connected, isInitiator:', isInitiator);
      this.isInitiator = isInitiator;
      useTransferStore.getState().updateConnectionStatus('Connecting');

      this.initPeerConnection(isInitiator);

      if (isInitiator && this.peerConnection) {
        const offer = await this.peerConnection.createOffer();
        await this.peerConnection.setLocalDescription(offer);
        this.socket!.emit('offer', { roomId: this.currentRoomId, sdp: offer });
        console.log('[WebRTC] offer sent');
      }
    });

    this.socket.on('offer', async ({ sdp }) => {
      console.log('[WebRTC] offer received');
      if (!this.peerConnection) {
        this.initPeerConnection(false);
      }
      await this.peerConnection!.setRemoteDescription(new RTCSessionDescription(sdp));
      this.remoteDescriptionSet = true;
      await this.flushPendingIceCandidates();

      const answer = await this.peerConnection!.createAnswer();
      await this.peerConnection!.setLocalDescription(answer);
      this.socket!.emit('answer', { roomId: this.currentRoomId, sdp: answer });
      console.log('[WebRTC] answer sent');
    });

    this.socket.on('answer', async ({ sdp }) => {
      console.log('[WebRTC] answer received');
      if (!this.peerConnection) return;
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(sdp));
      this.remoteDescriptionSet = true;
      await this.flushPendingIceCandidates();
    });

    this.socket.on('ice-candidate', async ({ candidate }) => {
      if (!candidate) return;
      if (!this.peerConnection || !this.remoteDescriptionSet) {
        console.log('[WebRTC] queuing ICE candidate (remote desc not set yet)');
        this.pendingIceCandidates.push(candidate);
        return;
      }
      try {
        await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (e) {
        console.error('Error adding ICE candidate', e);
      }
    });

    this.socket.on('peer-reconnected', async ({ peerId }: { peerId: string }) => {
      console.log('[WebRTC] peer reconnected:', peerId, '— re-initiating handshake');
      useTransferStore.getState().updateConnectionStatus('Connecting');
      this.initPeerConnection(true);
      if (this.peerConnection) {
        const offer = await this.peerConnection.createOffer();
        await this.peerConnection.setLocalDescription(offer);
        this.socket!.emit('offer', { roomId: this.currentRoomId, sdp: offer });
        console.log('[WebRTC] re-offer sent after peer reconnect');
      }
    });

    this.socket.on('peer-disconnected', () => {
      useTransferStore.getState().updateConnectionStatus('Failed');
      this.closeConnection();
    });
  }

  private async flushPendingIceCandidates() {
    if (!this.peerConnection) return;
    console.log(`[WebRTC] flushing ${this.pendingIceCandidates.length} queued ICE candidates`);
    for (const candidate of this.pendingIceCandidates) {
      try {
        await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (e) {
        console.error('Error adding queued ICE candidate', e);
      }
    }
    this.pendingIceCandidates = [];
  }

  // ─── Peer Connection ─────────────────────────────────────────────────────────

  private initPeerConnection(isInitiator: boolean) {
    if (this.peerConnection) {
      this.peerConnection.close();
      this.peerConnection = null;
    }
    this.pendingIceCandidates = [];
    this.remoteDescriptionSet = false;
    // FIX (Bug 1): Clear the meta queue on new connection
    this.pendingMetaQueue = [];

    this.peerConnection = new RTCPeerConnection(this.rtcConfig);

    this.peerConnection.onicecandidate = (event) => {
      if (event.candidate && this.socket) {
        this.socket.emit('ice-candidate', { roomId: this.currentRoomId, candidate: event.candidate });
      }
    };

    this.peerConnection.onconnectionstatechange = () => {
      const state = this.peerConnection?.connectionState;
      console.log('[WebRTC] connection state:', state);
      if (state === 'connected') {
        useTransferStore.getState().updateConnectionStatus('Connected');
      } else if (state === 'failed' || state === 'disconnected' || state === 'closed') {
        useTransferStore.getState().updateConnectionStatus('Failed');
      }
    };

    if (isInitiator) {
      this.dataChannel = this.peerConnection.createDataChannel('fileTransfer');
      this.dataChannel.binaryType = 'arraybuffer';
      this.setupDataChannelListeners();
    } else {
      this.peerConnection.ondatachannel = (event) => {
        this.dataChannel = event.channel;
        this.dataChannel.binaryType = 'arraybuffer';
        this.setupDataChannelListeners();
      };
    }
  }

  private setupDataChannelListeners() {
    if (!this.dataChannel) return;

    this.dataChannel.onopen = () => {
      console.log('[WebRTC] data channel open!');
      useTransferStore.getState().updateConnectionStatus('Connected');
    };

    this.dataChannel.onclose = () => {
      useTransferStore.getState().updateConnectionStatus('Disconnected');
    };

    this.dataChannel.onmessage = async (event) => {
      if (typeof event.data === 'string') {
        // FIX (Bug 1): Enqueue the metadata rather than overwriting a single variable.
        // Each binary frame that follows will dequeue exactly one entry.
        const meta = JSON.parse(event.data) as ChunkMetadata;
        this.pendingMetaQueue.push(meta);

        if (meta.chunkIndex === 0) {
          this.incomingTransfers.set(meta.id, {
            meta,
            chunks: [],
          });
          useTransferStore.getState().addTransfer({
            id: meta.id,
            name: meta.fileName,
            size: meta.fileSize,
            progress: 0,
            speed: 0,
            status: 'Transferring',
            isIncoming: true,
            timestamp: Date.now(),
          });
        }
      } else {
        // FIX (Bug 1): Dequeue the oldest pending meta — guaranteed to correspond
        // to this binary frame because the data channel is a single ordered stream.
        const meta = this.pendingMetaQueue.shift();
        if (!meta) {
          console.error('[WebRTC] Received binary without preceding metadata; dropping chunk.');
          return;
        }

        const transfer = this.incomingTransfers.get(meta.id);
        if (!transfer) return;

        let chunkData: ArrayBuffer = event.data as ArrayBuffer;

        // FIX (Bug 7): Derive the key using the per-file salt from metadata.
        if (meta.iv && meta.salt && this.secretKey) {
          if (!transfer.cryptoKey) {
            transfer.cryptoKey = await deriveKey(this.secretKey, meta.salt);
          }
          const ivBytes = Uint8Array.from(atob(meta.iv), c => c.charCodeAt(0));
          chunkData = await decryptChunk(chunkData, transfer.cryptoKey, ivBytes);
        }

        // FIX (Bug 4): Verify checksum after decryption to ensure integrity.
        if (meta.checksum) {
          const actualChecksum = await computeHash(chunkData);
          if (actualChecksum !== meta.checksum) {
            console.error(
              `[WebRTC] Checksum mismatch on chunk ${meta.chunkIndex} of "${meta.fileName}". ` +
              `Expected: ${meta.checksum}, got: ${actualChecksum}. Aborting transfer.`
            );
            useTransferStore.getState().updateTransfer(meta.id, { status: 'Failed' });
            this.incomingTransfers.delete(meta.id);
            return;
          }
        }

        transfer.chunks.push(chunkData);

        const progress = Math.round((transfer.chunks.length / meta.totalChunks) * 100);
        useTransferStore.getState().updateTransfer(meta.id, { progress });

        if (transfer.chunks.length === meta.totalChunks) {
          this.triggerDownload(meta, transfer.chunks);
          this.incomingTransfers.delete(meta.id);
          useTransferStore.getState().updateTransfer(meta.id, { status: 'Completed', progress: 100 });
        }
      }
    };
  }

  private triggerDownload(meta: ChunkMetadata, chunks: ArrayBuffer[]) {
    const blob = new Blob(chunks, { type: meta.fileType });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = meta.fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(a.href);
    console.log('[WebRTC] File downloaded:', meta.fileName);
  }

  private closeConnection() {
    if (this.dataChannel) this.dataChannel.close();
    if (this.peerConnection) this.peerConnection.close();
    this.dataChannel = null;
    this.peerConnection = null;
    this.remoteDescriptionSet = false;
    this.pendingIceCandidates = [];
    this.pendingMetaQueue = [];
    this.incomingTransfers.clear();
  }
}

export const webrtcService = new WebRTCManager();
