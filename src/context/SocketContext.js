// src/context/SocketContext.js

import React, { createContext, useState, useEffect, useContext } from 'react';
import io from 'socket.io-client';
import { SOCKET_URL } from '../utils/constants';
import { AuthContext } from './AuthContext';
import Toast from 'react-native-toast-message';

export const SocketContext = createContext();

export const SocketProvider = ({ children }) => {
  const [socket, setSocket] = useState(null);
  const [isConnected, setIsConnected] = useState(false);
  const { user, isLoggedIn } = useContext(AuthContext);

  useEffect(() => {
    if (isLoggedIn && user) {
      connectSocket();
    } else {
      disconnectSocket();
    }

    return () => {
      disconnectSocket();
    };
  }, [isLoggedIn, user]);

  const connectSocket = () => {
    const newSocket = io(SOCKET_URL, {
      query: { userId: user.id },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 5,
      reconnectionDelay: 3000,
    });

    newSocket.on('connect', () => {
      console.log('🔌 Socket Connected');
      setIsConnected(true);
    });

    newSocket.on('disconnect', () => {
      console.log('🔌 Socket Disconnected');
      setIsConnected(false);
    });

    // Listen for balance updates
    newSocket.on('BALANCE_UPDATED', (data) => {
      Toast.show({
        type: 'info',
        text1: '💰 Balance Updated',
        text2: `Your balance has been updated. New: LKR ${data.newBalance}`,
        position: 'top',
        visibilityTime: 5000,
      });
    });

    // Listen for new purchase deductions
    newSocket.on('PURCHASE_DEDUCTION', (data) => {
      Toast.show({
        type: 'info',
        text1: '🛒 Purchase Deduction',
        text2: `LKR ${data.amount} deducted for ${data.reason}`,
        position: 'top',
        visibilityTime: 5000,
      });
    });

    // Listen for stock updates
    newSocket.on('STOCK_UPDATED', (data) => {
      Toast.show({
        type: 'info',
        text1: '📦 Stock Updated',
        text2: data.message,
        position: 'top',
        visibilityTime: 3000,
      });
    });

    // Listen for receipt verification
    newSocket.on('RECEIPT_VERIFIED', (data) => {
      Toast.show({
        type: 'success',
        text1: '✅ Receipt Verified',
        text2: `Your receipt of LKR ${data.amount} has been verified`,
        position: 'top',
        visibilityTime: 4000,
      });
    });

    // Listen for admin messages
    newSocket.on('ADMIN_MESSAGE', (data) => {
      Toast.show({
        type: 'info',
        text1: '📢 Admin Message',
        text2: data.message,
        position: 'top',
        visibilityTime: 5000,
      });
    });

    setSocket(newSocket);
  };

  const disconnectSocket = () => {
    if (socket) {
      socket.disconnect();
      setSocket(null);
      setIsConnected(false);
    }
  };

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
};