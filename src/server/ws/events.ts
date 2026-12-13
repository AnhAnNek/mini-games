import type { GameResult, GameVariant, PlayerSide, TerminationReason } from '../../core/game/types';

export interface VoiceRegistration {
  gameId: string;
  registrationId: string;
}

export type VoiceSignal = { gameId: string; callId: string } & (
  | { kind: 'offer'; data: { type: 'offer'; sdp: string } }
  | { kind: 'answer'; data: { type: 'answer'; sdp: string } }
  | { kind: 'ice-candidate'; data: {
    candidate: string;
    sdpMid?: string | null;
    sdpMLineIndex?: number | null;
    usernameFragment?: string | null;
  } }
);

export interface ClientToServerEvents {
  'room:resume': (payload: { roomId: string }) => void;
  'room:create': (payload: {
    variant: GameVariant;
    isPrivate: boolean;
    isRated: boolean;
    initialTimeMs: number;
    incrementMs: number;
  }) => void;
  'room:join': (payload: { code: string; inviteToken?: string }) => void;
  'room:leave': (payload: { roomId: string }) => void;

  'matchmaking:join': (payload: {
    variant: GameVariant;
    isRated: boolean;
    initialTimeMs: number;
    incrementMs: number;
  }) => void;
  'matchmaking:leave': () => void;

  'game:move': (payload: {
    gameId: string;
    expectedVersion: number;
    requestId: string;
    from: string;
    to: string;
    promotion?: 'q' | 'r' | 'b' | 'n';
  }) => void;
  'game:resign': (payload: { gameId: string }) => void;
  'game:draw:offer': (payload: { gameId: string }) => void;
  'game:draw:accept': (payload: { gameId: string }) => void;
  'game:draw:reject': (payload: { gameId: string }) => void;
  'game:reconnect': (payload: { gameId: string }) => void;
  'game:rematch': (payload: { gameId: string }) => void;

  'voice:ready': (payload: VoiceRegistration) => void;
  'voice:leave': (payload: VoiceRegistration) => void;
  'voice:signal': (payload: VoiceSignal) => void;

  'spectator:join': (payload: { gameId: string }) => void;
  'spectator:leave': (payload: { gameId: string }) => void;
}

export interface ServerToClientEvents {
  'room:resumed': (payload: {
    roomId: string;
    code: string;
    variant: GameVariant;
    side: PlayerSide;
    inviteToken?: string;
    game?: {
      gameId: string;
      fen: string;
      initialFen: string;
      version: number;
      initialTimeMs: number;
      firstRemainingMs: number;
      secondRemainingMs: number;
      moves: string[];
      result: GameResult | null;
      terminationReason: TerminationReason | null;
    };
  }) => void;
  'room:resume-denied': (payload: { roomId: string }) => void;
  'room:created': (payload: {
    roomId: string;
    code: string;
    inviteToken: string;
    variant: GameVariant;
    side: PlayerSide;
  }) => void;
  'room:joined': (payload: {
    roomId: string;
    code: string;
    inviteToken?: string;
    side: PlayerSide;
    gameId: string;
    variant: GameVariant;
    initialFen: string;
    version: number;
    firstRemainingMs: number;
    secondRemainingMs: number;
  }) => void;
  'room:error': (payload: { code: string; message: string }) => void;
  'room:update': (payload: { roomId: string; code: string; status: string }) => void;
  'matchmaking:matched': (payload: { roomId: string; gameId: string; side: PlayerSide }) => void;
  'game:start': (payload: {
    gameId: string;
    variant: GameVariant;
    initialFen: string;
    version: number;
    firstRemainingMs: number;
    secondRemainingMs: number;
  }) => void;
  'game:move:accepted': (payload: {
    gameId: string;
    version: number;
    ply: number;
    uciMove: string;
    notation: string;
    fenAfter: string;
    firstRemainingMs: number;
    secondRemainingMs: number;
    currentTurn: PlayerSide;
    isCheck: boolean;
  }) => void;
  'game:move:rejected': (payload: {
    gameId: string;
    requestId: string;
    code: string;
    message: string;
    currentVersion?: number;
  }) => void;
  'game:state': (payload: {
    gameId: string;
    variant: GameVariant;
    currentFen: string;
    currentTurn: PlayerSide;
    version: number;
    firstRemainingMs: number;
    secondRemainingMs: number;
  }) => void;
  'game:clock': (payload: {
    gameId: string;
    firstRemainingMs: number;
    secondRemainingMs: number;
    serverTimestamp: number;
  }) => void;
  'game:draw:offer': (payload: { gameId: string; offeredBy: PlayerSide }) => void;
  'game:draw:reject': (payload: { gameId: string }) => void;
  'game:finish': (payload: {
    gameId: string;
    result: GameResult;
    terminationReason: TerminationReason;
  }) => void;
  'game:rematch': (payload: { gameId: string; requestedBy: PlayerSide }) => void;
  'engine:thinking': (payload: { gameId: string }) => void;
  'engine:result': (payload: { gameId: string; bestMove: string; evaluationCp?: number }) => void;
  'engine:error': (payload: { gameId: string; message: string }) => void;
  'voice:start': (payload: VoiceRegistration & { callId: string; initiator: boolean }) => void;
  'voice:peer-left': (payload: { gameId: string; callId: string }) => void;
  'voice:signal': (payload: VoiceSignal) => void;
  'voice:error': (payload: VoiceRegistration) => void;
  'game:player-status': (payload: { gameId: string; connected: boolean }) => void;
}

export interface SocketData {
  userId?: string;
  sessionId?: string;
  isGuest: boolean;
}
