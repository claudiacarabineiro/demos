import { io } from 'socket.io-client';

// Connect to backend — use same origin when deployed, fallback to localhost in dev
const backendUrl =
  typeof window !== 'undefined' && window.location.hostname !== 'localhost'
    ? window.location.origin
    : 'http://localhost:3001';

const socket = io(backendUrl, {
  transports: ['websocket', 'polling'],
  reconnectionAttempts: 10,
  reconnectionDelay: 2000,
});

export default socket;
