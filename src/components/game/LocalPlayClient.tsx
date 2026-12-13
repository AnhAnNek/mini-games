'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import { Chess } from 'chess.js';
import {
  ChevronLeft, ChevronRight, ChevronsLeft, ChevronsRight, Lightbulb, RefreshCw,
  RotateCcw, RotateCw, Sparkles, Trophy, Undo2, Volume2, VolumeX,
} from 'lucide-react';
import { GameBoard } from './GameBoard';
import { sideName } from './GamePiece';
import { PlayerCard } from './PlayerCard';
import { GameLayout } from './GameLayout';
import { GameSidebar } from './GameSidebar';
import { GameAction, GameControls } from './GameControls';
import { GameMusicControls } from './GameMusicControls';
import { GameDialog } from './GameDialog';
import { gameMaterial } from './game-material';
import { useGameMusic } from './useGameMusic';
import { useMoveSound } from './useMoveSound';
import { useMoveHint } from './useMoveHint';
import { boardPosition, INITIAL_FEN } from '@/core/game/board';
import type { GameVariant } from '@/core/game/types';
import { Xiangqi } from '@/core/xiangqi';
import { useAppPreferences } from '@/components/providers/AppPreferencesProvider';

const TEXT = {
  en: {
    title: 'Play with a friend',
    subtitle: 'Two players take turns on the same device.',
    chess: 'International Chess',
    xiangqi: 'Xiangqi',
    turn: (name: string) => `${name} to move`,
    check: 'Check',
    checkmate: (name: string) => `Checkmate — ${name} wins`,
    draw: 'Draw',
    stalemate: (name: string) => `No legal moves — ${name} wins`,
    perpetualCheck: (name: string) => `Perpetual check — ${name} wins`,
    perpetualChase: (name: string) => `Perpetual chase — ${name} wins`,
    newGame: 'New game',
    undo: 'Undo move',
    flip: 'Flip board',
    back: 'Back to home', close: 'Close', review: 'Review board',
    controls: 'Game controls', sound: 'Move sound', reviewing: 'Reviewing moves',
    first: 'First position', prev: 'Previous position', next: 'Next position', last: 'Live position',
  },
  vi: {
    title: 'Chơi cùng bạn bè',
    subtitle: 'Hai người chơi lần lượt trên cùng một thiết bị.',
    chess: 'Cờ vua quốc tế',
    xiangqi: 'Cờ tướng',
    turn: (name: string) => `Lượt ${name}`,
    check: 'Chiếu',
    checkmate: (name: string) => `Chiếu hết — ${name} thắng`,
    draw: 'Hòa',
    stalemate: (name: string) => `Hết nước đi — ${name} thắng`,
    perpetualCheck: (name: string) => `Trường chiếu — ${name} thắng`,
    perpetualChase: (name: string) => `Trường bắt — ${name} thắng`,
    newGame: 'Ván mới',
    undo: 'Hoàn tác nước đi',
    flip: 'Lật bàn cờ',
    back: 'Về trang chủ', close: 'Đóng', review: 'Xem lại bàn cờ',
    controls: 'Điều khiển ván đấu', sound: 'Âm thanh nước đi', reviewing: 'Đang xem lại nước đi',
    first: 'Vị trí đầu ván', prev: 'Vị trí trước', next: 'Vị trí sau', last: 'Vị trí hiện tại',
  },
} as const;

function gameSnapshot(game: Chess | Xiangqi) {
  const termination = game instanceof Xiangqi ? game.termination() : game.isCheckmate()
    ? { result: game.turn() === 'w' ? 'SECOND_WIN' : 'FIRST_WIN', reason: 'CHECKMATE' } as const
    : game.isDraw() ? { result: 'DRAW', reason: null } as const : null;
  return {
    fen: game.fen(),
    history: game instanceof Xiangqi ? game.history() : game.history({ verbose: true }).map((move) => ({ ...move, notation: move.san })),
    turn: game.turn(),
    check: game.isCheck(),
    termination,
  };
}

export function LocalPlayClient({ initialVariant }: { initialVariant?: GameVariant }) {
  const { selectedVariant, setSelectedVariant } = useAppPreferences();
  const [variant, setVariant] = useState(initialVariant ?? selectedVariant);
  const [games] = useState(() => ({ CHESS: new Chess(), XIANGQI: new Xiangqi() }));

  return <LocalGame key={variant} variant={variant} game={games[variant]} onVariantChange={(next) => {
    setVariant(next);
    setSelectedVariant(next);
  }} />;
}

function LocalGame({ variant, game, onVariantChange }: {
  variant: GameVariant;
  game: Chess | Xiangqi;
  onVariantChange: (variant: GameVariant) => void;
}) {
  const { locale } = useAppPreferences();
  const text = TEXT[locale];
  const [selected, setSelected] = useState<string | null>(null);
  const [flipped, setFlipped] = useState(false);
  const [position, setPosition] = useState(() => gameSnapshot(game));
  const { fen, history, turn, check, termination } = position;
  const gameOver = termination !== null;
  const [reviewPly, setReviewPly] = useState<number | null>(null);
  const [resultDismissed, setResultDismissed] = useState(false);
  const currentPly = reviewPly ?? history.length;
  const viewingLive = currentPly === history.length;
  const lastMove = history[currentPly - 1];
  const displayFen = viewingLive ? fen : lastMove?.after ?? INITIAL_FEN[variant];
  const material = useMemo(() => gameMaterial(variant, displayFen, history.slice(0, currentPly)), [variant, displayFen, history, currentPly]);
  const moves = useMemo(() => history.map(({ notation }) => notation), [history]);
  const sound = useMoveSound(history.length);
  const music = useGameMusic(viewingLive && !gameOver);
  const hintsAvailable = viewingLive && !gameOver;
  const hints = useMoveHint(variant, fen, history, hintsAvailable, locale);

  function reviewAt(ply: number) {
    hints.clear();
    setSelected(null);
    setReviewPly(ply === history.length ? null : ply);
  }

  const legalTargets = useMemo(() => new Set(
    selected && viewingLive && !gameOver ? boardPosition(variant, fen).legalTargets(selected) : [],
  ), [selected, viewingLive, gameOver, variant, fen]);

  const sideToMove = sideName(variant, turn, locale);
  const winner = sideName(variant, termination?.result === 'FIRST_WIN' ? 'w' : 'b', locale);
  const result = !termination
    ? [text.turn(sideToMove), check ? text.check : ''].filter(Boolean).join(' · ')
    : termination.result === 'DRAW' ? text.draw
    : termination.reason === 'STALEMATE' ? text.stalemate(winner)
    : termination.reason === 'PERPETUAL_CHECK' ? text.perpetualCheck(winner)
    : termination.reason === 'PERPETUAL_CHASE' ? text.perpetualChase(winner)
    : text.checkmate(winner);
  const label = variant === 'CHESS' ? text.chess : text.xiangqi;
  const otherVariant = variant === 'CHESS' ? 'XIANGQI' : 'CHESS';

  function playMove(from: string, to: string) {
    if (!viewingLive || gameOver) return;
    try {
      game.move({ from, to, promotion: variant === 'CHESS' ? 'q' : undefined });
    } catch {
      return;
    }
    hints.clear();
    setSelected(null);
    setPosition(gameSnapshot(game));
  }

  function handleSquareClick(square: string) {
    if (!viewingLive || gameOver) return;
    if (selected && legalTargets.has(square)) {
      playMove(selected, square);
      return;
    }
    const piece = game instanceof Xiangqi ? game.get(square) : game.get(square as Parameters<Chess['get']>[0]);
    setSelected(piece?.color === game.turn() ? square : null);
  }

  function resetView() {
    hints.clear();
    setReviewPly(null);
    setResultDismissed(false);
    setSelected(null);
    setPosition(gameSnapshot(game));
  }

  function startNewGame() {
    game.reset();
    setFlipped(false);
    resetView();
  }

  function undoMove() {
    game.undo();
    resetView();
  }

  const top = flipped ? 'w' : 'b';
  const bottom = flipped ? 'b' : 'w';
  const activeColor = viewingLive && !gameOver ? turn : null;

  function player(color: 'w' | 'b') {
    return <PlayerCard variant={variant} color={color} active={activeColor === color} captures={material.captures[color]} advantage={color === 'w' ? material.score : -material.score} locale={locale} />;
  }

  return (
    <>
      <GameLayout
        musicRef={music.attachAudio}
        trackId={music.trackId}
        onBoardInteraction={music.start}
        board={(
          <>
            {player(top)}
            <GameBoard
              key={variant}
              variant={variant}
              fen={displayFen}
              flipped={flipped}
              selected={viewingLive ? selected : null}
              legalTargets={legalTargets}
              lastMove={lastMove}
              hint={hints.hint}
              interactive={viewingLive && !gameOver}
              locale={locale}
              label={label}
              onSquare={handleSquareClick}
              onDrop={playMove}
            />
            {player(bottom)}
          </>
        )}
        sidebar={(
          <GameSidebar
            title={text.title}
            detail={label}
            variant={variant}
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
                  <GameMusicControls music={music} />
                  <button type="button" className="game-secondary-button ml-auto" onClick={() => onVariantChange(otherVariant)}>{otherVariant === 'XIANGQI' ? text.xiangqi : text.chess}</button>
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
