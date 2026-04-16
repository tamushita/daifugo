import { io } from 'socket.io-client';

// dev: Viteプロキシ経由でlocalhost:3001に転送
// prod: 同オリジンのサーバーに接続
const URL = import.meta.env.DEV ? 'http://localhost:3001' : window.location.origin;

export const socket = io(URL, {
  autoConnect: false,
});
