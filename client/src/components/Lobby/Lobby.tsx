import { useState } from 'react';
import { RoomInfo } from '../../types';

interface LobbyProps {
  rooms: RoomInfo[];
  playerName: string;
  connected: boolean;
  error: string | null;
  onJoinRoom: (roomId: string) => void;
  onCreateRoom: (data: {
    roomName: string;
    maxPlayers: number;
    smallBlind: number;
    bigBlind: number;
  }) => void;
}

const PHASE_LABEL: Record<string, string> = {
  waiting: 'Esperando',
  preflop: 'En juego',
  flop: 'En juego',
  turn: 'En juego',
  river: 'En juego',
  showdown: 'En juego',
};

export function Lobby({ rooms, playerName, connected, error, onJoinRoom, onCreateRoom }: LobbyProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    roomName: `Mesa de ${playerName}`,
    maxPlayers: 6,
    smallBlind: 5,
    bigBlind: 10,
  });

  const handleCreate = () => {
    onCreateRoom(form);
    setShowCreate(false);
  };

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{
        background: 'radial-gradient(ellipse at top, #0d1b2a 0%, #050508 100%)',
      }}
    >
      {/* Header */}
      <header
        className="flex items-center justify-between px-8 py-4"
        style={{ borderBottom: '1px solid #1f2937' }}
      >
        <div className="flex items-center gap-3">
          <span className="text-4xl">♠</span>
          <div>
            <h1 className="text-2xl font-black text-white tracking-wider">PokerApp</h1>
            <p className="text-gray-500 text-xs">Texas Hold'em Multijugador</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div
            className={`w-2 h-2 rounded-full ${connected ? 'bg-green-400' : 'bg-red-400'}`}
          />
          <span className="text-gray-400 text-sm">
            {connected ? `Conectado como ` : 'Desconectado'}
            {connected && <span className="text-blue-300 font-semibold">{playerName}</span>}
          </span>
        </div>
      </header>

      <main className="flex-1 px-8 py-6 max-w-5xl mx-auto w-full">
        {/* Error */}
        {error && (
          <div className="mb-4 px-4 py-3 bg-red-900/50 border border-red-700 rounded-lg text-red-300 text-sm">
            {error}
          </div>
        )}

        {/* Rooms header */}
        <div className="flex items-center justify-between mb-6">
          <h2 className="text-xl font-bold text-gray-200">Mesas disponibles</h2>
          <button
            onClick={() => setShowCreate(true)}
            className="px-5 py-2 rounded-lg font-bold text-sm transition-all duration-150 active:scale-95"
            style={{
              background: 'linear-gradient(135deg, #065f46, #047857)',
              border: '1px solid #10b981',
              color: '#a7f3d0',
            }}
          >
            + Crear mesa
          </button>
        </div>

        {/* Room list */}
        {rooms.length === 0 ? (
          <div
            className="flex flex-col items-center justify-center py-20 rounded-2xl"
            style={{ border: '2px dashed #1f2937' }}
          >
            <span className="text-6xl mb-4">♠♥♦♣</span>
            <p className="text-gray-500 text-lg">No hay mesas activas</p>
            <p className="text-gray-600 text-sm mt-1">Crea una mesa para empezar a jugar</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {rooms.map((room) => (
              <div
                key={room.id}
                className="rounded-xl p-4 transition-all duration-200 hover:scale-[1.02]"
                style={{
                  background: 'linear-gradient(135deg, #0f1c2e, #0a1520)',
                  border: '1px solid #1f2937',
                }}
              >
                <div className="flex items-start justify-between mb-3">
                  <h3 className="font-bold text-gray-200 text-base truncate max-w-[160px]">
                    {room.name}
                  </h3>
                  <span
                    className="text-xs font-bold px-2 py-0.5 rounded"
                    style={{
                      background:
                        room.phase === 'waiting'
                          ? 'rgba(34,197,94,0.15)'
                          : 'rgba(239,68,68,0.15)',
                      color: room.phase === 'waiting' ? '#4ade80' : '#f87171',
                      border: `1px solid ${room.phase === 'waiting' ? '#16a34a' : '#dc2626'}`,
                    }}
                  >
                    {PHASE_LABEL[room.phase]}
                  </span>
                </div>

                <div className="space-y-1 mb-3">
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Jugadores</span>
                    <span className="text-gray-300">
                      {room.playerCount}/{room.maxPlayers}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-gray-500">Blinds</span>
                    <span className="text-yellow-400 font-semibold">
                      ${room.smallBlind}/${room.bigBlind}
                    </span>
                  </div>
                </div>

                {/* Players bar */}
                <div className="w-full bg-gray-800 rounded-full h-1.5 mb-3">
                  <div
                    className="bg-blue-500 h-1.5 rounded-full transition-all"
                    style={{ width: `${(room.playerCount / room.maxPlayers) * 100}%` }}
                  />
                </div>

                <button
                  onClick={() => onJoinRoom(room.id)}
                  disabled={room.playerCount >= room.maxPlayers}
                  className="w-full py-2 rounded-lg font-bold text-sm transition-all duration-150 disabled:opacity-40 disabled:cursor-not-allowed"
                  style={{
                    background:
                      room.playerCount >= room.maxPlayers
                        ? '#374151'
                        : 'linear-gradient(135deg, #1e3a5f, #1d4ed8)',
                    border:
                      room.playerCount >= room.maxPlayers ? '1px solid #4b5563' : '1px solid #3b82f6',
                    color: room.playerCount >= room.maxPlayers ? '#6b7280' : '#bfdbfe',
                  }}
                >
                  {room.playerCount >= room.maxPlayers ? 'Mesa llena' : 'Unirse'}
                </button>
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Create room modal */}
      {showCreate && (
        <div className="fixed inset-0 flex items-center justify-center z-50 bg-black/70 backdrop-blur-sm">
          <div
            className="w-full max-w-md rounded-2xl p-6"
            style={{
              background: 'linear-gradient(135deg, #0f1c2e, #0a1520)',
              border: '1px solid #374151',
            }}
          >
            <h2 className="text-xl font-bold text-white mb-5">Crear nueva mesa</h2>

            <div className="space-y-4">
              <div>
                <label className="text-gray-400 text-sm mb-1 block">Nombre de la mesa</label>
                <input
                  type="text"
                  value={form.roomName}
                  onChange={(e) => setForm({ ...form, roomName: e.target.value })}
                  className="w-full bg-gray-800 text-gray-200 rounded-lg px-3 py-2 outline-none border border-gray-700 focus:border-blue-500 transition-colors"
                  maxLength={40}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-gray-400 text-sm mb-1 block">Asientos (2-9)</label>
                  <input
                    type="number"
                    min={2}
                    max={9}
                    value={form.maxPlayers}
                    onChange={(e) =>
                      setForm({ ...form, maxPlayers: Math.min(9, Math.max(2, Number(e.target.value))) })
                    }
                    className="w-full bg-gray-800 text-gray-200 rounded-lg px-3 py-2 outline-none border border-gray-700 focus:border-blue-500 transition-colors"
                  />
                </div>
                <div>
                  <label className="text-gray-400 text-sm mb-1 block">Small Blind</label>
                  <input
                    type="number"
                    min={1}
                    value={form.smallBlind}
                    onChange={(e) => setForm({ ...form, smallBlind: Number(e.target.value) })}
                    className="w-full bg-gray-800 text-gray-200 rounded-lg px-3 py-2 outline-none border border-gray-700 focus:border-blue-500 transition-colors"
                  />
                </div>
              </div>

              <div>
                <label className="text-gray-400 text-sm mb-1 block">Big Blind</label>
                <input
                  type="number"
                  min={2}
                  value={form.bigBlind}
                  onChange={(e) => setForm({ ...form, bigBlind: Number(e.target.value) })}
                  className="w-full bg-gray-800 text-gray-200 rounded-lg px-3 py-2 outline-none border border-gray-700 focus:border-blue-500 transition-colors"
                />
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setShowCreate(false)}
                className="flex-1 py-2.5 rounded-lg font-bold text-sm bg-gray-800 hover:bg-gray-700 text-gray-300 border border-gray-700 transition-colors"
              >
                Cancelar
              </button>
              <button
                onClick={handleCreate}
                className="flex-1 py-2.5 rounded-lg font-bold text-sm transition-all"
                style={{
                  background: 'linear-gradient(135deg, #065f46, #047857)',
                  border: '1px solid #10b981',
                  color: '#a7f3d0',
                }}
              >
                Crear mesa
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
