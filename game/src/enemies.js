// The garden's pests: four foe kinds, each with its own flight pattern, and
// the wave spawner that feeds them in. A foe is a plain object; updateFoes
// moves it, and main.js asks collide() what it hit.

import { FOES, VIEW_W, VIEW_H, speedScale, compositionFor } from './config.js';

export function makeFoe(kind, x, y, wave, rng) {
  const def = FOES[kind];
  const foe = {
    kind,
    x,
    y,
    vx: 0,
    vy: def.speed * speedScale(wave),
    hp: kind === 'bloom' ? def.hp + wave : def.hp,
    maxHp: kind === 'bloom' ? def.hp + wave : def.hp,
    radius: def.radius,
    score: def.score,
    color: def.color,
    glow: def.glow,
    t: rng.next() * Math.PI * 2,
    phase: rng.next() * Math.PI * 2,
    fireTimer: 1.2 + rng.next(),
    baseX: x,
  };
  return foe;
}

// A wave's roster, shuffled so no two waves open the same way, then fed in
// one at a time from the top of the screen.
export function startWave(s, wave) {
  const kinds = compositionFor(wave);
  for (let i = kinds.length - 1; i > 0; i--) {
    const j = Math.floor(s.rng.next() * (i + 1));
    [kinds[i], kinds[j]] = [kinds[j], kinds[i]];
  }
  s.spawnQueue = kinds;
  s.spawnTimer = 0.4;
  s.waveActive = true;
}

function spawnOne(s) {
  const kind = s.spawnQueue.shift();
  if (kind === undefined) return;
  const margin = 50;
  const x = kind === 'bloom'
    ? VIEW_W / 2
    : margin + s.rng.next() * (VIEW_W - margin * 2);
  const foe = makeFoe(kind, x, -40, s.wave, s.rng);
  s.foes.push(foe);
}

function foeShoot(s, foe) {
  const p = s.player;
  if (foe.kind === 'spinner') {
    const dx = p.x - foe.x;
    const dy = p.y - foe.y;
    const d = Math.hypot(dx, dy) || 1;
    const sp = 250;
    s.foeBullets.push({ x: foe.x, y: foe.y + foe.radius * 0.6, vx: (dx / d) * sp, vy: (dy / d) * sp, r: 6 });
  } else if (foe.kind === 'bloom') {
    // A radial burst: twelve spores in a ring, plus three aimed at the drone.
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 + foe.t * 0.3;
      s.foeBullets.push({
        x: foe.x + Math.cos(a) * foe.radius,
        y: foe.y + Math.sin(a) * foe.radius,
        vx: Math.cos(a) * 165,
        vy: Math.sin(a) * 165,
        r: 7,
      });
    }
    const dx = p.x - foe.x;
    const dy = p.y - foe.y;
    const d = Math.hypot(dx, dy) || 1;
    for (const off of [-0.22, 0, 0.22]) {
      const a = Math.atan2(dy, dx) + off;
      s.foeBullets.push({ x: foe.x, y: foe.y + 20, vx: Math.cos(a) * 270, vy: Math.sin(a) * 270, r: 6 });
    }
  }
}

export function updateFoes(s, dt) {
  if (s.spawnQueue.length > 0) {
    s.spawnTimer -= dt;
    if (s.spawnTimer <= 0) {
      spawnOne(s);
      s.spawnTimer = 0.45;
    }
  }
  for (const f of s.foes) {
    if (f.hp <= 0) continue;
    f.t += dt;
    if (f.kind === 'drifter') {
      f.y += f.vy * dt;
      f.x = f.baseX + Math.sin(f.t * 1.4 + f.phase) * 46;
    } else if (f.kind === 'weaver') {
      f.y += f.vy * dt;
      f.x = f.baseX + Math.sin(f.t * 3.2 + f.phase) * 110;
    } else if (f.kind === 'spinner') {
      f.y += f.vy * dt * 0.9;
      if (f.y > 150 && f.y < 420) f.y += Math.sin(f.t * 2) * 12 * dt;
      f.fireTimer -= dt;
      if (f.fireTimer <= 0 && f.y > 0 && f.y < VIEW_H * 0.7) {
        f.fireTimer = 1.7;
        foeShoot(s, f);
      }
    } else if (f.kind === 'bloom') {
      // The Bloom parks near the top and sways, raining spores.
      const targetY = 130;
      f.y += (targetY - f.y) * Math.min(1, dt * 0.8);
      f.x = VIEW_W / 2 + Math.sin(f.t * 0.7) * 170;
      f.fireTimer -= dt;
      if (f.fireTimer <= 0) {
        f.fireTimer = Math.max(0.85, 1.35 - s.wave * 0.03);
        foeShoot(s, f);
      }
    }
    if (f.x < f.radius) f.x = f.radius;
    if (f.x > VIEW_W - f.radius) f.x = VIEW_W - f.radius;
  }
  // Foes that drifted off the bottom without being shot are gone, not stuck.
  s.foes = s.foes.filter((f) => f.hp > 0 && f.y < VIEW_H + 80);
}
