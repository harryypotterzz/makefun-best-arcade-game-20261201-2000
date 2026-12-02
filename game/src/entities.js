// The things that move: the player drone, both kinds of bullet, particles,
// floating score text and dew drops. All of them work on the shared state
// object `s` that main.js owns, and collide() is the one place where anything
// touches anything else, so the scoring rules live in exactly one spot.
//
// State shape (built by main.js):
//   s.player {x, y, fireTimer, invuln, alive}
//   s.bullets [{x, y, vy}], s.foeBullets [{x, y, vx, vy, r}]
//   s.foes [{kind, x, y, vx, vy, hp, t, fireTimer, radius, score, ...}]
//   s.particles [{x, y, vx, vy, life, max, size, color}]
//   s.texts [{x, y, text, color, life}]
//   s.dew [{x, y, vy, kind: 'dew' | 'sunpetal', sway}]
//   s.score, s.comboMult, s.comboTimer, s.bestCombo, s.lives, s.wave
//   s.shake, s.stats {kills, grazed, collected}

import { PLAYER, COMBO, GRAZE, DEW, SUNPETAL_POINTS, VIEW_W, VIEW_H } from './config.js';

export function makePlayer() {
  return { x: VIEW_W / 2, y: VIEW_H - 90, fireTimer: 0, invuln: 0, alive: true };
}

export function updatePlayer(s, dt, input) {
  const p = s.player;
  if (!p.alive) return;
  let mx = 0;
  let my = 0;
  if (input.left) mx -= 1;
  if (input.right) mx += 1;
  if (input.up) my -= 1;
  if (input.down) my += 1;
  const steer = input.steer;
  if (steer.active) {
    // Pointer steering: glide toward the pointer, quick but never instant.
    const dx = steer.x - p.x;
    const dy = steer.y - p.y;
    const d = Math.hypot(dx, dy);
    if (d > 4) {
      const sp = Math.min(PLAYER.speed * 1.25, d * 10);
      p.x += (dx / d) * sp * dt;
      p.y += (dy / d) * sp * dt;
    }
  } else if (mx !== 0 || my !== 0) {
    const len = Math.hypot(mx, my);
    p.x += (mx / len) * PLAYER.speed * dt;
    p.y += (my / len) * PLAYER.speed * dt;
  }
  p.x = Math.max(PLAYER.radius, Math.min(VIEW_W - PLAYER.radius, p.x));
  p.y = Math.max(VIEW_H * 0.35, Math.min(VIEW_H - 40, p.y));
  if (p.invuln > 0) p.invuln -= dt;
  p.fireTimer -= dt;
  if (input.fire && p.fireTimer <= 0) {
    p.fireTimer = PLAYER.fireGap;
    s.bullets.push({ x: p.x - 7, y: p.y - 14, vy: -PLAYER.bulletSpeed });
    s.bullets.push({ x: p.x + 7, y: p.y - 14, vy: -PLAYER.bulletSpeed });
    s.audio.shoot();
  }
}

export function updateBullets(s, dt) {
  for (const b of s.bullets) b.y += b.vy * dt;
  s.bullets = s.bullets.filter((b) => b.y > -20);
  for (const b of s.foeBullets) {
    b.x += b.vx * dt;
    b.y += b.vy * dt;
  }
  s.foeBullets = s.foeBullets.filter((b) => b.y > -20 && b.y < VIEW_H + 20 && b.x > -20 && b.x < VIEW_W + 20);
}

export function spawnParticles(s, x, y, color, n, speed = 160) {
  for (let i = 0; i < n; i++) {
    const a = s.rng.next() * Math.PI * 2;
    const sp = speed * (0.3 + s.rng.next() * 0.9);
    s.particles.push({
      x, y,
      vx: Math.cos(a) * sp,
      vy: Math.sin(a) * sp,
      life: 0.5 + s.rng.next() * 0.4,
      max: 0.9,
      size: 2 + s.rng.next() * 4,
      color,
    });
  }
}

export function addText(s, x, y, text, color = '#eaf6ff') {
  s.texts.push({ x, y, text, color, life: 1 });
}

export function updateParticles(s, dt) {
  for (const p of s.particles) {
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vx *= 0.985;
    p.vy *= 0.985;
    p.life -= dt;
  }
  s.particles = s.particles.filter((p) => p.life > 0);
  for (const t of s.texts) {
    t.y -= 34 * dt;
    t.life -= dt * 0.9;
  }
  s.texts = s.texts.filter((t) => t.life > 0);
}

export function spawnDew(s, x, y, count, kind = 'dew') {
  for (let i = 0; i < count; i++) {
    s.dew.push({
      x: x + (s.rng.next() - 0.5) * 30,
      y,
      vy: DEW.fall * (0.8 + s.rng.next() * 0.5),
      sway: s.rng.next() * Math.PI * 2,
      kind,
    });
  }
}

export function updateDew(s, dt) {
  const p = s.player;
  for (const d of s.dew) {
    d.sway += dt * 3;
    d.y += d.vy * dt;
    d.x += Math.sin(d.sway) * 22 * dt;
    // A close dew drop drifts toward the drone: worth the risk to collect.
    if (p.alive) {
      const dx = p.x - d.x;
      const dy = p.y - d.y;
      const dist = Math.hypot(dx, dy);
      if (dist < DEW.magnet && dist > 1) {
        d.x += (dx / dist) * 260 * dt;
        d.y += (dy / dist) * 260 * dt;
      }
    }
  }
  s.dew = s.dew.filter((d) => d.y < VIEW_H + 20);
}

function addScore(s, base) {
  const gained = base * s.comboMult;
  s.score += gained;
  return gained;
}

function raiseCombo(s) {
  s.comboTimer = COMBO.window;
  if (s.comboMult < COMBO.maxMult) s.comboMult += 1;
  if (s.comboMult > s.bestCombo) s.bestCombo = s.comboMult;
}

// Every collision in the game, resolved in one pass. Returns what happened
// so main.js can play the right sounds and banners.
export function collide(s, dt) {
  const events = { kills: 0, playerHit: false, grazed: 0, picked: 0, sunpetal: false };
  const p = s.player;

  // Player bullets vs foes.
  for (const b of s.bullets) {
    for (const f of s.foes) {
      if (f.hp <= 0) continue;
      const dx = b.x - f.x;
      const dy = b.y - f.y;
      const rr = f.radius + 5;
      if (dx * dx + dy * dy < rr * rr) {
        b.y = -9999;
        f.hp -= 1;
        spawnParticles(s, b.x, b.y, '#aef7ff', 3, 90);
        if (f.hp <= 0) {
          events.kills++;
          s.stats.kills++;
          raiseCombo(s);
          const gained = addScore(s, f.score);
          addText(s, f.x, f.y, `+${gained}`, f.color);
          spawnParticles(s, f.x, f.y, f.color, f.kind === 'bloom' ? 40 : 14, 220);
          spawnParticles(s, f.x, f.y, '#ffffff', 6, 120);
          if (f.kind === 'bloom') {
            spawnDew(s, f.x, f.y, 10);
            spawnDew(s, f.x, f.y, 1, 'sunpetal');
            s.shake = 14;
          } else {
            spawnDew(s, f.x, f.y, f.kind === 'spinner' ? 2 : 1);
            if (f.kind === 'spinner' && s.rng.chance(0.12)) spawnDew(s, f.x, f.y, 1, 'sunpetal');
          }
          s.audio.pop();
        }
        break;
      }
    }
  }
  s.bullets = s.bullets.filter((b) => b.y > -20);

  // Foe bullets vs the player: a graze (close pass) pays points and feeds
  // the combo; a hit costs a life.
  if (p.alive && p.invuln <= 0) {
    for (const b of s.foeBullets) {
      const dx = b.x - p.x;
      const dy = b.y - p.y;
      const dist = Math.hypot(dx, dy);
      if (dist < PLAYER.radius + b.r) {
        events.playerHit = true;
        b.y = VIEW_H + 999;
        break;
      }
      if (!b.grazed && dist < PLAYER.radius + GRAZE.radius) {
        b.grazed = true;
        events.grazed++;
        s.stats.grazed++;
        s.score += GRAZE.points;
        s.comboTimer = Math.max(s.comboTimer, 1);
        addText(s, p.x + 18, p.y - 20, `GRAZE +${GRAZE.points}`, '#9fd8ff');
        s.audio.graze();
      }
    }
  }
  s.foeBullets = s.foeBullets.filter((b) => b.y < VIEW_H + 20);

  // Foes ramming the player.
  if (p.alive && p.invuln <= 0) {
    for (const f of s.foes) {
      if (f.hp <= 0) continue;
      const dx = f.x - p.x;
      const dy = f.y - p.y;
      const rr = f.radius + PLAYER.radius - 4;
      if (dx * dx + dy * dy < rr * rr) {
        f.hp = 0;
        spawnParticles(s, f.x, f.y, f.color, 16, 220);
        events.playerHit = true;
        break;
      }
    }
  }

  // Dew and sunpetals vs the player.
  if (p.alive) {
    for (const d of s.dew) {
      const dx = d.x - p.x;
      const dy = d.y - p.y;
      if (dx * dx + dy * dy < (PLAYER.radius + 12) * (PLAYER.radius + 12)) {
        d.y = VIEW_H + 999;
        events.picked++;
        s.stats.collected++;
        if (d.kind === 'sunpetal') {
          events.sunpetal = true;
          s.score += SUNPETAL_POINTS;
          addText(s, p.x, p.y - 26, `SUNPETAL +${SUNPETAL_POINTS}`, '#ffe066');
          s.foeBullets = [];
          spawnParticles(s, p.x, p.y, '#ffe066', 18, 200);
        } else {
          const gained = addScore(s, DEW.points);
          addText(s, d.x, d.y - 8, `+${gained}`, '#b6ff7a');
          raiseCombo(s);
        }
        s.audio.pickup(s.comboMult);
      }
    }
  }
  s.dew = s.dew.filter((d) => d.y < VIEW_H + 20);

  // Combo timer runs down; when it empties the multiplier falls back to 1.
  if (s.comboTimer > 0) {
    s.comboTimer -= dt;
    if (s.comboTimer <= 0) s.comboMult = 1;
  }
  return events;
}
