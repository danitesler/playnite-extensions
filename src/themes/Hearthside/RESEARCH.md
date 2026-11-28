# Hearthside — research & sources

## Sources

| What | Where |
|------|-------|
| Direct Hearthstone client UI captures (7 screens) | Provided live captures covering Book of Heroes & Adventure Select (zoom + full screen), Choose Your Hero, Shop cabinet, Quests Journal modal, Collection Manager open book & My Decks sidebar, and the Game Board (`END TURN`). |
| Extended client gallery | [Game UI Database — Hearthstone (id=628)](https://www.gameuidatabase.com/gameData.php?id=628), 66 screens covering tavern box chrome, modals, crafting, and rewards track. |
| Measured card & gem colors | [HearthSim/Sunwell](https://github.com/HearthSim/Sunwell) & [HearthSim/joust](https://github.com/HearthSim/joust): mana blue, health crimson, playable green, rarity gems, Belwe display + Franklin Gothic UI typography. |
| Art direction | Ben Thompson's GDC 2014 talk "The Art of Hearthstone": physical carved-walnut tavern box, chunky tactile 3D moldings, riveted iron hardware, warm top-down candlelight, and dramatic material contrast between warm medium-walnut timber, forged wrought iron, and luminous aged cream parchment book pages. |
| Icons | Phosphor 2.1.1 fill/bold (MIT, `info/LICENSE-phosphor.txt`) for UI glyphs + bespoke Hearthside `Tavern` bare-icon PNG menu set (`art/menu-icons.json`). |
| Brand mark | `art/mark.svg`, original hearth-flame compass medallion. |

## Measured Palette & Value Structure (sampled directly from live captures)

1. **Open-Tome Aged Parchment (Primary Reading Canvas — Collection Manager & Quests Journal)**:
   - Sampled from Collection Manager book (`#e9cf97` lit center, `#e0cb99` mid vellum, `#d4bd89` aged border) and Book of Heroes parchment footer (`#cdb382` / `#bfa16d`).
   - Mapped to `--hs-parchment-lit: #f4e6c2`, `--hs-parchment: #e7d3a5`, `--hs-parchment-mid: #d7bc86`, `--hs-parchment-edge: #bc9b62`, `--hs-parchment-line: #9e7c47`.
   - Ink on parchment: `--hs-ink: #2a180b` (>11:1), `--hs-ink-title: #52260a` (>8.2:1), `--hs-ink-muted: #634222` (>5.6:1).
2. **Sunlit Carved Tavern Walnut (Outer Box Frame — Book of Heroes, Shop, Quests, Collection Manager)**:
   - Sampled directly from carved walnut beams (`#926737` sunlit bevel highlight, `#6b4c33` mid walnut, `#592e15` / `#492a12` rich cabinet timber, `#26190e` outer drop).
   - Never flat near-black charcoal-brown: warm, tactile medium walnut (`#946a3e` hi → `#684424` beam → `#54351b` rail → `#3d2411` deep → `#1a0e06` carved groove) with horizontal & vertical woodgrain planks (`wood-grain.png`, `wood-grain-v.png`), brass moldings, and a thin crimson leather book-binding edge (`#7a1c1a`, sampled `#441314` from Collection Manager).
3. **Heavy Wrought Iron, Riveted Stone & Burnished Gold Hardware**:
   - Sampled from `Book of Heroes` / `Choose an Adventure` / `Quests` / `My Decks` header plaques (`#3b3835` / `#514438` iron, `#89847c` stone inner trim) and `Back` / `Crafting` bolted buttons (`#3a3431` iron ear housing + `#91765b`/`#ebd8ae` cream-tan center face).
   - Mapped to `--hs-iron-hi: #76706a`, `--hs-iron: #4a4542`, `--hs-iron-dark: #292625`, `--hs-gold-hi: #ffea85`, `--hs-gold: #ebb938`, `--hs-brass: #bd8d38`, `--hs-brass-dark: #7d571e`.
4. **Hearthstone Signal Accents**:
   - **Arcane Choose Blue**: `#2f96eb` / `#154580` / `#8fe0ff` / `#1ec8ff` cyan bloom (Choose orb, Mana tray, selected hero card aura).
   - **End Turn Gold**: `#ffe666` → `#f0bc1a` → `#bd840a` with `#2a1504` ink (Save/OK default buttons, Hero Power Play coin, active selection plates).
   - **Playable Emerald**: `#24c947` with `#0e4a1b` keyline (running/launching game rows, covers, and Play action plate; keyboard focus ring).
   - **Health / Wax Crimson**: `#b8231f` / `#ed4b42` (notification wax seal, folio bookmark ribbon, danger/Exit).
   - **Legendary Amber**: `#f58612` (filter-active diamond pip, update alert).

## Motion Findings

- **Physical tabletop weight with crisp arcane snap**: cards lift and hover with a bright cyan/gold bloom (`BackEase`, 180–220ms); heavy bolted iron buttons depress firmly (`0.965`, 75ms) and spring back; Choose orb vortex spins continuously at a calm 24s/rev and accelerates 4× on hover with a cyan halo pulse.
- **Calm parchment reading**: dense game lists and descriptions stay clean on warm vellum; drama concentrates in the carved walnut/iron shell, the Choose Play orb, collectible gold card frames, and the selected sunlit-gold adventure plaque.
