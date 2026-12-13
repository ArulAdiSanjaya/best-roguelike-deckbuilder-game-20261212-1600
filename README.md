[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ArulAdiSanjaya/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/ArulAdiSanjaya/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

# Velvet Vault — steal the Midnight Crown

An original roguelike deckbuilder for the [make.fun best roguelike
deckbuilder game bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600)
($100, top 50 share).

You are a master thief inside the Velvet Vault. Climb a branching
floor-plan of guard posts, elite guards, hideouts, a fence and
curiosities; draft a deck card by card; read every guard's intent before
you commit your Energy; and crack the great round vault door at the top,
where the Vault Warden waits with the Midnight Crown. Death is
permanent, the Crown is forever.

## How to play

Serve `game/` with any static server (or `node serve.ts`) and open
`game/index.html` in desktop Chrome. No network requests, no libraries,
no build step — just files. WebAudio synth sounds only.

| Key / mouse | Action |
| --- | --- |
| Click room | Take that route up the floor-plan |
| Click card | Play it (attacks then ask for a target — click the guard) |
| 1–9 | Play the card in that hand slot |
| Space / E / END TURN | End turn — guard intents resolve |
| Click flask (top bar) | Drink a tonic (Healing works any time) |
| D | Deck view |
| H | Help |
| P / Esc | Pause |
| M | Mute |

## The heist

- **A deck that grows teeth.** 10 starter cards, 28 more to draft —
  Crowbars, Venomed Pins, a Blackjack that stuns, Silk Gloves, Coffee IV,
  a 3-Energy Coup de Grâce. Win a room, choose 1 of 3 (or skip and keep
  the deck thin). Card text is generated from the numbers, so upgraded
  cards always read true.
- **Intents you can plan around.** The pill above every guard is its next
  move — ⚔ damage (×hits for multi-strikes), ⛨ block, ↑ strength buffs,
  ↓ Weak/Vulnerable debuffs, ✦ stunned. The Alarm Bell buffs the whole
  room; kill it first or pay for it.
- **Statuses that stack.** Vulnerable (+50% taken), Weak (−25% dealt),
  Venom ticking every turn, Block that expires, Strength, plating from a
  Padded Coat, exhaust, powers.
- **A floor-plan, not a corridor.** 8 floors of branching rooms over a
  seeded map — same seed, same vault — ending at the Warden, who enrages
  at half health. Elites drop relics; the fence sells cards, relics,
  tonics and card removal; hideouts heal 30% or hone a card; curiosities
  are little story choices with teeth.
- **Relics and tonics.** 10 relics (Lucky Lockpick, Mirrored Monocle,
  Thorn Brooch, Pocket Watch…), 5 tonics on a 3-flask belt, gold economy
  with a Velvet Pouch discount.
- **A run that ends.** Victory and death screens with full stats —
  floors, rooms, elites, cards played, damage, gold, time, seed.

## Files

- `game/index.html` — the page; loads `game/src/main.js` as a module.
- `game/src/config.js` — cards, guards, relics, tonics, palette, card text.
- `game/src/rng.js` — seeded randomness (same seed, same vault).
- `game/src/state.js` — run rules: floor-plan, combat, intents, rewards,
  fence, hideout, curiosities.
- `game/src/render.js` — all canvas drawing: vault door, guards, cards,
  energy orb, map, every screen and overlay.
- `game/src/audio.js` — WebAudio synth sounds, no audio files.
- `game/src/shots.js` — staged `?shot=` screenshot presets.
- `game/src/main.js` — wiring, input, debug surface.
- `main.ts` — hand-in: copies `game/` + `screenshots/` to `/output` and
  writes `dossier.json` via `vendor/makefun-game.ts` (kit copy, unchanged).
- `serve.ts` — tiny static server for local play.
- `screenshots/` — four real browser renders; `1-cover.jpg` is the cover.
- `shots.json` — the screenshot presets used to stage them.

## License

MIT — see `LICENSE`.
