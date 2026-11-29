# Subway360 — research & sources

Source: the **Xbox 360 "Metro" dashboard** (the Fall 2011 update and its 2012–2013 refreshes: hubs `bing / home / social / video / games / music / apps / settings`, flat green tile mosaic on a gray gradient) as recreated by the fan project **DashX360** (zivvoz, itch.io + GitHub, v1.2–1.3). Not the 2005 "Blades" dashboard and not the 2008 NXE (those are separate sources). Unofficial; no Microsoft art, sounds, logos or fonts are used.

## Visual captures inspected (saved in scratch, never in the repo)

| # | Capture | Origin | What it shows |
|---|---------|--------|---------------|
| 1 | DashX360 home hub, 1920×1080 | user-supplied `1.webp` (also itch.io `Yg9A0l.png`) | Hub label row, 3 green tiles + 1 large art tile + 2 small art tiles + 1 large art tile, blade column of translucent tiles on the right edge, search tab on the left edge, A/Y button footer |
| 2 | Console home hub, 512×288 | user-supplied `2.png` (origin not stated) | Original gray gradient, selected "Recent" tile larger/lit, ad strip under the grid, blade tiles at right |
| 3 | Console home hub (Skyrim tour), 640×360 | user-supplied `3.png` | Hub row over a blurred background, lime tiles, selected tile has a white outline, paging dots under the featured tile |
| 4 | Console **video** hub, 2000×1125 | user-supplied `4.webp` (XDA) | Cleanest high-res capture: exact gradient, lime tile `#61B616`, selected art tile with a 2px white outline, a white tile with a green swoosh ("Recent"), 3px gaps, 5 hubs visible, A/Y footer |
| 5 | Xbox.com social page, 550×510 | user-supplied `5.png` | The same language on the web: green number tiles (Messages 5 / Friends 12), art tiles with caption bands, green sub-nav links, light gray page |
| 6 | Search results, 600×337 | user-supplied `6.png` | Circle back arrow top-left, a green filter tile ("Media: All"), covers with captions and ★ rating under them, a soft floor reflection |
| 7 | DashX360 **My Games**, 1920×1080 | itch.io `z1wzkB.png` (viewed in the browser pane) | Cover cards with a white mat and a white caption strip (title in ink, "Steam · Imported" muted); the selected card is raised with a soft shadow; "My Games / 3 of 10 / TITLE" header top-right; `show me / all games`, `sort / titles` text selectors top-left |
| 8 | DashX360 **Xbox Guide**, 1920×1080 | itch.io `EOw8Xd.png` | Light list panel (rows with hairlines, count/icon on the right), vertical "blade" tabs with rotated text at both edges, dim dashboard behind, A/B/X/Y footer with glossy orbs |
| 9 | DashX360 **Community / friends**, 1920×1080 | itch.io `BOZ7DS.png` | Gray tab bar, selected tab white, white list rows with thumbnail + name + status, footer "Sorted by online status" |
| 10 | DashX360 **System Settings**, 1920×1080 | itch.io `yuuWKa.png` | Light list panel (rows 24px at 1080p, selected row = full accent fill with white text), translucent gray description pane on the right, title "System Settings" in Light white top-left |
| 11 | DashX360 **Now Playing**, 1920×1080 | itch.io `mlTNVa.png` | Light-gray panel with plain buttons (Pause / Prev / Stop / Next / Shuffle), progress line, list of tracks in muted gray, accent-colored "playing" label |
| 12 | Page text | <https://zivvoz.itch.io/dashx360>, <https://github.com/ZivvoZ/dashx360> | v1.2: "dashboard tiles now raise and hover when selected instead of only displaying a white outline"; customizable tile and accent colors; settings split into categories with a description for the selected option. v1.3 adds a Blades dashboard (out of scope here). YouTube "The Xbox 360 Dashboard Is Now Yours to Customize" (53 s demo of the Customize Dashboard menu: tile image/text, resize, tile and accent colors); the player showed an ad in the pane so no frames were used |

## Measured visual anatomy

Pixel-sampled from captures 1–10 with Pillow (block means). `~` = JPEG-scaled capture, ±4 per channel.

- **Value ladder & accent budget.**
  - Ground gradient, capture 4 (2000×1125), left edge: `#43474A` (0%) → `#4B4F52` (10%) → `#55595D` (20%) → `#696D70` (40%) → `#787C7F` (50%) → `#979B9A` (70%) → `#B8B8B8` (90%) → `#C6C6C6` (98%). Near-linear, cool gray, dark at the top, bright floor at the bottom. Capture 2 matches (`#424345` → `#8C8C8E`).
  - **Tile green, two eras:** Fall 2011 / DashX360 deep green `#008A00` – `#139E11` (captures 1, 2: `#008902`, `#008A00`, `#0A990C`, `#139E11`; a faint left→right gradient of about 8% inside one tile); 2012+ lime `#5AB731` – `#66B821` (captures 3, 4: `#61B616`, `#5FB51B`, `#5FB31F`, `#5AB731`). White text on `#008A00` is 4.53:1, on `#61B616` only 2.5:1, so the **deep green carries text and buttons; lime is the lit / hover state.**
  - Blade (side) tiles: the same green at about 45% over the ground (`#49A082` over the sky in capture 1), icon top-right at ~35% white, label bottom-left at ~55% white.
  - Light panel (Guide, lists, settings list): `#E5EBEB` (guide) / `#EAEFF2` (settings list) / `#F2F6F7` (community rows); hairlines `~#D6DCDE`; blade tab gray `#879196`; tab bar gray `#6E7881`; settings description pane `~#617077` (translucent dark gray over the ground).
  - Caption band on art tiles: black at ~62% (`#070707`–`#141414` over art), full tile width, ~22% of tile height.
  - Hub labels: white at 100% (selected) and ~45% (others) on the ground (`#B4CDDC` vs `#87B0CA` over the sky in capture 1).
  - Button orbs in the footer (A green, B red, X blue, Y yellow): glossy discs ~20px at 1080p with a white letter; hues read from the captures, not sampled.
  - Accent budget on the home hub: tiles are about 25–30% of the screen, of which about 12% is green; everything else is gray ground, art and white text.
- **Material & edge anatomy.**
  - Tiles are **flat and square**: 0 radius, no bevel, no gloss, no shadow. Gap between tiles **3px at 1920** (measured: `(0,137,2)` → 3px of ground → art), so 2px at 1280.
  - Selection (capture 4, 3) = **2px white outline** hugging the tile with no gap; v1.2 adds a raise of ~4px and a soft shadow under the tile (capture 7).
  - Light panels are flat `#E5EBEB` with 1px hairline rows, no border, no radius; focus = full-row accent fill.
  - The floor under grids and covers is a soft white reflection (capture 6), nothing else is textured. No grain, no scanlines.
- **Typography voice.** Segoe UI family, lowercase hub labels in **Light** ~40px at 1080p (tracking 0), tile labels Regular ~22px at 1080p, captions ~15px, panel rows ~16px, headings ("System Settings", "My Games") Light ~28–32px white, muted counts at 70%. Open stand-in: **Selawik** (Microsoft's Segoe-compatible face, OFL 1.1, already in `scripts/fonts/selawik/`; the previews map Segoe UI to it automatically).
- **Proportions & negative space.** Home grid ≈ 62% of the screen width, centered; tile ratio about 4:3 for the small tiles (277×196 at 1920), the featured art tile 2 small tiles wide and 2 tall; hub row 40px above the grid with ~64px gaps between labels; 90–120px of ground above the hub row; footer hint row at the bottom-left, 20px orbs with 6px gaps.
- **Observed UI parts & state transitions.**
  - Hub label (captures 1–4): idle 45% white, selected 100%; the row slides horizontally on change.
  - Tile (1, 4, 7): idle flat; selected = 2px white outline (+ raise, shadow in v1.2); pressed = tile settles back.
  - Art tile caption band (1, 4): black 62% bar at the bottom edge, white label left, 14–16px inset.
  - Green function tile (1, 2, 4): white glyph centered in the top 60%, label bottom-left in white.
  - Blade column (1, 2, 3): translucent tiles bleeding off the right edge, label bottom-left, glyph top-right.
  - Guide list (8): rows 21px at 1080p scale, hairline separators, right-aligned counts and glyphs, vertical gray tabs left and right with rotated labels.
  - Tab bar (9): gray strip, active tab = white with ink text, tab content below on white rows.
  - Settings (10): list row selected = accent fill, rest white with ink text; pane right translucent gray with white text.
  - Footer (1, 4, 8): `(A) Select  (Y) Eject` style hints, orb + white label at ~16px.

## Typography decision

| Role | Face | Why |
|------|------|-----|
| Body (`FontFamily`) | Segoe UI (Windows ships it; previews draw Selawik) | The source's own face |
| Headings, hub-style tab labels, page titles (`HeadingFontFamily`) | **Selawik Light** (bundled in `src/Typography/`, OFL) | The source's Segoe UI Light look on every machine, so the preview and Playnite match |

Playnite has no lowercase converter, so labels keep their own case (deviation, noted in `AGENTS.md`).

## Sources

| What | Where (URL, version, license) |
|------|-------------------------------|
| Captures 1–6 | Supplied by the user in chat (screenshots of the console and DashX360); used for measurement only, none is shipped |
| DashX360 page | <https://zivvoz.itch.io/dashx360> (v1.2.1 / v1.3.0, free, fan project) |
| DashX360 source | <https://github.com/ZivvoZ/dashx360> (README read; **no assets or code copied**, the rar was not downloaded) |
| Demo video | <https://www.youtube.com/watch?v=DFt7na9XI6A> (title and description read) |
| Font | Selawik, <https://github.com/microsoft/Font-Selawik>, SIL OFL 1.1, from `scripts/fonts/selawik/` |
| Icons | Hand-drawn in `src/Media.xaml` / `art/icons.mjs` in the tile-glyph language (thick 2.5px strokes at 48px, round caps, white); no icon pack |
| Trademarks | "Xbox", "Xbox 360", the sphere and the button letters' glossy orb style belong to Microsoft; the theme draws its own mark (a tile mosaic) and states it is unofficial in `info/NOTICE-Subway360.txt` |
