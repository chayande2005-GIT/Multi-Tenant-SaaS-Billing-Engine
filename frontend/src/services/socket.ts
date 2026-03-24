import { io, Socket } from 'socket.io-client';
import { ActivityEvent, Notification } from '../types';

class SocketService {
  private socket: Socket | null = null;

  connect() {
    this.socket = io(import.meta.env.VITE_SOCKET_URL || 'http://localhost:3001', {
      withCredentials: true,
    });

    this.socket.on('connect', () => {
      console.log('Connected to server');
    });

    this.socket.on('disconnect', () => {
      console.log('Disconnected from server');
    });
  }

  disconnect() {
    if (this.socket) {
      this.socket.disconnect();
      this.socket = null;
    }
  }

  joinRooms(rooms: string[]) {
    if (this.socket) {
      this.socket.emit('join', rooms);
    }
  }

  leaveRooms(rooms: string[]) {
    if (this.socket) {
      this.socket.emit('leave', rooms);
    }
  }

  onActivity(callback: (event: ActivityEvent) => void) {
    if (this.socket) {
      this.socket.on('activity', callback);
    }
  }

  onNotification(callback: (notification: Notification) => void) {
    if (this.socket) {
      this.socket.on('notification', callback);
    }
  }

  offActivity() {
    if (this.socket) {
      this.socket.off('activity');
    }
  }

  offNotification() {
    if (this.socket) {
      this.socket.off('notification');
    }
  }
}

export const socketService = new SocketService();