// client/src/components/ConnectionStatus.tsx
import React from 'react';
import { useTransferStore } from '../store/useTransferStore';
import { Wifi, WifiOff, RefreshCw, Activity } from 'lucide-react';

export const ConnectionStatus: React.FC = () => {
  const connectionStatus = useTransferStore((state) => state.connectionStatus);

  const statusConfigs = {
    Connected: { bg: 'bg-emerald-500/10', text: 'text-emerald-400', border: 'border-emerald-500/20', icon: <Wifi className="w-4 h-4" /> },
    Connecting: { bg: 'bg-amber-500/10', text: 'text-amber-400', border: 'border-amber-500/20', icon: <RefreshCw className="w-4 h-4 animate-spin" /> },
    Reconnecting: { bg: 'bg-blue-500/10', text: 'text-blue-400', border: 'border-blue-500/20', icon: <Activity className="w-4 h-4 animate-pulse" /> },
    Failed: { bg: 'bg-rose-500/10', text: 'text-rose-400', border: 'border-rose-500/20', icon: <WifiOff className="w-4 h-4" /> },
    Disconnected: { bg: 'bg-gray-100', text: 'text-gray-500', border: 'border-gray-200', icon: null },
  };

  const active = statusConfigs[connectionStatus] || statusConfigs.Failed;

  return (
    <div className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-medium ${active.bg} ${active.text} ${active.border} transition-all duration-300`}>
      {active.icon}
      <span>{connectionStatus}</span>
    </div>
  );
};