// client/src/components/NotificationCenter.tsx
import React, { useEffect, useState } from 'react';
import { Bell, BellOff } from 'lucide-react';

export const NotificationCenter: React.FC = () => {
  const [permission, setPermission] = useState<NotificationPermission>('default');

  useEffect(() => {
    if ('Notification' in window) {
      setPermission(Notification.permission);
    }
  }, []);

  const requestPermission = async () => {
    if (!('Notification' in window)) return;
    const res = await Notification.requestPermission();
    setPermission(res);
  };

  return (
    <button
      onClick={requestPermission}
      className={`p-2.5 rounded-xl border transition-all ${
        permission === 'granted'
          ? 'bg-zinc-900 border-zinc-800 text-zinc-400 hover:text-zinc-200'
          : 'bg-indigo-500/10 border-indigo-500/20 text-indigo-400 hover:bg-indigo-500/20'
      }`}
      title={permission === 'granted' ? 'Notifications Active' : 'Enable System Notifications'}
    >
      {permission === 'granted' ? <Bell className="w-4 h-4" /> : <BellOff className="w-4 h-4 animate-bounce" />}
    </button>
  );
};