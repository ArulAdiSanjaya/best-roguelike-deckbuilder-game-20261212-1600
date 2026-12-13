// Velvet Vault — all canvas drawing. Screens: title, floor-plan map, combat
// (hand of cards, energy orb, enemy intents), reward, fence, hideout,
// curiosity, victory/death, plus deck/help/pause overlays. Click regions are
// registered as they are drawn; main.js hit-tests them in reverse order.

import { W, H, PAL, CARDS, RELICS, POTIONS, NODE_TYPES, cardStats, cardText } from './config.js';
import { S, availableNodes, intentText, cardPlayable, runMinutes } from './state.js';
import { isMuted } from './audio.js';

export const regions = [];
export const cardRects = [];

const FONT = '"Trebuchet MS", "Segoe UI", sans-serif';
const SERIF = 'Georgia, "Times New Roman", serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color = PAL.cream, align = 'left', bold = false, font = FONT) {
  ctx.font = `${bold ? '700 ' : ''}${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function wrap(ctx, str, x, y, maxW, size, color, lineH, align = 'left') {
  ctx.font = `${size}px ${FONT}`;
  const words = str.split(' ');
  let line = '';
  let cy = y;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxW && line) {
      text(ctx, line, x, cy, size, color, align);
      line = word;
      cy += lineH;
    } else line = test;
  }
  if (line) text(ctx, line, x, cy, size, color, align);
  return cy;
}

function region(x, y, w, h, action, arg) {
  regions.push({ x, y, w, h, action, arg });
}

function button(ctx, x, y, w, h, label, action, arg, opts = {}) {
  const { fill = PAL.teal, edge = PAL.gold, color = PAL.cream, size = 19, disabled = false } = opts;
  rr(ctx, x, y, w, h, 10);
  ctx.fillStyle = disabled ? '#33504f' : fill;
  ctx.fill();
  ctx.lineWidth = 2;
  ctx.strokeStyle = disabled ? '#5a7370' : edge;
  ctx.stroke();
  text(ctx, label, x + w / 2, y + h / 2 + 1, size, disabled ? '#9db3b0' : color, 'center', true);
  if (!disabled) region(x, y, w, h, action, arg);
}

function pill(ctx, cx, cy, label, fill, color = PAL.cream, size = 16) {
  ctx.font = `700 ${size}px ${FONT}`;
  const w = ctx.measureText(label).width + 22;
  rr(ctx, cx - w / 2, cy - 15, w, 30, 15);
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = 'rgba(232,182,76,.75)';
  ctx.stroke();
  text(ctx, label, cx, cy + 1, size, color, 'center', true);
  return w;
}

// ------------------------------------------------------------- scenery ---
function vaultBackdrop(ctx, now) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#16414a');
  grad.addColorStop(0.62, '#0e2e36');
  grad.addColorStop(1, '#081d22');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  // wall arches
  ctx.strokeStyle = 'rgba(232,182,76,.16)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const x = 70 + i * 215;
    ctx.beginPath();
    ctx.moveTo(x, 470);
    ctx.lineTo(x, 190);
    ctx.arc(x + 75, 190, 75, Math.PI, 0);
    ctx.lineTo(x + 150, 470);
    ctx.stroke();
  }
  // the great round vault door behind the guards
  const cx = 880, cy = 292, r = 196;
  ctx.beginPath(); ctx.arc(cx, cy, r + 14, 0, Math.PI * 2);
  ctx.fillStyle = '#0a2229'; ctx.fill();
  ctx.lineWidth = 5; ctx.strokeStyle = PAL.gold; ctx.stroke();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, Math.PI * 2);
  const doorGrad = ctx.createRadialGradient(cx - 60, cy - 70, 30, cx, cy, r);
  doorGrad.addColorStop(0, '#2b5a63');
  doorGrad.addColorStop(1, '#12333c');
  ctx.fillStyle = doorGrad; ctx.fill();
  ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(232,182,76,.55)'; ctx.stroke();
  for (const rr2 of [150, 104]) {
    ctx.beginPath(); ctx.arc(cx, cy, rr2, 0, Math.PI * 2);
    ctx.strokeStyle = 'rgba(232,182,76,.28)'; ctx.stroke();
  }
  // locking bolts + wheel
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2 + 0.2;
    ctx.beginPath();
    ctx.arc(cx + Math.cos(a) * 172, cy + Math.sin(a) * 172, 11, 0, Math.PI * 2);
    ctx.fillStyle = '#c9a13e'; ctx.fill();
    ctx.strokeStyle = '#7a5c1c'; ctx.stroke();
  }
  ctx.beginPath(); ctx.arc(cx, cy, 44, 0, Math.PI * 2);
  ctx.lineWidth = 7; ctx.strokeStyle = PAL.gold; ctx.stroke();
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58);
    ctx.lineWidth = 6; ctx.stroke();
    ctx.beginPath(); ctx.arc(cx + Math.cos(a) * 62, cy + Math.sin(a) * 62, 8, 0, Math.PI * 2);
    ctx.fillStyle = PAL.gold; ctx.fill();
  }
  // floor
  ctx.fillStyle = '#0a2027';
  ctx.fillRect(0, 452, W, H - 452);
  ctx.strokeStyle = 'rgba(232,182,76,.14)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 9; i++) {
    ctx.beginPath(); ctx.moveTo(i * 170 - 60, 720); ctx.lineTo(430 + i * 62, 452); ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(0, 452); ctx.lineTo(W, 452);
  ctx.strokeStyle = 'rgba(232,182,76,.4)'; ctx.stroke();
  // gold piles
  for (const [gx, gy, gs] of [[120, 462, 1], [1180, 466, 1.25], [560, 470, 0.7]]) {
    ctx.beginPath();
    ctx.ellipse(gx, gy, 62 * gs, 17 * gs, 0, Math.PI, 0);
    ctx.fillStyle = '#a87e28'; ctx.fill();
    ctx.beginPath();
    ctx.ellipse(gx, gy - 4 * gs, 46 * gs, 13 * gs, 0, Math.PI, 0);
    ctx.fillStyle = '#d9a93e'; ctx.fill();
    for (let i = 0; i < 9; i++) {
      ctx.beginPath();
      ctx.arc(gx - 40 * gs + ((i * 37) % 80) * gs, gy - 6 * gs - ((i * 13) % 10) * gs, 4.5 * gs, 0, Math.PI * 2);
      ctx.fillStyle = PAL.goldBright; ctx.fill();
    }
  }
  // chandelier sparkle
  const tw = 0.6 + 0.4 * Math.sin(now / 700);
  ctx.fillStyle = `rgba(255,217,122,${0.75 * tw})`;
  for (const [sx, sy] of [[210, 96], [420, 72], [1080, 84]]) {
    ctx.beginPath(); ctx.arc(sx, sy, 4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(sx, sy, 11, 0, Math.PI * 2);
    ctx.fillStyle = `rgba(255,217,122,${0.16 * tw})`; ctx.fill();
    ctx.fillStyle = `rgba(255,217,122,${0.75 * tw})`;
  }
}

function plainBackdrop(ctx, title, subtitle) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, '#143c44');
  grad.addColorStop(1, '#081d22');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  ctx.strokeStyle = 'rgba(232,182,76,.13)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 6; i++) {
    const x = 70 + i * 215;
    ctx.beginPath();
    ctx.moveTo(x, 660); ctx.lineTo(x, 220);
    ctx.arc(x + 75, 220, 75, Math.PI, 0);
    ctx.lineTo(x + 150, 660);
    ctx.stroke();
  }
  if (title) text(ctx, title, W / 2, 92, 40, PAL.goldBright, 'center', true, SERIF);
  if (subtitle) text(ctx, subtitle, W / 2, 126, 18, PAL.parchment, 'center');
}

// -------------------------------------------------------------- figures --
function shadow(ctx, x, y, w) {
  ctx.beginPath();
  ctx.ellipse(x, y + 6, w, 13, 0, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(0,0,0,.45)';
  ctx.fill();
}

function humanoid(ctx, x, feet, h, coat, opts = {}) {
  const { hat = 'cap', skin = '#e8c39a', mask = false, weapon = 'baton', sack = false } = opts;
  shadow(ctx, x, feet, h * 0.34);
  const hipY = feet - h * 0.42;
  const shoulderY = feet - h * 0.78;
  // legs + boots
  ctx.strokeStyle = '#22303a';
  ctx.lineWidth = h * 0.085;
  ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x - h * 0.07, hipY); ctx.lineTo(x - h * 0.11, feet - 4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + h * 0.07, hipY); ctx.lineTo(x + h * 0.13, feet - 4); ctx.stroke();
  // coat
  ctx.beginPath();
  ctx.moveTo(x - h * 0.2, feet - h * 0.3);
  ctx.lineTo(x - h * 0.15, shoulderY);
  ctx.lineTo(x + h * 0.15, shoulderY);
  ctx.lineTo(x + h * 0.2, feet - h * 0.3);
  ctx.closePath();
  ctx.fillStyle = coat; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2; ctx.stroke();
  // belt + gold buttons
  ctx.fillStyle = '#3a2a16';
  ctx.fillRect(x - h * 0.17, hipY - 4, h * 0.34, 9);
  ctx.fillStyle = PAL.gold;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.arc(x, shoulderY + 16 + i * h * 0.11, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  if (sack) {
    ctx.beginPath();
    ctx.ellipse(x - h * 0.27, shoulderY + h * 0.16, h * 0.15, h * 0.19, 0.3, 0, Math.PI * 2);
    ctx.fillStyle = '#8a6b42'; ctx.fill();
    ctx.strokeStyle = '#5e4726'; ctx.stroke();
    text(ctx, '$', x - h * 0.27, shoulderY + h * 0.16, h * 0.16, '#e8d9ae', 'center', true, SERIF);
  }
  // arms
  ctx.strokeStyle = coat;
  ctx.lineWidth = h * 0.075;
  ctx.beginPath(); ctx.moveTo(x - h * 0.14, shoulderY + 8); ctx.lineTo(x - h * 0.27, hipY + 6); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + h * 0.14, shoulderY + 8); ctx.lineTo(x + h * 0.29, shoulderY + h * 0.2); ctx.stroke();
  // weapon in right hand
  const hx = x + h * 0.29, hy = shoulderY + h * 0.2;
  ctx.strokeStyle = '#d8dee2';
  ctx.lineWidth = 4;
  if (weapon === 'baton') {
    ctx.strokeStyle = '#5e4726'; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + h * 0.1, hy - h * 0.17); ctx.stroke();
  } else if (weapon === 'dagger') {
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + h * 0.14, hy - h * 0.1); ctx.stroke();
  } else if (weapon === 'key') {
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 6;
    ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(hx + h * 0.16, hy - h * 0.16); ctx.stroke();
    ctx.beginPath(); ctx.arc(hx + h * 0.19, hy - h * 0.19, h * 0.055, 0, Math.PI * 2); ctx.stroke();
  } else if (weapon === 'ledger') {
    ctx.fillStyle = '#e9dcc0';
    ctx.fillRect(hx - 4, hy - h * 0.13, h * 0.17, h * 0.15);
    ctx.strokeStyle = '#8a6b42'; ctx.lineWidth = 2;
    ctx.strokeRect(hx - 4, hy - h * 0.13, h * 0.17, h * 0.15);
  }
  // head
  const headY = shoulderY - h * 0.13;
  ctx.beginPath(); ctx.arc(x, headY, h * 0.115, 0, Math.PI * 2);
  ctx.fillStyle = skin; ctx.fill();
  ctx.strokeStyle = 'rgba(0,0,0,.3)'; ctx.lineWidth = 2; ctx.stroke();
  if (mask) {
    ctx.fillStyle = '#16232b';
    ctx.fillRect(x - h * 0.115, headY - h * 0.045, h * 0.23, h * 0.075);
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(x - h * 0.045, headY - h * 0.008, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + h * 0.045, headY - h * 0.008, 3, 0, Math.PI * 2); ctx.fill();
  } else {
    ctx.fillStyle = '#22303a';
    ctx.beginPath(); ctx.arc(x - h * 0.04, headY - h * 0.01, 3, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + h * 0.04, headY - h * 0.01, 3, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#8a5a42'; ctx.lineWidth = 2.5;
    ctx.beginPath(); ctx.arc(x, headY + h * 0.045, h * 0.04, 0.15 * Math.PI, 0.85 * Math.PI); ctx.stroke();
  }
  // hats
  if (hat === 'cap') {
    ctx.fillStyle = '#22303a';
    ctx.beginPath(); ctx.arc(x, headY - h * 0.03, h * 0.12, Math.PI, 0); ctx.fill();
    ctx.fillRect(x - h * 0.13, headY - h * 0.045, h * 0.26, 6);
    ctx.fillStyle = PAL.gold;
    ctx.beginPath(); ctx.arc(x, headY - h * 0.1, 4.5, 0, Math.PI * 2); ctx.fill();
  } else if (hat === 'plume') {
    ctx.fillStyle = '#5e1f1f';
    ctx.beginPath(); ctx.arc(x, headY - h * 0.03, h * 0.125, Math.PI, 0); ctx.fill();
    ctx.fillRect(x - h * 0.14, headY - h * 0.045, h * 0.28, 7);
    ctx.strokeStyle = PAL.redBright; ctx.lineWidth = 7; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x, headY - h * 0.15);
    ctx.quadraticCurveTo(x + h * 0.05, headY - h * 0.3, x + h * 0.16, headY - h * 0.28); ctx.stroke();
  } else if (hat === 'bowler') {
    ctx.fillStyle = '#2c3440';
    ctx.beginPath(); ctx.arc(x, headY - h * 0.04, h * 0.1, Math.PI, 0); ctx.fill();
    ctx.fillRect(x - h * 0.16, headY - h * 0.055, h * 0.32, 6);
    ctx.strokeStyle = PAL.gold; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.arc(x - h * 0.045, headY - h * 0.01, h * 0.038, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + h * 0.045, headY - h * 0.01, h * 0.038, 0, Math.PI * 2); ctx.stroke();
  } else if (hat === 'hood') {
    ctx.strokeStyle = coat; ctx.lineWidth = h * 0.07;
    ctx.beginPath(); ctx.arc(x, headY - h * 0.01, h * 0.13, Math.PI * 0.95, Math.PI * 2.05); ctx.stroke();
  } else if (hat === 'crown') {
    ctx.fillStyle = PAL.gold;
    const cy = headY - h * 0.13;
    ctx.beginPath();
    ctx.moveTo(x - h * 0.11, cy + h * 0.06);
    ctx.lineTo(x - h * 0.11, cy - h * 0.03);
    ctx.lineTo(x - h * 0.055, cy + h * 0.015);
    ctx.lineTo(x, cy - h * 0.06);
    ctx.lineTo(x + h * 0.055, cy + h * 0.015);
    ctx.lineTo(x + h * 0.11, cy - h * 0.03);
    ctx.lineTo(x + h * 0.11, cy + h * 0.06);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c83e6e';
    ctx.beginPath(); ctx.arc(x, cy + h * 0.03, 4.5, 0, Math.PI * 2); ctx.fill();
  }
}

function drawFigure(ctx, shape, x, feet, h, color) {
  if (shape === 'guard') humanoid(ctx, x, feet, h, color, { hat: 'cap', weapon: 'baton' });
  else if (shape === 'captain') humanoid(ctx, x, feet, h, color, { hat: 'plume', weapon: 'dagger' });
  else if (shape === 'auditor') humanoid(ctx, x, feet, h, color, { hat: 'bowler', weapon: 'ledger' });
  else if (shape === 'thief') humanoid(ctx, x, feet, h, color, { hat: 'hood', mask: true, weapon: 'dagger' });
  else if (shape === 'warden') humanoid(ctx, x, feet, h, color, { hat: 'crown', weapon: 'key' });
  else if (shape === 'hound') {
    shadow(ctx, x, feet, h * 0.42);
    ctx.strokeStyle = '#6e4a22'; ctx.lineWidth = h * 0.07; ctx.lineCap = 'round';
    for (const dx of [-0.26, -0.14, 0.16, 0.28]) {
      ctx.beginPath(); ctx.moveTo(x + h * dx, feet - h * 0.34); ctx.lineTo(x + h * dx, feet - 2); ctx.stroke();
    }
    ctx.beginPath(); ctx.ellipse(x, feet - h * 0.46, h * 0.4, h * 0.21, 0, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = '#6e4a22'; ctx.lineWidth = 2.5; ctx.stroke();
    // riveted plates
    ctx.fillStyle = 'rgba(255,217,122,.8)';
    for (let i = 0; i < 5; i++) {
      ctx.beginPath(); ctx.arc(x - h * 0.28 + i * h * 0.14, feet - h * 0.52, 3.4, 0, Math.PI * 2); ctx.fill();
    }
    // head + snout + ear + glowing eye
    ctx.beginPath(); ctx.arc(x - h * 0.42, feet - h * 0.66, h * 0.17, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill(); ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(x - h * 0.52, feet - h * 0.62); ctx.lineTo(x - h * 0.72, feet - h * 0.55);
    ctx.lineTo(x - h * 0.52, feet - h * 0.48); ctx.closePath();
    ctx.fillStyle = '#8a5c2c'; ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x - h * 0.48, feet - h * 0.78); ctx.lineTo(x - h * 0.4, feet - h * 0.98);
    ctx.lineTo(x - h * 0.3, feet - h * 0.76); ctx.closePath();
    ctx.fillStyle = '#6e4a22'; ctx.fill();
    ctx.beginPath(); ctx.arc(x - h * 0.46, feet - h * 0.68, 4.5, 0, Math.PI * 2);
    ctx.fillStyle = '#ff5e4c'; ctx.fill();
    // tail
    ctx.strokeStyle = color; ctx.lineWidth = h * 0.06;
    ctx.beginPath(); ctx.moveTo(x + h * 0.38, feet - h * 0.55);
    ctx.quadraticCurveTo(x + h * 0.58, feet - h * 0.75, x + h * 0.52, feet - h * 0.92); ctx.stroke();
    // collar
    ctx.strokeStyle = PAL.red; ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(x - h * 0.3, feet - h * 0.62); ctx.lineTo(x - h * 0.22, feet - h * 0.4); ctx.stroke();
  } else if (shape === 'robot' || shape === 'golem') {
    const big = shape === 'golem';
    shadow(ctx, x, feet, h * 0.36);
    ctx.fillStyle = '#3c4a55';
    ctx.fillRect(x - h * 0.19, feet - h * 0.34, h * 0.13, h * 0.34);
    ctx.fillRect(x + h * 0.06, feet - h * 0.34, h * 0.13, h * 0.34);
    // torso
    rr(ctx, x - h * 0.27, feet - h * 0.82, h * 0.54, h * 0.52, 14);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.4)'; ctx.lineWidth = 2.5; ctx.stroke();
    // chest dial / bowtie for the butler
    if (big) {
      ctx.fillStyle = '#16232b';
      ctx.beginPath();
      ctx.moveTo(x, feet - h * 0.74); ctx.lineTo(x - h * 0.11, feet - h * 0.79);
      ctx.lineTo(x - h * 0.11, feet - h * 0.69); ctx.closePath(); ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x, feet - h * 0.74); ctx.lineTo(x + h * 0.11, feet - h * 0.79);
      ctx.lineTo(x + h * 0.11, feet - h * 0.69); ctx.closePath(); ctx.fill();
      ctx.fillStyle = PAL.cream;
      ctx.fillRect(x - h * 0.09, feet - h * 0.64, h * 0.18, h * 0.2);
    } else {
      ctx.beginPath(); ctx.arc(x, feet - h * 0.58, h * 0.11, 0, Math.PI * 2);
      ctx.fillStyle = '#e9dcc0'; ctx.fill();
      ctx.strokeStyle = PAL.gold; ctx.lineWidth = 3; ctx.stroke();
      ctx.strokeStyle = '#a03e3e'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(x, feet - h * 0.58); ctx.lineTo(x + h * 0.07, feet - h * 0.64); ctx.stroke();
    }
    // arms
    ctx.strokeStyle = color; ctx.lineWidth = h * 0.11; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - h * 0.27, feet - h * 0.76); ctx.lineTo(x - h * 0.4, feet - h * 0.42); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + h * 0.27, feet - h * 0.76); ctx.lineTo(x + h * 0.42, feet - h * 0.5); ctx.stroke();
    ctx.beginPath(); ctx.arc(x + h * 0.44, feet - h * 0.48, h * 0.075, 0, Math.PI * 2);
    ctx.fillStyle = '#3c4a55'; ctx.fill();
    // head
    rr(ctx, x - h * 0.17, feet - h * 1.04, h * 0.34, h * 0.24, 9);
    ctx.fillStyle = color; ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#ffcf5e';
    ctx.beginPath(); ctx.arc(x - h * 0.07, feet - h * 0.93, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + h * 0.07, feet - h * 0.93, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#3c4a55'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(x, feet - h * 1.04); ctx.lineTo(x, feet - h * 1.14); ctx.stroke();
    ctx.beginPath(); ctx.arc(x, feet - h * 1.16, 5, 0, Math.PI * 2);
    ctx.fillStyle = PAL.redBright; ctx.fill();
  } else if (shape === 'gargoyle') {
    shadow(ctx, x, feet, h * 0.38);
    // wings
    ctx.fillStyle = '#4c5a4e';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * h * 0.1, feet - h * 0.72);
      ctx.quadraticCurveTo(x + s * h * 0.55, feet - h * 1.05, x + s * h * 0.5, feet - h * 0.62);
      ctx.quadraticCurveTo(x + s * h * 0.36, feet - h * 0.72, x + s * h * 0.34, feet - h * 0.5);
      ctx.quadraticCurveTo(x + s * h * 0.2, feet - h * 0.6, x + s * h * 0.12, feet - h * 0.46);
      ctx.closePath(); ctx.fill();
    }
    // crouched body
    ctx.beginPath(); ctx.ellipse(x, feet - h * 0.4, h * 0.26, h * 0.34, 0, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill();
    ctx.strokeStyle = 'rgba(0,0,0,.35)'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.strokeStyle = color; ctx.lineWidth = h * 0.09; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - h * 0.18, feet - h * 0.55); ctx.lineTo(x - h * 0.36, feet - h * 0.08); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + h * 0.18, feet - h * 0.55); ctx.lineTo(x + h * 0.36, feet - h * 0.08); ctx.stroke();
    // head + horns + eyes
    ctx.beginPath(); ctx.arc(x, feet - h * 0.82, h * 0.17, 0, Math.PI * 2);
    ctx.fillStyle = color; ctx.fill(); ctx.stroke();
    ctx.strokeStyle = '#d8d2c0'; ctx.lineWidth = 5;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(x + s * h * 0.11, feet - h * 0.94);
      ctx.quadraticCurveTo(x + s * h * 0.22, feet - h * 1.04, x + s * h * 0.2, feet - h * 1.12);
      ctx.stroke();
    }
    ctx.fillStyle = '#ffd97a';
    ctx.beginPath(); ctx.arc(x - h * 0.06, feet - h * 0.84, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + h * 0.06, feet - h * 0.84, 4.5, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#2c362c'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, feet - h * 0.76, h * 0.07, 0.1 * Math.PI, 0.9 * Math.PI); ctx.stroke();
  } else if (shape === 'bell') {
    shadow(ctx, x, feet, h * 0.36);
    // frame
    ctx.strokeStyle = '#5e4726'; ctx.lineWidth = h * 0.07; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(x - h * 0.34, feet); ctx.lineTo(x - h * 0.3, feet - h * 1.02); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + h * 0.34, feet); ctx.lineTo(x + h * 0.3, feet - h * 1.02); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x - h * 0.38, feet - h * 1.02); ctx.lineTo(x + h * 0.38, feet - h * 1.02); ctx.stroke();
    // bell body
    ctx.beginPath();
    ctx.moveTo(x - h * 0.1, feet - h * 0.98);
    ctx.quadraticCurveTo(x - h * 0.3, feet - h * 0.8, x - h * 0.3, feet - h * 0.52);
    ctx.lineTo(x - h * 0.38, feet - h * 0.38);
    ctx.lineTo(x + h * 0.38, feet - h * 0.38);
    ctx.lineTo(x + h * 0.3, feet - h * 0.52);
    ctx.quadraticCurveTo(x + h * 0.3, feet - h * 0.8, x + h * 0.1, feet - h * 0.98);
    ctx.closePath();
    const bg = ctx.createLinearGradient(x - h * 0.3, 0, x + h * 0.3, 0);
    bg.addColorStop(0, '#a87e28'); bg.addColorStop(0.5, '#e8c35e'); bg.addColorStop(1, '#a87e28');
    ctx.fillStyle = bg; ctx.fill();
    ctx.strokeStyle = '#7a5c1c'; ctx.lineWidth = 2.5; ctx.stroke();
    ctx.beginPath(); ctx.arc(x, feet - h * 0.3, h * 0.09, 0, Math.PI * 2);
    ctx.fillStyle = '#7a5c1c'; ctx.fill();
    // alarmed eyes
    ctx.fillStyle = '#3a2a16';
    ctx.beginPath(); ctx.arc(x - h * 0.1, feet - h * 0.68, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x + h * 0.1, feet - h * 0.68, 5, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(x, feet - h * 0.55, h * 0.045, 0, Math.PI * 2); ctx.fill();
  }
}

// ---------------------------------------------------------------- cards --
const TYPE_COLORS = { attack: '#a03e3e', skill: '#1d6b6b', power: '#5e4a8f' };
const RARITY_COLORS = { starter: '#8fa3a8', common: '#b8c4c9', uncommon: '#5e8fc8', rare: '#e8b64c' };

export function drawCard(ctx, cx, cy, w, h, inst, opts = {}) {
  const s = cardStats(inst);
  const x = cx - w / 2, y = cy - h / 2;
  const dim = opts.dim;
  ctx.save();
  if (opts.angle) { ctx.translate(cx, cy); ctx.rotate(opts.angle); ctx.translate(-cx, -cy); }
  // drop shadow
  rr(ctx, x + 4, y + 7, w, h, 12);
  ctx.fillStyle = 'rgba(0,0,0,.5)'; ctx.fill();
  // face
  rr(ctx, x, y, w, h, 12);
  const face = ctx.createLinearGradient(x, y, x, y + h);
  face.addColorStop(0, dim ? '#cfc4a8' : '#f6ecd7');
  face.addColorStop(1, dim ? '#b3a888' : '#e3d3ae');
  ctx.fillStyle = face; ctx.fill();
  ctx.lineWidth = opts.selected ? 5 : 3;
  ctx.strokeStyle = opts.selected ? PAL.goldBright : opts.playable ? PAL.gold : '#7a6a4a';
  ctx.stroke();
  // type band
  rr(ctx, x + 5, y + 5, w - 10, h * 0.16, 8);
  ctx.fillStyle = TYPE_COLORS[s.type]; ctx.fill();
  // name shrinks to fit beside the cost gem, never under it
  const label = s.name + (inst.up ? '+' : '');
  let nameSize = Math.max(11, w * 0.105);
  ctx.font = `700 ${nameSize}px ${FONT}`;
  while (ctx.measureText(label).width > w * 0.72 && nameSize > 9) {
    nameSize -= 0.5;
    ctx.font = `700 ${nameSize}px ${FONT}`;
  }
  text(ctx, label, cx + w * 0.1, y + h * 0.085 + 1, nameSize, '#fff', 'center', true);
  // cost gem
  ctx.beginPath(); ctx.arc(x + w * 0.14, y + h * 0.085, w * 0.115, 0, Math.PI * 2);
  ctx.fillStyle = dim ? '#7a8a8f' : '#1d8b8b'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = PAL.goldBright; ctx.stroke();
  text(ctx, String(s.cost), x + w * 0.14, y + h * 0.085 + 1, w * 0.15, '#fff', 'center', true);
  // art window
  const ax = x + 9, ay = y + h * 0.2, aw = w - 18, ah = h * 0.34;
  rr(ctx, ax, ay, aw, ah, 8);
  const art = ctx.createRadialGradient(cx, ay + ah / 2, 6, cx, ay + ah / 2, aw * 0.75);
  art.addColorStop(0, '#2e6b72');
  art.addColorStop(1, '#0e2e36');
  ctx.fillStyle = art; ctx.fill();
  ctx.strokeStyle = 'rgba(122,106,74,.8)'; ctx.lineWidth = 1.5; ctx.stroke();
  // deco sunburst behind the icon
  ctx.strokeStyle = 'rgba(232,182,76,.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * aw * 0.2, ay + ah / 2 + Math.sin(a) * ah * 0.24);
    ctx.lineTo(cx + Math.cos(a) * aw * 0.46, ay + ah / 2 + Math.sin(a) * ah * 0.46);
    ctx.stroke();
  }
  text(ctx, s.icon, cx, ay + ah / 2 + 2, h * 0.21, PAL.goldBright, 'center', true, SERIF);
  // type + rarity line
  text(ctx, s.type.toUpperCase(), cx, y + h * 0.585, Math.max(10, w * 0.085), '#6b5a3e', 'center', true);
  ctx.beginPath();
  ctx.moveTo(cx, y + h * 0.625 - 6); ctx.lineTo(cx + 6, y + h * 0.625);
  ctx.lineTo(cx, y + h * 0.625 + 6); ctx.lineTo(cx - 6, y + h * 0.625);
  ctx.closePath();
  ctx.fillStyle = RARITY_COLORS[s.rarity]; ctx.fill();
  // rules text
  wrap(ctx, cardText(inst), cx, y + h * 0.7, w - 22, Math.max(11, w * 0.1), '#2c2620', h * 0.088, 'center');
  if (opts.price !== undefined) {
    pill(ctx, cx, y + h + 20, opts.sold ? 'SOLD' : `◉ ${opts.price}`, opts.sold ? '#5a7370' : '#7a5c1c', PAL.cream, 17);
  }
  ctx.restore();
}

// --------------------------------------------------------------- topbar --
function topBar(ctx) {
  ctx.fillStyle = 'rgba(6,22,27,.92)';
  ctx.fillRect(0, 0, W, 54);
  ctx.fillStyle = PAL.gold;
  ctx.fillRect(0, 54, W, 2);
  text(ctx, 'VELVET VAULT', 22, 28, 19, PAL.goldBright, 'left', true, SERIF);
  // HP
  text(ctx, `♥ ${S.hp}/${S.maxHp}`, 196, 28, 20, S.hp <= 18 ? '#ff8a7a' : '#ffb3a0', 'left', true);
  rr(ctx, 196, 42, 110, 6, 3);
  ctx.fillStyle = '#3a2a2a'; ctx.fill();
  rr(ctx, 196, 42, 110 * Math.max(0, S.hp / S.maxHp), 6, 3);
  ctx.fillStyle = PAL.redBright; ctx.fill();
  text(ctx, `◉ ${S.gold} gold`, 330, 28, 20, PAL.goldBright, 'left', true);
  // relics
  let rx = 478;
  for (const id of S.relics) {
    ctx.beginPath(); ctx.arc(rx, 27, 17, 0, Math.PI * 2);
    ctx.fillStyle = '#173a42'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = PAL.gold; ctx.stroke();
    text(ctx, RELICS[id].icon, rx, 28, 17, PAL.goldBright, 'center', true);
    region(rx - 17, 10, 34, 34, 'relicInfo', id);
    rx += 42;
  }
  // potions (right side)
  let px = 986;
  S.potions.forEach((id, i) => {
    rr(ctx, px, 9, 38, 38, 9);
    ctx.fillStyle = id ? '#3a2a4a' : '#12262d'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = id ? PAL.purple : '#33504f'; ctx.stroke();
    if (id) text(ctx, POTIONS[id].icon, px + 19, 29, 19, '#d9c8ff', 'center', true);
    region(px, 9, 38, 38, 'potion', i);
    px += 46;
  });
  button(ctx, 1132, 9, 62, 38, `▦ ${S.deck.length}`, 'deckView', null, { size: 17 });
  button(ctx, 1202, 9, 30, 38, '?', 'help', null, { size: 18 });
  button(ctx, 1238, 9, 32, 38, isMuted() ? '✕' : '♪', 'mute', null, { size: 16 });
}

function hpBar(ctx, cx, y, w, hp, maxHp, block) {
  rr(ctx, cx - w / 2, y, w, 20, 6);
  ctx.fillStyle = 'rgba(10,20,24,.85)'; ctx.fill();
  const frac = Math.max(0, hp / maxHp);
  if (frac > 0) {
    rr(ctx, cx - w / 2 + 2, y + 2, (w - 4) * frac, 16, 4);
    ctx.fillStyle = frac > 0.35 ? '#b83e3e' : '#e86a3e'; ctx.fill();
  }
  text(ctx, `${Math.max(0, hp)}/${maxHp}`, cx, y + 11, 15, '#fff', 'center', true);
  if (block > 0) {
    ctx.beginPath(); ctx.arc(cx - w / 2 - 14, y + 10, 15, 0, Math.PI * 2);
    ctx.fillStyle = '#5e8fc8'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = '#d6e6f5'; ctx.stroke();
    text(ctx, String(block), cx - w / 2 - 14, y + 11, 15, '#fff', 'center', true);
  }
}

function statusChips(ctx, cx, y, list) {
  // list: [[label, color], ...]
  if (!list.length) return;
  ctx.font = '700 14px ' + FONT;
  const widths = list.map(([label]) => ctx.measureText(label).width + 18);
  const total = widths.reduce((a, b) => a + b + 6, -6);
  let x = cx - total / 2;
  list.forEach(([label, color], i) => {
    rr(ctx, x, y - 12, widths[i], 24, 12);
    ctx.fillStyle = color; ctx.fill();
    text(ctx, label, x + widths[i] / 2, y + 1, 14, '#10181c', 'center', true);
    x += widths[i] + 6;
  });
}

// --------------------------------------------------------------- combat --
function drawCombat(ctx, now) {
  vaultBackdrop(ctx, now);
  const c = S.combat;
  if (!c) return;
  const shakeX = now - S.shake < 260 ? Math.sin(now / 18) * 5 : 0;
  ctx.save();
  ctx.translate(shakeX, 0);

  // player thief
  humanoid(ctx, 300, 452, 188, '#1d6b6b', { hat: 'hood', mask: true, weapon: 'dagger', sack: true });
  text(ctx, 'YOU — master thief', 300, 474, 15, PAL.parchment, 'center', true);
  hpBar(ctx, 300, 486, 150, S.hp, S.maxHp, c.block);
  const pChips = [];
  if (c.str) pChips.push([`STR ${c.str}`, '#ffd97a']);
  if (c.weak) pChips.push([`Weak ${c.weak}`, '#a0c8e8']);
  if (c.vuln) pChips.push([`Vuln ${c.vuln}`, '#e8a0c8']);
  if (c.plating) pChips.push([`Coat ${c.plating}`, '#bcd6e8']);
  statusChips(ctx, 300, 524, pChips);

  // enemies
  c.enemies.forEach((e, i) => {
    if (e.hp <= 0) {
      // fallen guard: a crumpled coat and dropped hat
      ctx.beginPath(); ctx.ellipse(e.x, 446, 52, 15, 0, 0, Math.PI * 2);
      ctx.fillStyle = e.color; ctx.globalAlpha = 0.55; ctx.fill(); ctx.globalAlpha = 1;
      text(ctx, '✦ down', e.x, 420, 15, '#9db3b0', 'center', true);
      return;
    }
    const hgt = e.boss ? 248 : e.elite ? 212 : 178;
    const flash = now < e.flashUntil;
    if (S.selected >= 0) {
      ctx.beginPath(); ctx.ellipse(e.x, 452, 74, 18, 0, 0, Math.PI * 2);
      ctx.lineWidth = 3.5;
      ctx.strokeStyle = `rgba(255,217,122,${0.65 + 0.35 * Math.sin(now / 160)})`;
      ctx.stroke();
    }
    drawFigure(ctx, e.shape, e.x, 452, hgt, flash ? '#f2e8d8' : e.color);
    // intent pill above the head — the heart of the genre, big and clear
    const intentY = 452 - hgt - 34;
    const it = e.intent;
    const fill = !it ? '#33504f'
      : it.kind === 'attack' || it.kind === 'multi' ? '#8f2e2e'
      : it.kind === 'debuff' ? '#5e4a8f'
      : it.kind === 'stunned' ? '#7a6a2a'
      : '#2e5a7a';
    pill(ctx, e.x, intentY, intentText(e), fill, '#fff', 19);
    text(ctx, e.name, e.x, 474, 15, PAL.parchment, 'center', true);
    hpBar(ctx, e.x, 486, e.boss ? 190 : 140, e.hp, e.maxHp, e.block);
    const chips = [];
    if (e.str) chips.push([`STR ${e.str}`, '#ffd97a']);
    if (e.vuln) chips.push([`Vuln ${e.vuln}`, '#e8a0c8']);
    if (e.weak) chips.push([`Weak ${e.weak}`, '#a0c8e8']);
    if (e.poison) chips.push([`Venom ${e.poison}`, '#9dd97a']);
    statusChips(ctx, e.x, 524, chips);
    region(e.x - 78, intentY - 22, 156, 452 - intentY + 60, 'enemy', i);
  });
  ctx.restore();

  // combat log, top-left under the bar
  ctx.fillStyle = 'rgba(6,22,27,.62)';
  rr(ctx, 18, 66, 330, 36 + c.log.length * 21, 10); ctx.fill();
  text(ctx, c.nodeType === 'boss' ? '♛ THE CROWN VAULT' : c.nodeType === 'elite' ? '♞ ELITE GUARD' : `⚔ GUARD POST · floor ${c.row + 1}`, 32, 84, 15, PAL.goldBright, 'left', true);
  c.log.forEach((line, i) => text(ctx, line, 32, 106 + i * 21, 14.5, '#d8e2dd', 'left'));

  // turn + prompt
  pill(ctx, 640, 82, c.busy ? 'GUARDS MOVE…' : `TURN ${c.turn} — YOUR MOVE`, 'rgba(10,30,36,.9)', PAL.goldBright, 16);
  if (S.selected >= 0) {
    pill(ctx, 640, 116, 'Choose a target — click a guard (Esc cancels)', '#7a5c1c', '#fff', 16);
  }

  // energy orb
  const ex = 96, ey = 616;
  ctx.beginPath(); ctx.arc(ex, ey, 46, 0, Math.PI * 2);
  const eg = ctx.createRadialGradient(ex - 14, ey - 16, 6, ex, ey, 46);
  eg.addColorStop(0, '#7fe8e0'); eg.addColorStop(0.55, '#1d9b9b'); eg.addColorStop(1, '#0e5a63');
  ctx.fillStyle = eg; ctx.fill();
  ctx.lineWidth = 4; ctx.strokeStyle = PAL.gold; ctx.stroke();
  text(ctx, `${c.energy}/${c.maxEnergy + c.energyPerTurn}`, ex, ey + 2, 27, '#fff', 'center', true);
  text(ctx, 'ENERGY', ex, ey + 58, 14, PAL.parchment, 'center', true);

  // draw + discard piles
  drawPile(ctx, 196, 640, c.drawPile.length, 'DECK', 'drawPile');
  drawPile(ctx, 1212, 640, c.discard.length, 'DISCARD', 'discardPile');
  if (c.exhausted.length) text(ctx, `exhausted ${c.exhausted.length}`, 1212, 576, 13, '#9db3b0', 'center');

  // end turn
  button(ctx, 1092, 540, 156, 56, c.busy ? '…' : 'END TURN ▸', 'endTurn', null,
    { fill: c.busy ? '#33504f' : '#8f5a1c', size: 20, disabled: c.busy || c.over });
  text(ctx, 'Space / E', 1132, 614, 13, '#9db3b0', 'center');

  // hand of cards, fanned along the bottom
  cardRects.length = 0;
  const n = c.hand.length;
  const cw = 126, ch = 178;
  const spread = n <= 1 ? 0 : Math.min(136, 760 / (n - 1));
  const startX = 640 - (spread * (n - 1)) / 2;
  const order = c.hand.map((_, i) => i).sort((a, b) => (a === S.hover || a === S.selected ? 1 : 0) - (b === S.hover || b === S.selected ? 1 : 0));
  for (const i of order) {
    const inst = c.hand[i];
    const cx = startX + i * spread;
    const lifted = i === S.hover || i === S.selected;
    const cy = lifted ? 578 : 618;
    const scale = lifted ? 1.14 : 1;
    const angle = n > 1 ? (i - (n - 1) / 2) * 0.028 : 0;
    drawCard(ctx, cx, cy, cw * scale, ch * scale, inst, {
      playable: cardPlayable(inst),
      dim: !cardPlayable(inst),
      selected: i === S.selected,
      angle: lifted ? 0 : angle,
    });
    cardRects[i] = { x: cx - cw / 2, y: cy - ch / 2, w: cw, h: ch };
    region(cx - cw / 2, cy - ch / 2, cw, ch, 'card', i);
    text(ctx, String(i + 1), cx, cy + (ch * scale) / 2 - 13, 13, '#8a7550', 'center', true);
  }
  if (n === 0 && !c.busy) text(ctx, 'Hand empty — end the turn to draw again.', 640, 618, 18, PAL.parchment, 'center');
}

function drawPile(ctx, cx, cy, count, label, action) {
  for (let i = 2; i >= 0; i--) {
    rr(ctx, cx - 30 + i * 3, cy - 42 - i * 3, 60, 84, 8);
    ctx.fillStyle = i === 0 ? '#1d5a5c' : '#143c44';
    ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = PAL.gold; ctx.stroke();
  }
  text(ctx, '♛', cx + 3, cy - 8, 30, PAL.goldBright, 'center', true, SERIF);
  pill(ctx, cx, cy + 54, `${label} ${count}`, 'rgba(10,30,36,.92)', PAL.cream, 15);
  region(cx - 36, cy - 52, 72, 104, action, null);
}

// ----------------------------------------------------------------- map ---
function drawMap(ctx, now) {
  plainBackdrop(ctx, 'THE VAULT FLOOR-PLAN', 'Pick your route up. The Warden waits at the top with the Midnight Crown.');
  const avail = new Set(availableNodes());
  // edges
  for (const node of S.map) {
    for (const nextId of node.next) {
      const to = S.map.find((n) => n.id === nextId);
      const live = node.id === S.currentNode || (S.currentNode === null && node.row === 0);
      ctx.beginPath();
      ctx.moveTo(node.x, node.y);
      ctx.lineTo(to.x, to.y);
      ctx.lineWidth = live && avail.has(nextId) ? 4 : 2.5;
      ctx.strokeStyle = node.visited && to.visited ? 'rgba(232,182,76,.85)'
        : live && avail.has(nextId) ? 'rgba(255,217,122,.95)' : 'rgba(143,163,168,.4)';
      ctx.setLineDash(node.visited ? [] : [7, 7]);
      ctx.stroke();
      ctx.setLineDash([]);
    }
  }
  // entrance marker under the ground floor
  text(ctx, '▲ STREET ENTRANCE', 300, 694, 14, PAL.parchment, 'center', true);
  for (const node of S.map) {
    const meta = NODE_TYPES[node.type];
    const isAvail = avail.has(node.id);
    const isCurrent = node.id === S.currentNode;
    const r = node.type === 'boss' ? 34 : 27;
    if (isAvail) {
      ctx.beginPath(); ctx.arc(node.x, node.y, r + 9 + 3 * Math.sin(now / 240), 0, Math.PI * 2);
      ctx.lineWidth = 3.5; ctx.strokeStyle = PAL.goldBright; ctx.stroke();
    }
    ctx.beginPath(); ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
    ctx.fillStyle = node.visited && !isCurrent ? '#22383e' : meta.color;
    ctx.fill();
    ctx.lineWidth = isCurrent ? 4.5 : 2.5;
    ctx.strokeStyle = isCurrent ? '#fff' : PAL.gold;
    ctx.stroke();
    text(ctx, node.visited && !isCurrent ? '✓' : meta.icon, node.x, node.y + 1, node.type === 'boss' ? 30 : 24, '#fff', 'center', true);
    if (node.type === 'boss') text(ctx, 'THE WARDEN', node.x + 118, node.y, 17, '#ff9db8', 'left', true);
    if (isAvail) region(node.x - r - 6, node.y - r - 6, (r + 6) * 2, (r + 6) * 2, 'node', node.id);
  }
  // legend
  const lx = 36;
  let ly = 196;
  rr(ctx, lx - 14, ly - 34, 196, 262, 12);
  ctx.fillStyle = 'rgba(6,22,27,.78)'; ctx.fill();
  ctx.strokeStyle = 'rgba(232,182,76,.5)'; ctx.lineWidth = 1.5; ctx.stroke();
  text(ctx, 'ROOMS', lx, ly - 12, 16, PAL.goldBright, 'left', true);
  for (const [type, meta] of Object.entries(NODE_TYPES)) {
    ly += 34;
    ctx.beginPath(); ctx.arc(lx + 13, ly, 13, 0, Math.PI * 2);
    ctx.fillStyle = meta.color; ctx.fill();
    text(ctx, meta.icon, lx + 13, ly + 1, 14, '#fff', 'center', true);
    text(ctx, meta.label, lx + 36, ly + 1, 16, PAL.cream, 'left');
  }
  text(ctx, `Seed ${S.seed} · Deck ${S.deck.length} cards`, lx, ly + 42, 14, '#9db3b0', 'left');
  // YOU marker drawn last so no neighbouring room can bury it
  const cur = S.map.find((n) => n.id === S.currentNode);
  if (cur) pill(ctx, cur.x, cur.y - 44, '▼ YOU', '#0e2e36', '#fff', 14);
  // route hint along the bottom, clear of the boss room at the top
  const hint = S.currentNode === null ? 'Choose a ground-floor room to slip inside.'
    : 'Gold-ringed rooms are reachable from here.';
  pill(ctx, 700, 694, hint, 'rgba(10,30,36,.9)', PAL.cream, 15.5);
}

// --------------------------------------------------------------- title ---
function drawTitle(ctx, now) {
  vaultBackdrop(ctx, now);
  // thief + a fan of cards
  humanoid(ctx, 268, 500, 240, '#1d6b6b', { hat: 'hood', mask: true, weapon: 'dagger', sack: true });
  const fan = ['coup', 'gloves', 'breaker', 'crownfeint'];
  fan.forEach((id, i) => {
    drawCard(ctx, 950 + (i - 1.5) * 92, 492, 118, 166, { uid: -i, id, up: i === 2 },
      { playable: true, angle: (i - 1.5) * 0.14 });
  });
  text(ctx, 'VELVET VAULT', 640, 150, 84, PAL.goldBright, 'center', true, SERIF);
  text(ctx, '— steal the Midnight Crown —', 640, 204, 26, PAL.cream, 'center', false, SERIF);
  wrap(ctx, 'A roguelike deckbuilder heist. Build your deck room by room, read every guard’s intent, ' +
    'and crack the great vault door at the top of the floor-plan. Death is permanent; the Crown is forever.',
    640, 252, 720, 18, PAL.parchment, 25, 'center');
  button(ctx, 500, 330, 280, 62, '▶  BEGIN THE HEIST', 'start', null, { fill: '#8f5a1c', size: 23 });
  text(ctx, `Seed ${S.seed} · Enter to start · H for how to play`, 640, 424, 16, '#c8d6d2', 'center');
  pill(ctx, 640, 660, 'Click cards to play · attacks then click a guard · Space ends turn · D deck · H help',
    'rgba(10,30,36,.88)', PAL.cream, 15.5);
}

// -------------------------------------------------------------- reward ---
function drawReward(ctx) {
  plainBackdrop(ctx, 'ROOM CLEARED', '');
  const r = S.reward;
  if (!r) return;
  pill(ctx, 640, 150, `Spoils: ◉ ${r.gold} gold banked`, '#7a5c1c', '#fff', 19);
  text(ctx, r.picked ? 'A fine addition to the kit.' : 'Choose 1 card for your deck:', 640, 196, 21, PAL.cream, 'center', true);
  r.choices.forEach((id, i) => {
    const cx = 640 + (i - 1) * 240;
    drawCard(ctx, cx, 392, 176, 250, { uid: -10 - i, id, up: false },
      { playable: !r.picked, dim: r.picked, selected: false });
    if (!r.picked) region(cx - 88, 267, 176, 250, 'rewardCard', i);
  });
  const buttons = [];
  if (r.potion || r.relic) {
    buttons.push({
      label: r.relic ? `Claim relic: ${RELICS[r.relic].name}` : `Claim tonic: ${POTIONS[r.potion].name}`,
      action: 'claimExtras', arg: null, w: 320, fill: '#5e4a8f', size: 17,
    });
  }
  if (!r.picked) buttons.push({ label: 'Skip card', action: 'rewardCard', arg: -1, w: 190, size: 18 });
  buttons.push({ label: 'Continue ▸', action: 'toMap', arg: null, w: 220, fill: '#8f5a1c', size: 20, disabled: !r.picked });
  const totalW = buttons.reduce((sum, b) => sum + b.w, 0) + (buttons.length - 1) * 20;
  let bx = 640 - totalW / 2;
  for (const b of buttons) {
    button(ctx, bx, 566, b.w, 54, b.label, b.action, b.arg,
      { fill: b.fill, size: b.size, disabled: b.disabled });
    bx += b.w + 20;
  }
  if (r.relic) text(ctx, RELICS[r.relic].desc, 640, 646, 16, '#d9c8ff', 'center');
}

// ---------------------------------------------------------------- shop ---
function deckGrid(ctx, action, filterFn, title) {
  text(ctx, title, 640, 168, 24, PAL.cream, 'center', true);
  const cards = S.deck.map((inst, i) => ({ inst, i })).filter(({ inst }) => !filterFn || filterFn(inst));
  const cols = 8;
  const cw = 104, ch = 146;
  cards.slice(0, 24).forEach(({ inst, i }, k) => {
    const cx = 640 + ((k % cols) - (cols - 1) / 2) * (cw + 18);
    const cy = 278 + Math.floor(k / cols) * (ch + 22);
    drawCard(ctx, cx, cy, cw, ch, inst, { playable: true });
    if (action) region(cx - cw / 2, cy - ch / 2, cw, ch, action, i);
  });
  if (cards.length > 24) text(ctx, `…and ${cards.length - 24} more`, 640, 640, 16, '#9db3b0', 'center');
}

function drawShop(ctx) {
  plainBackdrop(ctx, 'THE FENCE', '“No questions asked, friend. Gold up front.”');
  const shop = S.shop;
  if (!shop) return;
  pill(ctx, 640, 152, `◉ ${S.gold} gold in your purse`, '#7a5c1c', '#fff', 18);
  if (shop.removing) {
    deckGrid(ctx, 'removeCard', null, `Burn one card from your deck — ◉ ${shop.removePrice}`);
    button(ctx, 540, 636, 200, 52, 'Cancel', 'cancelRemove', null, { size: 18 });
    return;
  }
  shop.cards.forEach((item, i) => {
    const cx = 640 + (i - 1.5) * 232;
    drawCard(ctx, cx, 336, 158, 224, { uid: -20 - i, id: item.id, up: false },
      { playable: !item.sold && S.gold >= item.price, dim: item.sold || S.gold < item.price,
        price: item.price, sold: item.sold });
    if (!item.sold) region(cx - 79, 224, 158, 270, 'buyCard', i);
  });
  // relic / tonic / removal row
  const panels = [];
  if (shop.relic) panels.push({
    title: `${RELICS[shop.relic.id].icon} ${RELICS[shop.relic.id].name}`,
    body: RELICS[shop.relic.id].desc,
    price: shop.relic.sold ? 'SOLD' : `◉ ${shop.relic.price}`,
    action: 'buyRelic', sold: shop.relic.sold,
  });
  panels.push({
    title: `${POTIONS[shop.potion.id].icon} ${POTIONS[shop.potion.id].name}`,
    body: POTIONS[shop.potion.id].desc,
    price: shop.potion.sold ? 'SOLD' : `◉ ${shop.potion.price}`,
    action: 'buyPotion', sold: shop.potion.sold,
  });
  panels.push({
    title: '✦ Card Removal',
    body: 'The fence burns one card from your deck. Thinner deck, sharper draws.',
    price: `◉ ${shop.removePrice}`, action: 'startRemove', sold: false,
  });
  panels.forEach((p, i) => {
    const x = 640 + (i - (panels.length - 1) / 2) * 330 - 152;
    rr(ctx, x, 512, 304, 104, 12);
    ctx.fillStyle = p.sold ? 'rgba(30,48,52,.8)' : 'rgba(10,34,40,.92)'; ctx.fill();
    ctx.lineWidth = 2; ctx.strokeStyle = p.sold ? '#5a7370' : PAL.gold; ctx.stroke();
    text(ctx, p.title, x + 152, 538, 19, p.sold ? '#9db3b0' : PAL.goldBright, 'center', true);
    wrap(ctx, p.body, x + 152, 564, 276, 14.5, PAL.parchment, 19, 'center');
    pill(ctx, x + 152, 600, p.price, p.sold ? '#5a7370' : '#7a5c1c', '#fff', 16);
    if (!p.sold) region(x, 512, 304, 104, p.action, null);
  });
  button(ctx, 1086, 636, 170, 52, 'Leave ▸', 'toMap', null, { fill: '#8f5a1c', size: 19 });
}

// ---------------------------------------------------------------- rest ---
function drawRest(ctx, now) {
  plainBackdrop(ctx, 'THE HIDEOUT', 'A wine cellar no guard patrols. Catch your breath — or hone the kit.');
  // barrels + candle glow
  for (const [bx, by, bs] of [[180, 560, 1], [262, 578, 0.8], [1040, 566, 1.1], [1130, 584, 0.75]]) {
    ctx.beginPath(); ctx.ellipse(bx, by, 44 * bs, 58 * bs, 0, 0, Math.PI * 2);
    ctx.fillStyle = '#6e4a22'; ctx.fill();
    ctx.strokeStyle = '#3a2a16'; ctx.lineWidth = 3; ctx.stroke();
    ctx.strokeStyle = 'rgba(232,182,76,.5)'; ctx.lineWidth = 4;
    for (const dy of [-30, 0, 30]) {
      ctx.beginPath(); ctx.ellipse(bx, by + dy * bs, 44 * bs, 12 * bs, 0, 0, Math.PI); ctx.stroke();
    }
  }
  const flicker = 0.75 + 0.25 * Math.sin(now / 130);
  ctx.beginPath(); ctx.arc(640, 238, 90 * flicker, 0, Math.PI * 2);
  ctx.fillStyle = 'rgba(255,190,90,.13)'; ctx.fill();
  text(ctx, '🕯', 640, 238, 44, PAL.goldBright, 'center');
  if (S.restMode === 'upgrade') {
    deckGrid(ctx, 'restUpgrade', (inst) => !inst.up, 'Choose a card to hone (+damage, +block, +more)');
    button(ctx, 540, 636, 200, 52, 'Back', 'restBack', null, { size: 18 });
    return;
  }
  const healAmt = Math.floor(S.maxHp * 0.3);
  const options = [
    { title: '☾  SLEEP IT OFF', body: `Heal ${healAmt} HP (30% of max).\nYou are at ${S.hp}/${S.maxHp} HP.`, action: 'restHeal' },
    { title: '⚒  HONE A CARD', body: 'Upgrade one card in your deck:\nmore damage, more block, more bite.', action: 'restHone' },
  ];
  options.forEach((o, i) => {
    const x = 640 + (i - 0.5) * 420 - 190;
    rr(ctx, x, 320, 380, 190, 16);
    ctx.fillStyle = 'rgba(10,34,40,.94)'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = PAL.gold; ctx.stroke();
    text(ctx, o.title, x + 190, 366, 27, PAL.goldBright, 'center', true, SERIF);
    o.body.split('\n').forEach((line, li) =>
      text(ctx, line, x + 190, 416 + li * 28, 18, PAL.parchment, 'center'));
    region(x, 320, 380, 190, o.action, null);
  });
}

// --------------------------------------------------------------- event ---
function drawEvent(ctx) {
  plainBackdrop(ctx, 'A CURIOSITY', '');
  const ev = S.event;
  if (!ev) return;
  rr(ctx, 290, 168, 700, 400, 18);
  ctx.fillStyle = 'rgba(10,34,40,.95)'; ctx.fill();
  ctx.lineWidth = 2.5; ctx.strokeStyle = PAL.gold; ctx.stroke();
  text(ctx, ev.title, 640, 218, 34, PAL.goldBright, 'center', true, SERIF);
  wrap(ctx, ev.body, 640, 268, 600, 19, PAL.parchment, 27, 'center');
  if (ev.result) {
    wrap(ctx, ev.result, 640, 356, 600, 20, PAL.cream, 28, 'center');
    button(ctx, 530, 452, 220, 56, 'Continue ▸', 'toMap', null, { fill: '#8f5a1c', size: 20 });
  } else {
    ev.choices.forEach((choice, i) => {
      const y = 330 + i * 74;
      button(ctx, 390, y, 500, 60, `${choice.label}   ·   ${choice.hint}`, 'eventChoice', i,
        { fill: '#173a42', size: 18 });
    });
  }
}

// ------------------------------------------------------------ end screens -
function drawEnd(ctx, won) {
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0, won ? '#2a4a2e' : '#3a1e24');
  grad.addColorStop(1, '#081d22');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);
  if (won) {
    // the Midnight Crown
    ctx.save();
    ctx.translate(640, 196);
    ctx.fillStyle = PAL.gold;
    ctx.beginPath();
    ctx.moveTo(-90, 44); ctx.lineTo(-90, -34); ctx.lineTo(-45, 6); ctx.lineTo(0, -58);
    ctx.lineTo(45, 6); ctx.lineTo(90, -34); ctx.lineTo(90, 44); ctx.closePath(); ctx.fill();
    ctx.strokeStyle = '#7a5c1c'; ctx.lineWidth = 3; ctx.stroke();
    for (const [jx, jc] of [[-52, '#c83e6e'], [0, '#3e8fc8'], [52, '#6fae5e']]) {
      ctx.beginPath(); ctx.arc(jx, 20, 11, 0, Math.PI * 2);
      ctx.fillStyle = jc; ctx.fill();
    }
    ctx.restore();
    text(ctx, 'THE CROWN IS YOURS', 640, 300, 52, PAL.goldBright, 'center', true, SERIF);
    text(ctx, 'The Warden kneels. Dawn breaks over the Velvet Vault, and you are already gone.', 640, 342, 19, PAL.cream, 'center');
  } else {
    humanoid(ctx, 640, 300, 190, '#4a3a42', { hat: 'hood', mask: true, weapon: 'dagger', sack: true });
    text(ctx, 'CAUGHT IN THE VAULT', 640, 356, 50, '#ff9d8a', 'center', true, SERIF);
    text(ctx, 'The guards drag you out by the collar. The Crown stays. This time.', 640, 396, 19, PAL.cream, 'center');
  }
  const st = S.stats;
  const mins = Math.floor(runMinutes() / 60);
  const secs = runMinutes() % 60;
  const rows = [
    ['Floors climbed', `${st.floors} / 9`],
    ['Rooms cleared', String(st.combats)],
    ['Elites beaten', String(st.elites)],
    ['Cards played', String(st.cardsPlayed)],
    ['Damage dealt', String(st.damageDealt)],
    ['Gold earned', `◉ ${st.goldEarned}`],
    ['Deck size', `${S.deck.length} cards · ${S.relics.length} relics`],
    ['Run time', `${mins}:${String(secs).padStart(2, '0')} · seed ${S.seed}`],
  ];
  const top = won ? 386 : 432;
  rows.forEach(([label, value], i) => {
    const y = top + i * 30;
    text(ctx, label, 640 - 16, y, 18, '#c8d6d2', 'right');
    text(ctx, value, 640 + 16, y, 18, PAL.cream, 'left', true);
  });
  button(ctx, 420, 648, 210, 54, '↻  New heist', 'restart', null, { fill: '#8f5a1c', size: 20 });
  button(ctx, 660, 648, 210, 54, 'Title', 'toTitle', null, { size: 20 });
}

// -------------------------------------------------------------- overlays -
function drawOverlay(ctx) {
  ctx.fillStyle = 'rgba(4,14,17,.86)';
  ctx.fillRect(0, 0, W, H);
  if (S.overlay === 'deck') {
    text(ctx, `YOUR DECK — ${S.deck.length} cards`, 640, 96, 32, PAL.goldBright, 'center', true, SERIF);
    const sorted = S.deck.slice().sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name));
    const cols = 8, cw = 104, ch = 146;
    sorted.slice(0, 32).forEach((inst, k) => {
      const cx = 640 + ((k % cols) - (cols - 1) / 2) * (cw + 18);
      const cy = 196 + Math.floor(k / cols) * (ch + 20);
      drawCard(ctx, cx, cy, cw, ch, inst, { playable: true });
    });
    button(ctx, 560, 652, 160, 50, 'Close (D)', 'closeOverlay', null, { size: 18 });
  } else if (S.overlay === 'help') {
    rr(ctx, 240, 84, 800, 552, 18);
    ctx.fillStyle = 'rgba(10,34,40,.98)'; ctx.fill();
    ctx.lineWidth = 2.5; ctx.strokeStyle = PAL.gold; ctx.stroke();
    text(ctx, 'HOW TO ROB THE VELVET VAULT', 640, 128, 30, PAL.goldBright, 'center', true, SERIF);
    const lines = [
      ['Goal', 'Climb the floor-plan, beat the Vault Warden, take the Midnight Crown.'],
      ['Map', 'Click a gold-ringed room: ⚔ guards, ♞ elites (relics!), ☾ hideout, ◉ fence, ? curiosity.'],
      ['Combat', 'You draw 5 cards and get 3 Energy each turn. Click a card to play it;'],
      ['', 'attacks then ask for a target — click the guard. Number keys 1-9 work too.'],
      ['Intents', 'The pill above each guard is its next move: ⚔ damage, ⛨ block, ↑ buff, ↓ debuff.'],
      ['Block', 'Block absorbs damage, then expires at the start of your next turn.'],
      ['Statuses', 'Vulnerable: +50% damage taken. Weak: −25% damage dealt. Venom ticks each turn.'],
      ['Deck', 'Win rooms to draft 1 of 3 cards. A thin deck draws its best cards more often.'],
      ['Tonics', 'Click a flask in the top bar during a fight. Healing works any time.'],
      ['Keys', 'Space/E end turn · D deck · H help · P pause · M mute · Esc cancel/close.'],
    ];
    lines.forEach(([label, body], i) => {
      const y = 182 + i * 40;
      text(ctx, label, 420, y, 18, PAL.goldBright, 'right', true);
      text(ctx, body, 444, y, 17.5, PAL.cream, 'left');
    });
    button(ctx, 560, 566, 160, 50, 'Close (H)', 'closeOverlay', null, { size: 18 });
  } else if (S.overlay === 'pause') {
    text(ctx, 'PAUSED', 640, 240, 54, PAL.goldBright, 'center', true, SERIF);
    text(ctx, 'The vault holds its breath…', 640, 292, 19, PAL.parchment, 'center');
    button(ctx, 530, 340, 220, 56, 'Resume (P)', 'closeOverlay', null, { fill: '#8f5a1c', size: 20 });
    button(ctx, 530, 414, 220, 56, '↻  New heist', 'restart', null, { size: 20 });
    button(ctx, 530, 488, 220, 56, 'Abandon to title', 'toTitle', null, { size: 20 });
  }
}

// ----------------------------------------------------------------- root --
export function render(ctx, now) {
  regions.length = 0;
  ctx.clearRect(0, 0, W, H);
  if (S.phase === 'title') drawTitle(ctx, now);
  else if (S.phase === 'map') drawMap(ctx, now);
  else if (S.phase === 'combat') drawCombat(ctx, now);
  else if (S.phase === 'reward') drawReward(ctx);
  else if (S.phase === 'shop') drawShop(ctx);
  else if (S.phase === 'rest') drawRest(ctx, now);
  else if (S.phase === 'event') drawEvent(ctx);
  else if (S.phase === 'victory') drawEnd(ctx, true);
  else if (S.phase === 'death') drawEnd(ctx, false);
  if (S.phase !== 'title') topBar(ctx);
  // floaters + particles
  S.floaters = S.floaters.filter((f) => now - f.born < 1150);
  for (const f of S.floaters) {
    const age = (now - f.born) / 1150;
    ctx.globalAlpha = 1 - age * age;
    text(ctx, f.text, f.x, f.y - age * 52, 24, f.color, 'center', true);
    ctx.globalAlpha = 1;
  }
  S.particles = S.particles.filter((p) => now - p.born < 620);
  for (const p of S.particles) {
    const t = (now - p.born) / 1000;
    ctx.globalAlpha = Math.max(0, 1 - t / 0.62);
    ctx.beginPath();
    ctx.arc(p.x + p.vx * t, p.y + p.vy * t + 190 * t * t, p.r, 0, Math.PI * 2);
    ctx.fillStyle = p.color; ctx.fill();
    ctx.globalAlpha = 1;
  }
  // toast
  if (S.toast && now < S.toastUntil) {
    pill(ctx, 640, 688, S.toast, 'rgba(10,30,36,.94)', PAL.cream, 16.5);
  }
  if (S.overlay) {
    // overlay regions replace the screen's (drawn last, hit-tested first,
    // but clear the underlying ones so clicks cannot fall through)
    const keep = regions.filter((r) => r.action === 'mute');
    regions.length = 0;
    regions.push(...keep);
    drawOverlay(ctx);
  }
}
