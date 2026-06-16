// server/src/__tests__/signaling.test.ts
//
// FIX (Bug 9): Tests now exercise the REAL registerSignalingHandlers()
// logic, not a hand-rolled stub. This catches room-full checks, the
// isInitiator flag, peer-reconnected, and disconnection notifications.

import { createServer } from 'http';
import { Server } from 'socket.io';
import Client, { Socket as ClientSocket } from 'socket.io-client';
import { registerSignalingHandlers } from '../signaling';

const TEST_PORT = 4002;
const SERVER_URL = `http://localhost:${TEST_PORT}`;

describe('Signaling Server — real logic', () => {
  let io: Server;
  let httpServer: ReturnType<typeof createServer>;

  beforeAll((done) => {
    httpServer = createServer();
    io = new Server(httpServer, { transports: ['websocket'] });
    registerSignalingHandlers(io);
    httpServer.listen(TEST_PORT, done);
  });

  afterAll((done) => {
    io.close();
    httpServer.close(done);
  });

  function connect(): ClientSocket {
    return Client(SERVER_URL, { transports: ['websocket'], forceNew: true });
  }

  function waitForEvent<T>(socket: ClientSocket, event: string): Promise<T> {
    return new Promise((resolve) => socket.once(event, resolve));
  }

  // ── Room creation / joining ────────────────────────────────────────────────

  test('creator receives room-status:created when they are first in the room', (done) => {
    const client = connect();
    client.emit('create-room', { roomId: 'room-status-test' });
    // create-room just joins silently; join-room returns the status
    client.emit('join-room', { roomId: 'room-status-test-2' });
    client.once('room-status', ({ status }) => {
      expect(status).toBe('created');
      client.disconnect();
      done();
    });
  });

  test('peer-connected carries correct isInitiator flags for both peers', (done) => {
    const roomId = 'initiator-flag-test';
    const creator = connect();
    const joiner = connect();

    let creatorFlag: boolean | undefined;
    let joinerFlag: boolean | undefined;

    const check = () => {
      if (creatorFlag !== undefined && joinerFlag !== undefined) {
        expect(creatorFlag).toBe(true);
        expect(joinerFlag).toBe(false);
        creator.disconnect();
        joiner.disconnect();
        done();
      }
    };

    creator.once('connect', () => {
      creator.emit('create-room', { roomId });

      creator.once('peer-connected', ({ isInitiator }) => {
        creatorFlag = isInitiator;
        check();
      });

      joiner.once('connect', () => {
        joiner.once('peer-connected', ({ isInitiator }) => {
          joinerFlag = isInitiator;
          check();
        });
        joiner.emit('join-room', { roomId });
      });
    });
  });

  // ── Room full ─────────────────────────────────────────────────────────────

  test('third peer receives room-full when room already has two clients', (done) => {
    const roomId = 'room-full-test';
    const c1 = connect();
    const c2 = connect();
    const c3 = connect();

    c1.once('connect', () => {
      c1.emit('create-room', { roomId });

      c2.once('connect', () => {
        c2.emit('join-room', { roomId });

        // Wait a tick for c2 to finish joining, then have c3 try
        setTimeout(() => {
          c3.once('room-full', ({ roomId: r }) => {
            expect(r).toBe(roomId);
            c1.disconnect();
            c2.disconnect();
            c3.disconnect();
            done();
          });
          c3.emit('join-room', { roomId });
        }, 100);
      });
    });
  });

  // ── Peer disconnection ────────────────────────────────────────────────────

  test('remaining peer receives peer-disconnected when the other leaves', (done) => {
    const roomId = 'disconnect-test';
    const c1 = connect();
    const c2 = connect();

    c1.once('connect', () => {
      c1.emit('create-room', { roomId });

      c2.once('connect', () => {
        c2.emit('join-room', { roomId });

        // Wait for the handshake to settle, then disconnect c2
        setTimeout(() => {
          c1.once('peer-disconnected', ({ peerId }) => {
            expect(peerId).toBeDefined();
            c1.disconnect();
            done();
          });
          c2.disconnect();
        }, 100);
      });
    });
  });

  // ── Reconnect ─────────────────────────────────────────────────────────────

  test('peer-reconnected is emitted to other peer when same socket re-joins a room it is already in', (done) => {
    const roomId = 'reconnect-test';
    const c1 = connect();
    const c2 = connect();

    c1.once('connect', () => {
      c1.emit('create-room', { roomId });

      c2.once('connect', () => {
        c2.emit('join-room', { roomId });

        setTimeout(() => {
          // c2 emits join-room again while still connected — simulates a soft reconnect
          c1.once('peer-reconnected', ({ peerId }) => {
            expect(peerId).toBe(c2.id);
            c1.disconnect();
            c2.disconnect();
            done();
          });
          c2.emit('join-room', { roomId });
        }, 100);
      });
    });
  });
});
