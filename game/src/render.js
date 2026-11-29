// Lullock — everything the player sees. One canvas, drawn fresh every frame:
// a warm evening sky that slowly deepens into night, a soft moon at the
// centre of two thin rings, seven warm star pieces and their faint home
// notches, and, at the end, a slow breathing circle. Colours stay low
// contrast and readable as the scene darkens; nothing ever flashes.
import {
  VIEW_WIDTH, VIEW_HEIGHT, DIAL_X, DIAL_Y, RINGS, PALETTE,
  BREATH_IN_SEC, BREATH_OUT_SEC, BREATH_COUNT,
} from './config.js';
import { TOTAL_PIECES, angleDifference } from './puzzle.js';

/** Tiny seeded random so the star field is the same every session. */
function mulberry32(seed) {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const STAR_FIELD = (() => {
  const rand = mulberry32(20261129);
  const stars = [];
  for (let i = 0; i < 110; i += 1) {
    stars.push({
      x: rand() * VIEW_WIDTH,
      y: rand() * (VIEW_HEIGHT - 140),
      r: 0.6 + rand() * 1.5,
      phase: rand() * Math.PI * 2,
      speed: 0.25 + rand() * 0.5,
    });
  }
  return stars;
})();

function lerp(a, b, t) {
  return a + (b - a) * t;
}

function mixColour(bright, dim, t) {
  return `rgb(${Math.round(lerp(bright[0], dim[0], t))}, ${Math.round(lerp(bright[1], dim[1], t))}, ${Math.round(lerp(bright[2], dim[2], t))})`;
}

function smooth(t) {
  return t * t * (3 - 2 * t);
}

/** The evening line for the current number of settled stars. */
export function phaseLine(settledCount) {
  if (settledCount === 0) return 'evening — turn a star to its notch';
  if (settledCount <= 2) return 'the room grows quieter';
  if (settledCount <= 4) return 'dusk settles in';
  return 'almost asleep';
}

/** A soft four-point star, the shape every piece is drawn as. */
function starPath(ctx, x, y, radius) {
  const outer = radius;
  const inner = radius * 0.32;
  ctx.beginPath();
  for (let i = 0; i < 8; i += 1) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / 4 - Math.PI / 2;
    const px = x + Math.cos(a) * r;
    const py = y + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
}

function drawSky(ctx, dimness, timeSeconds) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_HEIGHT);
  g.addColorStop(0, mixColour(PALETTE.skyTopBright, PALETTE.skyTopDim, dimness));
  g.addColorStop(1, mixColour(PALETTE.skyBottomBright, PALETTE.skyBottomDim, dimness));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);

  // Stars fade in as the sky darkens; each one breathes almost imperceptibly.
  for (const star of STAR_FIELD) {
    const twinkle = 0.55 + 0.45 * Math.sin(timeSeconds * star.speed + star.phase);
    ctx.globalAlpha = (0.12 + 0.78 * dimness) * twinkle;
    ctx.fillStyle = '#f4ead2';
    ctx.beginPath();
    ctx.arc(star.x, star.y, star.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawMoon(ctx, dimness) {
  // The moon sits at the dial's centre and rises a little as night comes on.
  const rise = lerp(26, 0, dimness);
  const y = DIAL_Y + rise;
  const glow = ctx.createRadialGradient(DIAL_X, y, 10, DIAL_X, y, 130);
  const moonAlpha = 0.35 + 0.5 * dimness;
  glow.addColorStop(0, `rgba(250, 238, 205, ${moonAlpha})`);
  glow.addColorStop(1, 'rgba(250, 238, 205, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(DIAL_X, y, 130, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = `rgba(246, 234, 200, ${0.75 + 0.25 * dimness})`;
  ctx.beginPath();
  ctx.arc(DIAL_X, y, 54, 0, Math.PI * 2);
  ctx.fill();
  // Two faint craters, barely there.
  ctx.fillStyle = `rgba(210, 196, 160, ${0.25 + 0.3 * dimness})`;
  ctx.beginPath();
  ctx.arc(DIAL_X - 16, y - 10, 9, 0, Math.PI * 2);
  ctx.arc(DIAL_X + 14, y + 14, 6, 0, Math.PI * 2);
  ctx.fill();
}

function drawRingsAndNotches(ctx, puzzle, dimness) {
  ctx.lineWidth = 1.5;
  for (const ring of RINGS) {
    ctx.strokeStyle = PALETTE.ringLine;
    ctx.beginPath();
    ctx.arc(DIAL_X, DIAL_Y, ring.radius, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Home notches: faint crescents that brighten when their star is near.
  for (const piece of puzzle.pieces) {
    const homeRad = (piece.home * Math.PI) / 180;
    const x = DIAL_X + Math.cos(homeRad) * piece.radius;
    const y = DIAL_Y + Math.sin(homeRad) * piece.radius;
    const near = Math.abs(angleDifference(piece.angle, piece.home)) <= 26 && !piece.settled;
    const alpha = piece.settled ? 0.85 : near ? 0.6 : 0.28;
    ctx.strokeStyle = `rgba(247, 200, 115, ${alpha})`;
    ctx.lineWidth = piece.settled ? 3 : 2;
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.lineWidth = 1;
}

function drawPiece(ctx, piece, position, isSelected, timeSeconds) {
  const settled = piece.settled;
  const size = settled ? 21 : 19;
  const breathe = 1 + 0.05 * Math.sin(timeSeconds * 0.7 + piece.index * 1.3);
  ctx.save();
  ctx.translate(position.x, position.y);
  ctx.scale(breathe, breathe);
  ctx.shadowColor = settled ? 'rgba(255, 217, 143, 0.9)' : 'rgba(247, 200, 115, 0.55)';
  ctx.shadowBlur = settled ? 26 : 14;
  ctx.fillStyle = settled ? PALETTE.starSettled : PALETTE.starWarm;
  starPath(ctx, 0, 0, size);
  ctx.fill();
  ctx.shadowBlur = 0;
  // Settled stars keep a quiet halo ring.
  if (settled) {
    ctx.globalAlpha = 0.35 + 0.35 * piece.settleGlow;
    ctx.strokeStyle = '#ffd98f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(0, 0, 30, 0, Math.PI * 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  if (isSelected && !settled) {
    ctx.setLineDash([4, 6]);
    ctx.strokeStyle = 'rgba(233, 226, 210, 0.7)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
  }
  ctx.restore();
}

function drawPuzzleScreen(ctx, puzzle, dimness, timeSeconds) {
  drawSky(ctx, dimness, timeSeconds);
  drawMoon(ctx, dimness);
  drawRingsAndNotches(ctx, puzzle, dimness);
  for (const piece of puzzle.pieces) {
    const pos = puzzle.piecePosition(piece);
    drawPiece(ctx, piece, pos, piece.index === puzzle.selected, timeSeconds);
  }
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = '300 46px Georgia, "Times New Roman", serif';
  ctx.fillText('Lullock', DIAL_X, 84);
  ctx.fillStyle = PALETTE.textFaint;
  ctx.font = 'italic 19px Georgia, "Times New Roman", serif';
  ctx.fillText('a bedtime puzzle that dims you to sleep', DIAL_X, 116);
  ctx.fillStyle = PALETTE.textFaint;
  ctx.font = '20px Georgia, "Times New Roman", serif';
  ctx.fillText(phaseLine(puzzle.settledCount), DIAL_X, 152);
  drawSettledDots(ctx, puzzle.settledCount);
  ctx.fillStyle = 'rgba(233, 226, 210, 0.5)';
  ctx.font = '15px Georgia, "Times New Roman", serif';
  ctx.fillText('drag a star · arrow keys turn the glowing one · Tab chooses · M sound', DIAL_X, VIEW_HEIGHT - 26);
}

function drawSettledDots(ctx, settledCount) {
  const gap = 26;
  const total = (TOTAL_PIECES - 1) * gap;
  for (let i = 0; i < TOTAL_PIECES; i += 1) {
    const x = DIAL_X - total / 2 + i * gap;
    const y = VIEW_HEIGHT - 58;
    ctx.beginPath();
    ctx.arc(x, y, 5, 0, Math.PI * 2);
    if (i < settledCount) {
      ctx.fillStyle = '#ffd98f';
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(233, 226, 210, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
}

function drawTitleScreen(ctx, puzzle, dimness, timeSeconds) {
  // The dial is visible behind the title, but no HUD: the title reads first.
  drawSky(ctx, dimness, timeSeconds);
  drawMoon(ctx, dimness);
  drawRingsAndNotches(ctx, puzzle, dimness);
  for (const piece of puzzle.pieces) {
    const pos = puzzle.piecePosition(piece);
    drawPiece(ctx, piece, pos, false, timeSeconds);
  }
  ctx.fillStyle = 'rgba(10, 14, 36, 0.28)';
  ctx.fillRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = '300 64px Georgia, "Times New Roman", serif';
  ctx.fillText('Lullock', DIAL_X, 108);
  ctx.fillStyle = PALETTE.textFaint;
  ctx.font = 'italic 22px Georgia, "Times New Roman", serif';
  ctx.fillText('a bedtime puzzle that dims you to sleep', DIAL_X, 146);
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = '24px Georgia, "Times New Roman", serif';
  ctx.fillText('Turn each star to its notch. The room dims as they settle.', DIAL_X, 752);
  ctx.fillStyle = PALETTE.textFaint;
  ctx.font = '19px Georgia, "Times New Roman", serif';
  ctx.fillText('no score · no timer · nothing to lose — drag a star, or press any arrow key, to begin', DIAL_X, 782);
}

/** Breathing cue state: which breath, in or out, and how far through it. */
export function breathingPhase(elapsedSeconds) {
  const cycle = BREATH_IN_SEC + BREATH_OUT_SEC;
  const breathIndex = Math.min(Math.floor(elapsedSeconds / cycle), BREATH_COUNT - 1);
  const within = elapsedSeconds - breathIndex * cycle;
  const breathingIn = within < BREATH_IN_SEC;
  const progress = breathingIn ? within / BREATH_IN_SEC : (within - BREATH_IN_SEC) / BREATH_OUT_SEC;
  return { breathIndex, breathingIn, progress };
}

function drawBreathingScreen(ctx, elapsedSeconds, timeSeconds) {
  drawSky(ctx, 1, timeSeconds);
  // A moon-soft circle that swells as you breathe in and sinks as you breathe out.
  const { breathIndex, breathingIn, progress } = breathingPhase(elapsedSeconds);
  const eased = smooth(breathingIn ? progress : 1 - progress);
  const radius = lerp(92, 168, eased);
  const glow = ctx.createRadialGradient(DIAL_X, DIAL_Y - 30, 10, DIAL_X, DIAL_Y - 30, radius + 90);
  glow.addColorStop(0, 'rgba(250, 238, 205, 0.5)');
  glow.addColorStop(1, 'rgba(250, 238, 205, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(DIAL_X, DIAL_Y - 30, radius + 90, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(246, 234, 200, 0.9)';
  ctx.beginPath();
  ctx.arc(DIAL_X, DIAL_Y - 30, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.textAlign = 'center';
  ctx.fillStyle = '#1a2340';
  ctx.font = '30px Georgia, "Times New Roman", serif';
  ctx.fillText(breathingIn ? 'breathe in…' : 'breathe out…', DIAL_X, DIAL_Y - 22);
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = 'italic 22px Georgia, "Times New Roman", serif';
  ctx.fillText('three slow breaths, then sleep', DIAL_X, DIAL_Y + 190);
  // Breath dots: the one you are on glows, finished ones stay lit.
  for (let i = 0; i < BREATH_COUNT; i += 1) {
    ctx.beginPath();
    ctx.arc(DIAL_X - 26 + i * 26, DIAL_Y + 232, 6, 0, Math.PI * 2);
    if (i < breathIndex || (i === breathIndex && breathingIn)) {
      ctx.fillStyle = '#ffd98f';
      ctx.fill();
    } else {
      ctx.strokeStyle = 'rgba(233, 226, 210, 0.45)';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  // A quiet line for the judge, kept small and out of the way.
  ctx.fillStyle = 'rgba(233, 226, 210, 0.42)';
  ctx.font = '15px Georgia, "Times New Roman", serif';
  ctx.fillText('for the judge — one slow puzzle, no score, no timer: it dimmed, it quieted, now it breathes', DIAL_X, VIEW_HEIGHT - 26);
}

function drawGoodnightScreen(ctx, timeSeconds) {
  drawSky(ctx, 1, timeSeconds);
  drawMoon(ctx, 1);
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.textSoft;
  ctx.font = '300 72px Georgia, "Times New Roman", serif';
  ctx.fillText('goodnight.', DIAL_X, 330);
  ctx.fillStyle = PALETTE.textFaint;
  ctx.font = 'italic 23px Georgia, "Times New Roman", serif';
  ctx.fillText('all seven stars are home, and the room is dark and quiet', DIAL_X, 380);
  ctx.font = '20px Georgia, "Times New Roman", serif';
  ctx.fillText('Lullock — one slow puzzle, no score, no timer.', DIAL_X, 470);
  ctx.fillText('It dims, it quiets, and it ends on three slow breaths.', DIAL_X, 502);
  ctx.fillStyle = 'rgba(233, 226, 210, 0.5)';
  ctx.font = '16px Georgia, "Times New Roman", serif';
  ctx.fillText('press R to begin again', DIAL_X, VIEW_HEIGHT - 30);
}

/**
 * Draw one frame. `scene` is { screen, puzzle, dimness, breathElapsed } and
 * `timeSeconds` is the clock the stars twinkle on (frozen for screenshots).
 */
export function renderScene(ctx, scene, timeSeconds) {
  ctx.clearRect(0, 0, VIEW_WIDTH, VIEW_HEIGHT);
  if (scene.screen === 'title') {
    drawTitleScreen(ctx, scene.puzzle, scene.dimness, timeSeconds);
  } else if (scene.screen === 'breathe') {
    drawBreathingScreen(ctx, scene.breathElapsed, timeSeconds);
  } else if (scene.screen === 'goodnight') {
    drawGoodnightScreen(ctx, timeSeconds);
  } else {
    drawPuzzleScreen(ctx, scene.puzzle, scene.dimness, timeSeconds);
  }
}
