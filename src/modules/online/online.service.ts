import { randomBytes } from 'node:crypto';
import type { GameResult, GameVariant, PlayerSide } from '../../core/game/types';
import { applyLegalChessMove } from '../../core/chess';
import { INITIAL_FEN } from '../../core/game/board';
import { applyLegalXiangqiMove } from '../../core/xiangqi';
import { prisma } from '../../database/prisma';
import { calculateAuthoritativeClock } from '../../core/game/clock';

function playerRoomMembership(userId: string) {
  return [{ hostUserId: userId }, { games: { some: { participants: { some: { userId } } } } }];
}

export async function findPlayerRoom(roomId: string, userId: string) {
  return prisma.gameRoom.findFirst({
    where: {
      id: roomId, isRated: false,
      OR: playerRoomMembership(userId),
    },
    select: { id: true },
  });
}

export async function findPlayerRoomByInvite(code: string, inviteToken: string, userId: string) {
  const room = await prisma.gameRoom.findFirst({
    where: {
      code: code.toUpperCase(), isRated: false, isPrivate: true,
      OR: playerRoomMembership(userId),
    },
    select: { id: true, inviteToken: true },
  });
  return room?.inviteToken === inviteToken ? { id: room.id } : null;
}

export async function loadPlayerRoom(roomId: string, userId: string) {
  const room = await prisma.gameRoom.findUnique({
    where: { id: roomId },
    include: { games: {
      where: { mode: 'ONLINE' },
      orderBy: { createdAt: 'desc' },
      take: 1,
      include: {
        participants: { where: { userId }, select: { side: true } },
        moves: { orderBy: { ply: 'asc' }, select: { notation: true } },
      },
    } },
  });
  if (!room || room.isRated) return null;
  const game = room.games[0];
  const side = game ? game.participants[0]?.side
    : room.hostUserId === userId && room.status === 'OPEN' ? 'FIRST' : undefined;
  if (!side) return null;

  const clock = game?.status === 'ACTIVE' && game.lastMoveAt
    ? calculateAuthoritativeClock({
      category: game.timeControlCategory,
      firstRemainingMs: game.firstRemainingMs,
      secondRemainingMs: game.secondRemainingMs,
      incrementMs: game.incrementMs,
      activeTurn: game.currentTurn,
      lastTickAtMs: game.lastMoveAt.getTime(),
    }, Date.now(), false)
    : game;

  return {
    roomId: room.id,
    code: room.code,
    variant: room.variant,
    side,
    inviteToken: room.isPrivate ? room.inviteToken : undefined,
    game: game && clock ? {
      gameId: game.id,
      fen: game.currentFen,
      initialFen: game.initialFen,
      version: game.version,
      initialTimeMs: game.initialTimeMs,
      firstRemainingMs: clock.firstRemainingMs,
      secondRemainingMs: clock.secondRemainingMs,
      moves: game.moves.map(({ notation }) => notation),
      result: game.result,
      terminationReason: game.terminationReason,
    } : undefined,
  };
}

const ROOM_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';

export class OnlineGameError extends Error {
  constructor(
    readonly code: string,
    message: string,
  ) {
    super(message);
    this.name = 'OnlineGameError';
  }
}

function randomRoomCode(length = 6): string {
  const bytes = randomBytes(length);
  return Array.from(bytes, (byte) => ROOM_ALPHABET[byte % ROOM_ALPHABET.length]).join('');
}

export async function createDirectRoom(input: {
  userId: string;
  variant: GameVariant;
  initialTimeMs: number;
  incrementMs: number;
}): Promise<{ roomId: string; code: string; inviteToken: string }> {
  for (let attempt = 0; attempt < 5; attempt += 1) {
    const code = randomRoomCode();
    const inviteToken = randomBytes(24).toString('base64url');
    try {
      const room = await prisma.gameRoom.create({
        data: {
          code,
          inviteToken,
          hostUserId: input.userId,
          variant: input.variant,
          isPrivate: true,
          timeControlCategory: input.initialTimeMs === 0 ? 'UNLIMITED' : 'RAPID',
          initialTimeMs: input.initialTimeMs,
          incrementMs: input.incrementMs,
        },
        select: { id: true, code: true, inviteToken: true },
      });
      return { roomId: room.id, code: room.code, inviteToken: room.inviteToken };
    } catch (error) {
      if (attempt === 4) throw error;
    }
  }

  throw new OnlineGameError('ROOM_CREATE_FAILED', 'Could not create a room. Try again.');
}

export async function joinDirectRoom(input: {
  userId: string;
  code: string;
  inviteToken?: string;
}): Promise<{
  roomId: string;
  code: string;
  inviteToken?: string;
  gameId: string;
  variant: GameVariant;
  initialFen: string;
  version: number;
  firstRemainingMs: number;
  secondRemainingMs: number;
}> {
  return prisma.$transaction(async (tx) => {
    const room = await tx.gameRoom.findUnique({ where: { code: input.code.toUpperCase() } });
    if (!room || room.status !== 'OPEN' || room.isRated) {
      throw new OnlineGameError('ROOM_NOT_AVAILABLE', 'Room not found or already full.');
    }
    if (room.isPrivate && room.inviteToken !== input.inviteToken) {
      throw new OnlineGameError('INVALID_INVITE', 'This invite link is invalid.');
    }
    if (room.hostUserId === input.userId) {
      throw new OnlineGameError('HOST_CANNOT_JOIN', 'Open this invite from another browser or device.');
    }
    const claimed = await tx.gameRoom.updateMany({
      where: { id: room.id, status: 'OPEN' },
      data: { status: 'IN_GAME' },
    });
    if (claimed.count !== 1) {
      throw new OnlineGameError('ROOM_NOT_AVAILABLE', 'Room not found or already full.');
    }

    const now = new Date();
    const game = await tx.game.create({
      data: {
        roomId: room.id,
        variant: room.variant,
        mode: 'ONLINE',
        isRated: false,
        status: 'ACTIVE',
        initialFen: INITIAL_FEN[room.variant],
        currentFen: INITIAL_FEN[room.variant],
        currentTurn: 'FIRST',
        timeControlCategory: room.timeControlCategory,
        initialTimeMs: room.initialTimeMs,
        incrementMs: room.incrementMs,
        firstRemainingMs: room.initialTimeMs,
        secondRemainingMs: room.initialTimeMs,
        lastMoveAt: now,
        startedAt: now,
      },
      select: {
        id: true,
        variant: true,
        initialFen: true,
        version: true,
        firstRemainingMs: true,
        secondRemainingMs: true,
      },
    });

    await tx.gameParticipant.createMany({
      data: [
        { gameId: game.id, userId: room.hostUserId, side: 'FIRST' },
        { gameId: game.id, userId: input.userId, side: 'SECOND' },
      ],
    });

    return {
      roomId: room.id,
      code: room.code,
      inviteToken: room.isPrivate ? room.inviteToken : undefined,
      gameId: game.id,
      variant: game.variant,
      initialFen: game.initialFen,
      version: game.version,
      firstRemainingMs: game.firstRemainingMs,
      secondRemainingMs: game.secondRemainingMs,
    };
  });
}

export async function submitOnlineMove(input: {
  gameId: string;
  userId: string;
  expectedVersion: number;
  requestId: string;
  from: string;
  to: string;
  promotion?: 'q' | 'r' | 'b' | 'n';
}) {
  return prisma.$transaction(async (tx) => {
    const game = await tx.game.findUnique({
      where: { id: input.gameId },
      include: { participants: true },
    });
    if (!game || game.mode !== 'ONLINE' || game.status !== 'ACTIVE') {
      throw new OnlineGameError('GAME_NOT_ACTIVE', 'This game is no longer active.');
    }
    const participant = game.participants.find((entry) => entry.userId === input.userId);
    if (!participant) throw new OnlineGameError('NOT_A_PLAYER', 'You are not a player in this game.');
    if (game.version !== input.expectedVersion) {
      throw new OnlineGameError('VERSION_CONFLICT', 'The board has changed. Reload the current position.');
    }
    if (participant.side !== game.currentTurn) {
      throw new OnlineGameError('NOT_YOUR_TURN', 'Wait for your opponent to move.');
    }

    const now = new Date();
    const elapsedMs = game.lastMoveAt ? Math.max(0, now.getTime() - game.lastMoveAt.getTime()) : 0;
    const moverTime = participant.side === 'FIRST' ? game.firstRemainingMs : game.secondRemainingMs;
    if (game.initialTimeMs > 0 && elapsedMs >= moverTime) {
      const timeoutResult: GameResult = participant.side === 'FIRST' ? 'SECOND_WIN' : 'FIRST_WIN';
      const timedOut = await tx.game.updateMany({
        where: { id: game.id, status: 'ACTIVE', version: input.expectedVersion },
        data: {
          status: 'COMPLETED',
          result: timeoutResult,
          terminationReason: 'TIMEOUT',
          endedAt: now,
          version: { increment: 1 },
        },
      });
      if (timedOut.count !== 1) {
        throw new OnlineGameError('VERSION_CONFLICT', 'The game has already changed.');
      }
      if (game.roomId) await tx.gameRoom.update({ where: { id: game.roomId }, data: { status: 'CLOSED' } });
      return {
        timedOut: true as const,
        result: timeoutResult,
        terminationReason: 'TIMEOUT' as const,
        version: game.version + 1,
      };
    }

    // Xiangqi repetition needs the positions since the last capture, before the current FEN.
    const halfmoves = game.variant === 'XIANGQI' ? Number(game.currentFen.split(' ')[4]) : 0;
    const previousMoves = halfmoves >= 3 ? await tx.gameMove.findMany({
      where: { gameId: game.id, ply: { gte: Math.max(1, game.version - halfmoves), lt: game.version } },
      orderBy: { ply: 'asc' },
      select: { fenAfter: true },
    }) : [];
    const previousFens = previousMoves.map(({ fenAfter }) => fenAfter);
    if (game.variant === 'XIANGQI' && game.version === halfmoves && halfmoves >= 3) {
      previousFens.unshift(game.initialFen);
    }

    let application: ReturnType<typeof applyLegalChessMove>;
    try {
      application = game.variant === 'XIANGQI'
        ? applyLegalXiangqiMove(game.currentFen, input, previousFens)
        : applyLegalChessMove({ ...input, fen: game.currentFen });
    } catch {
      throw new OnlineGameError('ILLEGAL_MOVE', 'That move is not legal.');
    }

    const remainingAfterElapsed = Math.max(0, moverTime - elapsedMs);
    const moverRemaining = game.initialTimeMs === 0
      ? 0
      : remainingAfterElapsed + game.incrementMs;
    const firstRemainingMs = participant.side === 'FIRST' ? moverRemaining : game.firstRemainingMs;
    const secondRemainingMs = participant.side === 'SECOND' ? moverRemaining : game.secondRemainingMs;
    const termination = application.termination;
    const nextSide: PlayerSide = application.sideToMove;
    const version = game.version + 1;

    const updated = await tx.game.updateMany({
      where: {
        id: game.id,
        status: 'ACTIVE',
        version: input.expectedVersion,
        currentTurn: participant.side,
      },
      data: {
        currentFen: application.fenAfter,
        currentTurn: nextSide,
        firstRemainingMs,
        secondRemainingMs,
        lastMoveAt: now,
        version: { increment: 1 },
        ...(termination
          ? { status: 'COMPLETED' as const, result: termination.result, terminationReason: termination.reason, endedAt: now }
          : {}),
      },
    });
    if (updated.count !== 1) throw new OnlineGameError('VERSION_CONFLICT', 'The board has changed. Reload the current position.');

    await tx.gameMove.create({
      data: {
        gameId: game.id,
        ply: version,
        side: participant.side,
        uciMove: application.uciMove,
        notation: application.notation,
        fenAfter: application.fenAfter,
        remainingTimeMs: moverRemaining,
        elapsedMs,
        requestId: input.requestId,
      },
    });

    if (termination && game.roomId) {
      await tx.gameRoom.update({ where: { id: game.roomId }, data: { status: 'CLOSED' } });
    }

    return {
      timedOut: false as const,
      gameId: game.id,
      variant: game.variant,
      version,
      ply: version,
      uciMove: application.uciMove,
      notation: application.notation,
      fenAfter: application.fenAfter,
      firstRemainingMs,
      secondRemainingMs,
      currentTurn: nextSide,
      isCheck: application.isCheck,
      termination,
    };
  });
}

export async function findGameParticipant(gameId: string, userId: string) {
  return prisma.gameParticipant.findFirst({
    where: { gameId, userId },
    select: { side: true, game: { select: { roomId: true, status: true, mode: true } } },
  });
}

export async function findActiveGamesForPlayer(userId: string) {
  const participants = await prisma.gameParticipant.findMany({
    where: { userId, game: { status: 'ACTIVE' } },
    select: { game: { select: { id: true, roomId: true } } },
  });
  return participants.map(({ game }) => game).filter((game) => game.roomId !== null);
}

export async function resignOnlineGame(gameId: string, userId: string) {
  return prisma.$transaction(async (tx) => {
    const game = await tx.game.findUnique({
      where: { id: gameId },
      include: { participants: true },
    });
    if (!game || game.mode !== 'ONLINE' || game.status !== 'ACTIVE') {
      throw new OnlineGameError('GAME_NOT_ACTIVE', 'This game is no longer active.');
    }
    const player = game.participants.find((participant) => participant.userId === userId);
    if (!player) throw new OnlineGameError('NOT_A_PLAYER', 'You are not a player in this game.');
    const result: GameResult = player.side === 'FIRST' ? 'SECOND_WIN' : 'FIRST_WIN';
    const now = new Date();
    const updated = await tx.game.updateMany({
      where: { id: game.id, status: 'ACTIVE', version: game.version },
      data: {
        status: 'COMPLETED',
        result,
        terminationReason: 'RESIGNATION',
        endedAt: now,
        version: { increment: 1 },
      },
    });
    if (updated.count !== 1) throw new OnlineGameError('VERSION_CONFLICT', 'The game has already changed.');
    if (game.roomId) await tx.gameRoom.update({ where: { id: game.roomId }, data: { status: 'CLOSED' } });
    return {
      roomId: game.roomId,
      result,
      terminationReason: 'RESIGNATION' as const,
      version: game.version + 1,
    };
  });
}
