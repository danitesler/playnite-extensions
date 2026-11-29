# Trinary — creative brief

Mode: **Showcase**. Grounded in the eight captures in `RESEARCH.md` (`docs/themes/creative-direction.md`); the reviewed Pass 2 previews are the real spec.

## Lens

| Lens | Sketch | Verdict |
|------|--------|---------|
| (a) Diegetic: the bottom console | Playnite becomes the console: black screens set into race-skinned bodies, wireframe selection, command-card buttons, the MENU plate, lamps and hazard tabs | **Picked.** It is what every player remembers, it holds all three races (each race is a skin of the same console), and none of the last five themes (Enginecrash, Skyglass 7, Crossbar, Pinstripe X, Bladerun 360) is a console |
| (b) HUD telemetry | resource counters, selection circles, health pips over a dark map | folded in as details (scores, selection, progress), too thin to carry a shell alone |
| (c) Title / campaign menu | the glowing planet menu with animated buttons | not on the captures, little UI structure to translate |

**The mix.** One console grammar, three bodies, each race owning one job so the result reads as one machine, not three themes glued together:

Zone map revised on 2026-11-29 at the user's request (after the first preview pass):

- **Terran = the chassis**: rail, top bar, window chrome, buttons, fields, Settings title band. Gunmetal plates, bevels, hazard tabs, red lamps.
- **Protoss = secondary navigation and popups**: the game list (a black screen framed by lit inlay lines in an enamel surface), the pylon column between list and page, filter and explorer panels, the Settings section tree and body frame, scroll bars (enamel pills), popup menus, dropdown boards, tooltips, group boxes. Deep blue enamel, lit blue inlays, gold trim, cyan gems.
- **Zerg = the whole game page and nothing else**: a living flesh deck, a thorned tendril ridge under the header, Zerg sockets for the icon, Play, More, Edit and close, Zerg screens (black in a flesh rim with a tendril over the top) for the description and the metadata, tendril group breaks, fleshy heading plates, larva-egg score readouts, flesh chips and links, the creep-ring empty page. Danger stays blood red.
- **Shared**: black screen wells, green wireframe for selection and numbers, yellow ring glyphs on black command cells, pale-yellow capital labels, cool-white unit text.

## Source DNA

| Trait | Capture | Playnite |
|-------|---------|----------|
| Black screens recessed into a coloured body (screens ~50 % of the console) | 2, 7, 8 | the game list, search, fields, cover wells and the Settings body are black screens; chrome around them is the body |
| Three bodies: gunmetal `#1D1D25`, enamel blue `#02285B`, flesh `#703C2C` | 2, 7, 8 | shell / info panels / seams, as above |
| Command card: black square cell, one round yellow glyph `#F4F442`, brighter on hover | 2, 5, 7 | Play, More, Edit, cover buttons, view switches, row hover action |
| Green wireframe `#3CAD40` = the selected thing, green numbers | 1, 2, 5 | selected row / cover / tree row, scores, playtime numbers, progress |
| Pale-yellow capital label on a dark plate (`MENU`) | 2, 7, 8 | section headings, Settings title, group box headers, Play label |

## Focal hierarchy

1. **Hero: the Protoss gold sweep under the banner.** The banner ends on a polished gold rail that dips into a central nose; the nose holds a black lozenge with the playtime in white digits, like the `08:02` timer. Cyan gems stud the rail ends.
2. **Hero: Play as a command-card cell.** A black square cell with the yellow ring-and-arrow glyph, docked to a gunmetal plate carrying `PLAY` in pale-yellow Michroma. Hover: the glyph lights `#FCFC5F` and the ring breathes once; press: the glyph drops 1 px and dims.

## Source translations

| Source part | Capture | Playnite surface |
|-------------|---------|------------------|
| Selection screen + green wireframe tile | 2, 5, 3 | selected list row: deep-green fill `#072A07`, 1 px lit-green frame, row text in unit white |
| Selection circle under a unit | 1, 2 | selected cover: a green ellipse under the cover's foot + 1 px green frame |
| Unit health pips | 1, 5 | ProgressBar and slider fill: segmented green pips |
| Minimap tab: yellow three-peak glyph beside a hazard tab | 2, 4, 8 | main menu mark (the three peaks animate as a signal) and the rail foot hazard tab |
| Resource counters (icon + green number) | 1, 2, 8 | progress capsule (crystal mark + green `n/m`), scores |
| Protoss timer nose | 7 | playtime cartouche in the banner sweep |
| Zerg ribbed tendril | 6, 8 | seam between list and page, scroll bar thumb, empty page frame |
| Red lamp pairs on the console top | 2, 5 | filter-active mark (a red lamp), lamps on the title band |

## Material & FX plan

`art/sprites.py` white masks (2 px per DIP, fixed seed), stacked the same way in the previews and the XAML:

- Terran: `plate-grime-dark` / `plate-grime-lit` (mottled grime, scratches, flecks) and `plate-seams` / `plate-seams-lit` (panel cut lines, lit chamfer, bolts) on every chassis surface (`LocalMetalTemplate`, a quieter variant under the Settings tree); `grille-dark` / `-lit` vents; `metal-grain` on small plates.
- Screens: the list, the description, the screenshots and the Settings body are recessed wells (`LocalScreenTemplate`: bezel, faint 1-in-3 CRT lines, vignette) set into a gunmetal deck, so the machine surrounds the screens as on the console.
- Protoss: `enamel-cloud`, `enamel-scan`, `enamel-grooves` / `-lit` inside the metadata panel and the menu boards.
- Zerg: `tendril-*` (a ribbed tube bundled with a thin one, veins), `tendril-h-*`, `creep-*` for the empty page, `flesh-veins` / `flesh-wet` for larger flesh surfaces.

Hazard stripes, bevels, the gold sweep, lamps and gems are vectors.

## Signature levers

| Lever | Choice |
|-------|--------|
| Hero banner transition | banner fades to black, then the gold sweep rail with the timer nose and gem studs |
| Play button | command cell + gunmetal `PLAY` plate (above) |
| Metadata container & group break | Protoss enamel panel: deep blue `#01132B`, 1 px inlay `#13476D` inset 3 px, gold corner caps; groups split by a double inlay line with a small cyan gem in the middle |
| Chip & score | chips are wire tiles (black, 1 px dim-green frame, unit-white text; hover lights the frame); scores are resource counters (a small crystal / gas / supply glyph + green tabular number) |
| Row & cover selection | wire tile row; selection-circle ellipse under covers; hover = 1 px gunmetal-lit frame |
| 28x28 close plate | a command cell: black square in a gunmetal bevel with the white X ring (the `Stop` glyph); hover turns the ring flesh red |

## Popup menus (7 levers)

Panel: Protoss enamel board, 1 px gold outer rim, inlay line inside. Highlight: a lit-blue `#063672` wash sweeping in from the left with a 2 px gold tick. Group break: inlay line with a centred gem. Icon hover: icons lift to unit white. Shortcut: pale-yellow Michroma small caps on a black lozenge (the timer lozenge). Submenu mark: a small yellow ring arrow. Marked rows: checked = green wire tick; Exit (`Alt+Q`) = flesh red wash with white text.

## Motion

- fast 100 ms (glyph light, press drop), base 180 ms (washes, frames), slow 360 ms (selection circle grow, gold sweep sheen).
- One easing: `CubicEase EaseOut` (mechanical, settled). Screens "power on": a 2-step opacity flicker (`DiscreteDoubleKeyFrame` 0.6 -> 1) the first time a black screen frame lights (row selection, focus).
- Entrance: from the left (the console's reading order). Stagger 60 ms on the mark's three peaks.
- Ambient loops: the open main menu signal and the running warp pulse only.
- Running = **Protoss warp-in cyan** (`#5FC4E0` frame, a cyan-white sweep while launching, 3 s breathing pulse while running), distinct from yellow Play, green selection and blue hover.

## Brand

- Name: **Trinary** (three races, one machine). Not an official title.
- Mark: a command-card ring with three inward talons at 120 deg (Terran wedge, Protoss blade, Zerg claw drawn as one shape), in `art/mark.svg`; reused in the Settings title band and the empty page.
- `GameBannerTintBrush`: Protoss deep enamel `#01132B`.

## Restraint & anti-slop

- Quiet: list rows at rest (bare text on black), grid ground (black), metadata prose (unit white on enamel), Settings body.
- Yellow appears only on actionable round glyphs and the mark. Flesh appears only on the seam, scroll thumbs, danger and the empty page. Gold only on the banner sweep, menu rims and metadata corner caps.
- Forbidden: neon cyan glow borders on everything, `// SYSTEM` micro-labels, generic L-bracket corners, chamfered boxes on every panel, map art or unit sprites, the StarCraft logo or its letterforms.
