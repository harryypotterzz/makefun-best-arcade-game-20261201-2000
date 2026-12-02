// SPORESTORM: the loop, the state machine and the wave flow.
// States: title -> playing -> (wave banners between waves) -> gameover.
// ?shot=start|play|boss|end&seed=N presets a deterministic scene so the
// screenshots are real renders of this code at its best.

import { VIEW_W, VIEW_H, PLAYER, COMBO } from './config.js';
import { makeRng } from './random.js';
import { AudioEngine } from './audio.js';
import { Input } from './input.js';
import { makePlayer, updatePlayer, updateBullets, updateParticles, updateDew, collide, addText, spawnParticles } from './entities.js';
import { startWave, updateFoes } from './enemies.js';
import { drawBackground, drawWorld, drawHud, drawTitle, drawGameOver } from './render.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(window.location.search);
const seed = Number(params.get('seed') || '1') || 1;
const shot = params.get('shot') || '';

const audio = new AudioEngine();
const input = new Input(canvas);
input.onGesture = () => {
  audio.ensure();
  audio.startMusic();
};

function buildScenery(rng) {
  const stars = [];
  for (let i = 0; i < 90; i++) {
    stars.push({ x: rng.range(0, VIEW_W), y: rng.range(0, VIEW_H * 0.7), tw: rng.range(0, Math.PI * 2) });
  }
  const plants = [];
  for (let i = 0; i < 9; i++) {
    plants.push({ x: 60 + i * 140 + rng.range(-30, 30), h: rng.range(46, 110), lean: rng.range(-26, 26) });
  }
  const motes = [];
  for (let i = 0; i < 26; i++) {
    motes.push({ x: rng.range(0, VIEW_W), y: rng.range(0, VIEW_H), r: rng.range(1, 2.6), speed: rng.range(4, 12), tw: rng.range(0, Math.PI * 2) });
  }
  return { stars, plants, motes };
}

function freshState() {
  const rng = makeRng(seed);
  return {
    rng,
    time: 0,
    score: 0,
    comboMult: 1,
    comboTimer: 0,
    bestCombo: 1,
    lives: PLAYER.lives,
    wave: 1,
    mode: 'title',
    player: makePlayer(),
    bullets: [],
    foeBullets: [],
    foes: [],
    particles: [],
    texts: [],
    dew: [],
    spawnQueue: [],
    spawnTimer: 0,
    waveActive: false,
    foesLeft: 0,
    banner: '',
    bannerTimer: 0,
    shake: 0,
    stats: { kills: 0, grazed: 0, collected: 0 },
    autopilot: false,
    audio,
    ...buildScenery(rng),
  };
}

let s = freshState();

function beginWave(n) {
  s.wave = n;
  s.banner = n % 5 === 0 ? `WAVE ${n} — THE BLOOM WAKES` : `WAVE ${n}`;
  s.bannerTimer = 2.2;
  startWave(s, n);
}

function startGame() {
  s = freshState();
  s.mode = 'playing';
  beginWave(1);
  audio.ensure();
  audio.startMusic();
}

function endGame() {
  s.mode = 'gameover';
  s.player.alive = false;
  audio.gameOver();
  audio.stopMusic();
}

function hurtPlayer() {
  s.lives -= 1;
  s.comboMult = 1;
  s.comboTimer = 0;
  s.shake = 16;
  spawnParticles(s, s.player.x, s.player.y, '#ff6fb5', 26, 260);
  audio.hit();
  if (s.lives <= 0) {
    endGame();
  } else {
    s.player.invuln = PLAYER.invuln;
  }
}

// In screenshot modes the drone flies itself: chase the nearest foe's lane
// and hold fire, so the frame is busy without a human at the keys.
function autopilot(dt) {
  const p = s.player;
  let target = null;
  let best = Infinity;
  for (const f of s.foes) {
    if (f.hp <= 0) continue;
    const d = Math.abs(f.x - p.x) + Math.abs(f.y - p.y);
    if (d < best) {
      best = d;
      target = f;
    }
  }
  if (target) {
    const dx = target.x - p.x;
    p.x += Math.max(-1, Math.min(1, dx / 40)) * PLAYER.speed * dt;
    p.x = Math.max(PLAYER.radius, Math.min(VIEW_W - PLAYER.radius, p.x));
  }
  p.fireTimer -= dt;
  if (p.fireTimer <= 0) {
    p.fireTimer = PLAYER.fireGap;
    s.bullets.push({ x: p.x - 7, y: p.y - 14, vy: -PLAYER.bulletSpeed });
    s.bullets.push({ x: p.x + 7, y: p.y - 14, vy: -PLAYER.bulletSpeed });
  }
}

function update(dt) {
  s.time += dt;
  if (s.shake > 0) s.shake = Math.max(0, s.shake - dt * 30);
  if (s.bannerTimer > 0) s.bannerTimer -= dt;

  if (s.mode === 'title') {
    if (input.wasPressed('Enter') || input.mouse.down || input.touch.down) startGame();
    updateParticles(s, dt);
    return;
  }
  if (s.mode === 'gameover') {
    if (input.wasPressed('KeyR') || input.wasPressed('Enter')) startGame();
    updateParticles(s, dt);
    return;
  }

  // Playing.
  if (s.autopilot) autopilot(dt);
  else updatePlayer(s, dt, input);
  updateFoes(s, dt);
  s.foesLeft = s.spawnQueue.length + s.foes.filter((f) => f.hp > 0).length;
  updateBullets(s, dt);
  updateDew(s, dt);
  updateParticles(s, dt);
  const events = collide(s, dt);
  if (events.playerHit) hurtPlayer();
  if (events.sunpetal) addText(s, VIEW_W / 2, 140, 'BULLETS CLEARED!', '#ffe066');

  // Wave clear: everything spawned is gone.
  if (s.waveActive && s.spawnQueue.length === 0 && s.foes.length === 0) {
    s.waveActive = false;
    const bonus = 100 * s.wave;
    s.score += bonus;
    addText(s, VIEW_W / 2, VIEW_H / 2 + 10, `WAVE BONUS +${bonus}`, '#ffe066');
    audio.waveClear();
    s.banner = `WAVE ${s.wave} CLEARED`;
    s.bannerTimer = 2.0;
    s.clearTimer = 2.0;
  }
  if (s.clearTimer !== undefined && s.clearTimer > 0) {
    s.clearTimer -= dt;
    if (s.clearTimer <= 0) {
      s.clearTimer = undefined;
      beginWave(s.wave + 1);
    }
  }
  if (input.wasPressed('KeyM')) {
    audio.setMuted(!audio.muted);
  }
}

function render() {
  ctx.save();
  if (s.shake > 0) {
    ctx.translate((s.rng.next() - 0.5) * s.shake, (s.rng.next() - 0.5) * s.shake);
  }
  drawBackground(ctx, s);
  if (s.mode !== 'title') drawWorld(ctx, s);
  if (s.mode === 'playing' || s.mode === 'waveclear') drawHud(ctx, s);
  if (s.mode === 'title') drawTitle(ctx, s);
  if (s.mode === 'gameover') drawGameOver(ctx, s);
  ctx.restore();
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(1 / 30, Math.max(0, (now - last) / 1000));
  last = now;
  update(dt);
  render();
  input.endFrame();
  requestAnimationFrame(frame);
}

// --- screenshot scenes: deterministic setups of the real game -------------
function setupShot() {
  if (shot === 'start') {
    s.mode = 'title';
    return;
  }
  if (shot === 'play' || shot === 'boss') {
    s.mode = 'playing';
    s.autopilot = true;
    s.score = shot === 'boss' ? 8900 : 2450;
    s.comboMult = 4;
    s.comboTimer = COMBO.window;
    s.bestCombo = 4;
    s.lives = 3;
    beginWave(shot === 'boss' ? 5 : 3);
    if (shot === 'boss') {
      // The boss fight is the shot: let the Bloom in first so it has time
      // to reach its parking spot at the top before the first frame.
      const bi = s.spawnQueue.indexOf('bloom');
      if (bi > 0) s.spawnQueue.unshift(s.spawnQueue.splice(bi, 1)[0]);
    }
    // Pre-seed the scene so the first frame is already busy: run the
    // spawner and the world forward a little before the first paint.
    for (let i = 0; i < 42; i++) {
      s.spawnTimer = 0;
      updateFoes(s, 0.12);
      updateBullets(s, 0.12);
    }
    // A few pollen shots mid-flight and some dew on the field.
    s.bullets.push({ x: 560, y: 420, vy: -PLAYER.bulletSpeed });
    s.bullets.push({ x: 700, y: 380, vy: -PLAYER.bulletSpeed });
    s.dew.push({ x: 620, y: 500, vy: 75, sway: 1, kind: 'dew' });
    s.dew.push({ x: 690, y: 540, vy: 75, sway: 2, kind: 'dew' });
    return;
  }
  if (shot === 'end') {
    s.mode = 'gameover';
    s.player.alive = false;
    s.score = 12480;
    s.wave = 6;
    s.bestCombo = 6;
    s.stats.kills = 87;
    s.lives = 0;
    return;
  }
}

// A read-only snapshot for playtesting and debugging (no control, no cheats).
window.__game = () => ({
  mode: s.mode,
  score: s.score,
  wave: s.wave,
  lives: s.lives,
  combo: s.comboMult,
  foes: s.foes.filter((f) => f.hp > 0).length,
  queued: s.spawnQueue.length,
  bullets: s.bullets.length,
  foeBullets: s.foeBullets.length,
  kills: s.stats.kills,
});

setupShot();
requestAnimationFrame(frame);
