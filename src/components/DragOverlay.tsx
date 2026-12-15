import React from 'react';
import { DragState } from '../hooks/useDragPiece';
import { BlockTile } from './BlockTile';

interface DragOverlayProps {
  dragState: DragState | null;
  touchYOffset: number;
}

export const DragOverlay: React.FC<DragOverlayProps> = ({ dragState, touchYOffset }) => {
  if (!dragState) return null;

  const { piece, pointerX, pointerY, isTouch, cellSize } = dragState;
  const rows = piece.matrix.length;
  const cols = piece.matrix[0]?.length ?? 1;
  const tileSize = Math.max(26, Math.min(48, cellSize - 3));
  const width = cols * cellSize;
  const height = rows * cellSize;

  const x = pointerX - width / 2;
  const y = pointerY + (isTouch ? touchYOffset : 0) - height / 2;

  return (
    <div
      className="fixed top-0 left-0 z-50 pointer-events-none"
      style={{
        transform: `translate3d(${x}px, ${y}px, 0) scale(1.04)`,
        width: `${width}px`,
        height: `${height}px`,
      }}
    >
      <div
        className="grid gap-[3px] w-full h-full drop-shadow-[0_14px_22px_rgba(0,0,0,0.65)]"
        style={{
          gridTemplateColumns: `repeat(${cols}, ${tileSize}px)`,
          gridTemplateRows: `repeat(${rows}, ${tileSize}px)`,
        }}
      >
        {piece.matrix.map((rowArr, r) =>
          rowArr.map((val, c) =>
            val === 1 ? (
              <BlockTile key={`${r}-${c}`} color={piece.color} />
            ) : (
              <div key={`${r}-${c}`} />
            )
          )
        )}
      </div>
    </div>
  );
};
