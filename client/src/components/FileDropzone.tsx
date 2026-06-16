// client/src/components/FileDropzone.tsx

import React, { useState, useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { motion, AnimatePresence } from 'framer-motion';
import { UploadCloud, AlertTriangle } from 'lucide-react';
import { webrtcService } from '../services/webrtc';

const MAX_SIZE_LIMIT = 2 * 1024 * 1024 * 1024; // 2GB
const BANNED_EXTENSIONS = ['.exe', '.bat', '.sh', '.vbs'];

export const FileDropzone: React.FC = () => {
  const [warning, setWarning] = useState<string | null>(null);

  const onDrop = useCallback((acceptedFiles: File[]) => {
    setWarning(null);
    acceptedFiles.forEach((file) => {
      const isDangerous = BANNED_EXTENSIONS.some(ext => file.name.toLowerCase().endsWith(ext));
      if (isDangerous) {
        setWarning(`Security Alert: Executable files (${file.name}) are restricted.`);
        return;
      }
      if (file.size > MAX_SIZE_LIMIT) {
        setWarning(`File payload too large. Max limit is 2GB.`);
        return;
      }
      webrtcService.sendFile(file);
    });
  }, []);

  // FIX (Bug 10): `multiple: false` allows only one file at a time.
  // The UI copy now correctly reflects this single-file constraint.
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop,
    multiple: false,
  });

  return (
    <div className="w-full max-w-xl mx-auto p-4">
      <div
        {...getRootProps()}
        className={`border-2 border-dashed rounded-2xl p-10 text-center cursor-pointer transition-all duration-300
          ${isDragActive ? 'border-indigo-500 bg-indigo-500/10 scale-[1.02]' : 'border-zinc-700 bg-zinc-900/40 hover:border-zinc-500'}`}
      >
        <input {...getInputProps()} />
        <motion.div
          animate={{ y: isDragActive ? -10 : 0 }}
          className="flex flex-col items-center justify-center gap-4"
        >
          <UploadCloud className={`w-14 h-14 ${isDragActive ? 'text-indigo-400' : 'text-zinc-500'}`} />
          <div>
            <p className="text-zinc-200 font-medium text-lg">
              {isDragActive ? 'Drop your file here...' : 'Drag & drop a file here, or click to browse'}
            </p>
            {/* FIX (Bug 10): Singular copy to match multiple: false */}
            <p className="text-zinc-500 text-sm mt-1">Supports images, videos, zip, and documents up to 2GB (one file at a time)</p>
          </div>
        </motion.div>
      </div>

      <AnimatePresence>
        {warning && (
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="mt-4 p-4 bg-amber-500/10 border border-amber-500/30 rounded-xl flex items-center gap-3 text-amber-400 text-sm"
          >
            <AlertTriangle className="w-5 h-5 shrink-0" />
            <span>{warning}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};
