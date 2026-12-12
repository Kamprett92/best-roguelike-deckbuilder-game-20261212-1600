# 🌶 REMPAH — Spice Route Deckbuilder

[![make.fun · best-roguelike-deckbuilder-game-20261212-1600](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Kamprett92/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/Kamprett92/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600?utm_source=github&utm_medium=readme&utm_campaign=best-roguelike-deckbuilder-game-20261212-1600)

Sail a brig loaded with cloves, nutmeg and pepper across nine islands of a
fictional archipelago. Fight cannon crabs, thief parrots and pirate captains
with a hand of cargo-and-weather cards, chart your own route between
battles, harbour markets, quiet coves and mysteries, draft a stronger deck
after every island — and face **Gunung Api, the living volcano**, at the end
of the chart. One run, permadeath.

Built for the [best roguelike deckbuilder game bounty](https://make.fun/bounty/best-roguelike-deckbuilder-game-20261212-1600).

## How to play

- **Chart:** click a glowing island to sail there. ⚔ battle · 👑 elite ·
  🛒 market · 🏕 cove (rest or upgrade) · ❓ mystery · 🌋 the volcano.
- **Combat:** you draw 5 cards a turn and have 3 ⚡ Energy. Click a card
  (or press `1`–`9`); single-target cards then ask you to click an enemy.
  `E` or the END TURN button ends your turn.
- **Intents:** the bubble over each enemy shows exactly what it will do next
  — attack damage, block, buff, theft or a curse — so every turn is a puzzle.
- **Heat 🌶:** pepper and cinnamon set enemies burning; Heat deals damage at
  the start of their turn and decays by 1.
- **Deckbuilding:** after each island, draft 1 of 3 cards (4 with the Torn
  Treasure Map). Markets sell cards and relics and remove weak cards; coves
  heal 30% or upgrade a card (`+` = +3 damage/block/heal, +2 Heat).
- **Relics:** 8 of them — Jade Compass, Pepper Pouch, Cork Life Ring and
  friends — bend the rules of every run.
- `D` opens your deck at any time. `Esc` cancels targeting.

24 original cards, 11 enemy types (2 elites + the boss), 4 mystery events,
seeded runs (`?seed=` in the URL), synthesized sound, zero assets, zero
network requests.

## Run it

Static files, no build step — serve `game/` with any static server:

```sh
node serve.ts          # then open http://localhost:8080
```

Node 22.18+ for `serve.ts` / `main.ts`; the game itself is plain HTML5
canvas + ES modules and opens in desktop Chrome.

## Layout

- `game/index.html` — page shell (1280×720 canvas, letterboxed)
- `game/src/data.js` — cards, enemies, relics, events, island names
- `game/src/art.js` — all canvas art: sky/sea, islands, brig, enemies, cards
- `game/src/main.js` — run state, map, combat engine, screens, input,
  screenshot staging (`?shot=play|map|reward|boss&seed=1`)
- `main.ts` — hands `game/` + `screenshots/` to `/output` with a dossier
  (`MAKEFUN_OUTPUT_DIR=out node main.ts` to check locally)
- `vendor/makefun-game.ts` — the kit library, copied unchanged
- `screenshots/` — 4 real renders: combat, chart, draft, boss
- `shots.json` — the screenshot queries that produced them

## License

MIT — see [LICENSE](LICENSE).
