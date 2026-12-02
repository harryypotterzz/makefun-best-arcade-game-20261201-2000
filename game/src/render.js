// Everything the eye sees: the garden, the drone, the pests, the HUD and
// the title / game-over screens. All art is drawn with canvas paths — no
// image files, so the game never waits on the network.

import { VIEW_W, VIEW_H, COLORS, PLAYER, COMBO } from './config.js';

function glowCircle(ctx, x, y, r, color, alpha = 0.5) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color);
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
}

export function drawBackground(ctx, s) {
  const g = ctx.createLinearGradient(0, 0, 0, VIEW_H);
  g.addColorStop(0, COLORS.bgTop);
  g.addColorStop(1, COLORS.bgBottom);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  // Distant stars.
  ctx.fillStyle = '#cfe8ff';
  for (const st of s.stars) {
    ctx.globalAlpha = 0.25 + 0.45 * (0.5 + 0.5 * Math.sin(s.time * 0.7 + st.tw));
    ctx.fillRect(st.x, st.y, 2, 2);
  }
  ctx.globalAlpha = 1;

  // Sleeping glow-plants along the garden floor.
  for (const pl of s.plants) {
    ctx.strokeStyle = 'rgba(64, 190, 150, 0.35)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(pl.x, VIEW_H);
    ctx.quadraticCurveTo(pl.x + pl.lean, VIEW_H - pl.h * 0.6, pl.x + pl.lean * 1.6, VIEW_H - pl.h);
    ctx.stroke();
    glowCircle(ctx, pl.x + pl.lean * 1.6, VIEW_H - pl.h, 16, '#3fd598', 0.35);
    ctx.fillStyle = '#7dffce';
    ctx.beginPath();
    ctx.arc(pl.x + pl.lean * 1.6, VIEW_H - pl.h, 4, 0, Math.PI * 2);
    ctx.fill();
  }

  // Drifting pollen motes.
  for (const m of s.motes) {
    ctx.globalAlpha = 0.16 + 0.12 * Math.sin(s.time + m.tw);
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(m.x, (m.y + s.time * m.speed) % VIEW_H, m.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawDrone(ctx, p, time) {
  ctx.save();
  ctx.translate(p.x, p.y);
  if (p.invuln > 0 && Math.floor(time * 14) % 2 === 0) ctx.globalAlpha = 0.35;
  glowCircle(ctx, 0, 0, 42, COLORS.playerGlow, 0.55);
  // Rotor blur.
  ctx.strokeStyle = 'rgba(174, 247, 255, 0.7)';
  ctx.lineWidth = 3;
  const wob = Math.sin(time * 40) * 4;
  ctx.beginPath();
  ctx.moveTo(-26, -14 + wob);
  ctx.lineTo(26, -14 - wob);
  ctx.stroke();
  // Body.
  const body = ctx.createLinearGradient(0, -14, 0, 14);
  body.addColorStop(0, '#d9fff8');
  body.addColorStop(1, '#19c8b4');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
  ctx.fill();
  // Eye.
  ctx.fillStyle = '#062a2a';
  ctx.beginPath();
  ctx.arc(0, -2, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#eaf6ff';
  ctx.beginPath();
  ctx.arc(2, -4, 1.8, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function petal(ctx, x, y, angle, len, w, color) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.ellipse(len / 2, 0, len / 2, w, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawFoe(ctx, f) {
  ctx.save();
  ctx.translate(f.x, f.y);
  glowCircle(ctx, 0, 0, f.radius * 2.1, f.glow, 0.4);
  if (f.kind === 'drifter') {
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.arc(0, 0, f.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2 + f.t;
      ctx.beginPath();
      ctx.arc(Math.cos(a) * f.radius * 0.55, Math.sin(a) * f.radius * 0.55, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = '#2a0a4a';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.kind === 'weaver') {
    ctx.rotate(Math.sin(f.t * 3) * 0.35);
    ctx.fillStyle = f.color;
    ctx.beginPath();
    ctx.moveTo(0, f.radius + 4);
    ctx.lineTo(-f.radius * 0.8, -f.radius * 0.7);
    ctx.lineTo(0, -f.radius * 0.3);
    ctx.lineTo(f.radius * 0.8, -f.radius * 0.7);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(0, 2, 3.4, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.kind === 'spinner') {
    ctx.rotate(f.t * 1.8);
    for (let i = 0; i < 6; i++) petal(ctx, 0, 0, (i / 6) * Math.PI * 2, f.radius * 1.1, 7, f.color);
    ctx.fillStyle = '#5a2d00';
    ctx.beginPath();
    ctx.arc(0, 0, f.radius * 0.45, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe9a8';
    ctx.beginPath();
    ctx.arc(0, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (f.kind === 'bloom') {
    ctx.rotate(f.t * 0.5);
    for (let i = 0; i < 10; i++) petal(ctx, 0, 0, (i / 10) * Math.PI * 2, f.radius * 1.05, 15, f.color);
    ctx.rotate(-f.t * 0.9);
    for (let i = 0; i < 6; i++) petal(ctx, 0, 0, (i / 6) * Math.PI * 2 + 0.5, f.radius * 0.7, 10, '#ff9fe0');
    ctx.fillStyle = '#7a1048';
    ctx.beginPath();
    ctx.arc(0, 0, f.radius * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffe066';
    ctx.beginPath();
    ctx.arc(0, 0, f.radius * 0.2, 0, Math.PI * 2);
    ctx.fill();
    // Health ring.
    ctx.strokeStyle = 'rgba(255,255,255,0.75)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(0, 0, f.radius + 12, -Math.PI / 2, -Math.PI / 2 + (f.hp / f.maxHp) * Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSprout(ctx, x, y, alive) {
  ctx.save();
  ctx.translate(x, y);
  ctx.globalAlpha = alive ? 1 : 0.25;
  ctx.strokeStyle = '#7dffce';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 8);
  ctx.lineTo(0, -4);
  ctx.stroke();
  ctx.fillStyle = '#7dffce';
  ctx.beginPath();
  ctx.ellipse(-6, -4, 6, 3.4, -0.6, 0, Math.PI * 2);
  ctx.ellipse(6, -4, 6, 3.4, 0.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

export function drawWorld(ctx, s) {
  for (const d of s.dew) {
    if (d.kind === 'sunpetal') {
      glowCircle(ctx, d.x, d.y, 26, COLORS.sunpetal, 0.6);
      ctx.fillStyle = COLORS.sunpetal;
      ctx.beginPath();
      ctx.arc(d.x, d.y, 7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#7a5b00';
      ctx.beginPath();
      ctx.arc(d.x, d.y, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      glowCircle(ctx, d.x, d.y, 16, COLORS.dew, 0.5);
      ctx.fillStyle = COLORS.dew;
      ctx.beginPath();
      ctx.arc(d.x, d.y, 5, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (const f of s.foes) {
    if (f.hp > 0) drawFoe(ctx, f);
  }
  if (s.player.alive) drawDrone(ctx, s.player, s.time);
  ctx.fillStyle = COLORS.bullet;
  for (const b of s.bullets) {
    glowCircle(ctx, b.x, b.y, 12, '#5ff2e0', 0.5);
    ctx.fillRect(b.x - 2, b.y - 9, 4, 18);
  }
  for (const b of s.foeBullets) {
    glowCircle(ctx, b.x, b.y, 18, COLORS.foeBullet, 0.55);
    ctx.fillStyle = COLORS.foeBullet;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (const p of s.particles) {
    ctx.globalAlpha = Math.max(0, p.life / p.max);
    ctx.fillStyle = p.color;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  ctx.font = 'bold 15px system-ui, sans-serif';
  for (const t of s.texts) {
    ctx.globalAlpha = Math.max(0, Math.min(1, t.life));
    ctx.fillStyle = t.color;
    ctx.fillText(t.text, t.x, t.y);
  }
  ctx.globalAlpha = 1;
}

export function drawHud(ctx, s) {
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  // Lives: sprout icons in the top-left corner.
  for (let i = 0; i < PLAYER.lives; i++) {
    drawSprout(ctx, 30 + i * 26, 30, i < s.lives);
  }
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('LIVES', 26, 56);
  // Score, top centre.
  ctx.textAlign = 'center';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 30px system-ui, sans-serif';
  ctx.fillText(String(s.score).padStart(6, '0'), VIEW_W / 2, 40);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText('SCORE', VIEW_W / 2, 58);
  // Combo meter under the score.
  if (s.comboMult > 1) {
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 17px system-ui, sans-serif';
    ctx.fillText(`COMBO x${s.comboMult}`, VIEW_W / 2, 82);
    const w = 110 * (s.comboTimer / COMBO.window);
    ctx.fillStyle = 'rgba(255, 224, 102, 0.35)';
    ctx.fillRect(VIEW_W / 2 - 55, 88, 110, 4);
    ctx.fillStyle = '#ffe066';
    ctx.fillRect(VIEW_W / 2 - 55, 88, w, 4);
  }
  // Wave, top-right corner.
  ctx.textAlign = 'right';
  ctx.fillStyle = COLORS.text;
  ctx.font = 'bold 24px system-ui, sans-serif';
  ctx.fillText(`WAVE ${s.wave}`, VIEW_W - 26, 40);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '600 13px system-ui, sans-serif';
  ctx.fillText(`${s.foesLeft} TO GO`, VIEW_W - 26, 58);
  // Wave banner.
  if (s.bannerTimer > 0) {
    ctx.textAlign = 'center';
    ctx.globalAlpha = Math.min(1, s.bannerTimer);
    ctx.fillStyle = '#eaf6ff';
    ctx.font = 'bold 44px system-ui, sans-serif';
    ctx.fillText(s.banner, VIEW_W / 2, VIEW_H / 2 - 40);
    ctx.globalAlpha = 1;
  }
}

export function drawTitle(ctx, s) {
  ctx.fillStyle = 'rgba(7, 10, 24, 0.45)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  glowCircle(ctx, VIEW_W / 2, 250, 260, '#19c8b4', 0.35);
  ctx.fillStyle = '#eaf6ff';
  ctx.font = 'bold 92px system-ui, sans-serif';
  ctx.fillText('SPORESTORM', VIEW_W / 2, 260);
  ctx.fillStyle = '#7dffce';
  ctx.font = '600 24px system-ui, sans-serif';
  ctx.fillText('Pip, the last gardener-drone, defends the luminous garden.', VIEW_W / 2, 305);
  ctx.fillStyle = COLORS.dim;
  ctx.font = '18px system-ui, sans-serif';
  ctx.fillText('ARROWS / WASD or MOUSE to fly   •   SPACE / CLICK to shoot', VIEW_W / 2, 360);
  ctx.fillText('Graze bullets for bonus   •   Chain kills for combo   •   M mutes', VIEW_W / 2, 390);
  if (Math.floor(s.time * 1.6) % 2 === 0) {
    ctx.fillStyle = '#ffe066';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('PRESS ENTER OR CLICK TO START', VIEW_W / 2, 460);
  }
  ctx.fillStyle = COLORS.dim;
  ctx.font = '15px system-ui, sans-serif';
  ctx.fillText('Waves of spores are coming. How long can the garden hold?', VIEW_W / 2, 520);
}

export function drawGameOver(ctx, s) {
  ctx.fillStyle = 'rgba(7, 10, 24, 0.72)';
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);
  ctx.textAlign = 'center';
  ctx.fillStyle = '#ff8fb5';
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillText('THE GARDEN FELL', VIEW_W / 2, 250);
  ctx.fillStyle = COLORS.text;
  ctx.font = '600 22px system-ui, sans-serif';
  ctx.fillText('FINAL SCORE', VIEW_W / 2, 310);
  ctx.font = 'bold 64px system-ui, sans-serif';
  ctx.fillStyle = '#ffe066';
  ctx.fillText(String(s.score).padStart(6, '0'), VIEW_W / 2, 380);
  ctx.fillStyle = COLORS.text;
  ctx.font = '22px system-ui, sans-serif';
  ctx.fillText(`Waves cleared: ${Math.max(0, s.wave - 1)}    •    Best combo: x${s.bestCombo}    •    Spores popped: ${s.stats.kills}`, VIEW_W / 2, 430);
  if (Math.floor(s.time * 1.6) % 2 === 0) {
    ctx.fillStyle = '#7dffce';
    ctx.font = 'bold 26px system-ui, sans-serif';
    ctx.fillText('PRESS R TO PLANT AGAIN', VIEW_W / 2, 500);
  }
}
