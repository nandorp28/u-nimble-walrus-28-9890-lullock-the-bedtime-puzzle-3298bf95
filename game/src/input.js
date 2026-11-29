// Lullock — input. Mouse drags a star slowly around its ring; the arrow keys
// turn the selected star (the one with the dashed ring); Tab moves the
// selection to the next unsettled star; M toggles the sound; R begins again
// from the goodnight screen. Nothing here is fast: a dragged star is capped
// at a gentle turn rate by the puzzle itself.
import { VIEW_WIDTH, VIEW_HEIGHT } from './config.js';

/** Map a pointer event on the canvas to the game's 1280x800 coordinates. */
function toGameCoords(canvas, event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((event.clientX - rect.left) / rect.width) * VIEW_WIDTH,
    y: ((event.clientY - rect.top) / rect.height) * VIEW_HEIGHT,
  };
}

export class LullockInput {
  constructor(canvas, session) {
    this.canvas = canvas;
    this.session = session;
    this.dragged = null;
    this.keysHeld = new Set();

    canvas.addEventListener('pointerdown', (event) => {
      const p = toGameCoords(canvas, event);
      this.session.wake();
      const piece = session.puzzle.pieceNear(p.x, p.y);
      if (piece) {
        this.dragged = piece;
        session.puzzle.selected = piece.index;
        canvas.setPointerCapture(event.pointerId);
      }
    });

    canvas.addEventListener('pointermove', (event) => {
      if (!this.dragged) return;
      const p = toGameCoords(canvas, event);
      session.puzzle.dragPiece(this.dragged, p.x, p.y);
    });

    const release = () => {
      if (this.dragged) session.puzzle.releasePiece(this.dragged);
      this.dragged = null;
    };
    canvas.addEventListener('pointerup', release);
    canvas.addEventListener('pointercancel', release);

    window.addEventListener('keydown', (event) => {
      if (event.key === 'Tab') {
        event.preventDefault();
        session.wake();
        session.puzzle.selectNext();
        return;
      }
      if (event.key === 'm' || event.key === 'M') {
        session.toggleSound();
        return;
      }
      if (event.key === 'r' || event.key === 'R') {
        session.restartIfGoodnight();
        return;
      }
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        session.wake();
        this.keysHeld.add(event.key);
      }
    });
    window.addEventListener('keyup', (event) => {
      this.keysHeld.delete(event.key);
    });
  }

  /** Arrow keys held this frame, as -1, 0 or +1. */
  heldDirection() {
    const left = this.keysHeld.has('ArrowLeft') ? -1 : 0;
    const right = this.keysHeld.has('ArrowRight') ? 1 : 0;
    return left + right;
  }
}
