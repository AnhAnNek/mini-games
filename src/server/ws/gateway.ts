import type { Server as HttpServer } from 'node:http';
import { Server as SocketIOServer } from 'socket.io';
import { z } from 'zod';
import type { AppEnv } from '../../config/env';
import { isAllowedOrigin, sha256Hex } from '../../common/security';
import { logger } from '../../common/logger';
import { prisma } from '../../database/prisma';
import { attachVoiceGateway } from './voice';
import {
  createDirectRoom,
  findActiveGamesForPlayer,
  findGameParticipant,
  findPlayerRoom,
  findPlayerRoomByInvite,
  joinDirectRoom,
  loadPlayerRoom,
  OnlineGameError,
  resignOnlineGame,
  submitOnlineMove,
} from '../../modules/online/online.service';
import type {
  ClientToServerEvents,
  ServerToClientEvents,
  SocketData,
} from './events';

export type ArenaSocketServer = SocketIOServer<
  ClientToServerEvents,
  ServerToClientEvents,
  Record<string, never>,
  SocketData
>;

const roomCreateSchema = z.object({
  variant: z.enum(['CHESS', 'XIANGQI']),
  isPrivate: z.boolean(),
  isRated: z.boolean(),
  initialTimeMs: z.number().int().min(0).max(7_200_000),
  incrementMs: z.number().int().min(0).max(60_000),
}).strict();

const roomJoinSchema = z.object({
  code: z.string().trim().min(4).max(12).regex(/^[A-Z0-9]+$/i),
  inviteToken: z.string().min(16).max(128).optional(),
}).strict();

const gameMoveSchema = z.object({
  gameId: z.string().min(8).max(64),
  expectedVersion: z.number().int().nonnegative(),
  requestId: z.string().min(8).max(80),
  from: z.string().regex(/^[a-i][0-9]$/),
  to: z.string().regex(/^[a-i][0-9]$/),
  promotion: z.enum(['q', 'r', 'b', 'n']).optional(),
}).strict();

const gameIdSchema = z.object({ gameId: z.string().min(8).max(64) }).strict();

function asMessage(error: unknown): string {
  return error instanceof Error ? error.message : 'Unexpected server error.';
}

function errorPayload(error: unknown) {
  if (error instanceof OnlineGameError) return { code: error.code, message: error.message };
  return { code: 'SERVER_ERROR', message: 'Unexpected server error.' };
}

export function attachSocketGateway(
  httpServer: HttpServer,
  env: AppEnv,
): ArenaSocketServer {
  const io: ArenaSocketServer = new SocketIOServer(httpServer, {
    path: '/socket.io',
    cors: {
      origin: (origin, callback) => {
        // Same-origin browser polling GETs may omit Origin.
        if (!origin) {
          callback(null, false);
          return;
        }
        if (isAllowedOrigin(origin, env.allowedOriginsList)) {
          callback(null, true);
          return;
        }
        callback(new Error('WebSocket origin rejected by allowlist'));
      },
      credentials: true,
    },
    allowRequest: (request, callback) => {
      const origin = request.headers.origin;
      const allowed = origin === undefined
        ? request.headers['sec-fetch-site'] !== 'cross-site'
        : isAllowedOrigin(origin, env.allowedOriginsList);
      callback(null, allowed);
    },
    transports: ['websocket', 'polling'],
    pingInterval: 25_000,
    pingTimeout: 20_000,
    maxHttpBufferSize: 16 * 1024,
  });

  io.use(async (socket, next) => {
    try {
      const cookieHeader = socket.request.headers.cookie;
      const tokenCookie = cookieHeader?.split(';')
        .map((part) => part.trim())
        .find((part) => part.startsWith(`${env.SESSION_COOKIE_NAME}=`));
      const sessionToken = tokenCookie
        ? decodeURIComponent(tokenCookie.slice(env.SESSION_COOKIE_NAME.length + 1))
        : undefined;
      if (!sessionToken) return next(new Error('A valid guest session is required.'));

      const session = await prisma.session.findUnique({
        where: { tokenHash: sha256Hex(sessionToken) },
        include: { user: { select: { id: true, isGuest: true } } },
      });
      if (!session || session.revokedAt || session.expiresAt <= new Date()) {
        return next(new Error('A valid guest session is required.'));
      }
      socket.data.userId = session.user.id;
      socket.data.sessionId = session.id;
      socket.data.isGuest = session.user.isGuest;
      next();
    } catch (error) {
      logger.warn('Socket session authentication failed', {
        error: error instanceof Error ? error.message : String(error),
      });
      next(new Error('Could not authenticate socket session.'));
    }
  });

  attachVoiceGateway(io);

  io.on('connection', (socket) => {
    logger.debug('Socket connected', { socketId: socket.id });

    async function notifyOpponent(roomId: string, gameId: string, userId: string, connected: boolean) {
      const peers = await io.in(roomId).fetchSockets().catch(() => []);
      if (!connected && peers.some((peer) => peer.data.userId === userId)) return;
      for (const peer of peers) {
        if (peer.data.userId !== userId) {
          peer.emit('game:player-status', { gameId, connected });
        }
      }
    }

    async function resumeRoom(roomId: string, userId: string) {
      if (!socket.connected) return false;
      await socket.join(roomId);
      try {
        const room = await loadPlayerRoom(roomId, userId);
        if (room) {
          socket.emit('room:resumed', room);
          if (room.game && !room.game.result) {
            await notifyOpponent(roomId, room.game.gameId, userId, true);
          }
          return true;
        }
        await socket.leave(roomId);
        return false;
      } catch (error) {
        await socket.leave(roomId);
        throw error;
      }
    }

    socket.on('room:resume', async (payload) => {
      const parsed = z.strictObject({ roomId: z.string().regex(/^[a-z0-9]{8,64}$/i) }).safeParse(payload);
      const userId = socket.data.userId;
      if (!parsed.success || !userId) return;
      const { roomId } = parsed.data;
      try {
        if (await findPlayerRoom(roomId, userId) && await resumeRoom(roomId, userId)) return;
        socket.emit('room:resume-denied', { roomId });
      } catch (error) {
        logger.warn('Could not resume online room', { error: asMessage(error) });
        socket.emit('room:error', errorPayload(error));
      }
    });

    socket.on('room:create', async (rawPayload) => {
      const parsed = roomCreateSchema.safeParse(rawPayload);
      if (!parsed.success) {
        socket.emit('room:error', { code: 'INVALID_PAYLOAD', message: 'Room settings are invalid.' });
        return;
      }
      if (parsed.data.isRated) {
        socket.emit('room:error', { code: 'RANKED_UNAVAILABLE', message: 'Ranked rooms are not available yet.' });
        return;
      }
      try {
        if (!socket.data.userId) throw new OnlineGameError('AUTH_REQUIRED', 'A guest session is required.');
        const room = await createDirectRoom({
          userId: socket.data.userId,
          variant: parsed.data.variant,
          initialTimeMs: parsed.data.initialTimeMs,
          incrementMs: parsed.data.incrementMs,
        });
        await socket.join(room.roomId);
        socket.emit('room:created', {
          roomId: room.roomId,
          code: room.code,
          inviteToken: room.inviteToken,
          variant: parsed.data.variant,
          side: 'FIRST',
        });
        socket.emit('room:update', { roomId: room.roomId, code: room.code, status: 'OPEN' });
      } catch (error) {
        logger.warn('Could not create online room', { socketId: socket.id, error: asMessage(error) });
        socket.emit('room:error', errorPayload(error));
      }
    });

    socket.on('room:join', async (rawPayload) => {
      const parsed = roomJoinSchema.safeParse(rawPayload);
      if (!parsed.success) {
        socket.emit('room:error', { code: 'INVALID_PAYLOAD', message: 'Room code or invite is invalid.' });
        return;
      }
      try {
        const userId = socket.data.userId;
        if (!userId) throw new OnlineGameError('AUTH_REQUIRED', 'A guest session is required.');
        const { code, inviteToken } = parsed.data;
        if (inviteToken) {
          const previous = await findPlayerRoomByInvite(code, inviteToken, userId);
          if (previous && await resumeRoom(previous.id, userId)) return;
        }
        const game = await joinDirectRoom({
          userId, code, inviteToken,
        });
        await socket.join(game.roomId);
        const roomSockets = await io.in(game.roomId).fetchSockets();
        await Promise.all(roomSockets.map((roomSocket) => Promise.resolve(roomSocket.join(game.gameId))));
        socket.emit('room:joined', {
          roomId: game.roomId,
          code: game.code,
          inviteToken: game.inviteToken,
          side: 'SECOND',
          gameId: game.gameId,
          variant: game.variant,
          initialFen: game.initialFen,
          version: game.version,
          firstRemainingMs: game.firstRemainingMs,
          secondRemainingMs: game.secondRemainingMs,
        });
        io.to(game.roomId).emit('room:update', { roomId: game.roomId, code: game.code, status: 'IN_GAME' });
        io.to(game.roomId).emit('game:start', {
          gameId: game.gameId,
          variant: game.variant,
          initialFen: game.initialFen,
          version: game.version,
          firstRemainingMs: game.firstRemainingMs,
          secondRemainingMs: game.secondRemainingMs,
        });
      } catch (error) {
        logger.warn('Could not join online room', { socketId: socket.id, error: asMessage(error) });
        socket.emit('room:error', errorPayload(error));
      }
    });

    socket.on('game:move', async (rawPayload) => {
      const parsed = gameMoveSchema.safeParse(rawPayload);
      if (!parsed.success || !socket.data.userId) {
        socket.emit('game:move:rejected', {
          gameId: typeof rawPayload?.gameId === 'string' ? rawPayload.gameId : '',
          requestId: typeof rawPayload?.requestId === 'string' ? rawPayload.requestId : '',
          code: 'INVALID_PAYLOAD',
          message: 'Move payload is invalid.',
        });
        return;
      }

      try {
        const move = await submitOnlineMove({ ...parsed.data, userId: socket.data.userId });
        const participant = await findGameParticipant(parsed.data.gameId, socket.data.userId);
        const roomId = participant?.game.roomId;
        if (!roomId) throw new OnlineGameError('ROOM_NOT_FOUND', 'Game room is no longer available.');

        if (move.timedOut) {
          io.to(roomId).emit('game:finish', {
            gameId: parsed.data.gameId,
            result: move.result,
            terminationReason: move.terminationReason,
          });
          return;
        }

        io.to(roomId).emit('game:move:accepted', {
          gameId: move.gameId,
          version: move.version,
          ply: move.ply,
          uciMove: move.uciMove,
          notation: move.notation,
          fenAfter: move.fenAfter,
          firstRemainingMs: move.firstRemainingMs,
          secondRemainingMs: move.secondRemainingMs,
          currentTurn: move.currentTurn,
          isCheck: move.isCheck,
        });
        io.to(roomId).emit('game:state', {
          gameId: move.gameId,
          variant: move.variant,
          currentFen: move.fenAfter,
          currentTurn: move.currentTurn,
          version: move.version,
          firstRemainingMs: move.firstRemainingMs,
          secondRemainingMs: move.secondRemainingMs,
        });
        if (move.termination) {
          io.to(roomId).emit('game:finish', {
            gameId: move.gameId,
            result: move.termination.result,
            terminationReason: move.termination.reason,
          });
        }
      } catch (error) {
        logger.warn('Online move failed', { socketId: socket.id, error: asMessage(error) });
        const rejection = errorPayload(error);
        socket.emit('game:move:rejected', {
          gameId: parsed.data.gameId,
          requestId: parsed.data.requestId,
          code: rejection.code,
          message: rejection.message,
        });
      }
    });

    socket.on('game:resign', async (rawPayload) => {
      const parsed = gameIdSchema.safeParse(rawPayload);
      if (!parsed.success || !socket.data.userId) return;
      try {
        const result = await resignOnlineGame(parsed.data.gameId, socket.data.userId);
        if (!result.roomId) return;
        io.to(result.roomId).emit('game:finish', {
          gameId: parsed.data.gameId,
          result: result.result,
          terminationReason: result.terminationReason,
        });
      } catch (error) {
        socket.emit('room:error', errorPayload(error));
      }
    });

    socket.on('disconnect', async (reason) => {
      logger.debug('Socket disconnected', { socketId: socket.id, reason });
      const userId = socket.data.userId;
      if (!userId) return;
      const games = await findActiveGamesForPlayer(userId).catch(() => []);
      for (const game of games) {
        if (game.roomId) await notifyOpponent(game.roomId, game.id, userId, false);
      }
    });
  });

  return io;
}
