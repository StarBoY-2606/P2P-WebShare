import React from 'react';
import ReactDOM from 'react-dom/client';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { Home } from './pages/Home';
import { Room } from './pages/Room';
import './index.css';

// FIX (Bug 11): StrictMode is restored. The double-mount issue is solved
// by two cooperating guards:
//   1. Room.tsx — initializedRef prevents initRoom/joinRoom from running
//      twice within the same component lifetime (survives the unmount/remount
//      cycle because refs are not reset by StrictMode remounts).
//   2. WebRTCManager.initRoom / joinRoom — idempotency guard on the singleton
//      itself so repeated calls with the same roomId are no-ops even if
//      something bypasses the ref guard.
ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/room/:roomId" element={<Room />} />
      </Routes>
    </BrowserRouter>
  </React.StrictMode>
);
