import { Server, Socket } from 'socket.io';
import { RoomManager } from '../rooms/RoomManager';
import { PlayerAction } from '../types';

export function registerHandlers(io: Server, socket: Socket, roomManager: RoomManager): void {
  const playerId = socket.id;

  socket.on('get_rooms', () => {
    socket.emit('room_list', roomManager.getRoomList());
  });

  socket.on(
    'create_room',
    (data: {
      roomName: string;
      maxPlayers: number;
      smallBlind: number;
      bigBlind: number;
      playerName: string;
    }) => {
      const room = roomManager.createRoom(
        data.roomName || 'Mesa sin nombre',
        Math.min(Math.max(data.maxPlayers ?? 6, 2), 9),
        data.smallBlind ?? 5,
        data.bigBlind ?? 10
      );
      socket.join(room.id);
      const seatIndex = room.addPlayer(playerId, data.playerName, socket.id);
      if (seatIndex === null) {
        socket.emit('error', { message: 'No se pudo unir a la sala' });
        return;
      }
      socket.emit('joined_room', { roomId: room.id, playerId, seatIndex });
      io.emit('room_list', roomManager.getRoomList());
    }
  );

  socket.on('join_room', (data: { roomId: string; playerName: string }) => {
    const room = roomManager.getRoom(data.roomId);
    if (!room) {
      socket.emit('error', { message: 'Sala no encontrada' });
      return;
    }
    if (room.isFull()) {
      socket.emit('error', { message: 'La sala está llena' });
      return;
    }
    socket.join(data.roomId);
    const seatIndex = room.addPlayer(playerId, data.playerName, socket.id);
    if (seatIndex === null) {
      socket.emit('error', { message: 'No hay asientos disponibles' });
      return;
    }
    socket.emit('joined_room', { roomId: data.roomId, playerId, seatIndex });
    io.emit('room_list', roomManager.getRoomList());
  });

  socket.on('leave_room', () => {
    const room = roomManager.findPlayerRoom(playerId);
    if (!room) return;
    room.removePlayer(playerId);
    socket.leave(room.id);
    if (room.isEmpty()) roomManager.deleteRoom(room.id);
    socket.emit('left_room');
    io.emit('room_list', roomManager.getRoomList());
  });

  socket.on('player_action', (action: PlayerAction) => {
    const room = roomManager.findPlayerRoom(playerId);
    if (!room) return;
    room.handleAction(playerId, action);
  });

  socket.on('chat_message', (data: { message: string; playerName: string }) => {
    const room = roomManager.findPlayerRoom(playerId);
    if (!room) return;
    io.to(room.id).emit('chat_message', {
      playerName: data.playerName,
      message: data.message,
      timestamp: Date.now(),
    });
  });

  socket.on('disconnect', () => {
    const room = roomManager.findPlayerRoom(playerId);
    if (!room) return;
    room.removePlayer(playerId);
    if (room.isEmpty()) roomManager.deleteRoom(room.id);
    io.emit('room_list', roomManager.getRoomList());
    roomManager.cleanEmptyRooms();
  });
}
