'use client';

import React, { useMemo, useRef, useState } from 'react';
import Link from 'next/link';
import { Chess, type Square } from 'chess.js';
import {
  ArrowLeft, ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Lightbulb, RefreshCw,
  RotateCcw, RotateCw, Sparkles, Trophy, Undo2, Volume2, VolumeX,
} from 'lucide-react';
import { ChessBoard } from './ChessBoard';
import { PlayerCard } from './PlayerCard';
import { GameLayout } from './GameLayout';
import { GameSidebar } from './GameSidebar';
import { GameAction, GameControls } from './GameControls';
import { GameDialog } from './GameDialog';
import { gameMaterial } from './game-material';
import { useMoveSound } from './useMoveSound';
import { useChessHint } from './useChessHint';
import { CHESS_INITIAL_FEN } from '@/core/chess';
import { useAppPreferences } from '@/components/providers/AppPreferencesProvider';

const TEXT = {
  en: {
    title: 'Play with a friend',
    subtitle: 'Two players take turns on the same device.',
    chess: 'International Chess',
    xiangqi: 'Xiangqi',
    unsupported: 'The Xiangqi rules engine is not ready yet. International Chess is ready for local two-player games.',
    turn: (name: string) => `${name} to move`,
    white: 'White',
    black: 'Black',
    check: 'Check',
    checkmate: (name: string) => `Checkmate — ${name} wins`,
    draw: 'Draw',
    choose: 'Select a piece, then choose its destination.',
    queenPromotion: 'Pawns promote to a queen automatically.',
    newGame: 'New game',
    undo: 'Undo move',
    flip: 'Flip board',
    moveHistory: 'Moves',
    noMoves: 'Moves will appear here.',
    back: 'Back to home', close: 'Close', review: 'Review board',
    controls: 'Game controls', sound: 'Move sound', reviewing: 'Reviewing moves',
    first: 'First position', prev: 'Previous position', next: 'Next position', last: 'Live position',
  },
  vi: {
    title: 'Chơi cùng bạn bè',
    subtitle: 'Hai người chơi lần lượt trên cùng một thiết bị.',
    chess: 'Cờ vua quốc tế',
    xiangqi: 'Cờ tướng',
    unsupported: 'Bộ luật cờ tướng chưa sẵn sàng. Bạn có thể chơi cờ vua hai người trên cùng thiết bị.',
    turn: (name: string) => `Lượt ${name}`,
    white: 'Trắng',
    black: 'Đen',
    check: 'Chiếu',
    checkmate: (name: string) => `Chiếu hết — ${name} thắng`,
    draw: 'Hòa',
    choose: 'Chọn quân cờ, sau đó chọn ô muốn đi.',
    queenPromotion: 'Tốt sẽ tự phong cấp thành Hậu.',
    newGame: 'Ván mới',
    undo: 'Hoàn tác nước đi',
    flip: 'Lật bàn cờ',
    moveHistory: 'Nước đi',
    noMoves: 'Các nước đi sẽ hiện ở đây.',
    back: 'Về trang chủ', close: 'Đóng', review: 'Xem lại bàn cờ',
    controls: 'Điều khiển ván đấu', sound: 'Âm thanh nước đi', reviewing: 'Đang xem lại nước đi',
    first: 'Vị trí đầu ván', prev: 'Vị trí trước', next: 'Vị trí sau', last: 'Vị trí hiện tại',
  },
} as const;

function gameSnapshot(game: Chess) {
  return {
    fen: game.fen(),
    history: game.history({ verbose: true }),
    turn: game.turn(),
    check: game.isCheck(),
    checkmate: game.isCheckmate(),
    draw: game.isDraw(),
    gameOver: game.isGameOver(),
  };
}

export function LocalPlayClient() {
  const { locale, selectedVariant, setSelectedVariant } = useAppPreferences();
  const text = TEXT[locale];
  const [variant, setVariant] = useState<'CHESS' | 'XIANGQI'>(selectedVariant);
  const gameRef = useRef<Chess | null>(null);
  if (gameRef.current === null) gameRef.current = new Chess();
  const [selected, setSelected] = useState<Square | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [position, setPosition] = useState(() => gameSnapshot(new Chess()));
  const { fen, history, turn, check, checkmate, draw, gameOver } = position;
  const [reviewPly, setReviewPly] = useState<number | null>(null);
  const [resultDismissed, setResultDismissed] = useState(false);
  const currentPly = reviewPly ?? history.length;
  const viewingLive = currentPly === history.length;
  const lastMove = history[currentPly - 1];
  const displayFen = viewingLive ? fen : lastMove?.after ?? CHESS_INITIAL_FEN;
  const material = useMemo(() => gameMaterial(displayFen, history.slice(0, currentPly)), [displayFen, history, currentPly]);
  const moves = useMemo(() => history.map(({ san }) => san), [history]);
  const sound = useMoveSound(history.length);
  const hintsAvailable = variant === 'CHESS' && viewingLive && !gameOver;
  const hints = useChessHint(fen, hintsAvailable, locale);

  function reviewAt(ply: number) {
    hints.clear();
    setSelected(null);
    setReviewPly(ply === history.length ? null : ply);
  }

  const legalTargets = useMemo(() => {
    if (!selected) return new Set<Square>();
    return new Set(new Chess(fen).moves({ square: selected, verbose: true }).map((move) => move.to));
  }, [selected, fen]);

  const sideToMove = turn === 'w' ? text.white : text.black;
  const result = checkmate
    ? text.checkmate(turn === 'w' ? text.black : text.white)
    : draw
      ? text.draw
      : check
        ? `${text.turn(sideToMove)} · ${text.check}`
        : text.turn(sideToMove);

  function selectVariant(next: 'CHESS' | 'XIANGQI') {
    hints.clear();
    setVariant(next);
    setSelectedVariant(next);
  }

  function playMove(from: Square, to: Square) {
    const game = gameRef.current;
    if (!viewingLive || !game || game.isGameOver()) return false;
    try {
      game.move({ from, to, promotion: 'q' });
      hints.clear();
      setSelected(null);
      setPosition(gameSnapshot(game));
      return true;
    } catch {
      return false;
    }
  }

  function handleSquareClick(square: Square) {
    const game = gameRef.current;
    if (!viewingLive || !game || game.isGameOver()) return;
    if (selected && legalTargets.has(square) && playMove(selected, square)) return;
    const piece = game.get(square);
    setSelected(piece?.color === game.turn() ? square : null);
  }

  function startNewGame() {
    const game = gameRef.current;
    if (!game) return;
    game.reset();
    hints.clear();
    setReviewPly(null);
    setResultDismissed(false);
    setSelected(null);
    setFlipped(false);
    setPosition(gameSnapshot(game));
  }

  function undoMove() {
    const game = gameRef.current;
    if (!game) return;
    game.undo();
    hints.clear();
    setReviewPly(null);
    setResultDismissed(false);
    setSelected(null);
    setPosition(gameSnapshot(game));
  }

  if (variant === 'XIANGQI') {
    return (
      <main className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <section className="arena-card rounded-2xl p-6 sm:p-8">
          <div className="flex flex-wrap gap-2" role="group" aria-label="Game variant">
            <button
              type="button"
              onClick={() => selectVariant('CHESS')}
              className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-100 dark:border-slate-700 dark:text-slate-200 dark:hover:bg-slate-800"
            >
              {text.chess}
            </button>
            <button
              type="button"
              aria-pressed="true"
              className="rounded-lg bg-emerald-600 px-3 py-2 text-sm font-semibold text-white"
            >
              {text.xiangqi}
            </button>
          </div>
          <h1 className="mt-6 text-2xl font-bold text-slate-900 dark:text-white">{text.title}</h1>
          <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">{text.unsupported}</p>
          <Link href="/" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-emerald-700 hover:underline dark:text-emerald-300">
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            {text.back}
          </Link>
        </section>
      </main>
    );
  }

  const top = flipped ? 'w' : 'b';
  const bottom = flipped ? 'b' : 'w';
  const activeColor = viewingLive && !gameOver ? turn : null;

  function player(color: 'w' | 'b') {
    return <PlayerCard color={color} active={activeColor === color} captures={material.captures[color]} advantage={color === 'w' ? material.score : -material.score} locale={locale} />;
  }

  return (
    <>
      <GameLayout
        board={(
          <>
            {player(top)}
            <ChessBoard
              fen={displayFen}
              flipped={flipped}
              selected={viewingLive ? selected : null}
              legalTargets={legalTargets}
              lastMove={lastMove}
              hint={hints.hint}
              interactive={viewingLive && !gameOver}
              locale={locale}
              label={text.chess}
              onSquare={handleSquareClick}
              onDrop={playMove}
            />
            {player(bottom)}
          </>
        )}
        sidebar={(
          <GameSidebar
            title={text.title}
            detail={text.chess}
            status={viewingLive ? result : text.reviewing}
            hintMessage={hints.message}
            hintExplanation={hints.explanation}
            moves={moves}
            currentPly={currentPly}
            onSelectPly={reviewAt}
            locale={locale}
            controls={(
              <>
                <GameControls label={text.review}>
                  <GameAction icon={ChevronsLeft} label={text.first} disabled={currentPly === 0} onClick={() => reviewAt(0)} />
                  <GameAction icon={ChevronLeft} label={text.prev} disabled={currentPly === 0} onClick={() => reviewAt(currentPly - 1)} />
                  <GameAction icon={ChevronRight} label={text.next} disabled={viewingLive} onClick={() => reviewAt(currentPly + 1)} />
                  <GameAction icon={ChevronsRight} label={text.last} disabled={viewingLive} onClick={() => reviewAt(history.length)} />
                </GameControls>
                <GameControls label={text.controls}>
                  <GameAction icon={RotateCcw} label={text.newGame} onClick={startNewGame} />
                  <GameAction icon={Undo2} label={text.undo} disabled={!viewingLive || !history.length} onClick={undoMove} />
                  <GameAction icon={RotateCw} label={text.flip} onClick={() => setFlipped((value) => !value)} />
                  <GameAction icon={Lightbulb} label={hints.label} disabled={!hintsAvailable || hints.automatic} pressed={Boolean(hints.hint) && !hints.automatic} onClick={hints.request} />
                  <GameAction icon={Sparkles} label={hints.autoLabel} pressed={hints.automatic} onClick={hints.toggleAutomatic} />
                  <GameAction icon={sound.enabled ? Volume2 : VolumeX} label={text.sound} pressed={sound.enabled} onClick={() => void sound.toggle()} />
                  <button type="button" className="game-secondary-button ml-auto" onClick={() => selectVariant('XIANGQI')}>{text.xiangqi}</button>
                </GameControls>
              </>
            )}
          />
        )}
      />
      {gameOver && !resultDismissed && (
        <GameDialog title={result} icon={Trophy} closeLabel={text.close} onClose={() => setResultDismissed(true)}
          actions={(
            <>
              <button type="button" className="game-primary-button" onClick={startNewGame}><RefreshCw size={16} aria-hidden="true" />{text.newGame}</button>
              <button type="button" className="game-secondary-button" onClick={() => setResultDismissed(true)}>{text.review}</button>
              <Link href="/" className="game-secondary-button">{text.back}</Link>
            </>
          )} />
      )}
    </>
  );
}
