// Lullock — the puzzle itself. Seven star pieces ride two rings around a soft
// moon. The player turns each piece slowly toward its home notch; a piece that
// arrives settles with a soft glow, the sky dims one step and the hum quiets
// one step. There is no score, no timer and no fail state: settling is the
// whole game, and the session ends when the seventh star comes home.
import {
  DIAL_X, DIAL_Y, RINGS, HOME_ANGLES, START_OFFSETS,
  SETTLE_TOLERANCE_DEG, MAX_TURN_DEG_PER_SEC, KEY_TURN_DEG_PER_SEC,
  DIM_EASE_PER_SEC,
} from './config.js';

export const TOTAL_PIECES = 7;

/** Shortest signed distance between two angles, in degrees, in (-180, 180]. */
export function angleDifference(from, to) {
  let d = (to - from) % 360;
  if (d > 180) d -= 360;
  if (d <= -180) d += 360;
  return d;
}

function angleOf(x, y) {
  return (Math.atan2(y - DIAL_Y, x - DIAL_X) * 180) / Math.PI;
}

/** One star piece: its ring, its home notch, and where it sits now. */
function makePiece(index) {
  const ringIndex = index < RINGS[0].pieces ? 0 : 1;
  const home = HOME_ANGLES[index];
  return {
    index,
    ring: ringIndex,
    radius: RINGS[ringIndex].radius,
    home,
    angle: home + START_OFFSETS[index],
    // The angle a dragged piece is easing toward; null when untouched.
    targetAngle: null,
    settled: false,
    // 0..1 glow as the settle animation blooms, eased, never a flash.
    settleGlow: 0,
  };
}

export class LullockPuzzle {
  constructor() {
    this.pieces = Array.from({ length: TOTAL_PIECES }, (_, i) => makePiece(i));
    this.settledCount = 0;
    // 0 is bright evening, 1 is deep night. Chases settledCount / 7 slowly.
    this.dimness = 0;
    this.selected = 0;
    // Callbacks the session wires up: onSettled(piece, count), onComplete().
    this.onSettled = null;
    this.onComplete = null;
  }

  reset() {
    this.pieces = Array.from({ length: TOTAL_PIECES }, (_, i) => makePiece(i));
    this.settledCount = 0;
    this.dimness = 0;
    this.selected = 0;
  }

  /** Where a piece sits on the canvas right now. */
  piecePosition(piece) {
    const radians = (piece.angle * Math.PI) / 180;
    return {
      x: DIAL_X + Math.cos(radians) * piece.radius,
      y: DIAL_Y + Math.sin(radians) * piece.radius,
    };
  }

  /** The piece nearest a pointer point, when it is close enough to grab. */
  pieceNear(x, y) {
    let best = null;
    let bestDistance = 52;
    for (const piece of this.pieces) {
      if (piece.settled) continue;
      const p = this.piecePosition(piece);
      const d = Math.hypot(p.x - x, p.y - y);
      if (d < bestDistance) {
        bestDistance = d;
        best = piece;
      }
    }
    return best;
  }

  /** A dragged piece eases toward the pointer's angle, never faster than the cap. */
  dragPiece(piece, pointerX, pointerY) {
    if (!piece || piece.settled) return;
    piece.targetAngle = angleOf(pointerX, pointerY);
  }

  releasePiece(piece) {
    if (piece) piece.targetAngle = null;
  }

  /** Turn the selected piece with the arrow keys, at a gentle fixed pace. */
  nudgeSelected(direction, dtSeconds) {
    const piece = this.pieces[this.selected];
    if (!piece || piece.settled) return;
    piece.angle += direction * KEY_TURN_DEG_PER_SEC * dtSeconds;
    piece.targetAngle = null;
  }

  /** Step to the next unsettled piece, for keyboard play. */
  selectNext() {
    for (let step = 1; step <= TOTAL_PIECES; step += 1) {
      const candidate = this.pieces[(this.selected + step) % TOTAL_PIECES];
      if (!candidate.settled) {
        this.selected = candidate.index;
        return;
      }
    }
  }

  /** Settle a piece instantly (used by screenshot staging, never by play). */
  settleNow(index) {
    const piece = this.pieces[index];
    if (piece.settled) return;
    piece.angle = piece.home;
    piece.settled = true;
    piece.settleGlow = 1;
    this.settledCount += 1;
  }

  /** Advance one frame: ease dragged pieces, settle arrivals, chase dimness. */
  update(dtSeconds) {
    for (const piece of this.pieces) {
      if (piece.settled) {
        piece.settleGlow = Math.min(1, piece.settleGlow + dtSeconds * 0.8);
        continue;
      }
      if (piece.targetAngle !== null) {
        const gap = angleDifference(piece.angle, piece.targetAngle);
        const maxStep = MAX_TURN_DEG_PER_SEC * dtSeconds;
        piece.angle += Math.max(-maxStep, Math.min(maxStep, gap));
      }
      if (Math.abs(angleDifference(piece.angle, piece.home)) <= SETTLE_TOLERANCE_DEG) {
        piece.angle = piece.home;
        piece.settled = true;
        piece.targetAngle = null;
        this.settledCount += 1;
        if (this.onSettled) this.onSettled(piece, this.settledCount);
        if (this.settledCount === TOTAL_PIECES && this.onComplete) this.onComplete();
      }
    }
    const targetDim = this.settledCount / TOTAL_PIECES;
    const step = DIM_EASE_PER_SEC * dtSeconds;
    this.dimness += Math.max(-step, Math.min(step, targetDim - this.dimness));
  }
}
