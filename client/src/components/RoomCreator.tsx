// client/src/components/RoomCreator.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { KeyRound, Loader2 } from 'lucide-react';
import { webrtcService } from '../services/webrtc';
import { useTransferStore } from '../store/useTransferStore';

export const RoomCreator: React.FC = () => {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const setRoomId = useTransferStore((state) => state.setRoomId);

  const handleCreate = async () => {
    setLoading(true);
    try {
      const generatedRoomId = Math.random().toString(36).substring(2, 8).toUpperCase();
      const zeroKnowledgeSecret = crypto.randomUUID();
      
      setRoomId(generatedRoomId);
      await webrtcService.initRoom(generatedRoomId, true);
      navigate(`/room/${generatedRoomId}#key=${zeroKnowledgeSecret}`);
    } catch (err) {
      console.error("Failed to spin up room infrastructure:", err);
    } finally {
      setLoading(false);
    }
  };

  return (
    <button
      onClick={handleCreate}
      disabled={loading}
      className="w-full bg-indigo-600 hover:bg-indigo-500 disabled:opacity-50 text-white font-semibold py-3.5 px-5 rounded-xl transition-all duration-200 flex items-center justify-center gap-2 shadow-lg shadow-indigo-600/10 active:scale-[0.99]"
    >
      {loading ? (
        <Loader2 className="w-5 h-5 animate-spin" />
      ) : (
        <>
          <KeyRound className="w-5 h-5" />
          <span>Generate Secure Sharing Room</span>
        </>
      )}
    </button>
  );
};