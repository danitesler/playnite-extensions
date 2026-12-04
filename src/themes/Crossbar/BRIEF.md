# Crossbar — creative brief

Mode: **Showcase**. Grounded directly in `RESEARCH.md` captures (`docs/themes/creative-direction.md`); the reviewed Pass 2 previews are the real spec.

## Candidate lenses

| Lens | Idea | Verdict |
|------|------|---------|
| (a) Diegetic / artifact | The console itself: piano-black gloss, chrome trim, the slot-loader's lit strip | Dropped: nobody pictures the PS3 by its case; the menu is the memory. And Skyglass 7 just did gloss-and-glass chrome. |
| (b) HUD / telemetry | Trophy cards, level bar, the install dialog's rules and lime bar | Dropped as the frame (too sparse to carry a shell); kept for score, progress and running states. |
| (c) Title / pause menu | **The XMB itself**: month-coloured gradient, drifting wave ribbon, a horizontal category bar crossed by a vertical item column, white silhouettes, glowing white selection | **Picked.** The last five themes (Overpass, Neonrust, Skyglass 7, Enginecrash, Umbralune) are all plated, framed or textured chrome. Crossbar is the opposite: no plates, no borders, everything floats on the wave. |

## Source DNA (5 measured traits)

1. **Value structure** (main / settings captures): a mid-value violet diagonal gradient (`#63749E` top right -> `#4C3B70` middle left -> `#5D4174` bottom left) with no darker panels. Lands on: the whole window, Library background, game pages, Settings body.
2. **Material** (main / black captures): a translucent wave ribbon of bright thin strands plus sparkle dust over the gradient; no texture anywhere else. Lands on: `src/Images/fx/wave-*.png` + `sparkle.png` masks behind the library and dialogs, drifting slowly.
3. **Silhouette** (category row): nothing is boxed. White icons with a top-lit gradient, white text, one thin rounded capsule (clock). Lands on: rail, top bar, rows, tree, menus without plates; the capsule as the only "container" shape (search, progress, Play, chips).
4. **Typography voice** (settings capture): Rodin-like Japanese gothic, mixed case, small weight contrast; selection is brightness + bloom, not bold. Lands on: M PLUS 1p everywhere, selected rows switch to full white with a bloom.
5. **Motion** (state transitions): slide-and-grow. The current item grows ~1.3x and slides onto the bar; bloom fades in (~150ms ease-out); the waves drift endlessly and slowly. Lands on: rail icons, view switches, rows, covers, tree rows; one ambient loop (the wave).

## Focal hierarchy

1. **The wave** behind everything: two masked ribbon layers drifting in opposite directions over the month gradient, sparkles along them. Collapses under window art.
2. **The cross**: the left rail is the vertical item column, the top bar the horizontal category row; where they meet (top left) sits the Crossbar mark. Current rail item and current view switch grow and glow exactly like the XMB's current category.

## Observed UI translations

| Source part (capture) | Playnite surface |
|-----------------------|------------------|
| Category row, current icon bigger + white + label (main) | Top bar view switches and sorting; sidebar current item (grows 1.25x, bloom, others 70% white) |
| Item column, current row white with bloom + subtitle (settings) | Details rows and Settings tree rows: rest 85% white, current full white with bloom, slides 6px right |
| Clock capsule, thin rim, gradient fill, runs off the right edge (main) | `ProgressCapsule` at the top bar's right; also the search field and Play's silhouette |
| Install dialog: `#101010` band between two 2px rules, lime bar in bevelled track (installpkg) | `ProgressBar`, running indicator (lime), Settings title band (rule under it), modal dialogs |
| Options (△) panel: dark column, lit left edge, gaps between groups, glowing current row (manual) | Every popup menu and dropdown list |
| Trophy level card: silver glass, star, gold bar (trophies) | Score badge (`TextBlockGameScore`), user score chips |
| Selected game tile grows ~1.6x over the stack (game) | Grid cover hover/selection: grows, white rim + bloom |

## Material & FX plan

Flat vectors are not enough for the wave: `art/sprites.py` builds white masks — `wave-a.png` / `wave-b.png` (strand ribbons, 2400x600), `sparkle.png` (dust band), `bloom.png` (soft horizontal glow ellipse for selected text and Play), `glass.png` (top sheen for capsules and the trophy card). Previews use them with `-webkit-mask`, XAML with `OpacityMask`.

## Signature levers

- **Hero banner transition:** banner art dissolves into the gradient through a long soft fade, the wave crosses the seam (the XMB over PIC1 game art).
- **Play button:** a capsule like the clock: rounded left end, white rim at 55%, white-to-clear fill; label "Play" mixed case with a ▶ glyph; hover: bloom grows behind it and the rim goes full white; press: fill flashes white, text drops to ground violet.
- **Metadata container & group break:** no box. Rows of label (70% white, 12px) over value (white), groups split by empty space and a short 1px fading hairline (the options panel's gap grammar).
- **Chip & score silhouette:** chips are small rimmed capsules; score is a silver glass card with a gold bar (trophy card).
- **Row & cover selection mark:** row = full white + bloom + 6px slide, no plate; cover = grows 6%, 2px white rim, bloom underneath.
- **28x28 close plate:** a round dark-glass disc with a thin white rim and a thin ✕; hover fills `DangerBrush`.

## Popup menus (7 levers)

Panel: options-panel column (`#141018` -> `#08060C` at 92%), 1px lit left edge, square corners. Highlight: white 14% wash with bloom text, fades in over 120ms. Group break: 8px empty gap with a 1px hairline fading out to the right. Icons: white silhouettes, 70% at rest, 100% when highlighted. Shortcut: 11px 60% white text, no badge. Submenu mark: ▸ small triangle at the right edge. Marked rows: Exit in store red, checked row with a small white dot.

## Motion language

- fast 120ms (hover brightness), base 200ms (grow and slide, bloom), slow 360ms (menu slide-in, empty-state fade); `CubicEase EaseOut` only; entrance from the right for menus (like the options panel), from below for covers; 60ms stagger on cover buttons.
- One ambient background loop at a time, picked in ThemeModifier: Wave (default, 36s and 52s periods), Silk, Swell, Glow, Sheen, Contour, or Still. All are faint white light on the sky with no focal objects, slow drift and sine breathing, never over the Theme color. Running state: lime pulse 3s.

## Brand

- Name: **Crossbar** (original, echoes the cross of bars). Unofficial, not affiliated with Sony.
- Mark: two crossing rounded bars (a horizontal row and a vertical column) with a glowing dot where they meet; used on the main menu button, Settings title band, empty page and `info/icon.png`.
- `GameBannerTintBrush` = `#3A2C5C`, the gradient's darkest violet (middle left band), not black.

## Restraint & anti-slop

- No plates on rows, rail items or toolbar buttons; no borders except capsules, the menu edge and the dialog rule.
- No caps, no tracking, no monospace, no brackets, no chamfers, no neon. Colour stays out of chrome: lime only for progress/running, red only for danger, gold only in the score card.
- Lists, covers, descriptions stay crisp: the wave sits behind at low strength, never over text.
