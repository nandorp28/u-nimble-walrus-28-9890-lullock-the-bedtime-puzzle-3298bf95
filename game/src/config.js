// Lullock — one slow bedtime puzzle. This file holds every number that shapes
// the session: the canvas size, the two rings and their seven star pieces, the
// colours the sky moves through as it dims, and the slow timings. Nothing here
// moves fast on purpose: the whole game is tuned to wind a tired adult down.

export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 800;

// The dial sits a little below centre so the title has room above it.
export const DIAL_X = 640;
export const DIAL_Y = 440;

// Two concentric rings. Each star piece rides one ring and must be turned to
// the faint notch that marks its home. Angles are in degrees, 0 is east.
export const RINGS = [
  { radius: 252, pieces: 4 },
  { radius: 168, pieces: 3 },
];

// Home notches, one per piece, in ring order (outer ring first, then inner).
export const HOME_ANGLES = [20, 110, 200, 290, 65, 185, 305];

// How far each piece starts from home, in degrees. Chosen so no piece begins
// settled and no two pieces on one ring share the same offset.
export const START_OFFSETS = [72, -58, 96, -84, 64, -72, 88];

// A piece settles when it is this close to its home notch.
export const SETTLE_TOLERANCE_DEG = 6;
// A notch brightens to guide the player when its piece is this close.
export const GUIDE_TOLERANCE_DEG = 26;

// The slowest a dragged piece may turn, in degrees per second. Dragging
// further only stretches a soft tether; the piece itself never hurries.
export const MAX_TURN_DEG_PER_SEC = 70;
export const KEY_TURN_DEG_PER_SEC = 48;

// How quickly the scene's dimness chases the settled count (per second).
export const DIM_EASE_PER_SEC = 0.22;

// The breathing cue: seconds to breathe in, seconds to breathe out, breaths.
export const BREATH_IN_SEC = 4;
export const BREATH_OUT_SEC = 6;
export const BREATH_COUNT = 3;

// Palette: the sky lerps from a warm early evening (dim 0) to deep night
// (dim 1). Low contrast throughout, warm amber stars against deep blue.
export const PALETTE = {
  skyTopBright: [58, 74, 130],
  skyBottomBright: [232, 176, 126],
  skyTopDim: [8, 12, 34],
  skyBottomDim: [26, 34, 64],
  starWarm: '#f7c873',
  starSettled: '#ffd98f',
  ringLine: 'rgba(214, 196, 160, 0.34)',
  notchLine: 'rgba(214, 196, 160, 0.30)',
  textSoft: '#e9e2d2',
  textFaint: 'rgba(233, 226, 210, 0.62)',
};

// One soft chime note per settled piece, a rising pentatonic line.
export const CHIME_FREQUENCIES = [523.25, 587.33, 659.25, 783.99, 880.0, 1046.5, 1174.66];
