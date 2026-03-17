import { useState } from 'react';
import { useSocket } from './hooks/useSocket';
import { useSocketStore } from './store/socketStore';
import { useGameStore } from './store/gameStore';
import { useUserStore } from './store/userStore';
import { Lobby } from './components/Lobby/Lobby';
import { Table } from './components/Table/Table';

function NameEntry({ onEnter }: { onEnter: (name: string) => void }) {
  const [name, setName] = useState('');
  return (
    <div
      className="min-h-screen flex items-center justify-center"
      style={{ background: 'radial-gradient(ellipse at top, #0d1b2a 0%, #050508 100%)' }}
    >
      <div
        className="w-full max-w-sm rounded-2xl p-8 text-center"
        style={{
          background: 'linear-gradient(135deg, #0f1c2e, #0a1520)',
          border: '1px solid #1f2937',
          boxShadow: '0 25px 60px rgba(0,0,0,0.7)',
        }}
      >
        <div className="text-5xl mb-3">♠</div>
        <h1 className="text-3xl font-black text-white mb-1 tracking-wider">PokerApp</h1>
        <p className="text-gray-500 text-sm mb-8">Texas Hold'em Multijugador</p>

        <div className="space-y-4">
          <div>
            <label className="text-gray-400 text-sm block mb-1 text-left">Tu nombre</label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && name.trim() && onEnter(name.trim())}
              placeholder="Ej: JugadorPro"
              maxLength={20}
              className="w-full bg-gray-800 text-gray-200 rounded-xl px-4 py-3 text-lg outline-none border border-gray-700 focus:border-blue-500 transition-colors text-center"
              autoFocus
            />
          </div>
          <button
            onClick={() => name.trim() && onEnter(name.trim())}
            disabled={!name.trim()}
            className="w-full py-3 rounded-xl font-black text-base transition-all duration-150 active:scale-95 disabled:opacity-40 disabled:cursor-not-allowed"
            style={{
              background: 'linear-gradient(135deg, #065f46, #047857)',
              border: '1px solid #10b981',
              color: '#a7f3d0',
            }}
          >
            ENTRAR AL LOBBY
          </button>
        </div>
      </div>
    </div>
  );
}

export default function App() {
  const socket = useSocket();
  const { connected } = useSocketStore();
  const { playerName, setPlayerName } = useUserStore();
  const { gameState, roomList, currentRoomId, chatMessages, error, setError } = useGameStore();

  const handleEnter = (name: string) => {
    setPlayerName(name);
  };

  const handleJoinRoom = (roomId: string) => {
    if (!socket || !playerName) return;
    setError(null);
    socket.emit('join_room', { roomId, playerName });
  };

  const handleCreateRoom = (data: {
    roomName: string;
    maxPlayers: number;
    smallBlind: number;
    bigBlind: number;
  }) => {
    if (!socket || !playerName) return;
    setError(null);
    socket.emit('create_room', { ...data, playerName });
  };

  const handleAction = (type: string, amount?: number) => {
    if (!socket) return;
    socket.emit('player_action', { type, amount });
  };

  const handleLeave = () => {
    if (!socket) return;
    socket.emit('leave_room');
  };

  const handleChat = (message: string) => {
    if (!socket || !playerName) return;
    socket.emit('chat_message', { message, playerName });
  };

  if (!playerName) {
    return <NameEntry onEnter={handleEnter} />;
  }

  if (currentRoomId && gameState) {
    return (
      <Table
        gameState={gameState}
        myPlayerId={socket?.id ?? ''}
        playerName={playerName}
        onAction={handleAction}
        onLeave={handleLeave}
        onChat={handleChat}
        chatMessages={chatMessages}
      />
    );
  }

  return (
    <Lobby
      rooms={roomList}
      playerName={playerName}
      connected={connected}
      error={error}
      onJoinRoom={handleJoinRoom}
      onCreateRoom={handleCreateRoom}
    />
  );
}
