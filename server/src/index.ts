import express from 'express';
import { createServer } from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import path from 'path';
import { RoomManager } from './rooms/RoomManager';
import { registerHandlers } from './socket/handlers';
import { GameState, PlayerState } from './types';

const app = express();
const isProd = process.env.NODE_ENV === 'production';

app.use(cors());
app.use(express.json());

// Serve React client in production
if (isProd) {
  const clientDist = path.join(process.cwd(), 'client', 'dist');
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'));
  });
}

const httpServer = createServer(app);
const io = new Server(httpServer, {
  cors: { origin: '*', methods: ['GET', 'POST'] },
});

function broadcastGameState(roomId: string, state: GameState): void {
  const sockets = io.sockets.sockets;

  for (const player of state.players) {
    const sock = sockets.get(player.id);
    if (!sock) continue;

    const personalState: GameState = {
      ...state,
      players: state.players.map((p): PlayerState => {
        if (p.id === player.id || state.phase === 'showdown') return { ...p };
        return { ...p, holeCards: [] };
      }),
    };

    sock.emit('game_state_update', personalState);
  }
}

const roomManager = new RoomManager((roomId, state) => {
  broadcastGameState(roomId, state);
});

io.on('connection', (socket) => {
  console.log(`[+] Connected: ${socket.id}`);
  socket.emit('room_list', roomManager.getRoomList());
  registerHandlers(io, socket, roomManager);
});

const PORT = process.env.PORT ?? 3001;
httpServer.listen(PORT, () => {
  console.log(`Poker server on http://localhost:${PORT}`);
});
