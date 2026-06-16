// client/src/hooks/useWebRTC.ts
//
// FIX (Bug 3): Implement the React hook that was previously empty.
// Wraps the webrtcService singleton and re-exports relevant state so
// components don't need to reach into the store directly.

import { useCallback } from 'react';
import { webrtcService } from '../services/webrtc';
import { useTransferStore } from '../store/useTransferStore';

export function useWebRTC() {
  const connectionStatus = useTransferStore((state) => state.connectionStatus);
  const transfers = useTransferStore((state) => state.transfers);

  const initRoom = useCallback((roomId: string) => {
    webrtcService.initRoom(roomId);
  }, []);

  const joinRoom = useCallback((roomId: string, secretKey: string | null) => {
    webrtcService.joinRoom(roomId, secretKey);
  }, []);

  const setSecretKey = useCallback((key: string) => {
    webrtcService.setSecretKey(key);
  }, []);

  const sendFile = useCallback((file: File) => {
    return webrtcService.sendFile(file);
  }, []);

  return {
    connectionStatus,
    transfers,
    initRoom,
    joinRoom,
    setSecretKey,
    sendFile,
  };
}
