// Staged screenshot presets (?shot=cover|map|reward|boss&seed=7). Each one
// drives the real state into a representative moment — a mid-fight hand with
// intents up, a half-climbed floor-plan, a card draft, the Warden — so the
// screenshots are honest renders of the shipped game.

import { S, newRun, startCombat, makeCard, enterNode, availableNodes } from './state.js';

function setHand(ids) {
  S.combat.hand = ids.map((id) => makeCard(id));
}

export function applyShot(name, seed) {
  S.shotMode = true;
  newRun(seed);
  if (name === 'cover') {
    // Mid-heist fight: three guards with mixed intents, a distinct hand,
    // energy partly spent, block up, deck/discard/relics/tonics all live.
    S.relics = ['lockpick', 'monocle', 'brooch'];
    S.potions = ['tonic', 'fire', 'elixir'];
    S.gold = 187;
    S.hp = 54;
    S.deck.push(makeCard('crowbar'), makeCard('vial'), makeCard('gloves'), makeCard('ricochet'));
    startCombat('combat', 3);
    const c = S.combat;
    // force the exact line-up the cover wants to read at a glance
    c.enemies = [];
    startCombat('combat', 3);
    const kinds = ['watchman', 'hound', 'sentry'];
    // rebuild enemies deterministically via a fresh combat of 3
    let guard = 0;
    while (S.combat.enemies.length !== 3 && guard++ < 40) startCombat('combat', 3);
    S.combat.enemies.forEach((e, i) => {
      e.kind = kinds[i];
      const names = { watchman: 'Night Watchman', hound: 'Brass Hound', sentry: 'Vault Sentry' };
      const shapes = { watchman: 'guard', hound: 'hound', sentry: 'robot' };
      const colors = { watchman: '#3e6b8f', hound: '#b07a3e', sentry: '#7d8a99' };
      e.name = names[kinds[i]]; e.shape = shapes[kinds[i]]; e.color = colors[kinds[i]];
      e.elite = false; e.boss = false;
    });
    const [a, b, d] = S.combat.enemies;
    a.hp = 19; a.maxHp = 30; a.intent = { kind: 'attack', amount: 10 }; a.vuln = 2;
    b.hp = 23; b.maxHp = 23; b.intent = { kind: 'multi', amount: 4, hits: 2 }; b.poison = 3;
    d.hp = 31; d.maxHp = 38; d.block = 8; d.intent = { kind: 'buff', amount: 2 };
    S.combat.turn = 3;
    S.combat.energy = 2;
    S.combat.block = 8;
    S.combat.discard = [makeCard('veil'), makeCard('shiv'), makeCard('sand')];
    S.combat.log = ['Played Marked Target on Night Watchman.', 'Brass Hound strikes 2 times.', 'Turn 3.'];
    setHand(['crowbar', 'veil', 'pin', 'gloves', 'ricochet']);
    S.hover = -1;
  } else if (name === 'map') {
    // Half-climbed: a visited route winding up the floor-plan.
    S.hp = 47; S.gold = 164;
    S.relics = ['lockpick', 'flask'];
    S.deck.push(makeCard('crowbar'), makeCard('marked'), makeCard('frenzy'));
    let node = S.map.filter((n) => n.row === 0)[1];
    for (let step = 0; step < 4 && node; step++) {
      node.visited = true;
      S.currentNode = node.id;
      const nextId = node.next[Math.min(step % 2, node.next.length - 1)];
      node = S.map.find((n) => n.id === nextId);
    }
    S.stats.floors = 5;
    S.phase = 'map';
  } else if (name === 'reward') {
    S.hp = 41; S.gold = 233;
    S.relics = ['lockpick', 'pouch'];
    S.reward = {
      gold: 68,
      choices: ['breaker', 'coffeeiv', 'blackjack'],
      potion: null,
      relic: 'monocle',
      picked: false,
    };
    S.phase = 'reward';
  } else if (name === 'boss') {
    S.relics = ['lockpick', 'monocle', 'lining', 'cufflink'];
    S.potions = ['tonic', 'venom', null];
    S.gold = 96;
    S.hp = 63;
    S.deck.push(makeCard('breaker'), makeCard('coup'), makeCard('smokebomb'), makeCard('gloves'), makeCard('frenzy'));
    startCombat('boss', 8);
    const w = S.combat.enemies[0];
    w.hp = 112;
    w.str = 1;
    w.intent = { kind: 'multi', amount: 5, hits: 3 };
    S.combat.turn = 4;
    S.combat.energy = 3;
    S.combat.block = 6;
    S.combat.str = 2;
    S.combat.log = ['The Warden locks down and winds up.', 'Played Silk Gloves.', 'Turn 4.'];
    setHand(['breaker', 'smokebomb', 'frenzy', 'veil', 'espresso']);
    S.hover = -1;
  } else if (name === 'title') {
    S.phase = 'title';
  }
  S.toast = '';
  S.floaters = [];
  S.particles = [];
}
