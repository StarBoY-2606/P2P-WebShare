import { create } from 'zustand';

export interface TransferItem {
  id: string;
  name: string;
  size: number;
  progress: number;
  speed: number;
  status: 'Pending' | 'Transferring' | 'Completed' | 'Failed';
  isIncoming: boolean;
  eta?: number;
  timestamp: number;
}

interface TransferState {
  roomId: string;
  transfers: TransferItem[];
  connectionStatus: 'Disconnected' | 'Connecting' | 'Connected' | 'Failed';
  fileName: string;
  fileSize: number;
  setRoomId: (id: string) => void;
  updateConnectionStatus: (status: 'Disconnected' | 'Connecting' | 'Connected' | 'Failed') => void;
  setFileInfo: (name: string, size: number) => void;
  addTransfer: (item: TransferItem) => void;
  updateTransfer: (id: string, patch: Partial<TransferItem>) => void;
  // kept for backwards compat
  progress: number;
  speed: number;
  updateProgress: (progress: number, speed: number) => void;
  reset: () => void;
}

export const useTransferStore = create<TransferState>((set) => ({
  roomId: '',
  transfers: [],
  connectionStatus: 'Disconnected',
  fileName: '',
  fileSize: 0,
  progress: 0,
  speed: 0,

  setRoomId: (id) => set({ roomId: id }),
  updateConnectionStatus: (status) => set({ connectionStatus: status }),
  setFileInfo: (name, size) => set({ fileName: name, fileSize: size }),
  updateProgress: (progress, speed) => set({ progress, speed }),

  addTransfer: (item) =>
    set((state) => ({ transfers: [...state.transfers, item] })),

  updateTransfer: (id, patch) =>
    set((state) => ({
      transfers: state.transfers.map((t) =>
        t.id === id ? { ...t, ...patch } : t
      ),
    })),

  reset: () =>
    set({
      progress: 0,
      speed: 0,
      connectionStatus: 'Disconnected',
      fileName: '',
      fileSize: 0,
      roomId: '',
      transfers: [],
    }),
}));
