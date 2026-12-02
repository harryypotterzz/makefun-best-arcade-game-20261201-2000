// SPORESTORM tuning: every number the game balances on lives in this file,
// so a balance change never means hunting through the game logic.

export const VIEW_W = 1280;
export const VIEW_H = 720;

export const PLAYER = {
  radius: 16,
  speed: 470,
  fireGap: 0.14,
  lives: 3,
  invuln: 2.0,
  bulletSpeed: 690,
};

export const COMBO = {
  window: 2.5,
  maxMult: 8,
};

export const GRAZE = { radius: 30, points: 10 };
export const DEW = { points: 50, fall: 75, magnet: 120 };
export const SUNPETAL_POINTS = 500;

// One row per foe kind: health, drift speed, size, score, colour.
export const FOES = {
  drifter: { hp: 1, speed: 58, radius: 18, score: 100, color: '#b678ff', glow: '#8a3ffc' },
  weaver: { hp: 1, speed: 128, radius: 15, score: 150, color: '#ff5fa2', glow: '#d6336c' },
  spinner: { hp: 3, speed: 74, radius: 21, score: 300, color: '#ffb347', glow: '#e8890c' },
  bloom: { hp: 26, speed: 36, radius: 56, score: 1000, color: '#ff7ad9', glow: '#c2258f' },
};

export const COLORS = {
  bgTop: '#0b1026',
  bgBottom: '#0e2a33',
  player: '#5ff2e0',
  playerGlow: '#19c8b4',
  bullet: '#aef7ff',
  foeBullet: '#ff6fb5',
  dew: '#b6ff7a',
  sunpetal: '#ffe066',
  text: '#eaf6ff',
  dim: '#8fa8c0',
};

// How a wave is built: drifters always, weavers from wave 2, spinners from
// wave 4, and a Bloom boss every 5th wave with an escort.
export function compositionFor(wave) {
  const kinds = [];
  const drifters = 6 + wave * 2;
  for (let i = 0; i < drifters; i++) kinds.push('drifter');
  if (wave >= 2) for (let i = 0; i < wave; i++) kinds.push('weaver');
  if (wave >= 4) for (let i = 0; i < wave - 2; i++) kinds.push('spinner');
  if (wave % 5 === 0) kinds.push('bloom');
  return kinds;
}

// Enemy speed grows a little every wave, so later waves feel faster without
// ever becoming unreadable.
export function speedScale(wave) {
  return 1 + (wave - 1) * 0.06;
}
