// client/src/components/QRGenerator.tsx
import React from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { QrCode, Download } from 'lucide-react';

interface QRProps {
  value: string;
}

export const QRGenerator: React.FC<QRProps> = ({ value }) => {
  const downloadQR = () => {
    const svg = document.getElementById('room-qr-svg');
    if (!svg) return;
    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();
    
    img.onload = () => {
      canvas.width = 300;
      canvas.height = 300;
      ctx?.drawImage(img, 0, 0, 300, 300);
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = 'p2p-share-qr.png';
      a.click();
    };
    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  };

  return (
    <div className="flex flex-col items-center gap-4 bg-zinc-900/40 border border-zinc-800 p-5 rounded-2xl">
      <div className="flex items-center gap-2 text-xs font-semibold text-zinc-400 uppercase tracking-wider self-start">
        <QrCode className="w-4 h-4 text-indigo-400" />
        <span>Instant Scan Access</span>
      </div>
      <div className="bg-white p-3.5 rounded-xl shadow-inner shadow-black/10">
        <QRCodeSVG id="room-qr-svg" value={value} size={180} level="M" includeMargin={false} />
      </div>
      <button 
        onClick={downloadQR}
        className="flex items-center gap-2 text-xs font-medium text-zinc-400 hover:text-zinc-200 bg-zinc-800/60 hover:bg-zinc-800 px-3 py-1.5 rounded-lg border border-zinc-700/50 transition-colors"
      >
        <Download className="w-3.5 h-3.5" />
        Save QR Code Image
      </button>
    </div>
  );
};