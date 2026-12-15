import { useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from '../audio/soundEngine';
import { canPlacePiece } from '../game/engine';
import { Grid, TrayPiece } from '../game/types';

export interface DragState {
  piece: TrayPiece;
  pointerX: number;
  pointerY: number;
  isTouch: boolean;
  /** Offset from pointer to top-left of floating piece visual */
  cellSize: number;
  hoverRow: number | null;
  hoverCol: number | null;
  isValid: boolean;
}

interface UseDragPieceOptions {
  grid: Grid;
  boardRef: React.RefObject<HTMLDivElement | null>;
  disabled: boolean;
  onPlace: (pieceUid: string, row: number, col: number) => boolean;
}

const TOUCH_Y_OFFSET = -68;

export function useDragPiece({ grid, boardRef, disabled, onPlace }: UseDragPieceOptions) {
  const [dragState, setDragState] = useState<DragState | null>(null);
  const [selectedPieceUid, setSelectedPieceUid] = useState<string | null>(null);
  const dragRef = useRef<DragState | null>(null);

  const computeGridTarget = useCallback(
    (piece: TrayPiece, clientX: number, clientY: number, isTouch: boolean) => {
      const boardEl = boardRef.current;
      if (!boardEl) {
        return { row: null, col: null, isValid: false, cellSize: 40 };
      }
      const rect = boardEl.getBoundingClientRect();
      const size = grid.length;
      const cellSize = rect.width / size;
      const pRows = piece.matrix.length;
      const pCols = piece.matrix[0]?.length ?? 1;

      // Visual center of dragged piece (lifted above finger on touch)
      const visualCenterX = clientX;
      const visualCenterY = clientY + (isTouch ? TOUCH_Y_OFFSET : 0);

      // Top-left corner of the piece bounding box in viewport coordinates
      const topLeftX = visualCenterX - (pCols * cellSize) / 2;
      const topLeftY = visualCenterY - (pRows * cellSize) / 2;

      const relCol = Math.round((topLeftX - rect.left) / cellSize);
      const relRow = Math.round((topLeftY - rect.top) / cellSize);

      const withinBroadBounds =
        visualCenterX >= rect.left - cellSize * 0.7 &&
        visualCenterX <= rect.right + cellSize * 0.7 &&
        visualCenterY >= rect.top - cellSize * 0.7 &&
        visualCenterY <= rect.bottom + cellSize * 0.7;

      if (!withinBroadBounds) {
        return { row: null, col: null, isValid: false, cellSize };
      }

      const valid = canPlacePiece(grid, piece, relRow, relCol);
      return { row: relRow, col: relCol, isValid: valid, cellSize };
    },
    [boardRef, grid]
  );

  const startDrag = useCallback(
    (piece: TrayPiece, e: React.PointerEvent) => {
      if (disabled || piece.placed) return;
      e.preventDefault();
      soundEngine.unlock();
      soundEngine.playPickup();

      const isTouch = e.pointerType === 'touch';
      const target = computeGridTarget(piece, e.clientX, e.clientY, isTouch);
      const initial: DragState = {
        piece,
        pointerX: e.clientX,
        pointerY: e.clientY,
        isTouch,
        cellSize: target.cellSize,
        hoverRow: target.row,
        hoverCol: target.col,
        isValid: target.isValid,
      };
      dragRef.current = initial;
      setDragState(initial);
      setSelectedPieceUid(piece.uid);
    },
    [computeGridTarget, disabled]
  );

  useEffect(() => {
    if (!dragState) return;

    const handleMove = (e: PointerEvent) => {
      const curr = dragRef.current;
      if (!curr) return;
      const target = computeGridTarget(curr.piece, e.clientX, e.clientY, curr.isTouch);
      const next: DragState = {
        ...curr,
        pointerX: e.clientX,
        pointerY: e.clientY,
        cellSize: target.cellSize,
        hoverRow: target.row,
        hoverCol: target.col,
        isValid: target.isValid,
      };
      dragRef.current = next;
      setDragState(next);
    };

    const handleEnd = () => {
      const curr = dragRef.current;
      dragRef.current = null;
      setDragState(null);
      if (curr && curr.isValid && curr.hoverRow !== null && curr.hoverCol !== null) {
        const placed = onPlace(curr.piece.uid, curr.hoverRow, curr.hoverCol);
        if (placed) {
          setSelectedPieceUid(null);
        }
      }
    };

    window.addEventListener('pointermove', handleMove, { passive: true });
    window.addEventListener('pointerup', handleEnd);
    window.addEventListener('pointercancel', handleEnd);
    return () => {
      window.removeEventListener('pointermove', handleMove);
      window.removeEventListener('pointerup', handleEnd);
      window.removeEventListener('pointercancel', handleEnd);
    };
  }, [computeGridTarget, dragState !== null, onPlace]);

  return {
    dragState,
    selectedPieceUid,
    setSelectedPieceUid,
    startDrag,
    touchYOffset: TOUCH_Y_OFFSET,
  };
}
