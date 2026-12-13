import { prisma } from '../../database/prisma';

export interface HomeLeaderboardRow {
  username: string;
  displayName: string;
  variant: 'CHESS' | 'XIANGQI';
  timeControlCategory: string;
  rating: number;
  gamesPlayed: number;
}

export interface HomeRecentGameRow {
  id: string;
  variant: 'CHESS' | 'XIANGQI';
  mode: string;
  result: string | null;
  terminationReason: string | null;
  firstPlayerName: string;
  secondPlayerName: string;
  endedAt: string | null;
}

export interface HomeDashboardData {
  databaseAvailable: boolean;
  stats: {
    activeOnlineGames: number | null;
    openPublicRooms: number | null;
    registeredPlayers: number | null;
    completedGames: number | null;
  };
  leaderboard: HomeLeaderboardRow[];
  recentGames: HomeRecentGameRow[];
}

/**
 * Loads real database-backed Home dashboard data.
 * Never fabricates placeholder player counts, ratings, or matches.
 */
export async function getHomeDashboardData(): Promise<HomeDashboardData> {
  try {
    const [
      activeOnlineGames,
      openPublicRooms,
      registeredPlayers,
      completedGames,
      topRatings,
      recentCompleted,
    ] = await Promise.all([
      prisma.game.count({ where: { status: 'ACTIVE', mode: 'ONLINE' } }),
      prisma.gameRoom.count({ where: { status: 'OPEN', isPrivate: false } }),
      prisma.user.count({ where: { isGuest: false, deletedAt: null } }),
      prisma.game.count({ where: { status: 'COMPLETED' } }),
      prisma.rating.findMany({
        where: { gamesPlayed: { gt: 0 } },
        orderBy: { rating: 'desc' },
        take: 6,
        include: {
          user: {
            select: { username: true, displayName: true },
          },
        },
      }),
      prisma.game.findMany({
        where: { status: 'COMPLETED' },
        orderBy: { endedAt: 'desc' },
        take: 6,
        include: {
          participants: {
            include: {
              user: { select: { displayName: true } },
            },
          },
        },
      }),
    ]);

    const leaderboard: HomeLeaderboardRow[] = topRatings.map((row) => ({
      username: row.user.username,
      displayName: row.user.displayName,
      variant: row.variant,
      timeControlCategory: row.timeControlCategory,
      rating: row.rating,
      gamesPlayed: row.gamesPlayed,
    }));

    const recentGames: HomeRecentGameRow[] = recentCompleted.map((game) => {
      const first = game.participants.find((p) => p.side === 'FIRST');
      const second = game.participants.find((p) => p.side === 'SECOND');
      return {
        id: game.id,
        variant: game.variant,
        mode: game.mode,
        result: game.result,
        terminationReason: game.terminationReason,
        firstPlayerName: first?.isAi
          ? first.aiEngine === 'PIKAFISH'
            ? 'Pikafish AI'
            : 'Stockfish AI'
          : first?.user?.displayName ?? 'Player 1',
        secondPlayerName: second?.isAi
          ? second.aiEngine === 'PIKAFISH'
            ? 'Pikafish AI'
            : 'Stockfish AI'
          : second?.user?.displayName ?? 'Player 2',
        endedAt: game.endedAt ? game.endedAt.toISOString() : null,
      };
    });

    return {
      databaseAvailable: true,
      stats: {
        activeOnlineGames,
        openPublicRooms,
        registeredPlayers,
        completedGames,
      },
      leaderboard,
      recentGames,
    };
  } catch {
    return {
      databaseAvailable: false,
      stats: {
        activeOnlineGames: null,
        openPublicRooms: null,
        registeredPlayers: null,
        completedGames: null,
      },
      leaderboard: [],
      recentGames: [],
    };
  }
}
