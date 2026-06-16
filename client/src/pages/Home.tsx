// client/src/pages/Home.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Share2, KeyRound, ArrowRight } from 'lucide-react';
import { webrtcService } from '../services/webrtc';
import { useTransferStore } from '../store/useTransferStore';

export const Home: React.FC = () => {
  const navigate = useNavigate();
  const [joinCode, setJoinCode] = useState('');
  const setRoomId = useTransferStore((state) => state.setRoomId);

  const createRoom = async () => {
    const newRoomId = Math.random().toString(36).substring(2, 8).toUpperCase();
    const secretKey = crypto.randomUUID();

    setRoomId(newRoomId);
    // Pass the secret key so the creator can encrypt outgoing chunks
    webrtcService.setSecretKey(secretKey);
    webrtcService.initRoom(newRoomId);

    // Mark THIS tab as the creator so Room.tsx skips joinRoom
    sessionStorage.setItem('p2p_created_room', newRoomId);

    navigate(`/room/${newRoomId}#key=${secretKey}`);
  };

  const joinRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    if (joinCode.trim().length < 6) return;
    navigate(`/room/${joinCode.toUpperCase()}`);
  };

  return (
    <div className="min-h-screen flex flex-col items-center justify-center p-4">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="max-w-md w-full bg-surface border border-zinc-800 rounded-2xl p-8 shadow-2xl text-center"
      >
        <div className="w-16 h-16 bg-primary/20 text-primary rounded-2xl flex items-center justify-center mx-auto mb-6">
          <Share2 className="w-8 h-8" />
        </div>
        <h1 className="text-3xl font-bold mb-2">P2P Web Share</h1>
        <p className="text-zinc-400 mb-8">Direct, end-to-end encrypted browser file transfer. No servers, no limits.</p>

        <button
          onClick={createRoom}
          className="w-full bg-primary hover:bg-indigo-600 text-white font-semibold py-3 px-4 rounded-xl transition-colors flex items-center justify-center gap-2 mb-6"
        >
          <KeyRound className="w-5 h-5" />
          Create Secure Room
        </button>

        <div className="relative flex items-center py-4">
          <div className="flex-grow border-t border-zinc-800"></div>
          <span className="flex-shrink-0 mx-4 text-zinc-500 text-sm">or join existing</span>
          <div className="flex-grow border-t border-zinc-800"></div>
        </div>

        <form onSubmit={joinRoom} className="flex gap-2">
          <input
            type="text"
            placeholder="Enter Room Code (e.g. ABCD12)"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value)}
            className="flex-1 bg-zinc-900 border border-zinc-800 rounded-xl px-4 py-3 outline-none focus:border-primary transition-colors text-zinc-100 uppercase placeholder:normal-case"
            maxLength={6}
          />
          <button
            type="submit"
            disabled={joinCode.length < 6}
            className="bg-zinc-800 hover:bg-zinc-700 disabled:opacity-50 text-white px-4 py-3 rounded-xl transition-colors"
          >
            <ArrowRight className="w-5 h-5" />
          </button>
        </form>
      </motion.div>
    </div>
  );
};
