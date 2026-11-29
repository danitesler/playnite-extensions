# Subway360 — creative brief

Mode: **Showcase**. Grounded in `RESEARCH.md` (captures 1–12). The reviewed Pass 2 previews are the real spec.

## Candidate lenses (3 → pick 1)

| Lens | Sketch | Verdict |
|------|--------|---------|
| (a) Diegetic / Artifact | The console itself: disc tray, faceplate, controller | Dropped: hardware has no UI to translate, and a drawn console is the "mascot" the empty-state rules forbid |
| (b) HUD / Telemetry | The Guide overlay and gamer card: light list panel, blade tabs, orb footer | Kept as **supporting grammar** for menus, lists, settings and dialog buttons only |
| (c) Title / Pause Menu | The dashboard **home hub**: flat tile mosaic on a gray gradient, hub labels, selection outline, blade column | **Picked** for the whole shell and game page |

Against the last five themes: Skyglass 7 (Aero glass), Enginecrash (molded workbench), Crossbar (PS3 XMB: violet sky, frameless, waves), Pinstripe X (Aqua gel) and Trinary (gunmetal consoles) are all glossy, textured or atmospheric. Subway360 is the opposite: **opaque, flat, square, one hue (green) on neutral gray**, no glow and no glass. Crossbar is the nearest console sibling and shares nothing: no ribbons, no transparency, no icons-in-a-cross.

## Source DNA (5 measured traits)

1. **Value structure** (cap. 4, 2): cool gray ground `#43474A → #C6C6C6`, light list panels `#E5EBEB`, white text, one chroma (deep green `#008A00`, lit lime `#61B616`). Playnite: ground = `WindowBackgourndBrush` + gradient decor, panels = `PopupBackgroundBrush`/list panels, green = Play, selection, chips, rail.
2. **Material** (1, 4, 7): flat, 0 radius, no bevel, no shadow, 3px gaps (2px at 1280), one soft shadow only under a raised tile. Playnite: every plate is a flat rectangle with a 2px gap, never a card.
3. **Silhouette** (1, 2, 3, 8): rectangles in a mosaic, a translucent **blade column** bleeding off the right edge, vertical gray tabs. Playnite: metadata as stacked green tiles at the right edge of the game page.
4. **Typography** (1–4, 7): Segoe Light for hub-scale text, Regular for tile labels, captions on black bands. Playnite: Selawik Light headings and tab labels, Segoe UI body.
5. **Motion** (12): the selected tile **raises** with a 2px white outline instead of only outlining; hub text brightens from 45% to 100%. Playnite: fast 110ms washes, 180ms raises, 320ms page entrance sliding 12px from the right, 50ms stagger, `CubicEase` ease-out.

## Focal hierarchy

- **Hero 1 — the featured art tile.** The game banner is one large flat tile with a hard bottom edge and a black 62% **caption band** that holds the icon, the title (Selawik Light 28px, white) and the actions. No fade into the page. (Halo 4 / Dark Knight tiles, caps. 1, 4.)
- **Hero 2 — the green Play tile.** A flat `#008A00` tile with the "Open Tray" disc glyph and a left-aligned white label, that lifts 2px and lights to lime with a 2px white outline on hover. (Open Tray / My Pins tiles, cap. 1.)

## Observed UI translations (4–6, 3+ recognizable on sight)

| Source part (capture) | Playnite surface |
|-----------------------|------------------|
| Tile mosaic with 2–3px gaps (1, 4) | Grid covers, chips, rail items, metadata tiles, view switches: flat rectangles, 2px apart |
| 2px white selection outline + raise (4, 7) | Cover hover/selection, Play hover, current rail item, grid tile buttons |
| Blade column of translucent green tiles, glyph top-right (1, 2, 3) | Metadata pane: one green plate cut into group tiles by 2px ground-colored seams, a 35% glyph at each tile's top-right, flush against the right edge |
| Guide / Settings light list panel, full-row accent fill (8, 10) | Details game list, Settings tree, every popup menu and dropdown list |
| Hub labels 100% / 45% (1–4) | TabControl headers, page titles, the Settings title |
| A/B/X/Y orb footer (1, 4, 8) | `IsDefault` button gets a green **A** orb, `IsCancel` a red **B** orb inside the button, the filter mark is a yellow orb |
| Caption band on art tiles (1, 4) | Banner header band, cover caption bars in grid view |

## Material & FX plan

Flat vectors suffice: the source has no grain, no glow, no gloss. **No `art/sprites.py`** (decision, not omission). The bright "floor" is a XAML gradient in `Views/Library.xaml` (white 0 → 22% over the last 48px, collapsed under window art). The raise shadow is three stacked low-alpha rectangles offset 1/2/3px (no `DropShadowEffect`, no bitmap).

## Signature levers

| Lever | Choice |
|-------|--------|
| 1 Hero banner transition | Hard-edged banner tile, caption band as the header (icon, title, actions inside it), 2px ground gap below |
| 2 Play button | Green tile, disc glyph + label, hover = lime + raise 2px + white outline, pressed = settle + darker green, launching/running = blue (X orb) plate |
| 3 Metadata container & group break | One deep-green plate flush right, 2px ground-colored seams between groups, a 35% white glyph at each group's top-right, labels 70% white, values white |
| 4 Chip & score silhouette | Chip = 26px flat green tile, hover lime; score = 44×44 gray (`#6E7881`) tile with a Light number |
| 5 Row & cover selection mark | Row: green tile wipes in from the left (140ms) with white text. Cover: white mat turns green and the card raises 3px |
| 6 Close plate (28×28) | Gray tab-bar tile holding a white ring with an X; hover = red (`DangerBrush`) tile |

**Popup menus (7 levers):** panel = flat `#E5EBEB` Guide panel with a 6px blade-gray strip down the left edge; highlight = green tile slides in from the left (140ms), text to white; group break = full-bleed 1px hairline; icons green at rest, white on the highlight; shortcuts muted gray, white 75% on the highlight; submenu mark = chevron in a 14px gray tile; marked rows = `Alt+Q` Exit in red text with a red highlight tile, checked rows a 14px green tile with a white tick.

**Fields:** `LocalSubway360FieldTemplate` = a **key tab**: a 4px gray tab (`#879196`) on the field's left edge at rest, lime on hover, green and 6px wide with a 2px green foot rule on focus (played once, 120ms); the ComboBox arrow is a 28px gray square tile with a white chevron (green on hover); check = 18px square that fills green with a white tick; radio = ring with a green dot; slider = gray track with a 12×20 green square thumb.

## Interactive moments & motion

- Hero moment: Play hover (raise + lime + white outline) and press (settle).
- Secondary: rows wipe in, covers raise, rail item raises 2px, tabs brighten 45% → 100%, menus slide their highlight.
- Durations 110 / 180 / 320 ms, `CubicEase` ease-out, entrance slides 12px from the right with a 50ms stagger. Ambient loops: none (only the running indicator's slow pulse).

## Brand

- Name **Subway360** (the user's choice; unofficial, never "Xbox" in the title). Mark: a **five-tile mosaic** (two small tiles left, one large tile center, two small right, 2px gaps), drawn by us, used in the main menu tile, the empty state, the Settings title band and `art/mark.svg`. Main menu mark `LocalSubway360MenuMarkTemplate`: on hover a 1.5px white outline hops tile to tile (110ms each) and lands on the large tile, which raises; while the menu is open the small tiles dim to 45% and the large tile keeps the outline (hub label logic). Not a Windows family theme (Xbox is not Windows), so no door.
- Empty page: an "Open Tray" green tile (disc glyph top, `LOCErrorNoGameSelected` bottom-left) with two 40% blade tiles trailing off to the right.
- `GameBannerTintBrush` = `#2F3336` (the darkest ground tone, a neutral near-black from the gradient's top).

## Restraint & anti-slop rules

- Quiet: list rows, description, metadata prose, the ground, covers.
- Forbidden: rounded corners (0 radius everywhere except 1:1 orbs), glass/Aero gloss, drop-shadow glows, lime on large areas, bevels, gradients inside tiles, XMB waves, 2005 "blade" 3D tabs, white text on lime (2.5:1), `#0D0F14` dark dashboards, neon borders, decoration over content.
- Accent budget: green ≤ 15% of any screen; lime only as hover/lit; yellow, red, blue only as orbs, danger and running.
