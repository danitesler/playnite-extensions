# Trinary — research & sources

Inspired by the in-game console of *StarCraft* / *StarCraft: Brood War* (Blizzard Entertainment, 1998) and its 2017 Remastered art. Blizzard publishes no design tokens, so every value below was pixel-sampled from captures. Unofficial; no game file, art, logo or font is used or redistributed.

## Visual captures inspected (saved in scratch, not in the repo)

The user supplied eight screenshots in the request (2026-11-29). Colors were sampled with a scratch Pillow script (region medians, brightest 10 %, and saturated-pixel medians).

| # | Capture | What it shows |
|---|---------|---------------|
| 1 | Original Terran, 640x480 | gunmetal console with green-lit trim, wireframe selection tiles, `GAME MENU` label plate, command card with yellow / blue round glyphs, green resource counters top right |
| 2 | Remastered Terran, 1920x1200 | the clearest console: minimap well with the yellow three-peak terrain tab and a hazard-stripe tab above it, black selection screen with a green SCV wireframe and `60/60`, unit name in cool white, `MENU` plate in pale yellow over the portrait, 3x3 command card (yellow ring glyphs, white X ring, yellow squares), red indicator lamps along the console top, ribbed hoses |
| 3 | Remastered Protoss, small | deep blue console, gold trim, green wireframe unit tiles in blue frames |
| 4 | Remastered Terran, 2000x1298 | same console empty: minimap tab with hazard stripes, raised vents and bevels |
| 5 | Original Terran, Goliath selected | `Terran Goliath / First Sergeant / Kills: 2`, wireframe in green, upgrade icons in blue-framed tiles, red lamp blocks |
| 6 | Zerg console (original art, upscaled) | ribbed flesh frame around black screens, blue-framed unit tiles, alliance / chat tabs |
| 7 | Remastered Protoss, 1280x720 | blue panels with lit blue line work, a gold sweep along the console top with a central gold nose holding the game timer `08:02`, cyan gems, black screens, `MENU` label, yellow ring glyphs |
| 8 | Zerg console (original), 1280x720 | flesh tendrils arching over the selection screen, red `222` and white `12:24` readouts, 12 blue-framed unit tiles, yellow command glyphs, hazard tab over the minimap even on Zerg |

## Measured visual anatomy

**Value ladder (all three races share it):** black screen wells `#080808` (40-60 % of the console area) -> console body (Terran gunmetal `#1D1D25` / `#17171F`, Protoss blue `#02285B` / `#01132B`, Zerg flesh `#271A10` -> `#703C2C`) -> bevel highlights (`#30313B`, `#424249`; Protoss line `#13476D` -> `#4C8C95`; flesh lit `#8E5646`) -> ink: cool white unit text `#CECEE5`, pale yellow label `#D5D592` -> accents. Accent budget on a busy console is still under 10 %: command yellow `#F4F442` (lit `#FCFC5F`) on round glyphs only, wireframe green `#3CAD40` (lit `#67C268`, dim `#1B8316`, deep fill `#072A07`) for the selected unit and its numbers, resource green `#71C149`, red lamps `#A90E15` (dim `#67090B`), Protoss gold `#B58D52` (lit `#E6C582`, pale `#BFBC7E`, deep `#7C6F23`), Protoss gems `#3B90AA` (core `#DCFCFB`), Zerg ember `#D19632` / `#D96F2D` on lit tile rims. The map is never part of the UI.

**Material & edges:**
- Terran: heavy gunmetal plates, 2-3 px bevels (lit top edge `#424249`, dark seam `#0D0C12`), bolted vents, ribbed hoses, worn hazard stripes (yellow `#7D753E` / lit `#857F69` on black, ~45 deg, 10-12 px pitch at 1920 px), red lamp pairs in black housings. Screens sit recessed: dark rim top-left, lit rim bottom-right.
- Protoss: smooth deep-blue enamel with thin lit blue inlay lines (1-2 px `#13476D`, highlights `#4C8C95`), rounded corners, a polished gold sweep (`#7C6F23` -> `#B58D52` -> `#E6C582`) along the top with cyan gem studs, the gold dipping into a central nose that holds the timer.
- Zerg: ribbed organic tendrils (segmented tube, each rib lit on top `#8E5646`, deep crease `#120D08`), irregular arches, no straight edge anywhere except the screens they hold.
- Surface texture, looked at up close (crops of 2, 7 and 6 at 1:1): the consoles are never flat. Terran plates carry recessed panel cut lines (chamfered, notched outlines) with a lit lower-right lip, a bolt in most corners, mottled grime, fine scratches and chipped flecks, and horizontal-slat grilles; the screens sit 4-8 px deep in a dark rim. Protoss enamel has a fine horizontal scan texture and a cloudy sheen, with carved tech grooves (pill slots, rounded L-runs ending in a dot) whose upper edge catches light. Zerg flesh is bundles of tubes with uneven ribs, a thinner tube alongside, veins, wet highlights and black crevices. The amount of console body around the screens is large: the screens are wells in a heavy machine, not the background.
- Shared: screens are flat black, no texture; unit tiles are 1 px framed squares (blue `#2A8B7B` / `#073947` on Protoss, green `#1B8316` on Terran wire tiles); command card cells are black squares with a soft bevel holding one glyph each.
- No drop shadows; depth is drawn with bevels.

**Typography:** Remastered unit text is a clean sans in cool white at one weight (`Terran SCV`, `Private`, `Kills: 0`), centred. Labels (`MENU`, `GAME MENU: F10`) are small capitals in pale yellow on a dark plate. The logo and box art use an extended, squared, wide face. Open stand-ins: **Michroma** (extended Eurostile-like) for titles, labels and Play; **Titillium Web** Regular / SemiBold for body text. Numbers (`60/60`, `10050`, `08:02`) are tabular and green or white.

**Proportions:** dense console, generous black screens. The command card is a 3x3 grid of ~60 px squares at 1080p with 10-12 px gutters. Selection tiles are square, 1 px framed, 4-6 px apart.

**Observed parts & states:**
- Command card button: rest = dim yellow glyph in black cell; hover = the glyph brightens to full yellow; press = glyph shifts down 1 px and darkens; unavailable = empty cell.
- Selected unit: green ellipse under the unit on the map; green wireframe in the selection screen; health shown as segmented green pips under the unit (1, 5, 8).
- Lamps: red pairs on the Terran top edge are steady, not blinking.
- Minimap tab: yellow three-peak terrain glyph on a black plate next to a hazard-striped plate (2, 4, 5, 8) — the same on every race.
- Protoss timer cartouche: white digits on a black lozenge inside the gold nose (7).
- Zerg red readout (`222`) next to the white timer (8).
- Warp-in (Protoss) is a cyan-white glow growing into the unit; creep spreads as a dark organic carpet.

## Sources

| What | Where (package, URL, version, license) |
|------|----------------------------------------|
| Tokens / palette | Sampled from the eight user-supplied screenshots above (StarCraft, StarCraft: Brood War, StarCraft: Remastered; Blizzard Entertainment). Values only, no pixels copied. |
| Components / captures | Same captures, kept in the session scratch folder only. |
| Fonts | Michroma (SIL OFL 1.1, The Michroma Project Authors, github.com/google/fonts `ofl/michroma`), Titillium Web (SIL OFL 1.1, `scripts/fonts/titilliumweb`). |
| Icons | Drawn for this theme (`art/icons.py`, `art/menu-icons.json`); no game icon is traced. |
