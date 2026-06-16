// client/src/components/TransferHistory.tsx
import React from 'react';
import { useTransferStore } from '../store/useTransferStore';
import { History, FileIcon, CheckCircle, XCircle } from 'lucide-react';


export const TransferHistory: React.FC = () => {
  const transfers = useTransferStore((state) => state.transfers);
  
  // Isolate completed and failed historical elements
  const historicalItems = transfers.filter(t => t.status === 'Completed' || t.status === 'Failed');

  return (
    <div className="bg-surface border border-zinc-800 rounded-2xl p-6 shadow-xl flex flex-col gap-4">
      <div className="flex items-center gap-2 text-sm font-semibold text-zinc-300 uppercase tracking-wider">
        <History className="w-4 h-4 text-indigo-400" />
        <span>Session Historical Ledger</span>
      </div>
      
      <div className="flex flex-col gap-2.5 max-h-[240px] overflow-y-auto pr-1">
        {historicalItems.length === 0 ? (
          <p className="text-xs text-zinc-500 text-center py-6">No historical ledger logs registered yet.</p>
        ) : (
          historicalItems.map((item) => (
            <div key={item.id} className="flex items-center justify-between p-3 bg-zinc-900/40 border border-zinc-800/60 rounded-xl">
              <div className="flex items-center gap-2.5 min-w-0">
                <FileIcon className="w-4 h-4 text-zinc-500 shrink-0" />
                <span className="text-xs font-medium text-zinc-300 truncate max-w-[160px]">{item.name}</span>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <span className="text-[10px] text-zinc-500">{new Date(item.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                {item.status === 'Completed' ? (
                  <CheckCircle className="w-3.5 h-3.5 text-emerald-400" />
                ) : (
                  <XCircle className="w-3.5 h-3.5 text-rose-400" />
                )}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};