// Velvet Vault — run state and rules. One mutable state object S; every
// screen reads it, every action goes through the functions here. The map is
// a branching floor-plan of the vault: guard posts, elites, hideouts, a
// fence, curiosities, and the Warden waiting at the top with the Crown.

import { CARDS, ENEMIES, RELICS, POTIONS, STARTER_DECK, RARITY_WEIGHTS, CARD_PRICE, cardStats } from './config.js';
import { makeRng } from './rng.js';
import { sfx } from './audio.js';

export const S = {
  phase: 'title',        // title|map|combat|reward|shop|rest|event|victory|death
  overlay: null,         // null|deck|help|pause
  seed: 7,
  rng: makeRng(7),
  hp: 72, maxHp: 72, gold: 99,
  deck: [],              // card instances {uid,id,up}
  relics: [],
  potions: [null, null, null],
  map: [],               // nodes {id,row,col,type,x,y,next:[ids],visited}
  currentNode: null,
  combat: null,
  reward: null,
  shop: null,
  restMode: 'choose',
  event: null,
  selected: -1,          // hand index awaiting a target
  hover: -1,
  toast: '',
  toastUntil: 0,
  floaters: [],          // {x,y,text,color,born}
  particles: [],
  shake: 0,
  stats: null,
  startedAt: 0,
  shotMode: false,
};

let uidCounter = 1;
export const makeCard = (id, up = false) => ({ uid: uidCounter++, id, up });

export function toast(msg, ms = 2600) {
  S.toast = msg;
  S.toastUntil = performance.now() + ms;
}

export function floater(x, y, text, color = '#ffd97a') {
  S.floaters.push({ x, y, text, color, born: performance.now() });
}

export function burst(x, y, color, n = 14) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const sp = 40 + Math.random() * 160;
    S.particles.push({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, born: performance.now(), color, r: 2 + Math.random() * 3 });
  }
}

const hasRelic = (id) => S.relics.includes(id);

// ---------------------------------------------------------------- map ----
const ROWS = 8;          // 8 floors of rooms, then the boss row
const COLS = 5;

export function buildMap(rng) {
  const nodes = [];
  let id = 0;
  for (let row = 0; row < ROWS; row++) {
    // 2-4 rooms per floor, spread over the columns
    const count = row === 0 ? 3 : rng.int(2, 4);
    const cols = rng.shuffle([0, 1, 2, 3, 4]).slice(0, count).sort((a, b) => a - b);
    for (const col of cols) {
      nodes.push({ id: id++, row, col, type: 'combat', next: [], visited: false,
                   x: 340 + col * 150 + rng.int(-16, 16), y: 0 });
    }
  }
  // wire each room to 1-2 rooms on the floor above (nearest columns first)
  for (let row = 0; row < ROWS - 1; row++) {
    const here = nodes.filter((n) => n.row === row);
    const above = nodes.filter((n) => n.row === row + 1);
    for (const n of here) {
      const sorted = above.slice().sort((a, b) => Math.abs(a.col - n.col) - Math.abs(b.col - n.col));
      n.next.push(sorted[0].id);
      if (sorted[1] && rng.chance(0.55)) n.next.push(sorted[1].id);
    }
    // every room above must be reachable from somewhere
    for (const a of above) {
      if (!here.some((n) => n.next.includes(a.id))) {
        const nearest = here.slice().sort((x, y) => Math.abs(x.col - a.col) - Math.abs(y.col - a.col))[0];
        nearest.next.push(a.id);
      }
    }
  }
  // room types: first floor always guards; guarantee a fence, two hideouts,
  // at least one elite and one curiosity; the last floor leans elite/rest.
  const byRow = (r) => nodes.filter((n) => n.row === r);
  for (let row = 1; row < ROWS; row++) {
    for (const n of byRow(row)) {
      n.type = rng.weighted([['combat', 46], ['event', 16], ['elite', 13], ['rest', 12], ['shop', 13]]);
    }
  }
  const force = (row, type) => {
    const cands = byRow(row).filter((n) => n.type === 'combat');
    if (cands.length) rng.pick(cands).type = type;
  };
  force(2, 'shop'); force(3, 'elite'); force(4, 'rest'); force(5, 'event'); force(6, 'rest');
  if (!nodes.some((n) => n.type === 'elite')) force(5, 'elite');
  for (const n of byRow(ROWS - 1)) if (n.type === 'shop') n.type = 'rest';
  // boss
  const boss = { id: id++, row: ROWS, col: 2, type: 'boss', next: [], visited: false, x: 640, y: 0 };
  for (const n of byRow(ROWS - 1)) n.next = [boss.id];
  nodes.push(boss);
  for (const n of nodes) n.y = 640 - n.row * 58;
  return nodes;
}

export function availableNodes() {
  if (S.currentNode === null) return S.map.filter((n) => n.row === 0).map((n) => n.id);
  const cur = S.map.find((n) => n.id === S.currentNode);
  return cur ? cur.next : [];
}

// ---------------------------------------------------------------- run ----
export function newRun(seed) {
  S.seed = seed;
  S.rng = makeRng(seed);
  S.hp = 72; S.maxHp = 72; S.gold = 99;
  S.deck = STARTER_DECK.map((id) => makeCard(id));
  S.relics = ['lockpick'];
  S.potions = ['tonic', 'fire', null];
  S.map = buildMap(S.rng);
  S.currentNode = null;
  S.combat = null; S.reward = null; S.shop = null; S.event = null;
  S.selected = -1; S.hover = -1; S.overlay = null;
  S.floaters = []; S.particles = []; S.toast = '';
  S.stats = { floors: 0, combats: 0, elites: 0, cardsPlayed: 0, damageDealt: 0, goldEarned: 0, turns: 0 };
  S.startedAt = performance.now();
  S.phase = 'map';
}

export function randomCardId(rng, rarityBoost = 0) {
  const weights = RARITY_WEIGHTS.map(([r, w]) => [r, r === 'rare' ? w + rarityBoost : w]);
  const rarity = rng.weighted(weights);
  const pool = Object.keys(CARDS).filter((id) => CARDS[id].rarity === rarity);
  return rng.pick(pool);
}

function randomRelic(rng) {
  const pool = Object.keys(RELICS).filter((id) => !S.relics.includes(id));
  return pool.length ? rng.pick(pool) : null;
}

export function gainRelic(id) {
  if (!id || S.relics.includes(id)) return;
  S.relics.push(id);
  if (id === 'heart') { S.maxHp += 10; S.hp = Math.min(S.maxHp, S.hp + 10); }
  toast(`Relic: ${RELICS[id].name} — ${RELICS[id].desc}`, 3600);
  sfx.power();
}

export function gainPotion(id) {
  const slot = S.potions.indexOf(null);
  if (slot === -1) { toast('Tonic belt is full — the flask is left behind.'); return false; }
  S.potions[slot] = id;
  return true;
}

export function heal(n) {
  const before = S.hp;
  S.hp = Math.min(S.maxHp, S.hp + n);
  return S.hp - before;
}

export function gainGold(n) {
  S.gold += n;
  if (n > 0) S.stats.goldEarned += n;
}

// ------------------------------------------------------------- combat ----
function spawnEnemy(kind, row) {
  const def = ENEMIES[kind];
  const scale = def.boss ? 0 : Math.floor(row * 1.6);
  const hp = S.rng.int(def.hp[0], def.hp[1]) + scale;
  const e = {
    kind, name: def.name, shape: def.shape, color: def.color,
    hp, maxHp: hp, block: 0, str: 0, vuln: 0, weak: 0, poison: 0,
    intent: null, stunned: false, elite: !!def.elite, boss: !!def.boss,
    enraged: false, x: 0, y: 0, flashUntil: 0,
  };
  chooseIntent(e);
  return e;
}

function chooseIntent(e) {
  if (e.stunned) { e.intent = { kind: 'stunned', label: 'STUNNED' }; return; }
  const move = S.rng.weighted(ENEMIES[e.kind].moves);
  e.intent = { ...move };
}

export function intentText(e) {
  const it = e.intent;
  if (!it) return '';
  const atk = (base) => {
    let v = base + e.str;
    if (e.weak > 0) v = Math.floor(v * 0.75);
    return v;
  };
  switch (it.kind) {
    case 'attack': return `⚔ ${atk(it.amount)}`;
    case 'multi': return `⚔ ${atk(it.amount)}×${it.hits}`;
    case 'defend': return `⛨ ${it.amount}`;
    case 'buff': return `↑ STR +${it.amount}`;
    case 'buffAll': return `↑ ALL STR +${it.amount}`;
    case 'defendBuff': return `⛨ ${it.amount} ↑+${it.str}`;
    case 'debuff': return it.status === 'weak' ? `↓ WEAK ${it.amount}` : `↓ VULN ${it.amount}`;
    case 'stunned': return '✦ STUNNED';
    default: return '';
  }
}

const ENEMY_POOL = ['watchman', 'hound', 'sentry', 'rival', 'gargoyle', 'bell'];

export function startCombat(nodeType, row) {
  let kinds;
  if (nodeType === 'boss') kinds = ['warden'];
  else if (nodeType === 'elite') kinds = [S.rng.pick(['captain', 'butler', 'auditor'])];
  else {
    const count = row === 0 ? S.rng.int(1, 2) : S.rng.int(2, 3);
    kinds = Array.from({ length: count }, () => S.rng.pick(ENEMY_POOL));
  }
  const enemies = kinds.map((k) => spawnEnemy(k, row));
  // layout slots (render reads x/y as the figure's feet)
  const slots = enemies.length === 1 ? [880] : enemies.length === 2 ? [790, 980] : [720, 890, 1060];
  enemies.forEach((e, i) => { e.x = slots[i]; e.y = 452; });
  if (hasRelic('monocle')) enemies.forEach((e) => { e.vuln += 1; });
  S.combat = {
    nodeType, row, enemies,
    drawPile: S.rng.shuffle(S.deck.slice()),
    hand: [], discard: [], exhausted: [],
    energy: 3, maxEnergy: 3, block: hasRelic('lining') ? 6 : 0,
    str: 0, weak: 0, vuln: 0, plating: 0, energyPerTurn: 0,
    turn: 1, firstAttackUsed: false, busy: false, over: false,
    log: [],
  };
  if (hasRelic('flask')) S.combat.energy += 1;
  drawCards(5 + (hasRelic('watch') ? 1 : 0));
  S.selected = -1;
  S.phase = 'combat';
  sfx.door();
}

function log(msg) {
  const c = S.combat;
  if (!c) return;
  c.log.push(msg);
  if (c.log.length > 4) c.log.shift();
}

export function drawCards(n) {
  const c = S.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (c.drawPile.length === 0) {
      if (c.discard.length === 0) return;
      c.drawPile = S.rng.shuffle(c.discard);
      c.discard = [];
      log('Discard shuffled back into the deck.');
    }
    c.hand.push(c.drawPile.pop());
  }
}

// Damage one enemy; returns HP actually lost.
function damageEnemy(e, raw, isAttack = true) {
  let dmg = raw;
  if (e.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(e.block, dmg);
  e.block -= blocked;
  const lost = dmg - blocked;
  e.hp -= lost;
  e.flashUntil = performance.now() + 180;
  S.stats.damageDealt += lost;
  floater(e.x, e.y - 190, blocked > 0 && lost === 0 ? `⛨ ${blocked}` : `-${lost}`, lost > 0 ? '#ff9d8a' : '#bcd6e8');
  burst(e.x, e.y - 110, '#e86a5e', 8);
  if (e.boss && !e.enraged && e.hp > 0 && e.hp <= e.maxHp / 2) {
    e.enraged = true;
    e.str += 3;
    toast('The Warden tears off his coat — +3 Strength!');
    log('The Warden enrages: +3 Strength.');
  }
  return lost;
}

function damagePlayer(raw) {
  const c = S.combat;
  let dmg = raw;
  if (c.vuln > 0) dmg = Math.floor(dmg * 1.5);
  const blocked = Math.min(c.block, dmg);
  c.block -= blocked;
  const lost = dmg - blocked;
  S.hp -= lost;
  if (lost > 0) {
    S.shake = performance.now();
    floater(300, 250, `-${lost}`, '#ff9d8a');
    sfx.hurt();
  } else if (blocked > 0) {
    floater(300, 250, `⛨ ${blocked}`, '#bcd6e8');
    sfx.block();
  }
  return lost;
}

export function cardPlayable(inst) {
  return S.combat && !S.combat.busy && !S.combat.over && cardStats(inst).cost <= S.combat.energy;
}

export function playCard(handIndex, targetIndex = -1) {
  const c = S.combat;
  if (!c || c.busy || c.over) return false;
  const inst = c.hand[handIndex];
  if (!inst) return false;
  const s = cardStats(inst);
  if (s.cost > c.energy) { toast('Not enough Energy.'); return false; }
  const living = c.enemies.filter((e) => e.hp > 0);
  let target = null;
  if (s.target === 'enemy') {
    target = targetIndex >= 0 ? c.enemies[targetIndex] : living[0];
    if (!target || target.hp <= 0) return false;
  }
  c.energy -= s.cost;
  c.hand.splice(handIndex, 1);
  S.selected = -1;
  S.stats.cardsPlayed++;
  sfx.card();

  const targets = s.target === 'all' ? living : target ? [target] : [];
  if (s.type === 'attack') {
    let bonus = c.str;
    if (!c.firstAttackUsed && hasRelic('lockpick')) bonus += 4;
    c.firstAttackUsed = true;
    for (const e of targets) {
      const hits = s.hits || 1;
      for (let h = 0; h < hits && e.hp > 0; h++) {
        let base = s.dmgFromBlock ? c.block : s.dmg;
        base += bonus;
        if (c.weak > 0) base = Math.floor(base * 0.75);
        damageEnemy(e, Math.max(0, base));
      }
      if (s.stun && e.hp > 0) { e.stunned = true; chooseIntent(e); floater(e.x, e.y - 230, 'STUNNED', '#ffd97a'); }
    }
    sfx.hit();
  }
  for (const e of targets) {
    if (e.hp <= 0) continue;
    if (s.poison) { e.poison += s.poison; floater(e.x, e.y - 215, `Venom ${e.poison}`, '#9dd97a'); }
    if (s.vuln) { e.vuln += s.vuln; floater(e.x, e.y - 215, `Vuln ${e.vuln}`, '#e8a0c8'); }
    if (s.weak) { e.weak += s.weak; floater(e.x, e.y - 215, `Weak ${e.weak}`, '#a0c8e8'); }
  }
  if (s.block) { c.block += s.block; floater(300, 250, `⛨ +${s.block}`, '#bcd6e8'); sfx.block(); }
  if (s.str) { c.str += s.str; floater(300, 220, `STR +${s.str}`, '#ffd97a'); sfx.power(); }
  if (s.plating) { c.plating += s.plating; sfx.power(); }
  if (s.energyPerTurn) { c.energyPerTurn += s.energyPerTurn; sfx.power(); }
  if (s.energy) c.energy += s.energy;
  if (s.heal) { const got = heal(s.heal); floater(300, 220, `+${got} HP`, '#9dd97a'); }
  if (s.gold) { gainGold(s.gold); floater(300, 220, `+${s.gold} gold`, '#ffd97a'); sfx.coin(); }
  if (s.draw) drawCards(s.draw);
  log(`Played ${s.name}${target ? ` on ${target.name}` : ''}.`);

  if (s.exhaust || s.type === 'power') c.exhausted.push(inst);
  else c.discard.push(inst);

  checkCombatEnd();
  return true;
}

export function usePotion(slot) {
  const c = S.combat;
  const id = S.potions[slot];
  if (!id) return;
  if (S.phase !== 'combat' || !c || c.busy || c.over) {
    if (id === 'tonic' && S.phase !== 'title') {
      S.potions[slot] = null;
      const got = heal(15);
      toast(`Healing Tonic: +${got} HP.`);
      sfx.potion();
    } else toast('Tonics are for the fight — except Healing, any time.');
    return;
  }
  S.potions[slot] = null;
  sfx.potion();
  const living = c.enemies.filter((e) => e.hp > 0);
  if (id === 'tonic') floater(300, 220, `+${heal(15)} HP`, '#9dd97a');
  if (id === 'fire') living.forEach((e) => damageEnemy(e, 12, false));
  if (id === 'draught') { c.block += 12; floater(300, 250, '⛨ +12', '#bcd6e8'); }
  if (id === 'elixir') c.energy += 2;
  if (id === 'venom') living.forEach((e) => { e.poison += 6; floater(e.x, e.y - 215, `Venom ${e.poison}`, '#9dd97a'); });
  log(`Drank ${POTIONS[id].name}.`);
  checkCombatEnd();
}

function checkCombatEnd() {
  const c = S.combat;
  if (!c || c.over) return;
  if (S.hp <= 0) {
    c.over = true;
    setTimeout(() => { S.phase = 'death'; sfx.lose(); }, S.shotMode ? 0 : 900);
    return;
  }
  if (c.enemies.every((e) => e.hp <= 0)) {
    c.over = true;
    setTimeout(() => winCombat(), S.shotMode ? 0 : 850);
  }
}

function winCombat() {
  const c = S.combat;
  S.stats.combats++;
  if (c.nodeType === 'elite') S.stats.elites++;
  if (hasRelic('cufflink')) heal(2);
  if (c.nodeType === 'boss') {
    S.phase = 'victory';
    sfx.win();
    return;
  }
  const gold = c.nodeType === 'elite'
    ? S.rng.int(55, 80) + (hasRelic('goldkey') ? 50 : 0)
    : S.rng.int(18, 34) + c.row * 2;
  gainGold(gold);
  const choices = [];
  while (choices.length < 3) {
    const id = randomCardId(S.rng, c.nodeType === 'elite' ? 12 : 0);
    if (!choices.includes(id)) choices.push(id);
  }
  S.reward = {
    gold,
    choices,
    potion: S.rng.chance(0.4) ? S.rng.pick(Object.keys(POTIONS)) : null,
    relic: c.nodeType === 'elite' ? randomRelic(S.rng) : null,
    picked: false,
  };
  S.phase = 'reward';
  sfx.coin();
}

export function pickRewardCard(index) {
  const r = S.reward;
  if (!r || r.picked) return;
  if (index >= 0) {
    S.deck.push(makeCard(r.choices[index]));
    toast(`${CARDS[r.choices[index]].name} added to your deck.`);
  }
  r.picked = true;
}

export function claimRewardExtras() {
  const r = S.reward;
  if (!r) return;
  if (r.potion) { if (gainPotion(r.potion)) toast(`${POTIONS[r.potion].name} on your belt.`); r.potion = null; }
  if (r.relic) { gainRelic(r.relic); r.relic = null; }
}

export function endTurn() {
  const c = S.combat;
  if (!c || c.busy || c.over || S.phase !== 'combat') return;
  c.busy = true;
  S.selected = -1;
  c.discard.push(...c.hand);
  c.hand = [];
  // player statuses tick down at the end of the thief's turn
  if (c.weak > 0) c.weak--;
  if (c.vuln > 0) c.vuln--;
  log('— guards move —');
  const queue = c.enemies.filter((e) => e.hp > 0);
  let i = 0;
  const step = () => {
    if (S.hp <= 0 || i >= queue.length) {
      if (S.hp > 0) startPlayerTurn();
      else checkCombatEnd();
      return;
    }
    enemyAct(queue[i++]);
    if (S.hp <= 0) { checkCombatEnd(); return; }
    setTimeout(step, S.shotMode ? 0 : 420);
  };
  setTimeout(step, S.shotMode ? 0 : 350);
}

function enemyAct(e) {
  const c = S.combat;
  // Venom ticks before it moves; its Block from last turn expires now.
  if (e.poison > 0) {
    e.hp -= e.poison;
    floater(e.x, e.y - 190, `Venom -${e.poison}`, '#9dd97a');
    e.poison = Math.max(0, e.poison - 1);
    if (e.hp <= 0) { log(`${e.name} succumbs to venom.`); checkCombatEnd(); return; }
  }
  e.block = 0;
  const it = e.intent;
  const atkVal = (base) => {
    let v = base + e.str;
    if (e.weak > 0) v = Math.floor(v * 0.75);
    return Math.max(0, v);
  };
  switch (it.kind) {
    case 'attack': {
      const lost = damagePlayer(atkVal(it.amount));
      log(`${e.name} hits for ${atkVal(it.amount)}${lost === 0 ? ' (blocked)' : ''}.`);
      if (hasRelic('brooch')) damageEnemy(e, 2, false);
      break;
    }
    case 'multi': {
      for (let h = 0; h < it.hits && S.hp > 0; h++) damagePlayer(atkVal(it.amount));
      log(`${e.name} strikes ${it.hits} times.`);
      if (hasRelic('brooch')) damageEnemy(e, 2, false);
      break;
    }
    case 'defend': e.block += it.amount; floater(e.x, e.y - 190, `⛨ +${it.amount}`, '#bcd6e8'); log(`${e.name} braces.`); break;
    case 'buff': e.str += it.amount; floater(e.x, e.y - 190, `STR +${it.amount}`, '#ffd97a'); log(`${e.name} winds up.`); break;
    case 'buffAll':
      c.enemies.filter((x) => x.hp > 0).forEach((x) => { x.str += it.amount; });
      floater(e.x, e.y - 190, 'ALL STR +1', '#ffd97a');
      log('The Alarm Bell rings — every guard hits harder.');
      break;
    case 'defendBuff':
      e.block += it.amount; e.str += it.str;
      floater(e.x, e.y - 190, `⛨ +${it.amount} STR +${it.str}`, '#ffd97a');
      log(`${e.name} locks down and winds up.`);
      break;
    case 'debuff': {
      if (it.status === 'weak') { c.weak += it.amount; floater(300, 220, `Weak ${c.weak}`, '#a0c8e8'); }
      else { c.vuln += it.amount; floater(300, 220, `Vuln ${c.vuln}`, '#e8a0c8'); }
      log(`${e.name} ${it.status === 'weak' ? 'weakens' : 'exposes'} you.`);
      break;
    }
    case 'stunned': log(`${e.name} is stunned and skips its move.`); e.stunned = false; break;
  }
  if (e.weak > 0) e.weak--;
  if (e.vuln > 0) e.vuln--;
  if (e.hp > 0) chooseIntent(e);
  checkCombatEnd();
}

function startPlayerTurn() {
  const c = S.combat;
  c.turn++;
  S.stats.turns++;
  c.block = c.plating;
  c.energy = c.maxEnergy + c.energyPerTurn;
  c.busy = false;
  drawCards(5);
  log(`Turn ${c.turn}.`);
  sfx.click();
}

// -------------------------------------------------------------- nodes ----
export function enterNode(nodeId) {
  if (!availableNodes().includes(nodeId)) return;
  const node = S.map.find((n) => n.id === nodeId);
  node.visited = true;
  S.currentNode = nodeId;
  S.stats.floors = Math.max(S.stats.floors, node.row + 1);
  sfx.door();
  if (node.type === 'combat' || node.type === 'elite' || node.type === 'boss') {
    startCombat(node.type, node.row);
  } else if (node.type === 'shop') {
    openShop();
  } else if (node.type === 'rest') {
    S.restMode = 'choose';
    S.phase = 'rest';
  } else if (node.type === 'event') {
    openEvent();
  }
}

export function backToMap() {
  S.combat = null; S.reward = null; S.shop = null; S.event = null;
  S.selected = -1;
  S.phase = 'map';
}

// --------------------------------------------------------------- shop ----
function price(base) {
  return hasRelic('pouch') ? Math.round(base * 0.8) : base;
}

export function openShop() {
  const cards = [];
  while (cards.length < 4) {
    const id = randomCardId(S.rng, 6);
    if (!cards.some((c) => c.id === id)) {
      cards.push({ id, price: price(CARD_PRICE[CARDS[id].rarity] + S.rng.int(-8, 12)), sold: false });
    }
  }
  const relicId = randomRelic(S.rng);
  const potionId = S.rng.pick(Object.keys(POTIONS));
  S.shop = {
    cards,
    relic: relicId ? { id: relicId, price: price(160), sold: false } : null,
    potion: { id: potionId, price: price(POTIONS[potionId].price), sold: false },
    removePrice: price(75),
    removing: false,
  };
  S.phase = 'shop';
}

export function buyShopCard(i) {
  const item = S.shop.cards[i];
  if (!item || item.sold) return;
  if (S.gold < item.price) { toast('Not enough gold.'); return; }
  S.gold -= item.price;
  item.sold = true;
  S.deck.push(makeCard(item.id));
  toast(`${CARDS[item.id].name} added to your deck.`);
  sfx.coin();
}

export function buyShopRelic() {
  const item = S.shop.relic;
  if (!item || item.sold) return;
  if (S.gold < item.price) { toast('Not enough gold.'); return; }
  S.gold -= item.price;
  item.sold = true;
  gainRelic(item.id);
  sfx.coin();
}

export function buyShopPotion() {
  const item = S.shop.potion;
  if (!item || item.sold) return;
  if (S.gold < item.price) { toast('Not enough gold.'); return; }
  if (!gainPotion(item.id)) return;
  S.gold -= item.price;
  item.sold = true;
  toast(`${POTIONS[item.id].name} on your belt.`);
  sfx.coin();
}

export function removeCardAt(deckIndex) {
  if (S.gold < S.shop.removePrice) { toast('Not enough gold.'); return; }
  const [gone] = S.deck.splice(deckIndex, 1);
  S.gold -= S.shop.removePrice;
  S.shop.removing = false;
  toast(`${CARDS[gone.id].name} burned in the fence's stove.`);
  sfx.coin();
}

// --------------------------------------------------------------- rest ----
export function restHeal() {
  const got = heal(Math.floor(S.maxHp * 0.3));
  toast(`You sleep behind the wine racks. +${got} HP.`);
  sfx.potion();
  backToMap();
}

export function restUpgrade(deckIndex) {
  const inst = S.deck[deckIndex];
  if (!inst || inst.up) return;
  inst.up = true;
  toast(`${CARDS[inst.id].name} honed to ${CARDS[inst.id].name}+.`);
  sfx.power();
  backToMap();
}

// -------------------------------------------------------------- event ----
const EVENTS = [
  {
    title: 'A Sleeping Clerk',
    body: 'A clerk snores over the ledger, purse fat, keys on a hook. The vault holds its breath.',
    choices: [
      { label: 'Lift the purse', hint: '+45 gold', apply() { gainGold(45); return 'Forty-five gold, and he never stirs.'; } },
      { label: 'Swap his keys for fakes', hint: 'gain a random relic', apply() { const r = randomRelic(S.rng); if (r) gainRelic(r); return r ? 'One of those keys is very interesting indeed.' : 'Nothing but drawer keys.'; } },
      { label: 'Slip past quietly', hint: 'heal 12 HP', apply() { heal(12); return 'A quiet minute, a deep breath. +12 HP.'; } },
    ],
  },
  {
    title: 'The Gilded Fountain',
    body: 'In a marble atrium, a fountain runs gold-leafed and cold. A plaque reads: WISHES, CASH ONLY.',
    choices: [
      { label: 'Drink deep', hint: 'heal 20 HP', apply() { heal(20); return 'It tastes of mint and money. +20 HP.'; } },
      { label: 'Toss in 30 gold', hint: '-30 gold, gain a relic', apply() {
          if (S.gold < 30) return 'Your pockets are too light for wishes.';
          S.gold -= 30; const r = randomRelic(S.rng); if (r) gainRelic(r);
          return 'Something heavy and valuable surfaces.'; } },
      { label: 'Fill a flask', hint: 'gain a random tonic', apply() {
          const p = S.rng.pick(Object.keys(POTIONS));
          return gainPotion(p) ? `${POTIONS[p].name}, bottled fresh.` : 'Your belt is full; you drink it on the spot.'; } },
    ],
  },
  {
    title: 'A Rival’s Cache',
    body: 'Behind a loose panel: another thief’s stash, tripwire glinting. Finders keepers, if your fingers are quick.',
    choices: [
      { label: 'Grab the gold', hint: '+60 gold, take 6 damage', apply() { gainGold(60); S.hp = Math.max(1, S.hp - 6); return 'The wire bites, but sixty gold is sixty gold.'; } },
      { label: 'Take the tools', hint: 'gain a random card', apply() {
          const id = randomCardId(S.rng, 10); S.deck.push(makeCard(id));
          return `${CARDS[id].name} joins your deck.`; } },
      { label: 'Leave it be', hint: 'upgrade a random card', apply() {
          const plain = S.deck.filter((c) => !c.up);
          if (!plain.length) return 'Your kit is already perfect.';
          const c = S.rng.pick(plain); c.up = true;
          return `You hone your ${CARDS[c.id].name} while you wait.`; } },
    ],
  },
  {
    title: 'The Portrait Gallery',
    body: 'Forty generations of vault-owners glare down. One portrait is newer than the rest, and its eyes follow you.',
    choices: [
      { label: 'Cut it from the frame', hint: '+35 gold', apply() { gainGold(35); return 'A fence will pay well for grandfather.'; } },
      { label: 'Check behind it', hint: 'gain a relic or 25 gold', apply() {
          const r = randomRelic(S.rng);
          if (r) { gainRelic(r); return 'A strongbox, exactly where you hoped.'; }
          gainGold(25); return 'Just dust and 25 gold.'; } },
      { label: 'Bow and move on', hint: 'heal 8 HP', apply() { heal(8); return 'Manners. The eyes approve. +8 HP.'; } },
    ],
  },
];

export function openEvent() {
  const def = S.rng.pick(EVENTS);
  S.event = { ...def, result: null };
  S.phase = 'event';
}

export function chooseEvent(i) {
  if (!S.event || S.event.result) return;
  S.event.result = S.event.choices[i].apply();
  sfx.coin();
  if (S.hp <= 0) { S.hp = 0; S.phase = 'death'; }
}

export function runMinutes() {
  return Math.max(0, Math.floor((performance.now() - S.startedAt) / 1000));
}
