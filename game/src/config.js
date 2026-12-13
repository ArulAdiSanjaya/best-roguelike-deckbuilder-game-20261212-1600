// Velvet Vault — all content data: cards, guards, relics, tonics, palette.
// Everything here is original to this game: a master thief robbing the
// Velvet Vault, one branching floor-plan at a time.

export const W = 1280;
export const H = 720;

export const PAL = {
  ink: '#0a1e24',
  wall: '#12333a',
  wallDark: '#0c262d',
  teal: '#1d5a5c',
  tealBright: '#2e8b8b',
  gold: '#e8b64c',
  goldBright: '#ffd97a',
  cream: '#f6ecd7',
  parchment: '#e9dcc0',
  red: '#c84b4b',
  redBright: '#e86a5e',
  purple: '#7a5aa8',
  green: '#6fae5e',
  blue: '#5e8fc8',
  grey: '#8fa3a8',
};

// Card fields: cost, type, target (enemy|all|self), rarity, and any of the
// effect numbers the interpreter in state.js understands. Card text is
// generated from the numbers, so an upgraded card always reads true.
export const CARDS = {
  // --- starter deck ---
  shiv:      { name: 'Quick Shiv',    cost: 1, type: 'attack', target: 'enemy', rarity: 'starter', icon: '†', dmg: 6 },
  veil:      { name: 'Smoke Veil',    cost: 1, type: 'skill',  target: 'self',  rarity: 'starter', icon: '☁', block: 5 },
  sleight:   { name: 'Sleight',       cost: 1, type: 'skill',  target: 'self',  rarity: 'starter', icon: '♠', draw: 2 },
  // --- commons ---
  crowbar:   { name: 'Crowbar',       cost: 1, type: 'attack', target: 'enemy', rarity: 'common', icon: '⚒', dmg: 9 },
  garrote:   { name: 'Garrote',       cost: 1, type: 'attack', target: 'enemy', rarity: 'common', icon: '∞', dmg: 4, hits: 2 },
  pin:       { name: 'Venomed Pin',   cost: 1, type: 'attack', target: 'enemy', rarity: 'common', icon: '✦', dmg: 3, poison: 3 },
  knuckles:  { name: 'Brass Knuckles',cost: 1, type: 'attack', target: 'enemy', rarity: 'common', icon: '✊', dmg: 7, block: 3 },
  hook:      { name: 'Grappling Hook',cost: 1, type: 'attack', target: 'enemy', rarity: 'common', icon: '⚓', dmg: 5, draw: 1 },
  sand:      { name: 'Pocket Sand',   cost: 0, type: 'attack', target: 'enemy', rarity: 'common', icon: '∴', dmg: 2, weak: 1 },
  moustache: { name: 'False Moustache',cost: 1, type: 'skill', target: 'self',  rarity: 'common', icon: '〰', block: 7 },
  marked:    { name: 'Marked Target', cost: 1, type: 'skill',  target: 'enemy', rarity: 'common', icon: '◎', vuln: 2 },
  flash:     { name: 'Flash Powder',  cost: 0, type: 'skill',  target: 'all',   rarity: 'common', icon: '✺', weak: 1, exhaust: true },
  bandage:   { name: 'Field Bandage', cost: 1, type: 'skill',  target: 'self',  rarity: 'common', icon: '✚', heal: 4, exhaust: true },
  pawn:      { name: 'Pawn Ticket',   cost: 0, type: 'skill',  target: 'self',  rarity: 'common', icon: '◉', gold: 15, exhaust: true },
  tripwire:  { name: 'Tripwire',      cost: 1, type: 'skill',  target: 'all',   rarity: 'common', icon: '⌁', vuln: 1 },
  // --- uncommons ---
  frenzy:    { name: 'Lockpick Frenzy',cost: 2, type: 'attack', target: 'enemy', rarity: 'uncommon', icon: '⚷', dmg: 5, hits: 3 },
  ricochet:  { name: 'Ricochet Coin', cost: 1, type: 'attack', target: 'all',   rarity: 'uncommon', icon: '◍', dmg: 5 },
  blackjack: { name: 'Blackjack',     cost: 1, type: 'attack', target: 'enemy', rarity: 'uncommon', icon: '●', dmg: 7, stun: true },
  doublecross:{ name: 'Double-Cross', cost: 1, type: 'attack', target: 'enemy', rarity: 'uncommon', icon: '♣', dmg: 6, draw: 1 },
  mirror:    { name: 'Mirror Shard',  cost: 1, type: 'attack', target: 'enemy', rarity: 'uncommon', icon: '◆', dmgFromBlock: true },
  vial:      { name: 'Venom Vial',    cost: 1, type: 'skill',  target: 'enemy', rarity: 'uncommon', icon: '⚗', poison: 5 },
  caltrops:  { name: 'Caltrops',      cost: 1, type: 'skill',  target: 'all',   rarity: 'uncommon', icon: '✳', poison: 2 },
  espresso:  { name: 'Espresso Shot', cost: 0, type: 'skill',  target: 'self',  rarity: 'uncommon', icon: '☕', energy: 1, exhaust: true },
  insidejob: { name: 'Inside Job',    cost: 2, type: 'skill',  target: 'self',  rarity: 'uncommon', icon: '✉', draw: 3 },
  smokebomb: { name: 'Smoke Bomb',    cost: 2, type: 'skill',  target: 'self',  rarity: 'uncommon', icon: '☁', block: 12, exhaust: true },
  gloves:    { name: 'Silk Gloves',   cost: 1, type: 'power',  target: 'self',  rarity: 'uncommon', icon: '✋', str: 2 },
  coat:      { name: 'Padded Coat',   cost: 2, type: 'power',  target: 'self',  rarity: 'uncommon', icon: '▦', plating: 3 },
  // --- rares ---
  breaker:   { name: 'Vault Breaker', cost: 2, type: 'attack', target: 'enemy', rarity: 'rare', icon: '⚒', dmg: 16 },
  coup:      { name: 'Coup de Grâce', cost: 3, type: 'attack', target: 'enemy', rarity: 'rare', icon: '♛', dmg: 24 },
  coffeeiv:  { name: 'Coffee IV',     cost: 2, type: 'power',  target: 'self',  rarity: 'rare', icon: '☕', energyPerTurn: 1 },
  crownfeint:{ name: 'Crown Feint',   cost: 1, type: 'skill',  target: 'self',  rarity: 'rare', icon: '♔', block: 6, draw: 2 },
  masterkey: { name: 'Master Key',    cost: 2, type: 'attack', target: 'all',   rarity: 'rare', icon: '⚷', dmg: 9, vuln: 1 },
};

export const STARTER_DECK = ['shiv', 'shiv', 'shiv', 'shiv', 'shiv', 'veil', 'veil', 'veil', 'veil', 'sleight'];

export const RARITY_WEIGHTS = [['common', 62], ['uncommon', 30], ['rare', 8]];

// Upgraded numbers: +3 damage per hit, +3 block, +1 on statuses/draw/heal.
export function cardStats(inst) {
  const base = CARDS[inst.id];
  if (!inst.up) return base;
  const s = { ...base };
  if (s.dmg) s.dmg += 3;
  if (s.block) s.block += 3;
  if (s.poison) s.poison += 1;
  if (s.vuln) s.vuln += 1;
  if (s.weak) s.weak += 1;
  if (s.draw) s.draw += 1;
  if (s.heal) s.heal += 2;
  if (s.str) s.str += 1;
  if (s.plating) s.plating += 1;
  if (s.gold) s.gold += 10;
  return s;
}

export function cardText(inst) {
  const s = cardStats(inst);
  const parts = [];
  if (s.dmgFromBlock) parts.push('Deal damage equal to your Block.');
  if (s.dmg) parts.push(`Deal ${s.dmg}${s.hits > 1 ? ` damage ${s.hits} times` : ' damage'}${s.target === 'all' ? ' to ALL enemies' : ''}.`);
  if (s.block) parts.push(`Gain ${s.block} Block.`);
  if (s.poison) parts.push(`Apply ${s.poison} Venom${s.target === 'all' ? ' to ALL enemies' : ''}.`);
  if (s.vuln) parts.push(`Apply ${s.vuln} Vulnerable${s.target === 'all' ? ' to ALL enemies' : ''}.`);
  if (s.weak) parts.push(`Apply ${s.weak} Weak${s.target === 'all' ? ' to ALL enemies' : ''}.`);
  if (s.stun) parts.push('Stun: it skips its next move.');
  if (s.draw) parts.push(`Draw ${s.draw} card${s.draw > 1 ? 's' : ''}.`);
  if (s.energy) parts.push(`Gain ${s.energy} Energy.`);
  if (s.energyPerTurn) parts.push(`Gain ${s.energyPerTurn} extra Energy each turn.`);
  if (s.str) parts.push(`Gain ${s.str} Strength.`);
  if (s.plating) parts.push(`Gain ${s.plating} Block at the start of each turn.`);
  if (s.heal) parts.push(`Heal ${s.heal} HP.`);
  if (s.gold) parts.push(`Gain ${s.gold} gold.`);
  if (s.exhaust) parts.push('Exhaust.');
  return parts.join(' ');
}

export const CARD_PRICE = { common: 45, uncommon: 75, rare: 150 };

// Guards of the vault. moves: weighted intent patterns.
// move kinds: attack (amount), multi (amount x hits), defend, buff (strength
// to self / all), debuff (weak|vuln on the thief).
export const ENEMIES = {
  watchman: { name: 'Night Watchman', shape: 'guard',  color: '#3e6b8f', hp: [26, 32],
    moves: [[{ kind: 'attack', amount: 7 }, 3], [{ kind: 'defend', amount: 8 }, 1], [{ kind: 'attack', amount: 10 }, 1]] },
  hound:    { name: 'Brass Hound',    shape: 'hound',  color: '#b07a3e', hp: [20, 26],
    moves: [[{ kind: 'multi', amount: 4, hits: 2 }, 3], [{ kind: 'attack', amount: 9 }, 2]] },
  sentry:   { name: 'Vault Sentry',   shape: 'robot',  color: '#7d8a99', hp: [34, 40],
    moves: [[{ kind: 'attack', amount: 10 }, 2], [{ kind: 'defend', amount: 10 }, 1], [{ kind: 'buff', amount: 2 }, 1]] },
  rival:    { name: 'Rival Thief',    shape: 'thief',  color: '#8f4e7a', hp: [24, 30],
    moves: [[{ kind: 'attack', amount: 8 }, 3], [{ kind: 'debuff', status: 'weak', amount: 1 }, 1], [{ kind: 'multi', amount: 3, hits: 3 }, 1]] },
  gargoyle: { name: 'Gargoyle',       shape: 'gargoyle', color: '#6b7a6e', hp: [28, 36],
    moves: [[{ kind: 'attack', amount: 8 }, 2], [{ kind: 'debuff', status: 'vuln', amount: 1 }, 1], [{ kind: 'defend', amount: 9 }, 1]] },
  bell:     { name: 'Alarm Bell',     shape: 'bell',   color: '#c9a13e', hp: [22, 28],
    moves: [[{ kind: 'buffAll', amount: 1 }, 2], [{ kind: 'attack', amount: 6 }, 2]] },
  captain:  { name: 'Captain of the Guard', shape: 'captain', color: '#a03e3e', hp: [82, 92], elite: true,
    moves: [[{ kind: 'attack', amount: 13 }, 3], [{ kind: 'multi', amount: 5, hits: 3 }, 2], [{ kind: 'buff', amount: 2 }, 1], [{ kind: 'defend', amount: 14 }, 1]] },
  butler:   { name: 'Iron Butler',    shape: 'golem',  color: '#5e6e7a', hp: [94, 106], elite: true,
    moves: [[{ kind: 'attack', amount: 15 }, 2], [{ kind: 'defend', amount: 16 }, 2], [{ kind: 'debuff', status: 'weak', amount: 2 }, 1]] },
  auditor:  { name: 'The Auditor',    shape: 'auditor', color: '#4e5e8f', hp: [76, 86], elite: true,
    moves: [[{ kind: 'debuff', status: 'vuln', amount: 2 }, 1], [{ kind: 'attack', amount: 12 }, 3], [{ kind: 'multi', amount: 4, hits: 3 }, 2]] },
  warden:   { name: 'THE VAULT WARDEN', shape: 'warden', color: '#8f2e4e', hp: [148, 148], boss: true,
    moves: [[{ kind: 'attack', amount: 15 }, 3], [{ kind: 'multi', amount: 5, hits: 3 }, 2],
            [{ kind: 'defendBuff', amount: 14, str: 1 }, 1], [{ kind: 'debuff', status: 'weak', amount: 2 }, 1]] },
};

export const RELICS = {
  lockpick:  { name: 'Lucky Lockpick', icon: '⚷', desc: 'Your first Attack each combat deals +4 damage.' },
  pouch:     { name: 'Velvet Pouch',   icon: '◉', desc: 'Shop prices are 20% lower.' },
  heart:     { name: 'Brass Heart',    icon: '♥', desc: '+10 Max HP and heal 10.' },
  flask:     { name: 'Coffee Flask',   icon: '☕', desc: '+1 Energy on the first turn of each combat.' },
  monocle:   { name: 'Mirrored Monocle', icon: '◎', desc: 'Enemies start combat with 1 Vulnerable.' },
  brooch:    { name: 'Thorn Brooch',   icon: '✳', desc: 'Attackers take 2 damage back.' },
  lining:    { name: 'Silk Lining',    icon: '▦', desc: 'Start each combat with 6 Block.' },
  goldkey:   { name: 'Golden Key',     icon: '⚿', desc: 'Elites drop +50 extra gold.' },
  watch:     { name: 'Pocket Watch',   icon: '◷', desc: 'Draw 1 extra card on the first turn.' },
  cufflink:  { name: 'Ruby Cufflink',  icon: '◆', desc: 'Heal 2 HP after each combat.' },
};

export const POTIONS = {
  tonic:  { name: 'Healing Tonic', icon: '✚', desc: 'Heal 15 HP.', price: 50 },
  fire:   { name: 'Fire Flask',    icon: '✺', desc: 'Deal 12 damage to ALL enemies.', price: 55 },
  draught:{ name: 'Block Draught', icon: '⛨', desc: 'Gain 12 Block.', price: 45 },
  elixir: { name: 'Energy Elixir', icon: '⚡', desc: 'Gain 2 Energy.', price: 55 },
  venom:  { name: 'Venom Flask',   icon: '⚗', desc: 'Apply 6 Venom to ALL enemies.', price: 55 },
};

export const NODE_TYPES = {
  combat: { label: 'Guard Post', icon: '⚔', color: '#c84b4b' },
  elite:  { label: 'Elite Guard', icon: '♞', color: '#e86a5e' },
  rest:   { label: 'Hideout', icon: '☾', color: '#6fae5e' },
  shop:   { label: 'Fence', icon: '◉', color: '#e8b64c' },
  event:  { label: 'Curiosity', icon: '?', color: '#7a5aa8' },
  boss:   { label: 'THE WARDEN', icon: '♛', color: '#e83e6e' },
};
