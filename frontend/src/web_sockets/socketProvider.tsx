// src/ws/SocketProvider.tsx
import React, { createContext, useContext, useEffect } from 'react';
import { socket } from './socket'

const SocketContext = createContext(socket);

export const useSocket = () => useContext(SocketContext);

export const SocketProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
};
