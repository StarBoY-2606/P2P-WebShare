// client/src/components/ProgressBar.tsx
import React from 'react';
import { motion } from 'framer-motion';

interface ProgressProps {
  percentage: number;
}

export const ProgressBar: React.FC<ProgressProps> = ({ percentage }) => {
  return (
    <div className="w-full bg-zinc-800 h-2 rounded-full overflow-hidden relative">
      <motion.div
        className="bg-indigo-500 h-full rounded-full bg-gradient-to-r from-indigo-500 to-violet-500"
        initial={{ width: 0 }}
        animate={{ width: `${percentage}%` }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
      />
    </div>
  );
};