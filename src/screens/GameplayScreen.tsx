import React, { useRef } from 'react';
import { DragOverlay } from '../components/DragOverlay';
import { GameBoard } from '../components/GameBoard';
import { HudBar } from '../components/HudBar';
import { PieceTray } from '../components/PieceTray';
import { PowerUpBar } from '../components/PowerUpBar';
import { canPlacePiece } from '../game/engine';
import { useDragPiece } from '../hooks/useDragPiece';
import { useGame } from '../store/gameStore';

export const GameplayScreen: React.FC = () => {
  const {
    state,
    isPaused,
    setIsPaused,
    setShowSettings,
    outcome,
    activeHint,
    bombArmed,
    recentPlacedCells,
    clearEffect,
    floatingEvents,
    placeTrayPieceOnBoard,
    detonateBombAt,
    usePowerUp,
  } = useGame();

  const boardRef = useRef<HTMLDivElement | null>(null);
  const session = state.activeSession;

  const { dragState, selectedPieceUid, setSelectedPieceUid, startDrag, touchYOffset } =
    useDragPiece({
      grid: session?.grid ?? [],
      boardRef,
      disabled: !session || isPaused || Boolean(outcome) || bombArmed,
      onPlace: placeTrayPieceOnBoard,
    });

  if (!session) {
    return null;
  }

  const selectedPiece =
    session.tray.find((p) => p.uid === selectedPieceUid && !p.placed) ?? null;

  const hintPiece = activeHint
    ? session.tray.find((p) => p.uid === activeHint.pieceUid && !p.placed) ?? null
    : null;

  const handleCellClick = (row: number, col: number) => {
    if (isPaused || outcome) return;
    if (bombArmed) {
      detonateBombAt(row, col);
      return;
    }
    if (selectedPiece && canPlacePiece(session.grid, selectedPiece, row, col)) {
      const placed = placeTrayPieceOnBoard(selectedPiece.uid, row, col);
      if (placed) {
        setSelectedPieceUid(null);
      }
    }
  };

  return (
    <main className="h-dvh w-screen overflow-hidden bg-[radial-gradient(ellipse_at_top,#1B2B5C_0%,#0B1124_75%)] text-slate-100 flex flex-col justify-between px-3 pb-safe py-2 select-none">
      <HudBar
        session={session}
        bestClassicScore={state.bestClassicScore}
        lives={state.lives}
        coins={state.coins}
        onPause={() => setIsPaused(true)}
        onOpenSettings={() => setShowSettings(true)}
      />

      <div className="flex-1 flex flex-col items-center justify-center min-h-0 py-1">
        <GameBoard
          grid={session.grid}
          boardRef={boardRef}
          dragState={dragState}
          selectedPiece={selectedPiece}
          activeHint={activeHint}
          hintPiece={hintPiece}
          bombArmed={bombArmed}
          recentPlacedCells={recentPlacedCells}
          clearEffect={clearEffect}
          floatingEvents={floatingEvents}
          onCellClick={handleCellClick}
        />
      </div>

      <div className="flex flex-col gap-2 shrink-0 pb-1">
        <PowerUpBar
          coins={state.coins}
          canUndo={session.undoStack.length > 0}
          bombArmed={bombArmed}
          onUsePowerUp={usePowerUp}
        />
        <PieceTray
          tray={session.tray}
          grid={session.grid}
          draggingUid={dragState?.piece.uid ?? null}
          selectedUid={selectedPieceUid}
          activeHint={activeHint}
          onPointerDownPiece={startDrag}
          onSelectPiece={(piece) =>
            setSelectedPieceUid((curr) => (curr === piece.uid ? null : piece.uid))
          }
        />
      </div>

      <DragOverlay dragState={dragState} touchYOffset={touchYOffset} />
    </main>
  );
};
