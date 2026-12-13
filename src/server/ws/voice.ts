import { randomUUID } from 'node:crypto';
import { z } from 'zod';
import type { PlayerSide } from '../../core/game/types';
import { findGameParticipant } from '../../modules/online/online.service';
import type { VoiceRegistration } from './events';
import type { ArenaSocketServer } from './gateway';

const gameId = z.string().min(8).max(64);
const registrationSchema = z.strictObject({ gameId, registrationId: z.uuid() });
const signalFields = { gameId, callId: z.uuid() };
const signalSchema = z.discriminatedUnion('kind', [
  z.strictObject({
    ...signalFields, kind: z.literal('offer'),
    data: z.strictObject({ type: z.literal('offer'), sdp: z.string().min(1).max(12_000) }),
  }),
  z.strictObject({
    ...signalFields, kind: z.literal('answer'),
    data: z.strictObject({ type: z.literal('answer'), sdp: z.string().min(1).max(12_000) }),
  }),
  z.strictObject({
    ...signalFields, kind: z.literal('ice-candidate'),
    data: z.strictObject({
      candidate: z.string().min(1).max(2048),
      sdpMid: z.string().max(64).nullish(),
      sdpMLineIndex: z.number().int().min(0).max(64).nullish(),
      usernameFragment: z.string().max(256).nullish(),
    }),
  }),
]);

interface VoicePlayer extends VoiceRegistration {
  socketId: string;
  side: PlayerSide;
}

interface VoiceRoom {
  players: Partial<Record<PlayerSide, VoicePlayer>>;
  callId?: string;
}

function otherSide(side: PlayerSide): PlayerSide {
  return side === 'FIRST' ? 'SECOND' : 'FIRST';
}

export function attachVoiceGateway(io: ArenaSocketServer) {
  const rooms = new Map<string, VoiceRoom>();

  function removePlayer(player: VoicePlayer) {
    const room = rooms.get(player.gameId);
    if (!room || room.players[player.side] !== player) return;

    if (room.callId) {
      const event = { gameId: player.gameId, callId: room.callId };
      for (const member of Object.values(room.players)) {
        io.sockets.sockets.get(member.socketId)?.emit('voice:peer-left', event);
      }
      room.callId = undefined;
    }
    delete room.players[player.side];
    if (Object.keys(room.players).length === 0) rooms.delete(player.gameId);
  }

  io.on('connection', (socket) => {
    let requested: VoiceRegistration | null = null;
    let player: VoicePlayer | null = null;

    socket.on('voice:ready', async (payload) => {
      const parsed = registrationSchema.safeParse(payload);
      const userId = socket.data.userId;
      if (!parsed.success || !userId) return;
      const registration = parsed.data;
      requested = registration;

      const participant = await findGameParticipant(registration.gameId, userId).catch(() => null);
      if (!socket.connected || requested !== registration) return;
      const game = participant?.game;
      if (!participant || game?.mode !== 'ONLINE' || game.status !== 'ACTIVE' || !game.roomId
        || !socket.rooms.has(game.roomId)) {
        socket.emit('voice:error', registration);
        return;
      }

      if (player) removePlayer(player);
      const room = rooms.get(registration.gameId) ?? { players: {} };
      const previous = room.players[participant.side];
      if (previous) removePlayer(previous);
      player = { ...registration, socketId: socket.id, side: participant.side };
      room.players[participant.side] = player;
      rooms.set(registration.gameId, room);

      const opponent = room.players[otherSide(player.side)];
      if (!opponent) return;
      const callId = randomUUID();
      room.callId = callId;
      // Send both registrations before either side can send signaling for the new call.
      for (const member of [player, opponent]) {
        io.sockets.sockets.get(member.socketId)?.emit('voice:start', {
          gameId: member.gameId,
          registrationId: member.registrationId,
          callId,
          initiator: member.side === 'FIRST',
        });
      }
    });

    socket.on('voice:signal', (payload) => {
      const parsed = signalSchema.safeParse(payload);
      if (!parsed.success || !player || parsed.data.gameId !== player.gameId) return;
      const room = rooms.get(player.gameId);
      if (!room || room.players[player.side] !== player || room.callId !== parsed.data.callId) return;
      if ((parsed.data.kind === 'offer' && player.side !== 'FIRST')
        || (parsed.data.kind === 'answer' && player.side !== 'SECOND')) return;
      const opponent = room.players[otherSide(player.side)];
      if (opponent) io.sockets.sockets.get(opponent.socketId)?.emit('voice:signal', parsed.data);
    });

    socket.on('voice:leave', (payload) => {
      const parsed = registrationSchema.safeParse(payload);
      if (!parsed.success || requested?.registrationId !== parsed.data.registrationId
        || requested.gameId !== parsed.data.gameId) return;
      requested = null;
      if (player) removePlayer(player);
      player = null;
    });

    socket.on('disconnect', () => {
      requested = null;
      if (player) removePlayer(player);
      player = null;
    });
  });
}
