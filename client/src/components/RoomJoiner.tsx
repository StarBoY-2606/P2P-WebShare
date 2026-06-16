// client/src/components/RoomJoiner.tsx
import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, LogIn } from 'lucide-react';

export const RoomJoiner: React.FC = () => {
  const [code, setCode] = useState('');
  const navigate = useNavigate();

  const handleJoin = (e: React.FormEvent) => {
    e.preventDefault();
    if (code.trim().length !== 6) return;
    navigate(`/room/${code.trim().toUpperCase()}`);
  };

  return (
    <form onSubmit={handleJoin} className="w-full flex flex-col gap-3">
      <div className="relative flex items-center">
        <LogIn className="w-5 h-5 text-zinc-500 absolute left-4" />
        <input
          type="text"
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="Enter 6-Digit Room Code"
          maxLength={6}
          className="w-full bg-zinc-900 border border-zinc-800 text-zinc-100 placeholder:text-zinc-600 font-mono tracking-wider font-semibold rounded-xl pl-12 pr-14 py-3.5 outline-none focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500/20 transition-all text-lg"
        />
        <button
          type="submit"
          disabled={code.trim().length !== 6}
          className="absolute right-2 p-2 rounded-lg bg-zinc-800 text-zinc-400 hover:text-zinc-200 hover:bg-zinc-700 disabled:opacity-30 disabled:hover:bg-zinc-800 disabled:hover:text-zinc-400 transition-all"
        >
          <ArrowRight className="w-5 h-5" />
        </button>
      </div>
    </form>
  );
};