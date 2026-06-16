// server/src/server.ts

import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import rateLimit from 'express-rate-limit';
import dotenv from 'dotenv';
import { registerSignalingHandlers } from './signaling';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// FIX (Bug 8): HTTP-level rate limiter covers polling transport.
// WebSocket-level rate limiting is handled inside registerSignalingHandlers().
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  message: 'Too many signaling connection attempts.',
});
app.use('/socket.io', limiter);

app.use(cors({
  origin: process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*',
  methods: ['GET', 'POST'],
}));

const httpServer = createServer(app);
const allowedOrigins = process.env.ALLOWED_ORIGINS ? process.env.ALLOWED_ORIGINS.split(',') : '*';

const io = new Server(httpServer, {
  cors: {
    origin: allowedOrigins,
    methods: ['GET', 'POST'],
  },
  transports: ['websocket', 'polling'],
  pingInterval: 10000,
  pingTimeout: 5000,
});

registerSignalingHandlers(io);

httpServer.listen(PORT, () => {
  console.log(`Signaling infrastructure live on port ${PORT}`);
});
