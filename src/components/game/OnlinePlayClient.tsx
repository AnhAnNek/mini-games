'use client';

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { io, type Socket } from 'socket.io-client';
import Link from 'next/link';
import { ChevronsRight, Copy, Flag, Headphones, Lightbulb, Mic, MicOff, RotateCw, Sparkles, Swords, Trophy, Volume2, VolumeX, Wifi, WifiOff } from 'lucide-react';
import { GameBoard } from './GameBoard';
import { sideName } from './GamePiece';
import { PlayerCard } from './PlayerCard';
import { GameLayout, GameSetup } from './GameLayout';
import { GameSidebar } from './GameSidebar';
import { GameAction, GameControls } from './GameControls';
import { GameMusicControls } from './GameMusicControls';
import { GameDialog } from './GameDialog';
import { gameMaterial } from './game-material';
import { useGameMusic } from './useGameMusic';
import { useMoveSound } from './useMoveSound';
import { useOnlineVoice } from './useOnlineVoice';
import { useMoveHint } from './useMoveHint';
import { boardPosition, INITIAL_FEN, readGameHistory } from '@/core/game/board';
import { useAppPreferences } from '@/components/providers/AppPreferencesProvider';
import type { GameResult, GameVariant, PlayerSide, TerminationReason } from '@/core/game/types';
import type { ClientToServerEvents, ServerToClientEvents } from '@/server/ws/events';

type ArenaClientSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

const NO_TARGETS = new Set<string>();
function noop() {}

const TEXT = {
  en: {
    chess: 'International Chess', xiangqi: 'Xiangqi', variant: 'Game variant', title: 'Play online', subtitle: 'Create a private room and invite someone to play live.',
    create: 'Create invite room', join: 'Join a room', code: 'Room code', joinButton: 'Join',
    connecting: 'Connecting…', connected: 'Connected', disconnected: 'Disconnected',
    waiting: 'Waiting for your opponent. Share the invite link.', copy: 'Copy invite link', copied: 'Copied',
    reinvite: 'Invite back', rejoinHint: 'Send this link to the original player. They should open it in the same browser they used to join.',
    copyManually: 'Select and copy the invite link.', voiceNeedsHttps: 'Voice chat requires HTTPS or localhost.',
    turn: (name: string) => `${name} to move`,
    check: 'Check', checkmate: (name: string) => `Checkmate — ${name} wins`, draw: 'Draw',
    ended: 'Game ended',
    stalemate: 'No legal moves', perpetualCheck: 'Perpetual check', perpetualChase: 'Perpetual chase',
    sixtyMove: '60 moves without a capture',
    resign: 'Resign', micOn: 'Enable voice', micOff: 'Mute microphone', micResume: 'Unmute microphone',
    voiceOff: 'Voice chat is off.', voiceWaiting: 'Waiting for your opponent to enable their microphone.',
    voiceConnecting: 'Connecting voice…', voiceConnected: 'Voice connected',
    voiceFailed: 'The voice connection failed.', voiceRetry: 'Reconnect voice', voicePlay: 'Play remote audio',
    voicePermission: 'Microphone access was denied or is unavailable.',
    inviteRequired: 'Open the full invite link to join this private room.',
    you: 'You', opponent: 'Opponent', reconnecting: 'Reconnecting…', room: 'Room', invite: 'Invite link',
    controls: 'Game controls', flip: 'Flip board', sound: 'Move sound', close: 'Close', cancel: 'Cancel',
    confirmResign: 'Resign this game?', resignDetail: 'Your opponent will win the game.',
    review: 'Review board', newGame: 'New room', won: 'You won', lost: 'You lost',
    reviewing: 'Reviewing an earlier position', returnLive: 'Back to live board',
    timeout: 'Time ran out', resignation: 'You resigned', opponentResigned: 'Your opponent resigned',
    back: 'Back to home', time: 'Clock', fiveMinutes: '5 minutes', tenMinutes: '10 minutes', unlimited: 'Unlimited',
  },
  vi: {
    chess: 'Cờ vua quốc tế', xiangqi: 'Cờ tướng', variant: 'Loại cờ', title: 'Đấu trực tuyến', subtitle: 'Tạo phòng riêng và gửi lời mời để đấu trực tiếp.',
    create: 'Tạo phòng mời đấu', join: 'Tham gia phòng', code: 'Mã phòng', joinButton: 'Vào phòng',
    connecting: 'Đang kết nối…', connected: 'Đã kết nối', disconnected: 'Mất kết nối',
    waiting: 'Đang chờ đối thủ. Hãy gửi liên kết mời.', copy: 'Sao chép liên kết', copied: 'Đã sao chép',
    reinvite: 'Mời vào lại', rejoinHint: 'Gửi link này cho người đã vào phòng. Họ cần mở bằng đúng trình duyệt đã dùng để đấu.',
    copyManually: 'Hãy chọn và sao chép liên kết mời.', voiceNeedsHttps: 'Voice chat cần HTTPS hoặc localhost.',
    turn: (name: string) => `Lượt ${name}`,
    check: 'Chiếu', checkmate: (name: string) => `Chiếu hết — ${name} thắng`, draw: 'Hòa',
    ended: 'Ván đấu đã kết thúc',
    stalemate: 'Hết nước đi hợp lệ', perpetualCheck: 'Trường chiếu', perpetualChase: 'Trường bắt',
    sixtyMove: '60 lượt không bắt quân',
    resign: 'Đầu hàng', micOn: 'Bật voice chat', micOff: 'Tắt micro', micResume: 'Bật lại micro',
    voiceOff: 'Voice chat đang tắt.', voiceWaiting: 'Đang chờ đối thủ bật micro.',
    voiceConnecting: 'Đang kết nối thoại…', voiceConnected: 'Đã kết nối thoại',
    voiceFailed: 'Không thể kết nối thoại.', voiceRetry: 'Kết nối lại thoại', voicePlay: 'Phát âm thanh đối thủ',
    voicePermission: 'Không thể truy cập micro. Hãy kiểm tra quyền sử dụng micro của trình duyệt.',
    inviteRequired: 'Mở toàn bộ liên kết mời để vào phòng riêng.',
    you: 'Bạn', opponent: 'Đối thủ', reconnecting: 'Đang kết nối lại…', room: 'Phòng', invite: 'Liên kết mời',
    controls: 'Điều khiển ván đấu', flip: 'Lật bàn cờ', sound: 'Âm thanh nước đi', close: 'Đóng', cancel: 'Hủy',
    confirmResign: 'Đầu hàng ván này?', resignDetail: 'Đối thủ sẽ thắng ván đấu.',
    review: 'Xem bàn cờ', newGame: 'Phòng mới', won: 'Bạn thắng', lost: 'Bạn thua',
    reviewing: 'Đang xem lại nước đi', returnLive: 'Về bàn cờ hiện tại',
    timeout: 'Hết thời gian', resignation: 'Bạn đã đầu hàng', opponentResigned: 'Đối thủ đã đầu hàng',
    back: 'Về trang chủ', time: 'Đồng hồ', fiveMinutes: '5 phút', tenMinutes: '10 phút', unlimited: 'Không giới hạn',
  },
} as const;

export function OnlinePlayClient({
  initialRoomCode,
  initialInviteToken,
  initialVariant,
}: {
  initialRoomCode: string;
  initialInviteToken: string;
  initialVariant?: GameVariant;
}) {
  const { locale, selectedVariant, setSelectedVariant } = useAppPreferences();
  const text = TEXT[locale];
  const socketRef = useRef<ArenaClientSocket | null>(null);
  const voiceAudioRef = useRef<HTMLAudioElement>(null);
  const inviteInputRef = useRef<HTMLInputElement | null>(null);
  const sideRef = useRef<PlayerSide | null>(null);
  const gameIdRef = useRef('');
  const guestSessionPromiseRef = useRef<Promise<void> | null>(null);
  const rememberedRoomRef = useRef('');
  const resumingRoomRef = useRef(false);
  const [roomSyncing, setRoomSyncing] = useState(false);
  const [guestReady, setGuestReady] = useState(false);
  const [connected, setConnected] = useState(false);
  const [everConnected, setEverConnected] = useState(false);
  const [connectionFailed, setConnectionFailed] = useState(false);
  const [opponentOffline, setOpponentOffline] = useState(false);
  const [boardReversed, setBoardReversed] = useState(false);
  const [confirmResign, setConfirmResign] = useState(false);
  const [resultDismissed, setResultDismissed] = useState(false);
  const [roomCode, setRoomCode] = useState('');
  const [inviteToken, setInviteToken] = useState('');
  const [gameId, setGameId] = useState('');
  const [side, setSide] = useState<PlayerSide | null>(null);
  const [roomStatus, setRoomStatus] = useState<'idle' | 'waiting' | 'active' | 'finished'>('idle');
  const [lobbyVariant, setLobbyVariant] = useState(initialVariant ?? selectedVariant);
  const [roomVariant, setRoomVariant] = useState<GameVariant | null>(null);
  const [startFen, setStartFen] = useState('');
  const [fen, setFen] = useState('');
  const [version, setVersion] = useState(0);
  const [firstRemainingMs, setFirstRemainingMs] = useState(0);
  const [secondRemainingMs, setSecondRemainingMs] = useState(0);
  const [initialTimeMs, setInitialTimeMs] = useState(600_000);
  const [clockUpdatedAt, setClockUpdatedAt] = useState(Date.now);
  const [selectedSquare, setSelectedSquare] = useState<string | null>(null);
  const [moves, setMoves] = useState<string[]>([]);
  const [reviewPly, setReviewPly] = useState<number | null>(null);
  const [movePending, setMovePending] = useState(false);
  const [message, setMessage] = useState('');
  const [resultCode, setResultCode] = useState<GameResult | null>(null);
  const [finishReason, setFinishReason] = useState<TerminationReason | null>(null);
  const [inviteLink, setInviteLink] = useState('');
  const [showReinvite, setShowReinvite] = useState(false);
  const [copied, setCopied] = useState(false);
  const [clockChoice, setClockChoice] = useState(600_000);

  const markRoomSync = useCallback((syncing: boolean) => {
    resumingRoomRef.current = syncing;
    setRoomSyncing(syncing);
  }, []);

  const variant = roomVariant ?? lobbyVariant;
  const boardLabel = variant === 'XIANGQI' ? text.xiangqi : text.chess;
  const initialFen = startFen || INITIAL_FEN[variant];
  const position = useMemo(() => fen ? boardPosition(variant, fen) : null, [variant, fen]);
  const history = useMemo(() => readGameHistory(variant, initialFen, moves), [variant, initialFen, moves]);
  const reviewedMove = reviewPly !== null ? history[reviewPly - 1] : undefined;
  const viewingLive = !reviewedMove;
  const visiblePly = reviewedMove ? (reviewPly ?? history.length) : history.length;
  const displayedFen = reviewedMove?.after ?? (fen || initialFen);
  const material = useMemo(() =>
    gameMaterial(variant, displayedFen, history.slice(0, visiblePly)),
  [variant, displayedFen, history, visiblePly]);
  const sound = useMoveSound(moves.length);
  const music = useGameMusic(roomStatus === 'active' && viewingLive && !resultCode);
  const voiceReady = connected && !roomSyncing && roomStatus === 'active';
  const voice = useOnlineVoice(socketRef, voiceAudioRef, roomStatus === 'active' ? gameId : null, voiceReady);
  const legalTargets = useMemo(() => new Set(
    position && selectedSquare ? position.legalTargets(selectedSquare) : [],
  ), [position, selectedSquare]);

  useEffect(() => {
    let active = true;
    if (!guestSessionPromiseRef.current) {
      guestSessionPromiseRef.current = (async () => {
        const csrfResponse = await fetch('/api/auth/guest/csrf', { credentials: 'same-origin' });
        if (!csrfResponse.ok) throw new Error('Could not initialize a secure guest session.');
        const csrfBody = (await csrfResponse.json()) as { csrfToken?: string };
        if (!csrfBody.csrfToken) throw new Error('Could not initialize a secure guest session.');
        const sessionResponse = await fetch('/api/auth/guest', {
          method: 'POST',
          credentials: 'same-origin',
          headers: { 'x-csrf-token': csrfBody.csrfToken },
        });
        if (!sessionResponse.ok) throw new Error('Could not create a guest session.');
      })();
    }
    guestSessionPromiseRef.current
      .then(() => { if (active) setGuestReady(true); })
      .catch(() => { if (active) setMessage('Could not start an online guest session. Reload and try again.'); });
    return () => { active = false; };
  }, []);

  useEffect(() => {
    if (!guestReady) return;
    const socket: ArenaClientSocket = io({ path: '/socket.io', withCredentials: true });
    socketRef.current = socket;
    const storageKey = `chess_arena_online_room:${initialRoomCode}`;
    let currentVersion = -1;
    let autoJoinSent = false;
    const pendingGameEvents: (() => void)[] = [];

    function rememberRoom(id: string) {
      rememberedRoomRef.current = id;
      try { window.sessionStorage.setItem(storageKey, id); } catch { /* Storage may be disabled. */ }
    }

    function joinFromInvite() {
      if (autoJoinSent || !initialRoomCode || !initialInviteToken) return;
      autoJoinSent = true;
      markRoomSync(true);
      socket.emit('room:join', { code: initialRoomCode, inviteToken: initialInviteToken });
    }

    function setRoomInvite(code: string, token: string) {
      setInviteToken(token);
      const link = new URL('/play/online', window.location.origin);
      link.searchParams.set('room', code);
      link.searchParams.set('invite', token);
      setInviteLink(link.toString());
    }

    function finishRoomSync() {
      markRoomSync(false);
      pendingGameEvents.splice(0).forEach((callback) => callback());
    }

    function afterResume(callback: () => void) {
      if (resumingRoomRef.current) pendingGameEvents.push(callback);
      else callback();
    }

    socket.on('connect', () => {
      setConnected(true);
      setEverConnected(true);
      setConnectionFailed(false);
      setMessage('');
      let id = rememberedRoomRef.current;
      try { id ||= window.sessionStorage.getItem(storageKey) ?? ''; } catch { /* Storage may be disabled. */ }
      if (id) {
        markRoomSync(true);
        socket.emit('room:resume', { roomId: id });
      } else {
        joinFromInvite();
      }
    });
    socket.on('disconnect', () => {
      setConnected(false);
      setMovePending(false);
      pendingGameEvents.length = 0;
      markRoomSync(false);
      if (!rememberedRoomRef.current) autoJoinSent = false;
    });
    socket.on('room:resume-denied', () => {
      rememberedRoomRef.current = '';
      markRoomSync(false);
      pendingGameEvents.length = 0;
      try { window.sessionStorage.removeItem(storageKey); } catch { /* Storage may be disabled. */ }
      setRoomStatus('idle');
      setGameId('');
      setFen('');
      setStartFen('');
      setRoomVariant(null);
      setMoves([]);
      setReviewPly(null);
      gameIdRef.current = '';
      setResultCode(null);
      setFinishReason(null);
      setMessage(locale === 'vi' ? 'Phiên này không còn giữ ghế trong phòng.' : 'This session no longer holds a seat in the room.');
      joinFromInvite();
    });
    socket.on('room:resumed', (room) => {
      rememberRoom(room.roomId);
      setRoomVariant(room.variant);
      sideRef.current = room.side;
      setRoomCode(room.code);
      setSide(room.side);
      if (room.inviteToken) setRoomInvite(room.code, room.inviteToken);
      if (room.game) {
        const game = room.game;
        if (gameIdRef.current !== game.gameId) setReviewPly(null);
        gameIdRef.current = game.gameId;
        currentVersion = game.version;
        setGameId(game.gameId);
        setStartFen(game.initialFen);
        setFen(game.fen);
        setVersion(game.version);
        setInitialTimeMs(game.initialTimeMs);
        setFirstRemainingMs(game.firstRemainingMs);
        setSecondRemainingMs(game.secondRemainingMs);
        setClockUpdatedAt(Date.now());
        setMoves(game.moves);
        setResultCode(game.result);
        setFinishReason(game.terminationReason);
        setRoomStatus(game.result ? 'finished' : 'active');
      } else if (room.inviteToken) {
        setRoomStatus('waiting');
      }
      setSelectedSquare(null);
      setMovePending(false);
      finishRoomSync();
    });
    socket.on('connect_error', () => {
      setConnectionFailed(true);
      setMessage(text.disconnected);
    });
    socket.on('game:player-status', (status) => {
      if (status.gameId === gameIdRef.current) setOpponentOffline(!status.connected);
    });
    socket.on('room:created', (room) => {
      rememberRoom(room.roomId);
      setRoomVariant(room.variant);
      sideRef.current = room.side;
      setRoomCode(room.code);
      setRoomInvite(room.code, room.inviteToken);
      setSide(room.side);
      setRoomStatus('waiting');
      setMessage(text.waiting);
    });
    socket.on('room:joined', (room) => {
      rememberRoom(room.roomId);
      setRoomVariant(room.variant);
      currentVersion = room.version;
      sideRef.current = room.side;
      setRoomCode(room.code);
      if (room.inviteToken) setRoomInvite(room.code, room.inviteToken);
      setGameId(room.gameId);
      gameIdRef.current = room.gameId;
      setSide(room.side);
      setStartFen(room.initialFen);
      setFen(room.initialFen);
      setVersion(room.version);
      setInitialTimeMs(room.firstRemainingMs);
      setFirstRemainingMs(room.firstRemainingMs);
      setSecondRemainingMs(room.secondRemainingMs);
      setClockUpdatedAt(Date.now());
      setRoomStatus('active');
      setMoves([]);
      setReviewPly(null);
      finishRoomSync();
    });
    socket.on('room:error', (error) => {
      markRoomSync(false);
      pendingGameEvents.length = 0;
      setMessage(error.message);
    });
    socket.on('game:start', (game) => afterResume(() => {
      if (gameIdRef.current === game.gameId && currentVersion >= game.version) return;
      currentVersion = game.version;
      setGameId(game.gameId);
      gameIdRef.current = game.gameId;
      setRoomVariant(game.variant);
      setStartFen(game.initialFen);
      setFen(game.initialFen);
      setVersion(game.version);
      setFirstRemainingMs(game.firstRemainingMs);
      setSecondRemainingMs(game.secondRemainingMs);
      setInitialTimeMs(Math.max(game.firstRemainingMs, game.secondRemainingMs));
      setClockUpdatedAt(Date.now());
      setRoomStatus('active');
      setMoves([]);
      setReviewPly(null);
      setMessage('');
    }));
    socket.on('game:move:accepted', (move) => afterResume(() => {
      if (move.gameId !== gameIdRef.current || move.version <= currentVersion) return;
      currentVersion = move.version;
      if (move.currentTurn === sideRef.current) setOpponentOffline(false);
      setFen(move.fenAfter);
      setVersion(move.version);
      setFirstRemainingMs(move.firstRemainingMs);
      setSecondRemainingMs(move.secondRemainingMs);
      setClockUpdatedAt(Date.now());
      setMoves((existing) => [...existing, move.notation]);
      setSelectedSquare(null);
      setMovePending(false);
      setMessage('');
    }));
    socket.on('game:move:rejected', (error) => {
      setMovePending(false);
      setMessage(error.message);
    });
    socket.on('game:finish', (result) => afterResume(() => {
      if (result.gameId !== gameIdRef.current) return;
      setRoomStatus('finished');
      setResultCode(result.result);
      setFinishReason(result.terminationReason);
      setConfirmResign(false);
      setMovePending(false);
    }));
    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
    // The socket is intentionally initialized once per mounted page.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [guestReady, initialRoomCode, initialInviteToken, markRoomSync]);

  useEffect(() => {
    if (roomStatus !== 'active' || initialTimeMs <= 0) return;
    const timer = window.setInterval(() => {
      const elapsed = Date.now() - clockUpdatedAt;
      if (position?.turn === 'w') setFirstRemainingMs((remaining) => Math.max(0, remaining - elapsed));
      else setSecondRemainingMs((remaining) => Math.max(0, remaining - elapsed));
      setClockUpdatedAt(Date.now());
    }, 1000);
    return () => window.clearInterval(timer);
  }, [position, clockUpdatedAt, initialTimeMs, roomStatus]);

  const turnSide: PlayerSide | null = position ? (position.turn === 'w' ? 'FIRST' : 'SECOND') : null;
  const turnName = sideName(variant, position?.turn ?? 'w', locale);
  const statusText = position?.check ? `${text.turn(turnName)} · ${text.check}` : text.turn(turnName);

  function createRoom() {
    if (resumingRoomRef.current) return;
    setMessage('');
    socketRef.current?.emit('room:create', {
      variant: lobbyVariant,
      isPrivate: true,
      isRated: false,
      initialTimeMs: clockChoice,
      incrementMs: 0,
    });
  }

  function joinRoom() {
    if (!connected || resumingRoomRef.current) return;
    const raw = roomCode.trim();
    let code = raw;
    let token = inviteToken;
    try {
      const url = new URL(raw);
      code = url.searchParams.get('room') ?? '';
      token = url.searchParams.get('invite') ?? '';
    } catch {
      // A plain room code is accepted as input; private rooms still need the invite token.
    }
    if (!code || !token) {
      setMessage(text.inviteRequired);
      return;
    }
    setMessage('');
    const socket = socketRef.current;
    if (socket?.connected) {
      markRoomSync(true);
      socket.emit('room:join', { code, inviteToken: token });
    }
  }

  const canMove = connected && Boolean(gameId) && roomStatus === 'active'
    && viewingLive && !roomSyncing && !movePending && !resultCode && turnSide === side;
  // This route only accepts private, unrated games through the direct-room service.
  const hintsAvailable = canMove
    && (initialTimeMs === 0 || (side === 'FIRST' ? firstRemainingMs : secondRemainingMs) > 0);
  const hints = useMoveHint(variant, fen, history, hintsAvailable, locale);

  const reviewAt = useCallback((ply: number) => {
    setSelectedSquare(null);
    setReviewPly(ply === history.length ? null : ply);
  }, [history.length]);

  const playMove = useCallback((from: string, to: string) => {
    if (!canMove || resumingRoomRef.current || !position) return;
    if (!position.legalTargets(from).includes(to)) return;
    const bytes = globalThis.crypto.getRandomValues(new Uint8Array(16));
    const requestId = Array.from(bytes, (byte) => byte.toString(16).padStart(2, '0')).join('');
    setMovePending(true);
    socketRef.current?.emit('game:move', {
      gameId,
      expectedVersion: version,
      requestId,
      from,
      to,
      ...(variant === 'CHESS' ? { promotion: 'q' as const } : {}),
    });
  }, [canMove, position, gameId, version, variant]);

  const handleSquareClick = useCallback((square: string) => {
    if (!canMove || resumingRoomRef.current || !position) return;
    if (selectedSquare && legalTargets.has(square)) {
      playMove(selectedSquare, square);
      return;
    }
    setSelectedSquare(position.pieces.some((piece) => piece.square === square && piece.color === position.turn) ? square : null);
  }, [canMove, position, selectedSquare, legalTargets, playMove]);

  function resign() {
    if (!connected || resumingRoomRef.current || !gameId || roomStatus !== 'active') return;
    socketRef.current?.emit('game:resign', { gameId });
  }

  async function copyInvite() {
    if (!inviteLink) return;
    try {
      await navigator.clipboard.writeText(inviteLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      inviteInputRef.current?.focus();
      inviteInputRef.current?.select();
      setMessage(text.copyManually);
    }
  }

  function newRoom() {
    try {
      window.sessionStorage.removeItem(`chess_arena_online_room:${initialRoomCode}`);
      window.sessionStorage.removeItem('chess_arena_online_room:');
    } catch { /* Storage may be disabled. */ }
    // Restart the page even when the URL is unchanged, so the finished room's socket is released.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    window.location.assign(`/play/online?variant=${variant.toLowerCase()}`);
  }

  const connectionLabel = connected ? text.connected
    : everConnected ? text.reconnecting
    : connectionFailed ? text.disconnected : text.connecting;
  const ConnectionIcon = connected ? Wifi : WifiOff;
  const connectionBadge = (
    <span role="status" className={`inline-flex items-center gap-1.5 rounded-md px-2 py-1 text-xs font-semibold ${
      connected
        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-200'
        : 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-200'
    }`}>
      <ConnectionIcon size={14} aria-hidden="true" />{connectionLabel}
    </span>
  );

  if (!gameId || !position) {
    return (
      <GameSetup title={text.title} status={connectionBadge} visual={(
        <div className="w-full max-w-sm" inert>
          <GameBoard key={variant} variant={variant} fen={INITIAL_FEN[variant]} selected={null} legalTargets={NO_TARGETS} interactive={false}
            locale={locale} label={boardLabel} onSquare={noop} onDrop={noop} />
        </div>
      )}>
        {roomStatus === 'waiting' ? (
          <div className="space-y-3">
            <p className="font-semibold">{text.waiting}</p>
            <p className="text-sm text-[var(--text-muted)]">{text.room} <strong className="font-mono tracking-widest">{roomCode}</strong></p>
            <label className="block text-sm font-semibold" htmlFor="invite-link">{text.invite}</label>
            <input id="invite-link" ref={inviteInputRef} value={inviteLink} readOnly className="game-input" />
            <button type="button" className="game-primary-button" onClick={() => void copyInvite()}>
              <Copy size={16} aria-hidden="true" />{copied ? text.copied : text.copy}
            </button>
          </div>
        ) : (
          <>
            <p className="text-sm text-[var(--text-muted)]">{text.subtitle}</p>
            <form className="grid gap-2" onSubmit={(event) => { event.preventDefault(); createRoom(); }}>
              <label htmlFor="online-variant" className="text-sm font-semibold">{text.variant}</label>
              <select id="online-variant" value={lobbyVariant} className="game-input" onChange={(event) => {
                const next = event.target.value === 'XIANGQI' ? 'XIANGQI' : 'CHESS';
                setLobbyVariant(next);
                setSelectedVariant(next);
              }}>
                <option value="CHESS">{text.chess}</option>
                <option value="XIANGQI">{text.xiangqi}</option>
              </select>
              <label htmlFor="online-clock" className="text-sm font-semibold">{text.time}</label>
              <select id="online-clock" value={clockChoice} onChange={(event) => setClockChoice(Number(event.target.value))} className="game-input">
                <option value={300_000}>{text.fiveMinutes}</option>
                <option value={600_000}>{text.tenMinutes}</option>
                <option value={0}>{text.unlimited}</option>
              </select>
              <button type="submit" className="game-primary-button" disabled={!connected}><Swords size={17} aria-hidden="true" />{text.create}</button>
            </form>
            <form className="grid gap-2 border-t border-[var(--surface-border)] pt-4" onSubmit={(event) => { event.preventDefault(); joinRoom(); }}>
              <label htmlFor="room-code" className="text-sm font-semibold">{text.invite}</label>
              <input id="room-code" value={roomCode} onChange={(event) => setRoomCode(event.target.value)} className="game-input" />
              <button type="submit" disabled={!connected} className="game-secondary-button">{text.joinButton}</button>
            </form>
          </>
        )}
        {message && message !== text.waiting && <p role="status" className="break-words text-sm text-amber-800 dark:text-amber-200">{message}</p>}
      </GameSetup>
    );
  }

  const flipped = (side === 'SECOND') !== boardReversed;
  const winner = resultCode === 'FIRST_WIN' ? 'FIRST' : resultCode === 'SECOND_WIN' ? 'SECOND' : null;
  const active = roomStatus === 'active' && !resultCode ? turnSide : null;
  const resultTitle = winner && side ? (winner === side ? text.won : text.lost)
    : resultCode === 'DRAW' ? text.draw : text.ended;
  const reason = finishReason === 'TIMEOUT' ? text.timeout
    : finishReason === 'RESIGNATION' ? (winner === side ? text.opponentResigned : text.resignation)
    : finishReason === 'CHECKMATE' && winner ? text.checkmate(sideName(variant, winner === 'FIRST' ? 'w' : 'b', locale))
    : finishReason === 'STALEMATE' && winner ? text.stalemate
    : finishReason === 'PERPETUAL_CHECK' ? text.perpetualCheck
    : finishReason === 'PERPETUAL_CHASE' ? text.perpetualChase
    : finishReason === 'SIXTY_MOVE' ? text.sixtyMove
    : undefined;
  const voiceLabel = {
    off: text.voiceOff,
    waiting: text.voiceWaiting,
    connecting: text.voiceConnecting,
    connected: text.voiceConnected,
    failed: text.voiceFailed,
  }[voice.phase];
  const micLabel = !voice.enabled ? text.micOn : voice.muted ? text.micResume : text.micOff;
  const voiceError = voice.micError === 'https' ? text.voiceNeedsHttps : voice.micError === 'permission' ? text.voicePermission : '';

  function player(color: 'w' | 'b') {
    const playerSide: PlayerSide = color === 'w' ? 'FIRST' : 'SECOND';
    const isYou = playerSide === side;
    return (
      <PlayerCard
        variant={variant}
        color={color}
        active={active === playerSide}
        captures={material.captures[color]}
        advantage={color === 'w' ? material.score : -material.score}
        locale={locale}
        identity={isYou ? text.you : text.opponent}
        connection={isYou ? { label: connectionLabel, online: connected }
          : opponentOffline && roomStatus === 'active' ? { label: text.disconnected, online: false } : undefined}
        clock={initialTimeMs ? (color === 'w' ? firstRemainingMs : secondRemainingMs) : null}
      />
    );
  }

  return (
    <>
      <GameLayout
        musicRef={music.attachAudio}
        trackId={music.trackId}
        onBoardInteraction={music.start}
        board={(
          <>
            {player(flipped ? 'w' : 'b')}
            <GameBoard key={variant} variant={variant} fen={displayedFen} flipped={flipped} selected={viewingLive ? selectedSquare : null}
              legalTargets={viewingLive ? legalTargets : NO_TARGETS} lastMove={history[visiblePly - 1]}
              hint={hints.hint} interactive={canMove} locale={locale} label={boardLabel} onSquare={handleSquareClick} onDrop={playMove} />
            {player(flipped ? 'b' : 'w')}
          </>
        )}
        sidebar={(
          <GameSidebar
            title={text.title}
            variant={variant}
            detail={roomCode ? `${boardLabel} · ${text.room} ${roomCode}` : boardLabel}
            status={!viewingLive ? text.reviewing : roomStatus === 'finished' ? [resultTitle, reason].filter(Boolean).join(' · ') : statusText}
            connection={connectionBadge}
            moves={moves}
            currentPly={reviewedMove ? visiblePly : moves.length}
            onSelectPly={history.length === moves.length ? reviewAt : undefined}
            locale={locale}
            message={message || voiceError}
            hintMessage={hints.message}
            hintExplanation={hints.explanation}
            voice={(
              <div className="flex flex-col items-center gap-3 text-center">
                <Headphones size={24} className="text-[var(--text-muted)]" aria-hidden="true" />
                <p role="status" className="text-sm font-semibold">{voiceLabel}</p>
                {voiceError && <p role="status" className="text-xs text-amber-800 dark:text-amber-200">{voiceError}</p>}
                <button type="button" className="game-secondary-button" disabled={!voiceReady || voice.permissionPending}
                  onClick={voice.toggleMic}>
                  {voice.enabled && !voice.muted ? <MicOff size={16} aria-hidden="true" /> : <Mic size={16} aria-hidden="true" />}{micLabel}
                </button>
                {voice.phase === 'failed' && voiceReady && (
                  <button type="button" className="game-secondary-button" onClick={voice.retry}>{text.voiceRetry}</button>
                )}
                {voice.playbackBlocked && (
                  <button type="button" className="game-secondary-button" onClick={voice.resumePlayback}>{text.voicePlay}</button>
                )}
              </div>
            )}
            controls={(
              <GameControls label={text.controls}>
                {!viewingLive && (
                  <button type="button" className="game-primary-button" onClick={() => reviewAt(history.length)}>
                    <ChevronsRight size={16} aria-hidden="true" />{text.returnLive}
                  </button>
                )}
                <GameAction icon={voice.enabled && !voice.muted ? Mic : MicOff} label={micLabel}
                  disabled={!voiceReady || voice.permissionPending} onClick={voice.toggleMic} />
                <GameAction icon={sound.enabled ? Volume2 : VolumeX} label={text.sound} pressed={sound.enabled} onClick={() => void sound.toggle()} />
                <GameMusicControls music={music} />
                <GameAction icon={RotateCw} label={text.flip} onClick={() => setBoardReversed((value) => !value)} />
                <GameAction icon={Lightbulb} label={hints.label} disabled={!hintsAvailable || hints.automatic} pressed={Boolean(hints.hint) && !hints.automatic}
                  onClick={() => { if (!resumingRoomRef.current) hints.request(); }} />
                <GameAction icon={Sparkles} label={hints.autoLabel} disabled={roomStatus !== 'active'} pressed={hints.automatic} onClick={hints.toggleAutomatic} />
                {roomStatus === 'active' && inviteLink && <GameAction icon={Copy} label={text.reinvite} onClick={() => setShowReinvite(true)} />}
                {roomStatus === 'active' && <GameAction icon={Flag} label={text.resign} danger disabled={!connected} onClick={() => setConfirmResign(true)} />}
                {roomStatus === 'finished' && <button className="game-secondary-button ml-auto" type="button" onClick={newRoom}>{text.newGame}</button>}
              </GameControls>
            )}
          />
        )}
      />
      <audio ref={voiceAudioRef} autoPlay playsInline />
      {showReinvite && roomStatus === 'active' && inviteLink && (
        <GameDialog title={text.reinvite} description={text.rejoinHint} icon={Copy} closeLabel={text.close} onClose={() => setShowReinvite(false)}
          actions={(
            <>
              <input ref={inviteInputRef} readOnly className="game-input" value={inviteLink} aria-label={text.invite}
                onFocus={(event) => event.currentTarget.select()} />
              <button type="button" className="game-primary-button" onClick={() => void copyInvite()}>{copied ? text.copied : text.copy}</button>
              {message === text.copyManually && <p role="status" className="w-full text-xs text-[var(--text-muted)]">{message}</p>}
            </>
          )} />
      )}
      {confirmResign && roomStatus === 'active' && (
        <GameDialog title={text.confirmResign} description={text.resignDetail} icon={Flag} closeLabel={text.close} onClose={() => setConfirmResign(false)}
          actions={(
            <>
              <button type="button" className="game-secondary-button" onClick={() => setConfirmResign(false)}>{text.cancel}</button>
              <button type="button" className="game-primary-button !bg-rose-700" disabled={!connected} onClick={() => { setConfirmResign(false); resign(); }}>{text.resign}</button>
            </>
          )} />
      )}
      {roomStatus === 'finished' && !resultDismissed && resultTitle && (
        <GameDialog title={resultTitle} description={reason} icon={Trophy} closeLabel={text.close} onClose={() => setResultDismissed(true)}
          actions={(
            <>
              <button type="button" className="game-primary-button" onClick={newRoom}>{text.newGame}</button>
              <button type="button" className="game-secondary-button" onClick={() => setResultDismissed(true)}>{text.review}</button>
              <Link href="/" className="game-secondary-button">{text.back}</Link>
            </>
          )} />
      )}
    </>
  );
}
