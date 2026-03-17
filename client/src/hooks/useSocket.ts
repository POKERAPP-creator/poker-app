import { useEffect } from 'react';
import { useSocketStore } from '../store/socketStore';
import { useGameStore } from '../store/gameStore';
import { useUserStore } from '../store/userStore';
import { GameState, RoomInfo, ChatMessage } from '../types';

export function useSocket() {
  const { socket, connect } = useSocketStore();
  const { setGameState, setRoomList, addChatMessage, setCurrentRoom, setError, reset } =
    useGameStore();
  const { setPlayerId } = useUserStore();

  useEffect(() => {
    connect();
  }, [connect]);

  useEffect(() => {
    if (!socket) return;

    socket.on('game_state_update', (state: GameState) => setGameState(state));
    socket.on('room_list', (rooms: RoomInfo[]) => setRoomList(rooms));
    socket.on('chat_message', (msg: ChatMessage) => addChatMessage(msg));
    socket.on('error', (data: { message: string }) => setError(data.message));

    socket.on('joined_room', (data: { roomId: string; playerId: string }) => {
      setCurrentRoom(data.roomId);
      setPlayerId(data.playerId);
      setError(null);
    });

    socket.on('left_room', () => {
      reset();
    });

    return () => {
      socket.off('game_state_update');
      socket.off('room_list');
      socket.off('chat_message');
      socket.off('error');
      socket.off('joined_room');
      socket.off('left_room');
    };
  }, [socket, setGameState, setRoomList, addChatMessage, setCurrentRoom, setPlayerId, setError, reset]);

  return socket;
}
