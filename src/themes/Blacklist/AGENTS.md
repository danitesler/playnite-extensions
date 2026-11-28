# Blacklist — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0) inspired by the menus of **Need for Speed: Most Wanted (2005)** (EA Black Box, PC). The game has two UI skins and the theme mixes them:

- the **in-game amber skin** (pause, Options, World Map, SMS, GPS dialogs): amber type and glyphs, amber-brown panels, black and amber hazard stripes on header bands and dialog title bars, amber L brackets in the corners of panels and selections, a solid amber plate for the selected button;
- the **frontend street skin** (main menu, options carousel, controls grid): black, warm off-white type, olive-grey hints, `#242424` cells, lowercase blackletter screen titles.

Square corners everywhere. Dark only (the game has no light UI).

**Unofficial fan theme.** No EA assets: the mark, the stripes and the brackets are drawn for this theme, the icons are Phosphor. The game's fonts are not shipped (see Tokens). Need for Speed and Need for Speed: Most Wanted are trademarks of Electronic Arts. Notice: `info/NOTICE-Blacklist.txt`.

The name is the game's Blacklist, the list of 15 rivals the player climbs.

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

## Sources

[`RESEARCH.md`](RESEARCH.md): the wiki captures and video frames the colors were sampled from, the sampled values, the font identification, the Phosphor icon set and the gaps (frame ids not recorded, fonts identified by forum notes and by eye).

## Tokens (`src/tokens.css`)

| Token | Key | Used for |
|-------|-----|----------|
| `mw-page` 0c0a06 | `WindowBackgourndBrush`, `ContentBackgroundBrush`, `NormalBrushDark`, `ScrimBrush` | The darkened city behind the panels |
| `mw-shell` 050301 | `ShellBackgroundBrush`, `InputBackgroundBrush`, `TopPanelSearchBoxBackgroundBrush` | Stripe black: rail, input cells |
| `mw-bar` 17120a | `TopPanelBackgroundBrush`, `PopupBackgroundBrush`, `TooltipBackgroundBrush`, `WindowTitleBackgroundBrush`, `CheckBoxCheckMarkBkBrush` | Header band, menus, title plates |
| `mw-panel` 271f0f | `NormalBrush`, `ButtonBackgroundBrush`, `ExpanderBackgroundBrush`, hover fills | Amber-brown list panel |
| `mw-panel-raised` 33280f | `HoverBrush`, `ButtonHoverBackgroundBrush` | Raised header panel |
| `mw-select` 34240c | `ListItemSelectedBrush`, `MenuItemHoverBrush`, `ToggleButtonCheckedBackgroundBrush` | Selected row or cell |
| `mw-amber` f9ac43 | `GlyphBrush`, `SelectedBrush`, `FocusBrush`, `TabItemIndicatorBrush`, `HeadingForegroundBrush`, `ButtonForegroundBrush`, `MainMenuButtonBackgroundBrush` | Amber type, glyphs and brackets |
| `mw-amber-strong` / `-press` | `PrimaryButtonBackgroundBrush` / `ButtonPressedBackgroundBrush` | The selected Yes plate |
| `mw-stripe-bright` 6e4f20 | `HazardStripeBrush` | Hazard stripes |
| `mw-edge` 4c3818, `mw-rule` 3a2b12 | `NormalBorderBrush`, `InputBorderBrush`, track keys / separators | Panel edges, rails, rules |
| `mw-text` / `-dim` / `-bright` / `mw-ink` | `TextBrush` / `TextBrushDarker` / `SelectedForegroundBrush` / `TextBrushDark` | Off-white body, olive-grey hints, bright selected text, ink on amber |
| `mw-lime`, `mw-heat`, `mw-red` | `PositiveRatingBrush`, `MixedRatingBrush` + `WarningBrush`, `NegativeRatingBrush` + `DangerBrush` | Rap Sheet lime, heat yellow, redline |

Radii are 0 except `CornerRadiusSmall` (2, the key boxes); `CornerRadiusFull` is 0, so no control can turn into an oval. `FrameThickness` is 3 (the 4px bracket stroke at 1080p, scaled by 2/3).

Fonts: `FontFamily` = bundled Orbitron (`./Typography/#Orbitron`, Regular and Bold), then Eurostile, Eurostile Extended, Bahnschrift, Segoe UI. `HeadingFontFamily` (used for the game title only, set Bold) = bundled Orbitron, then Eurostile Extended, Eurostile, Bahnschrift, Segoe UI: the wide techno caps of the game's menu headings. It replaced a blackletter stand-in (UnifrakturMaguntia) for the frontend's lowercase screen titles, which read as off-brand. Section headings are bold body type in amber, as the amber panel headers.

New vocabulary entries (in `scripts/data/theme-keys.json`): `HazardStripeBrush` (Frames) and `HazardStripesTemplate` (Styles).

## Component spacing (`src/Common.xaml`)

Rows are 48px at 1080p, 32 here: `ButtonPadding` 16,6.5; `InputPadding` 8,6.5; menu, dropdown and list rows 30 tall (`MenuItemPadding` / `ComboBoxItemPadding` 8,5.5,14,5.5; `ListBoxItemPadding` 8,5.5); `MenuPadding` and `ComboBoxDropDownPadding` 4; group box 12 inside under a header band with 10,6 padding; `TooltipPadding` 10,6; `IconSize` 18; `GameBannerHeight` 340; pane widths 340 (details) and 280 (grid).

`Common.xaml` also holds the two pieces of chrome everything reuses: `CornerMarksTemplate` (four 10px L brackets, 3px stroke, in the host's Foreground) and `HazardStripesTemplate` (10px stripes every 20px at 45 degrees in the host's Foreground over its Background, a fixed path clipped to the host, up to 2600 x 64). `FocusVisual` is the brackets 4px outside the control.

## Shell

| File | What it draws |
|------|---------------|
| `Views/Sidebar.xaml`, `CustomControls/SidebarItem.xaml` | 44px stripe-black rail with a 1px brown edge; the main menu button is the amber icon block of the amber panel headers (44 x 40) holding `LocalBlacklistMenuMarkTemplate` (Common.xaml, also the top bar button): three ranked rows (pip and bar) in ink inside L brackets; hover locks the brackets in (scale 1.2 to 1, BackEase), open makes the list climb a rank (the bottom row jumps to the top, the others step down) and the top bar takes a hazard stripe whose diagonals scroll until the menu closes, a 6px hazard band under it; items 44 x 40 with 16px olive glyphs (a fixed 14,12 plate padding and no `IconPadding`, so the 16 x 16 content area never collapses), the current one amber inside a 32px bracket box |
| `Views/TopPanel.xaml`, `CustomControls/TopPanelItem.xaml` | 56px header band closed by a 6px hazard band (hidden with "panel separators"); 260 x 32 search cell; glyph buttons, olive at rest, amber in brackets when on; progress is a 200x40 corner-marked capsule at the right (stretching amber brackets, mono n/m, 3px foot meter, square cancel key) |
| `DerivedStyles/MainWindowStyle.xaml` | 44 x 32 window buttons, amber on hover, close hovers redline red |
| `DerivedStyles/StandardWindowStyle.xaml` | Dialogs: a 36px hazard-striped title bar with the title and the caption buttons on dark plates |
| `Views/Library.xaml` | Game art behind the top bar and the views only while Playnite's "Use game background image as window background" is on, at full strength: Playnite's darken and blur are the only treatment (no theme scrim, tint or mask). The top bar, side panels and game pages go see-through then; the banner collapses (repo rule "Window background"). |
| `Views/FilterPanelView.xaml`, `Views/ExplorerPanel.xaml` | The World Map's list panel: amber-brown fill, bold amber field labels |

**Settings chrome.** Title bar raised to 36px (caption and content offset 36), same hazard stripes, dark title plate and caption plate, a 1px brown rule under it; the title is the section name via `LOCSettingsLabel`. Section list (`DefaultControls/TreeView.xaml`): 30px rows on the stripe-black rail, olive type at rest; hover = amber-brown panel plate with bright type and a half-lit 8px amber square (the panel-heading bullet); selected = the dark selected cell under four amber L brackets (`CornerMarksTemplate`), amber type and the full square; children under a 1px brown line; width 256 (Settings), 280 (Add-ons).

## Game page

Skeleton and metadata pane as in `../AGENTS.md`: Steam screenshots in the left column above the description, banner spacer scaled with `HeroArt` through `MathConverter` (100/340 details, 72/340 grid). Differences: the title is in bold Orbitron face (33px, no stripe under it); section headings are an 8px amber square bullet and bold amber text; the metadata pane is an amber panel with a 1px brown edge, amber L brackets on its corners and a hazard-striped title band across its top.

Empty state (no game selected): both overviews hide the page and show an empty slot of the amber list panel under a hazard-striped title band, `LOCErrorNoGameSelected` in bold amber inside L brackets that blink, the stripes crawling; loops run only while it shows. The page root is opaque (`ContentBackgroundBrush`) so the banner fades to it with a plain gradient (no `OpacityMask`); library art (now under a plain radial gradient, no mask) no longer shows behind the game page.

## Components

| Playnite file | Most Wanted element |
|---------------|---------------------|
| Button, ToggleButton | GPS dialog Yes / No: panel fill and bold amber type; hover adds the brackets; pressed and default are the amber plate with ink |
| PlayButton | The selected Yes plate. Hover: full amber plate fades in (0.1s), the L brackets snap in from 20% outside (0.12s), a 6px hazard strip appears along the bottom edge and crawls (one period per 0.6s) while the brackets breathe; leaving fades back in 0.15s; pressed is its own plate. Joyride port (idle only): the plate lifts 2px up-left off a 3px hard black shadow, pursuit-blue and red roof-lamp glows double-flash behind it (1.2s loop), press slams onto the shadow; launching also sweeps a blue then red light bar behind the plate (1.2s) |
| TextBox, PasswordBox, ComboBox, SearchBox | Frontend controls cell: black with a brown edge; amber edge and brackets while focused |
| CheckBox, RadioButton | Square boxes; checked is the amber plate with an ink tick; the radio is a square with an amber square (nothing in the game is round) |
| Slider | Video options: 4px rail, amber fill, an off-white 6 x 18 bar as thumb |
| ProgressBar, ScrollViewer | Amber fill on the brown rail; 6px amber scroll thumb on a 2px rail line |
| Menu, ContextMenu, ComboBox items, ComboBoxList, FilterSelectionBox | Amber GPS/SMS box (`LocalBlacklistPanelTemplate`: square dark box, 7px hazard-striped header band over 1px amber rule, four amber L corner brackets), 30px rows inverting to solid amber plates with a 6px left hazard stripe tab and dark-ink text, 4px hazard-stripe group breaks, prompt-bar black key boxes, redline crimson Exit plate with white text, square amber checked box. |
| TabControl | Panel header switch: bold olive titles, the current one amber over a 3px amber bar |
| GroupBox | Dialog: hazard-striped title bar with the title on a dark plate, amber-brown body |
| GridViewItemStyle | Selected: static 1px amber outline and L brackets. Hover: dim outline fades in and dimmer brackets (0.7) snap in from 14% outside in 0.12s, breathing while hovered; fades out in 0.15s |
| GridViewItemTemplate (+ GridTileButton) | Cover hover controls as 40px square plates (Play the amber plate with ink) with monoline angular glyphs (`IconPlay` a double chevron like the carousel arrows, `IconInfo` a squared i, `IconDownload` an arrow over a bar, in `Media.xaml`); shade fades in, buttons rise 8px and scale 0.9 to 1 with a hard ease-out (0.16s, Info 0.05s later); hover snaps brackets around the plate |
| ToolTip | Prompt-bar plate with a 3px amber tab |
| Running game (`RunningIndicatorBrush` = `--mw-blue`, the pursuit cooldown blue) | the pursuit light bar in cooldown blue, square: a hard-edged double block (two light-bar heads, `RunningScan`) crosses details rows, list rows, covers and the slab. **Launching:** the blocks cross in 1.1s (1.6s loop), a segmented foot (6px cells) fills in step and two lamps flash in turn as the heads land. **Running:** the foot stays full, the frame breathes 0.65 to 1 and the two lamps swap slowly like parked light bars (2.4s). The slab holds a 0.5 scrim over the blue plate (breathing 0.22 to 0.42 while running); hover on RUNNING (button only, `Self`) swaps the label for Cancel, and the hazard strip, hover plate and corner brackets (`HoverFx`, `BracketPulse`) are off while launching or running. The amber outline and brackets on covers and rows stay outside the blue frame. |

## Previews

`art/preview-details.html` and `art/preview-settings.html` are 1280x720 HTML replicas (colors as `var(--mw-*)` from `src/tokens.css`, the XAML's sizes and chrome), generated by `art/previews.py` (icons are read from `src/Media.xaml`, no network) and rendered to `art/screenshot-details.png` and `art/screenshot-settings.png` by `.\scripts\take-screenshots.ps1 -Extension blacklist`. They are not Playnite captures. The details view draws the top bar in `Views/TopPanel.xaml` order (search, icon-only view switches and list tools, filter, notifications); the settings preview is Playnite's Settings window (title bar, section tree, Appearance / General page, Save then Cancel). The action row is Play (amber plate, text) with More and Edit as equal 40 x 40 icon-only squares (Edit always visible); ComboBox values keep 30px clear for the chevron. Sample game, studio and settings labels are fictional or Playnite's own.

Motifs drawn: black and amber hazard stripes (header band, title bars, group headers, the pane title); amber L brackets (current rail and top-bar item, hovered buttons, focus, the metadata pane); the 3px amber bar and dark fill of the selected row; the bold Orbitron game title (33px); the solid amber plate with dark ink (Play, Save).

Fonts: the previews name Orbitron, the face the theme bundles in `src/Typography/` (Orbitron is wider than Eurostile, so long labels run wider than in the game). 

## Deviations

- No `OpacityMask` on banner or library art: masked art behind animated controls leaves dark boxes on scaled displays; the fades are plain gradients to the page color.
- Motion timings are chosen, not measured; no source documents the game's menu animation (RESEARCH.md -> Motion).
- No grunge, ink splatter or graffiti textures, and no olive/sepia color grading of the library art (WPF has no cheap grading).
- The frontend's blackletter screen titles are not reproduced; the game title uses the bold Eurostile-style face of the menu headings. WPF cannot change the case of bound text, so titles keep their case.
- The game's amber panels are translucent over the moving city; here they are flattened onto the near-black page.
- Menus print labels in amber as the amber skin does; Playnite's PNG menu icons stay olive-grey.
- No button prompt bar (Playnite has no such strip); its hazard tail appears on the dialog title bar and under the top bar.

## Not verified yet

- Hover and empty state in Playnite at 125% and 150%: Play brackets and strip (the brackets draw 4px outside the button), cover brackets (6px outside the tile, clipped when grid spacing is small), the hazard strip crawl, ThemeModifier recolour of the brackets and stripes (`SelectedBrush`, `HazardStripeBrush`, `ShellBackgroundBrush`).

- Everything in a real Playnite: the build and validation pass on Linux, but the theme has not been run in the app.
- Hazard stripes on hosts taller than 64px or wider than 2600px (they stop there).
- Bracket placement around covers with small item spacing (the brackets sit 6px outside the tile).
- Sidebar at Top, Bottom and Right.
- Add-on sidebar icons (not just Library and Statistics) are visible at 16 x 16 in the rail.
- The Settings tree (`TreeView.xaml`) was written for the current preview; it has not been seen in Playnite.
