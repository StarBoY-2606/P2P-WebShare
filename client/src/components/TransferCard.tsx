// client/src/components/TransferCard.tsx

import React from 'react';
import { motion } from 'framer-motion';
import { FileText, ArrowUpRight, ArrowDownLeft, CheckCircle2, XCircle, Loader2 } from 'lucide-react';
import { TransferItem } from '../store/useTransferStore';

export const TransferCard: React.FC<{ transfer: TransferItem }> = ({ transfer }) => {
  const formatBytes = (bytes: number, decimals = 2) => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const dm = decimals < 0 ? 0 : decimals;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + ' ' + sizes[i];
  };

  return (
    <motion.div
      initial={{ opacity: 0, x: -10 }}
      animate={{ opacity: 1, x: 0 }}
      className="w-full bg-zinc-900 border border-zinc-800 rounded-xl p-4 flex flex-col gap-3 shadow-lg"
    >
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-3 min-w-0">
          <div className="p-2 bg-zinc-800 rounded-lg text-zinc-400">
            <FileText className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h4 className="text-zinc-200 font-medium text-sm truncate">{transfer.name}</h4>
            <p className="text-zinc-500 text-xs">{formatBytes(transfer.size)}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {transfer.isIncoming ? 
            <ArrowDownLeft className="w-4 h-4 text-emerald-400" /> : 
            <ArrowUpRight className="w-4 h-4 text-indigo-400" />
          }
          <span className="text-xs font-semibold px-2 py-0.5 rounded bg-zinc-800 text-zinc-300">
            {transfer.status}
          </span>
        </div>
      </div>

      {transfer.status === 'Transferring' && (
        <div className="w-full flex flex-col gap-1.5">
          <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden">
            <motion.div
              className="bg-indigo-500 h-full rounded-full"
              initial={{ width: 0 }}
              animate={{ width: `${transfer.progress}%` }}
              transition={{ duration: 0.1 }}
            />
          </div>
          <div className="flex justify-between items-center text-xs text-zinc-400">
            <span>{transfer.progress}% completed</span>
            <span>{formatBytes(transfer.speed)}/s • ETA: {transfer.eta}s</span>
          </div>
        </div>
      )}
    </motion.div>
  );
};