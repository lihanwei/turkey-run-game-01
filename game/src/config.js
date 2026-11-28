// Shared tuning, stage definitions and small helpers for
// Gobble! The Great Turkey Escape. Nothing here touches the network.
export const VIEW_W = 960;
export const VIEW_H = 540;
export const GROUND_Y = 452;
export const GRAVITY = 2600;
export const JUMP_VELOCITY = -940;
export const DOUBLE_JUMP_VELOCITY = -850;
export const BASE_SPEED = 265;
export const MAX_SPEED = 580;
export const ESCAPE_DISTANCE = 1500;
export const PLAYER_X = 185;
export const METERS_PER_PIXEL = 50;

export const STAGES = [
  {
    name: 'THE FARMYARD',
    start: 0,
    end: 400,
    skyTop: '#6fb7e8',
    skyBottom: '#fde9b8',
    hill: '#8fbf6a',
    far: '#6da34f',
    ground: '#b98a4e',
    groundDark: '#a1763f',
  },
  {
    name: 'THE CORNFIELD',
    start: 400,
    end: 900,
    skyTop: '#f2a93b',
    skyBottom: '#fde9b8',
    hill: '#d9a441',
    far: '#b98a2e',
    ground: '#c08a3e',
    groundDark: '#a3742f',
  },
  {
    name: 'THE KITCHEN',
    start: 900,
    end: 1300,
    skyTop: '#7d4f33',
    skyBottom: '#e8b07e',
    hill: '#6e452c',
    far: '#5d3a24',
    ground: '#8a5a34',
    groundDark: '#744a2a',
  },
  {
    name: 'THE FOREST EDGE',
    start: 1300,
    end: 1500,
    skyTop: '#3f7d5a',
    skyBottom: '#cfe8a8',
    hill: '#2f6b4a',
    far: '#24573c',
    ground: '#7a5c38',
    groundDark: '#654c2e',
  },
];

export function stageFor(distance) {
  for (const stage of STAGES) {
    if (distance < stage.end) return stage;
  }
  return STAGES[STAGES.length - 1];
}

export function stageIndexFor(distance) {
  for (let i = 0; i < STAGES.length; i++) {
    if (distance < STAGES[i].end) return i;
  }
  return STAGES.length - 1;
}

// Deterministic 0..1 hash of an integer, for scenery that must not flicker.
export function hash01(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}

export function clamp(value, low, high) {
  return value < low ? low : value > high ? high : value;
}

export function formatNumber(value) {
  return Math.floor(value).toLocaleString('en-US');
}
