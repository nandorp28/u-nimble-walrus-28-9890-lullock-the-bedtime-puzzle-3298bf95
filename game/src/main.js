// Lullock — the session. One slow rotating puzzle that dims and quiets as
// its stars settle, then closes on three slow breaths. Screens: title → play
// → breathe → goodnight. No score, no timer, no fail state, no fast action.
import { VIEW_WIDTH, VIEW_HEIGHT, BREATH_IN_SEC, BREATH_OUT_SEC, BREATH_COUNT } from './config.js';
import { LullockPuzzle, TOTAL_PIECES } from './puzzle.js';
import { LullockSound } from './audio.js';
import { renderScene, breathingPhase } from './render.js';
import { LullockInput } from './input.js';
import { stageShot, SHOT_TIME_SECONDS } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusLine = document.getElementById('status');

/** The whole session: puzzle, sound, screen, and the breathing clock. */
class LullockSession {
  constructor() {
    this.puzzle = new LullockPuzzle();
    this.sound = new LullockSound();
    this.screen = 'title';
    this.breathElapsed = 0;
    this.soundOn = true;
    this.puzzle.onSettled = (piece, count) => {
      this.sound.chime(count);
      this.announce(`${count} of ${TOTAL_PIECES} stars home. The room dims.`);
    };
    this.puzzle.onComplete = () => {
      this.screen = 'breathe';
      this.breathElapsed = 0;
      this.announce('All seven stars are home. Breathe in… breathe out…');
    };
  }

  /** The player's first gesture: leave the title, start the sound. */
  wake() {
    if (this.screen === 'title') this.screen = 'play';
    this.sound.begin();
  }

  toggleSound() {
    this.soundOn = !this.sound.toggleMute();
    this.announce(this.soundOn ? 'Sound on.' : 'Sound off.');
  }

  restartIfGoodnight() {
    if (this.screen !== 'goodnight') return;
    this.puzzle.reset();
    this.screen = 'play';
    this.breathElapsed = 0;
    this.announce('A new evening. Turn a star to its notch.');
  }

  announce(text) {
    statusLine.textContent = text;
  }

  /** Advance one frame of the live session. */
  update(dtSeconds) {
    if (this.screen === 'play') {
      this.puzzle.update(dtSeconds);
      this.sound.setDimness(this.puzzle.dimness);
    } else if (this.screen === 'breathe') {
      this.breathElapsed += dtSeconds;
      const { progress, breathingIn } = breathingPhase(this.breathElapsed);
      this.sound.breatheSwell(breathingIn ? progress : 1 - progress);
      const total = (BREATH_IN_SEC + BREATH_OUT_SEC) * BREATH_COUNT;
      if (this.breathElapsed >= total) {
        this.screen = 'goodnight';
        this.sound.setDimness(1);
        this.announce('Goodnight.');
      }
    }
  }

  scene() {
    return {
      screen: this.screen,
      puzzle: this.puzzle,
      dimness: this.puzzle.dimness,
      breathElapsed: this.breathElapsed,
    };
  }
}

const session = new LullockSession();
const input = new LullockInput(canvas, session);

/** Fit the 1280x800 stage into the window, letterboxed, never stretched. */
function fitCanvas() {
  const scale = Math.min(window.innerWidth / VIEW_WIDTH, window.innerHeight / VIEW_HEIGHT);
  canvas.width = VIEW_WIDTH;
  canvas.height = VIEW_HEIGHT;
  canvas.style.width = `${Math.floor(VIEW_WIDTH * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_HEIGHT * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
if (shot !== null) {
  // A screenshot scene: stage it, draw it once on a frozen clock, and stop.
  // The frame is a real render of the game's own code at that stage.
  const scene = stageShot(shot, session);
  renderScene(ctx, scene, SHOT_TIME_SECONDS);
  session.announce(`Lullock, ${shot} scene.`);
} else {
  let lastTime = performance.now();
  const frame = (now) => {
    const dt = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    const direction = input.heldDirection();
    if (direction !== 0 && session.screen === 'play') {
      session.puzzle.nudgeSelected(direction, dt);
    }
    session.update(dt);
    renderScene(ctx, session.scene(), now / 1000);
    requestAnimationFrame(frame);
  };
  session.announce('Lullock — a bedtime puzzle that dims you to sleep. Drag a star to begin.');
  requestAnimationFrame(frame);
}
