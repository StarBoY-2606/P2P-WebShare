// server/src/signaling.ts
//
// FIX (Bug 9): Extracted socket handler logic into a standalone, importable
// function so that tests can exercise the real server behaviour instead of a
// hand-rolled stub.

import { Server, Socket } from 'socket.io';

interface RoomPayload { roomId: string; }
interface SdpPayload  { roomId: string; sdp: RTCSessionDescriptionInit; }
interface IcePayload  { roomId: string; candidate: RTCIceCandidateInit; }

export function registerSignalingHandlers(io: Server): void {
  // FIX (Bug 8): Track per-IP connection counts for WebSocket-level rate
  // limiting. express-rate-limit only covers the HTTP polling transport;
  // the WebSocket upgrade bypasses it entirely. We enforce a hard cap here
  // at the socket connection level so the same protection applies to both
  // transports.
  const MAX_CONNECTIONS_PER_IP = 20;
  const ipConnectionCount = new Map<string, number>();

  io.on('connection', (socket: Socket) => {
    const ip =
      (socket.handshake.headers['x-forwarded-for'] as string | undefined)?.split(',')[0].trim() ||
      socket.handshake.address;

    const currentCount = ipConnectionCount.get(ip) ?? 0;
    if (currentCount >= MAX_CONNECTIONS_PER_IP) {
      console.warn(`[Signaling] Rate limit: too many connections from ${ip}. Disconnecting ${socket.id}.`);
      socket.emit('error', { message: 'Too many connections from your IP.' });
      socket.disconnect(true);
      return;
    }
    ipConnectionCount.set(ip, currentCount + 1);

    socket.on('disconnect', () => {
      const remaining = (ipConnectionCount.get(ip) ?? 1) - 1;
      if (remaining <= 0) {
        ipConnectionCount.delete(ip);
      } else {
        ipConnectionCount.set(ip, remaining);
      }
      console.log(`Socket disconnected: ${socket.id}`);
    });

    console.log(`Socket connected: ${socket.id} (ip: ${ip})`);

    socket.on('create-room', ({ roomId }: RoomPayload) => {
      if (socket.rooms.has(roomId)) {
        console.log(`Socket ${socket.id} already in room ${roomId} — skipping re-join`);
        return;
      }
      socket.join(roomId);
      console.log(`Room created: ${roomId} by ${socket.id}`);
    });

    socket.on('join-room', ({ roomId }: RoomPayload) => {
      if (socket.rooms.has(roomId)) {
        console.log(`Socket ${socket.id} re-joining room ${roomId} after reconnect`);
        socket.to(roomId).emit('peer-reconnected', { peerId: socket.id });
        return;
      }

      const room = io.sockets.adapter.rooms.get(roomId);
      const numClients = room ? room.size : 0;

      if (numClients === 0) {
        socket.join(roomId);
        socket.emit('room-status', { status: 'created' });
      } else if (numClients === 1) {
        socket.join(roomId);
        // Existing peer (creator) is the initiator; joiner is not.
        socket.to(roomId).emit('peer-connected', { peerId: socket.id, isInitiator: true });
        socket.emit('peer-connected', { peerId: Array.from(room!)[0], isInitiator: false });
      } else {
        socket.emit('room-full', { roomId });
      }
    });

    socket.on('offer', ({ roomId, sdp }: SdpPayload) => {
      socket.to(roomId).emit('offer', { sdp, senderId: socket.id });
    });

    socket.on('answer', ({ roomId, sdp }: SdpPayload) => {
      socket.to(roomId).emit('answer', { sdp, senderId: socket.id });
    });

    socket.on('ice-candidate', ({ roomId, candidate }: IcePayload) => {
      socket.to(roomId).emit('ice-candidate', { candidate, senderId: socket.id });
    });

    socket.on('disconnecting', () => {
      for (const room of socket.rooms) {
        if (room !== socket.id) {
          socket.to(room).emit('peer-disconnected', { peerId: socket.id });
        }
      }
    });
  });
}
