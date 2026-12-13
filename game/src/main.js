// Velvet Vault — wiring: canvas scaling, mouse/keyboard input mapped onto
// the regions render.js registers, the frame loop, and a small test surface
// the headless play-test drives (it ships; it does not affect play).

import { W, H, CARDS, RELICS, POTIONS, cardStats } from './config.js';
import {
  S, newRun, enterNode, playCard, endTurn, usePotion, pickRewardCard,
  claimRewardExtras, backToMap, buyShopCard, buyShopRelic, buyShopPotion,
  removeCardAt, restHeal, restUpgrade, chooseEvent, toast, makeCard,
  startCombat, availableNodes, openShop, openEvent,
} from './state.js';
import { render, regions, cardRects } from './render.js';
import { applyShot } from './shots.js';
import { sfx, setMuted, isMuted } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

function fitCanvas() {
  const scale = Math.min(window.innerWidth / W, window.innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
window.addEventListener('resize', fitCanvas);
fitCanvas();

const params = new URLSearchParams(location.search);
const seedParam = Number(params.get('seed'));
S.seed = Number.isInteger(seedParam) && seedParam > 0 ? seedParam : 1 + Math.floor(Math.random() * 99999);
newRun(S.seed);
S.phase = 'title';
const shot = params.get('shot');
if (shot) {
  applyShot(shot, S.seed);
  // let two frames paint, then tell the screenshotter we are ready
  requestAnimationFrame(() => requestAnimationFrame(() => { window.__shotReady = true; }));
}

function toGameCoords(ev) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: ((ev.clientX - rect.left) / rect.width) * W,
    y: ((ev.clientY - rect.top) / rect.height) * H,
  };
}

function hitRegion(x, y) {
  for (let i = regions.length - 1; i >= 0; i--) {
    const r = regions[i];
    if (x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h) return r;
  }
  return null;
}

function tryPlayHandCard(index) {
  const c = S.combat;
  if (!c || S.phase !== 'combat') return;
  const inst = c.hand[index];
  if (!inst) return;
  const s = cardStats(inst);
  if (s.cost > c.energy) { toast('Not enough Energy for that card.'); return; }
  if (s.target === 'enemy' && c.enemies.filter((e) => e.hp > 0).length > 1) {
    S.selected = S.selected === index ? -1 : index;
    sfx.click();
    return;
  }
  const only = c.enemies.findIndex((e) => e.hp > 0);
  playCard(index, only);
}

function act(action, arg) {
  switch (action) {
    case 'start': newRun(S.seed); sfx.door(); break;
    case 'restart': newRun(S.seed + 1); sfx.door(); break;
    case 'toTitle': S.phase = 'title'; S.overlay = null; break;
    case 'node': enterNode(arg); break;
    case 'card': tryPlayHandCard(arg); break;
    case 'enemy':
      if (S.selected >= 0) playCard(S.selected, arg);
      break;
    case 'endTurn': endTurn(); break;
    case 'potion': usePotion(arg); break;
    case 'relicInfo': toast(`${RELICS[arg].name} — ${RELICS[arg].desc}`, 3600); break;
    case 'deckView': S.overlay = 'deck'; sfx.click(); break;
    case 'help': S.overlay = 'help'; sfx.click(); break;
    case 'mute': setMuted(!isMuted()); toast(isMuted() ? 'Sound off.' : 'Sound on.'); break;
    case 'closeOverlay': S.overlay = null; break;
    case 'rewardCard': pickRewardCard(arg); break;
    case 'claimExtras': claimRewardExtras(); break;
    case 'toMap': backToMap(); break;
    case 'buyCard': buyShopCard(arg); break;
    case 'buyRelic': buyShopRelic(); break;
    case 'buyPotion': buyShopPotion(); break;
    case 'startRemove': S.shop.removing = true; break;
    case 'cancelRemove': S.shop.removing = false; break;
    case 'removeCard': removeCardAt(arg); break;
    case 'restHeal': restHeal(); break;
    case 'restHone': S.restMode = 'upgrade'; break;
    case 'restBack': S.restMode = 'choose'; break;
    case 'restUpgrade': restUpgrade(arg); break;
    case 'eventChoice': chooseEvent(arg); break;
    case 'drawPile': toast(`${S.combat.drawPile.length} cards left in the draw pile.`); break;
    case 'discardPile': toast(`${S.combat.discard.length} cards in the discard pile.`); break;
  }
}

canvas.addEventListener('mousemove', (ev) => {
  const { x, y } = toGameCoords(ev);
  S.hover = -1;
  if (S.phase === 'combat' && !S.overlay) {
    for (let i = cardRects.length - 1; i >= 0; i--) {
      const r = cardRects[i];
      if (r && x >= r.x && x <= r.x + r.w && y >= r.y - 30 && y <= r.y + r.h) { S.hover = i; break; }
    }
  }
});

canvas.addEventListener('click', (ev) => {
  const { x, y } = toGameCoords(ev);
  const hit = hitRegion(x, y);
  if (hit) act(hit.action, hit.arg);
  else if (S.selected >= 0) S.selected = -1;
});

window.addEventListener('keydown', (ev) => {
  const key = ev.key.toLowerCase();
  if (key === 'm') { act('mute'); return; }
  if (key === 'h') { S.overlay = S.overlay === 'help' ? null : 'help'; return; }
  if (key === 'd' && S.phase !== 'title') { S.overlay = S.overlay === 'deck' ? null : 'deck'; return; }
  if (key === 'p') { S.overlay = S.overlay === 'pause' ? null : 'pause'; return; }
  if (key === 'escape') {
    if (S.overlay) S.overlay = null;
    else if (S.selected >= 0) S.selected = -1;
    else if (S.phase === 'combat' || S.phase === 'map') S.overlay = 'pause';
    return;
  }
  if (S.overlay) return;
  if (S.phase === 'title' && (key === 'enter' || key === ' ')) { ev.preventDefault(); act('start'); return; }
  if ((S.phase === 'victory' || S.phase === 'death') && key === 'enter') { act('restart'); return; }
  if (S.phase === 'combat') {
    if (key === ' ' || key === 'e') { ev.preventDefault(); endTurn(); return; }
    const n = Number(key);
    if (Number.isInteger(n) && n >= 1 && n <= 9) tryPlayHandCard(n - 1);
  }
});

function frame(now) {
  render(ctx, now);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Test surface for the headless play-test: read the state, stage situations,
// then drive the real UI with clicks and keys.
window.__game = {
  debug() {
    const c = S.combat;
    return {
      phase: S.phase, overlay: S.overlay, seed: S.seed,
      hp: S.hp, maxHp: S.maxHp, gold: S.gold,
      deckSize: S.deck.length, deckUp: S.deck.filter((c) => c.up).length,
      relics: S.relics.slice(), potions: S.potions.slice(),
      currentNode: S.currentNode, available: availableNodes(),
      mapTypes: S.map.map((n) => n.type),
      stats: { ...S.stats },
      combat: c ? {
        turn: c.turn, energy: c.energy, block: c.block, busy: c.busy, over: c.over,
        hand: c.hand.map((i) => i.id), draw: c.drawPile.length, discard: c.discard.length,
        enemies: c.enemies.map((e) => ({ name: e.name, hp: e.hp, maxHp: e.maxHp, block: e.block, intent: e.intent && e.intent.kind })),
      } : null,
      reward: S.reward ? { gold: S.reward.gold, choices: S.reward.choices.slice(), picked: S.reward.picked, relic: S.reward.relic, potion: S.reward.potion } : null,
      shop: S.shop ? { cards: S.shop.cards.map((x) => ({ id: x.id, price: x.price, sold: x.sold })), removing: S.shop.removing } : null,
      event: S.event ? { title: S.event.title, result: S.event.result } : null,
      toast: S.toast,
    };
  },
  test: {
    newRun: (seed) => newRun(seed),
    enterNode,
    startCombat,
    setHp: (n) => { S.hp = n; },
    setGold: (n) => { S.gold = n; },
    giveCard: (id) => S.deck.push(makeCard(id)),
    hurtEnemies: (n) => S.combat.enemies.forEach((e) => { e.hp = Math.min(e.hp, n); }),
    setHand: (ids) => { S.combat.hand = ids.map((id) => makeCard(id)); },
    cardRect: (i) => cardRects[i] || null,
    nodePos: (id) => { const n = S.map.find((m) => m.id === id); return n ? { x: n.x, y: n.y, type: n.type } : null; },
    enemyPos: (i) => { const e = S.combat.enemies[i]; return e ? { x: e.x, y: 380 } : null; },
    regions: () => regions.map((r) => ({ ...r })),
    openShop, openEvent,
    setPhase: (p) => { S.phase = p; if (p === 'rest') S.restMode = 'choose'; },
    setIntent: (i, kind, amount) => { S.combat.enemies[i].intent = { kind, amount }; },
    cards: CARDS, potions: POTIONS,
  },
};
