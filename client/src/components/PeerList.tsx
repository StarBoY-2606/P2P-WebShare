// client/src/components/PeerList.tsx
import React from 'react';
import { useTransferStore } from '../store/useTransferStore';
import { Laptop, Smartphone, HelpCircle } from 'lucide-react';

export const PeerList: React.FC = () => {
  const connectionStatus = useTransferStore((state) => state.connectionStatus);

  // Parse standard execution metadata parameters locally
  const getDeviceMetadata = () => {
    const ua = navigator.userAgent;
    if (/mobile/i.test(ua)) return { name: 'Mobile Node', icon: <Smartphone className="w-5 h-5" /> };
    return { name: 'Desktop Node', icon: <Laptop className="w-5 h-5" /> };
  };

  const metadata = getDeviceMetadata();

  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-xs font-bold uppercase tracking-wider text-zinc-500">Connected System Peers</h3>
      <div className="bg-zinc-900/60 border border-zinc-800/80 rounded-xl p-3.5 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-zinc-800/80 rounded-lg text-indigo-400 border border-zinc-700/40">
            {metadata.icon}
          </div>
          <div>
            <h4 className="text-sm font-medium text-zinc-200">{metadata.name}</h4>
            <p className="text-xs text-zinc-500">Local Browser Instance</p>
          </div>
        </div>
        <div className="flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${connectionStatus === 'Connected' ? 'bg-emerald-400' : 'bg-zinc-600'}`} />
          <span className="text-xs text-zinc-400 font-medium">{connectionStatus === 'Connected' ? 'Active' : 'Offline'}</span>
        </div>
      </div>
    </div>
  );
};