// Lullock — the screenshot scenes behind ?shot=start|dusk|night|breathe.
// Each one plays the real session forward from a fresh puzzle and freezes it
// at a fixed moment, so the frame is what a real game really looks like at
// that stage and the same shot always gives the same frame:
//   start   — the puzzle near its start, bright evening, no star settled;
//   dusk    — three stars home, the sky half-dimmed, the hum half-quieted;
//   night   — six stars home, deep night, nearly quiet;
//   breathe — the closing breathing cue, mid-breath, circle swollen.
//   goodnight — the quiet end screen after the last breath (debug only).
import { BREATH_IN_SEC } from './config.js';

export const SHOT_NAMES = ['start', 'dusk', 'night', 'breathe', 'goodnight'];

/** The fixed clock every screenshot is drawn on, so stars never twinkle. */
export const SHOT_TIME_SECONDS = 12;

/**
 * Stage `session` into the named shot and return the scene to draw once.
 * Any other name is the start shot.
 */
export function stageShot(name, session) {
  const puzzle = session.puzzle;
  puzzle.reset();
  session.breathElapsed = 0;
  if (name === 'dusk') {
    for (let i = 0; i < 3; i += 1) puzzle.settleNow(i);
    puzzle.dimness = puzzle.settledCount / 7;
    session.screen = 'play';
  } else if (name === 'night') {
    for (let i = 0; i < 6; i += 1) puzzle.settleNow(i);
    puzzle.dimness = puzzle.settledCount / 7;
    session.screen = 'play';
  } else if (name === 'breathe') {
    for (let i = 0; i < 7; i += 1) puzzle.settleNow(i);
    puzzle.dimness = 1;
    session.screen = 'breathe';
    // Halfway through the second breath's inhale: the circle is large and
    // the words read "breathe in…".
    session.breathElapsed = (BREATH_IN_SEC + 6) + BREATH_IN_SEC / 2;
  } else if (name === 'goodnight') {
    for (let i = 0; i < 7; i += 1) puzzle.settleNow(i);
    puzzle.dimness = 1;
    session.screen = 'goodnight';
  } else {
    session.screen = 'play';
  }
  return {
    screen: session.screen,
    puzzle,
    dimness: puzzle.dimness,
    breathElapsed: session.breathElapsed,
  };
}
