// client/src/pages/Room.tsx
import React, { useEffect, useRef, useState } from 'react';
import { useParams, useLocation } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { motion } from 'framer-motion';
import { Copy, Check, ShieldCheck } from 'lucide-react';
import { FileDropzone } from '../components/FileDropzone';
import { TransferCard } from '../components/TransferCard';
import { useTransferStore } from '../store/useTransferStore';
import { webrtcService } from '../services/webrtc';

export const Room: React.FC = () => {
  const { roomId } = useParams<{ roomId: string }>();
  const location = useLocation();
  const [copied, setCopied] = useState(false);
  const initializedRef = useRef(false);

  const connectionStatus = useTransferStore((state) => state.connectionStatus);
  const transfers = useTransferStore((state) => state.transfers);

  const fullUrl = window.location.href;

  useEffect(() => {
    if (initializedRef.current) return;
    initializedRef.current = true;

    const hashParams = new URLSearchParams(location.hash.replace('#', '?'));
    const secretKey = hashParams.get('key');

    // FIX (Bug 1 & Bug 4): Correctly distinguish creator vs joiner.
    //
    // The sessionStorage flag is set by Home.tsx ONLY for the creator tab
    // on first load. Presence of #key in the URL does NOT mean this tab is
    // the creator — a joiner who receives the full share URL also has #key.
    //
    // Decision table:
    //   sessionStorage flag === roomId → creator on FIRST load → initRoom
    //     (already called in Home.tsx; just set the key and return)
    //   sessionStorage flag missing BUT socket isn't in room → need to re-init:
    //     creator refreshed: Home.tsx flag is gone, we use a separate
    //     'p2p_is_creator' key (not the roomId) to remember creator identity.
    //   no creator identity marker at all → joiner → joinRoom
    const isCreatorFirstLoad = sessionStorage.getItem('p2p_created_room') === roomId;
    const isCreatorRefresh = sessionStorage.getItem('p2p_creator_id') === roomId;

    if (isCreatorFirstLoad) {
      // First navigation from Home — initRoom already called there.
      // Persist creator identity so page refreshes work.
      sessionStorage.removeItem('p2p_created_room');
      sessionStorage.setItem('p2p_creator_id', roomId!);
      if (secretKey) webrtcService.setSecretKey(secretKey);
      return;
    }

    if (isCreatorRefresh) {
      // Creator refreshed the page. Re-run initRoom.
      if (secretKey) webrtcService.setSecretKey(secretKey);
      webrtcService.initRoom(roomId!);
      return;
    }

    // FIX (Bug 4): Joiner — regardless of whether the URL has #key or not.
    // Extract the key and pass it so they can decrypt incoming chunks.
    webrtcService.joinRoom(roomId!, secretKey);
  }, [roomId, location.hash]);

  const copyLink = () => {
    navigator.clipboard.writeText(fullUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="min-h-screen p-6 max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Left Column: Room Info & Connection */}
      <div className="flex flex-col gap-6 lg:col-span-1">
        <div className="bg-surface border border-zinc-800 rounded-2xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold">Room Info</h2>
            <div className={`px-3 py-1 rounded-full text-xs font-semibold flex items-center gap-2
              ${connectionStatus === 'Connected' ? 'bg-emerald-500/10 text-emerald-400' :
                connectionStatus === 'Connecting' ? 'bg-amber-500/10 text-amber-400' : 'bg-red-500/10 text-red-400'}`}>
              <div className={`w-2 h-2 rounded-full ${connectionStatus === 'Connected' ? 'bg-emerald-400' : 'bg-amber-400 animate-pulse'}`} />
              {connectionStatus}
            </div>
          </div>

          <div className="bg-zinc-900 p-4 rounded-xl flex items-center justify-between mb-6">
            <span className="font-mono text-2xl tracking-widest text-primary font-bold">{roomId}</span>
            <button onClick={copyLink} className="p-2 hover:bg-zinc-800 rounded-lg transition-colors text-zinc-400">
              {copied ? <Check className="w-5 h-5 text-emerald-400" /> : <Copy className="w-5 h-5" />}
            </button>
          </div>

          <div className="flex justify-center bg-white p-4 rounded-xl mb-4">
            <QRCodeSVG value={fullUrl} size={160} />
          </div>
          <p className="text-center text-xs text-zinc-500">Scan to join on mobile</p>

          <div className="mt-6 flex items-center gap-2 text-xs text-zinc-400 bg-zinc-900/50 p-3 rounded-lg">
            <ShieldCheck className="w-4 h-4 text-emerald-500" />
            End-to-End Encrypted via AES-256-GCM
          </div>
        </div>
      </div>

      {/* Right Column: Dropzone & Transfers */}
      <div className="flex flex-col gap-6 lg:col-span-2">
        {connectionStatus === 'Connected' ? (
          <FileDropzone />
        ) : (
          <div className="h-48 border-2 border-dashed border-zinc-800 rounded-2xl flex items-center justify-center text-zinc-500">
            Waiting for peer to connect...
          </div>
        )}

        <div className="bg-surface border border-zinc-800 rounded-2xl p-6 shadow-lg flex-1">
          <h3 className="text-lg font-bold mb-4">Transfer Queue</h3>
          <div className="flex flex-col gap-3">
            {transfers.length === 0 ? (
              <p className="text-zinc-500 text-sm text-center py-8">No active transfers</p>
            ) : (
              transfers.map((transfer) => (
                <TransferCard key={transfer.id} transfer={transfer} />
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
