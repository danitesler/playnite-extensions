# Trinary — theme notes

## What this is

Dark Playnite **Desktop** theme, version 0.1.0, theme API 2.9.0, inspired by the in-game console of *StarCraft* / *StarCraft: Brood War* (Blizzard Entertainment) and its Remastered art. It mixes the three race consoles into one machine: Terran gunmetal is the chassis (rail, top bar, Settings title band, buttons, fields), Protoss enamel and gold carry the secondary navigation and popups (game list, side panels, Settings tree, scroll bars, menus, tooltips), and the whole game page is Zerg flesh. All three frame black screens. Unofficial: no game file, logo, unit art, wireframe, portrait or font (see `info/NOTICE-Trinary.txt`). Dark only.

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

## Sources

[`RESEARCH.md`](RESEARCH.md): eight user-supplied screenshots (original and Remastered Terran, Protoss and Zerg consoles), colors pixel-sampled with a scratch Pillow script, plus a close look at each race's surface texture. [`BRIEF.md`](BRIEF.md): lens (the diegetic bottom console), the race-per-job mix, source DNA, focal pieces, material plan, levers and motion.

## Tokens

All values are in `src/tokens.css`; `Constants.template.xaml` maps them.

| Token | Plays |
|-------|-------|
| `--screen` / `--screen-lift` / `--screen-line` | black wells: `WindowBackgourndBrush`, `ContentBackgroundBrush`, `GameOverviewBackgroundBrush`, `InputBackgroundBrush`, `PrimaryButtonBackgroundBrush`, `TextColorDark` / `ListItemHoverBrush`, search hover / hover frames |
| `--gunmetal` / `-deep` / `-bevel` / `-lit` / `-seam` / `-edge` | Terran chassis: `MainColor`, `ShellBackgroundBrush`, `TopPanelBackgroundBrush`, `ButtonBackgroundBrush` / `MainColorDark`, `ExpanderBackgroundBrush` / `HoverColor`, hover plates / `NormalBorderBrush`, lit bevels / seams, `WindowPanelSeparatorColor` / the brightest scratch (top lights, grime) |
| `--hazard`, `--lamp` / `-lit` / `-dim` | hazard tabs (`LocalHazardStripeBrush`), red lamps; `--lamp-lit` = `DataChangeNotifColor` (filter lamp), `NegativeRatingBrush` |
| `--unit-white` / `--unit-dim` | `TextColor` / `TextColorDarker`, idle glyphs |
| `--label` / `--label-dim` | the pale-yellow MENU label: `HeadingForegroundBrush`, `MixedRatingBrush` |
| `--command` / `-lit` / `-dim` | command-card yellow: actionable glyphs, Play, primary label, `WarningBrush`, `PrimaryButtonForegroundBrush` |
| `--wire` / `-lit` / `-dim` / `-deep`, `--resource` | green wireframe selection: `GlyphColor`, `SelectedBrush` (deep), `SelectedBorderBrush`, `FocusBrush` (lit), `ProgressBarForegroundBrush`, `CheckMarkBrush` / resource green numbers: `ValueAccentBrush`, `PositiveRatingBrush` |
| `--enamel` / `-deep` / `-lit` / `-glint`, `--inlay` / `-lit` | Protoss panels: `PopupBackgroundColor`, `TooltipBackgroundBrush`, `GameBannerTintBrush` (deep), `MenuItemHoverBrush` (lit) / inlay lines, `MenuSeparatorBrush`, metadata captions (lit) |
| `--gold` / `-deep` / `-lit` / `-pale`, `--gem` / `-core` | gold trim: `PopupBorderColor`, the sweep (`LocalGoldSweepBrush`), corner caps / `LinkBrush` (pale) / gem studs (`LocalGemFaceBrush`) |
| `--flesh` / `-deep` / `-lit` / `-crease`, `--blood`, `--ember` | Zerg tendrils, `ScrollBarThumbBrush` / `DangerBrush` (blood, white label 7:1) |
| `--warp` / `--warp-deep` | `RunningIndicatorBrush`: the running game, nothing else |

Radii: `ControlCornerRadius` 3, `CornerRadiusSmall` 2, `CornerRadiusLarge` 6 (enamel panels, menus), `CornerRadiusXLarge` 10. Type: Titillium Web Regular / SemiBold (body) and Michroma Regular (titles, labels, Play, Settings title), both bundled in `src/Typography`. Sizes 12 / 14 / 16 / 20 / 26.

## ThemeModifier

Edit constants keep the shared catalog (backgrounds, buttons, selection, inputs). Bevels, hazard, lamps, enamel, gold, gems, flesh and the warp colour stay in the theme as `Local*` brushes.

## Component spacing (`src/Common.xaml`)

Buttons 18,5 (32px); inputs 13,5,10,5 (the 13px left clears the green power tick); menu board 5px inset, rows 30px; group box 14,12; tooltip 10,6,10,7; `IconSize` 16; `GameBannerHeight` 224.

## Materials (`art/sprites.py` -> `src/Images/fx/`)

White-alpha masks at 2px per DIP, filled with theme brushes in XAML (`OpacityMask` + `ImageBrush`) and in the previews (`-webkit-mask`): `plate-grime-dark` / `-lit` and `plate-seams` / `-lit` (Terran plates: grime, scratches, panel cut lines, bolts; `LocalMetalTemplate`, `LocalMetalQuietTemplate`), `grille-*` (vents), `metal-grain`, `enamel-cloud` / `-scan` / `-grooves` / `-grooves-lit` (Protoss enamel), `tendril-*` / `tendril-h-*` (Zerg tube bundle), `creep-*` (empty page ring), `flesh-veins` / `flesh-wet` (spare flesh skin). Screens add 1-in-3 CRT lines and a vignette in XAML (`LocalScreenTemplate`, `LocalLibraryScreenTemplate`).

## Zerg tabs and tab pages

`art/zerg-tabs.mjs` post-processes both overviews: one Zerg screen behind the whole main column (tabs, then a tendril, then the page), tab pages and the media switch in the `LocalZerg*` styles of `Common.xaml`, 20px side inset on every page. Re-run it after anything regenerates the overviews (it skips files that already carry `ZERG-PAGE`). `art/gen-overviews.mjs` currently fails in `applyActionButtonsPosition` (`Missing DetailsHeroHeaderStack`).

## Shell

| File | What it draws |
|------|---------------|
| `Views/Sidebar.xaml`, `CustomControls/SidebarItem.xaml` | 44px textured gunmetal rail closed by a 5px bevel edge; the main menu is `LocalTrinaryMenuMarkTemplate` (Common.xaml, also the top bar's and `MainMenuButton`): the minimap tab's three yellow peaks on a black screen; hover raises the peaks in a 60ms stagger and lights the baseline, while open they run as a live signal with a green scan line; the foot carries a grille, a red lamp pair and a hazard tab; current item = black command cell with a yellow glyph powering on and a green status light on the rail edge |
| `Views/TopPanel.xaml`, `CustomControls/TopPanelItem.xaml`, `CustomControls/SearchBox.xaml` | 50px textured gunmetal strip closed by a 6px bevelled lip, three red lamp pairs under the window buttons; the search is a black screen with a green power tick and a green focus frame; filter mark = a 9x7 red console lamp; toggled view switch = black command cell with a yellow glyph; notifications count = green readout; `ProgressCapsule` = resource readout (crystal glint, green `n/m`, segmented health-pip meter, command-cell cancel) |
| `DerivedStyles/MainWindowStyle.xaml` | bare 46x32 caption cells (raised gunmetal on hover), close = a blood-red plate under the X |
| `Views/Library.xaml`, `Views/LibraryDetailsView.xaml` | one black CRT screen behind the three views (`LocalLibraryScreenTemplate`); in the details view the list is a Protoss screen (`LocalProtossScreenTemplate`) in a 6px enamel surface (`LocalEnamelSurfaceTemplate`), beside a 26px Protoss pylon (`LocalPylonTemplate`: gold edges, lit groove, gem studs; moves left with `DetailsListPosition` Right); everything drops away under window art |
| `Views/SearchView.xaml`, `FilterPanelView.xaml`, `ExplorerPanel.xaml`, `MainWindow.xaml` | filter and explorer panels on deep Protoss enamel; search results select as the green wire tile |

## Game page

`art/gen-overviews.mjs` writes both overviews (then `scripts/game-page-breakpoints.mjs`). Purely Zerg. The page is a living flesh deck (`LocalFleshDeckTemplate`: mottle, sinew ridges with lit edges, veins, wet highlights). The banner sits on a black base, solid to the header, then fades over its last 20% into the deck under a black scrim. Title: Michroma 22px (grid 18px) unit white over a hard black drop, the icon in a Zerg socket (`LocalZergSocketTemplate`). Play is a Zerg socket on a flesh plate (`PlayButton.xaml`); More and Edit are 40x40 Zerg sockets (`LocalGameActionSocket`). Screenshots, description and notes sit in a Zerg screen (`LocalZergScreenTemplate`: black in a flesh rim, a thin tendril over its top edge) with fleshy heading plates (`LocalZergLabelPlate`); the metadata is another Zerg screen with tendril breaks (`LocalZergBreakTemplate`), pale-flesh captions, play time and install size in resource green, and larva-egg score readouts. Empty page: a breathing ring of Zerg tendrils around the slowly turning mark, the caption as a pale-yellow Michroma label over a tendril break. Grid side panel close: a 28x28 Zerg socket, blood red on hover. Pane position: `GameDetailsPanePosition` Right / Left / Center / Stretch.

## Components

| Playnite file | Component |
|---------------|-----------|
| `DefaultControls/Button.xaml`, `ToggleButton.xaml`, `RepeatButton.xaml` | gunmetal plates (grain, lit top edge, seam); the default button is a command cell with a yellow label; checked toggle = green wire tile |
| `DefaultControls/TextBox.xaml`, `PasswordBox.xaml` (+ `LocalTrinaryFieldTemplate`) | black screen in a gunmetal collar, green power tick, green focus frame flickering on |
| `DefaultControls/ComboBox.xaml`, `CustomControls/ComboBoxList.xaml`, `FilterSelectionBox.xaml` | the same field with a 32px cap holding the yellow ring-and-wedge, turning while open; Protoss board |
| `DefaultControls/ContextMenu.xaml`, `Menu.xaml` | Protoss enamel board (gold rim, inlay line), lit-enamel highlight with a gold tick, gem breaks, black lozenge shortcuts, yellow ring submenu arrow, green check, Exit in blood red; 24 command-card menu icons (`art/menu-icons.json`) |
| `DefaultControls/CheckBox.xaml`, `RadioButton.xaml` | black wells; green wire tick / command-yellow dot |
| `DefaultControls/Slider.xaml`, `ProgressBar.xaml` | segmented green health pips in a black well; gunmetal grip thumb |
| `DefaultControls/ScrollViewer.xaml`, `Thumb.xaml` | Protoss enamel pill thumbs on a deep enamel track with an inlay edge (gold rim while hovered or dragged) |
| `DefaultControls/TreeView.xaml` | rows on an enamel surface, lit-enamel hover with a gold tick, green wire-tile selection, gem expander wedge |
| `DefaultControls/ToolTip.xaml`, `GroupBox.xaml`, `TabControl.xaml`, `Expander.xaml`, `ListBox.xaml` | enamel tooltip; enamel panel with a Protoss label plate; gunmetal tab strip with wire-tile selection; gunmetal expander with the yellow ring chevron; wire-tile list selection |
| `DerivedStyles/StandardWindowStyle.xaml`, `WindowBarButton.xaml`, `HighlightBorder.xaml` | Settings title band in black metal (`LocalMetalDeepTemplate`: hazard tab, mark cell, Michroma title, vent, lamps), body as a Protoss screen in an enamel frame; caption cells with a blood-red close |
| `DerivedStyles/PlayButton.xaml` | Zerg socket + flesh plate, yellow ring glyph and Michroma label, hover underline and breathe; warp-cyan fill while launching or running |
| `DerivedStyles/DetailsViewItemStyle.xaml`, `DefaultControls/ListView.xaml` | rows: screen-lift hover; green wire tile with a growing lit bar; warp frame and three stepping pips while running |
| `DerivedStyles/GridViewItemStyle.xaml`, `GridViewItemTemplate.xaml` | covers lift on hover; the green selection circle under the selected cover; 48x48 command-cell Play / Info |
| `DerivedStyles/PropertyItemButton.xaml` | pale-flesh links; chips as black tiles in a flesh frame, ember on hover |
| `DerivedStyles/*GroupStyle.xaml` | Protoss label plate, green count, inlay rule |

## Previews

Signature motifs drawn: textured gunmetal rail and top bar (cut lines, bolts, grilles, lamps, hazard tab), the minimap-peaks mark, command-cell rail and view switches, the resource-readout progress capsule, the list as a framed CRT screen, the Zerg tendril seam, the hovered Play command cell, the Protoss gold sweep with nose and gems, the description screen on the gunmetal deck, the enamel metadata panel with gold caps and gem breaks, resource-counter scores, wire-tile chips, the green wire selection and warp-cyan running row; in Settings the hazard-and-mark title band with lamps, the gunmetal section tree with the wire-tile selection, the recessed screen body, the field signature (power tick, green focus frame, yellow ring dropdown cap), health-pip slider, the Protoss dropdown board and the Zerg tendril over the button bar. The game list, banner and screenshots are invented placeholders (gradients), not game art. Stand-ins: none (Michroma and Titillium Web are the real bundled faces).

## Deviations

- WPF cannot uppercase Playnite's own strings and Michroma has no small caps, so labels are mixed case (the console's labels are capitals).
- Playnite's Settings button bar is its own content, so the preview's gold rail over it is not drawn in XAML.
- Group headers restate the HeadingTextBlock look on BaseTextBlockStyle (their style needs the LOCNone triggers and cannot base on a Common.xaml key).

## Not verified yet

- TODO after build, tests and the live run.
