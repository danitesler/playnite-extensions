# Tumbleweed — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0) inspired by the menus of **Red Dead Redemption** (2010; the 2023 console and 2024 PC ports keep the same interface). It is not the RDR2 look. Tumbleweed follows RDR1's rules: pure black pages, one maroon for titles and the pause stack, a grey text ramp where **selection turns grey text white** (no frames, no underlines), flat 2px grey rules, prompt keycaps, and the red-and-black duotone the game lays over the world behind every menu. Square corners, no gradients except the banner fade.

**Unofficial fan theme.** No Rockstar assets: the paint splash, torn bar ends and the tile mark are original paths; icons are Phosphor. The game's title face (Chinese Rocks, Typodermic: free for desktop use, not embeddable) is not shipped; the theme bundles Rokkitt ExtraBold (OFL, a heavy slab close to the RDR2 logo lettering) in its place, with Anton (OFL) behind it for Cyrillic. The body face is a light condensed sans the game never names; the theme bundles Oswald Light (OFL). Both are in `src/Typography/`. Rockstar and Red Dead Redemption are trademarks of Rockstar Games.

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

## Sources

Reference notes, measurements, and asset sources are documented in [`RESEARCH.md`](RESEARCH.md).

## Tokens (`src/tokens.css`)

| Token | Key | Used for |
|-------|-----|----------|
| `rdr1-black` 000000 | `WindowBackgourndBrush`, `ShellBackgroundBrush`, `ContentBackgroundBrush`, `ScrimBrush`, `MainMenuButtonForegroundBrush`, `ArtTintBrush` | Page; the main menu glyph is black ink on the paint |
| `rdr1-panel` 0a0a0a | `MainColorDark`, `PopupBackgroundBrush`, `TooltipBackgroundBrush`, `InputBackgroundBrush`, `TopPanelSearchBoxBackgroundBrush` | Black boxes, a step off the page |
| `rdr1-button` 1c1c1c / `rdr1-key` 383838 / `rdr1-key-pressed` 262626 | `ButtonBackgroundBrush`, `MainColor`, `PropertyItemBackgroundBrush` / `ButtonHoverBackgroundBrush`, `ThumbBrush`, `PropertyItemHoverBackgroundBrush` / `ButtonPressedBackgroundBrush` | Prompt keycap at rest (dimmed), full, pressed |
| `rdr1-key-glyph` cecece | `ButtonForegroundBrush` | Keycap glyph |
| `rdr1-text` a6a6a6 | `TextColor` | Resting rows (the game's 525252 is too dim for long lists; moved up a step) |
| `rdr1-text-dim` 6a6a6a | `TextColorDarker`, `CheckBoxBorderBrush` | Captions, idle glyphs |
| `rdr1-text-white` e6e6e6 | `TextColorDark`, `SelectedForegroundBrush`, `SidebarItemSelectedForegroundBrush`, `FocusBrush`, `GridViewItemSelectedBorderBrush`, `ProgressBarForegroundBrush` | Selection white |
| `rdr1-red` 800000 | `MainMenuButtonBackgroundBrush`, `PrimaryButtonBackgroundBrush`, `DangerBrush` | Paint splash, Play bar, close hover, the duotone wash |
| `rdr1-red-bright` a00000 | `HeadingForegroundBrush`, `PrimaryButtonHoverBackgroundBrush` | Section headings (console value of the maroon, holds at 24px) |
| `rdr1-red-glyph` b01818 | `GlyphColor`, `SidebarItemForegroundBrush`, `NegativeRatingBrush` | Pause-stack glyphs, checked boxes, current tab (the solid Dead Eye red: 800000 is too dark for 16px marks) |
| `rdr1-wash` 2a0000 | `SelectedBrush`, `ListItemSelectedBrush`, `MenuItemHoverBrush` | Behind a selected / highlighted row: the duotone shadow at half strength |
| `rdr1-rule` 4e4e4e | `NormalBorderBrush`, `TopPanelSeparatorBrush`, `InputUnderlineBrush`, `GridViewItemHoverBorderBrush` | The 2px rule |
| `rdr1-track` 222222, `rdr1-thumb` 898989, `rdr1-dot` bebebe, `rdr1-track-on` 636363 | scroll, slider and progress keys | Options scroller and slider |
| `rdr1-edge` 2e2e2e | `PopupBorderColor`, `WindowPanelSeparatorColor`, `MenuSeparatorBrush` | Popup edge, metadata group rules |
| `rdr1-mixed` b67d4d | `MixedRatingBrush`, `WarningBrush` | Dead Eye sepia |

`ArtTintBrush` is a new shared key (Shell group in `scripts/data/theme-keys.json`): the dark tint over banner and library art (black; it was the maroon duotone wash, which turned the art red). Radii are all 0, so the repo rule against `CornerRadiusFull` on non-square controls holds by construction; `CornerRadiusFull` stays defined as 0 for plugins that read it. `FrameThickness` is 2 (the rule width).

## Component spacing (`src/Common.xaml`)

Options rows on a 53px pitch at 1080p become 34-35 here (`ButtonPadding` 16,7; `InputPadding` 8,7); menu and list rows 30 tall; `GroupBoxHeaderFontSize` 22; `IconSize` 18; `GameBannerHeight` 360, `GameDetailsPaneWidth` 300, `GridDetailsPaneWidth` 300.

## Shell

| File | What it draws |
|------|---------------|
| `Views/Sidebar.xaml`, `CustomControls/SidebarItem.xaml` | 44px black rail; an original maroon paint splash (70 x 68 path, spills 26px over the top bar's padding) behind a 44 x 56 main menu button with a black glyph; items 44 x 40, 16px glyphs in the pause stack's red, white when current, grey on hover. Right / Top / Bottom: no splash, the main menu is a plain red tile. Main menu mark: `LocalTumbleweedMenuMarkTemplate`, a revolver cylinder; hover clicks it one chamber round (a kick back, then 60 degrees with a short overshoot), open loads a round into the top chamber and closes a breathing dead eye ring around it until the menu closes. |
| `Views/TopPanel.xaml`, `CustomControls/TopPanelItem.xaml` | 56px transparent bar closed by the flat 2px rule (inset 24px); search box = black box on a rule; tab glyphs dim grey, white on hover, red when current (store tab rule); progress is a 200x40 black box on the rule at the right (revolver cylinder clicking round, poster n/m, 3px foot meter, square cancel key) |
| `DerivedStyles/MainWindowStyle.xaml`, `WindowBarButton.xaml` | Window buttons as prompt keycaps that appear on hover; close hovers maroon |
| `Views/Library.xaml` | Game art behind the top bar and the views only while Playnite's "Use game background image as window background" is on, at full strength: Playnite's darken and blur are the only treatment (no theme scrim, tint or mask). The top bar, side panels and game pages go see-through then; the banner collapses (repo rule "Window background"). |
| `Views/FilterPanelView.xaml`, `Views/ExplorerPanel.xaml` | Black side panels, labels in the title face like the Options category stack |

**Settings chrome** (`DefaultControls/TreeView.xaml`, `DerivedStyles/StandardWindowStyle.xaml`, `WindowBarButton.xaml`): the Settings section list is the Options page's list, 30px rows in the body face with the expander caret moved to the right so the left owns the selection arrow. Hover is the pointer-aid veil with a white label and the arrow at 40%; selected is a duotone-wash plate whose right end is torn like the game's header bars, a white label and the red Options-row arrow fully lit. Children sit under a 2px rule. The title band is 44px: the title sits on a maroon header bar that runs in from the window edge and ends in a torn ragged cut (fixed 12px wide, so the bar stays content-sized), in the title face in selection white, with the flat 2px grey rule closing the band; caption buttons are 44x40 keycaps.

**Page sprites** (`art/rdr-sprites.py` writes `Images/fx/rdr-*.png`, brushes in `Common.xaml`; the Play button's are in `art/play-sprites.py`): drawn from the game's own menus, which are black first. The page (`Views/Library.xaml`, and under the content of every Settings / dialog window in `StandardWindowStyle.xaml`) carries film dust, hairline scratches and a few red flecks in neutral grey (`rdr-dust.png`), nothing warm or woven. The top bar's and the title band's closing rule is a chalk line drawn by hand, tapered at both ends (`rdr-rule.png`). Red ink spatter, dry-brush stipple, is thrown in from the top-left corner behind the hamburger's paint splash (`rdr-spatter.png`, `Views/Sidebar.xaml`; hidden with the splash). Fields and dropdown boxes are the menus' dark-grey plates (`InputBackgroundBrush` = `rdr1-button`) with a ragged dry-ink top edge (`rdr-edge.png`), a faint plate grain (`rdr-plate.png`), and on keyboard focus or an open dropdown a hand-inked crimson outline (`rdr-ink-h/v.png`). The details game page, the filter and explorer side panels and the Settings section list paint nothing of their own (transparent), so the page's dust shows through them. Every popup menu, the hamburger menu and dropdown lists stand on the black box with the same dust, a small corner of red ink spatter bottom right, the maroon top bar in the Play slab's dry-brush grain, a chalk rule under it and for group breaks (no maroon stub), and the highlighted row's wash carries the grain too. The hamburger's splash carries the Play slab's dry-brush grain in its own shape. Everything tiles exactly or is drawn once, takes no clicks, and nothing in it animates. An earlier warm leather and stitching set (brown, woven, stitched) was dropped: it lost the black.

## Game page

Skeleton and metadata pane as in `../AGENTS.md`: Steam screenshots in the left column above the description, banner spacer scaled with `HeroArt` through `MathConverter` (110/360 details, 76/360 grid). Differences: the banner gets a dark tint (`ArtTintBrush`, black, at 60%) before the fade; the title is in the title face in selection white with no underline; every section heading (description, notes, screenshots, game details) is maroon over a full-width 2px rule; the metadata pane has no box (an Options column); Play is a maroon bar with torn ends.

Empty state (no game selected, both overviews, shown when `{Binding Game, FallbackValue={x:Null}}` is null): a torn maroon header slab carrying `LOCErrorNoGameSelected` in the title face, two paint drips hanging from it and the flat 2px rule under it, centered. The drips lengthen and recede slowly (plain `Height` loops in their own style, removed on exit, so nothing runs once a game is selected). The grid panel keeps its close button.

## Components

| Playnite file | RDR1 element |
|---------------|--------------|
| Button | The grey key of the Play slab family stretched to a label (Save, Cancel and every dialog button; same build as More / Edit): torn ends, grey dry-brush grain, the lighter grey wiped on from the left on hover, the darker key on press; a default button is the maroon slab with maroon wipe and red grain |
| ToggleButton, RepeatButton | Prompt keycap; checked toggle = duotone wash |
| GridViewItemTemplate (+ GridTileButton) | Cover hover controls. Play is the painted header bar (64 x 40 maroon slab, torn ends, white glyph, the same grain and hover ride as the game page's Play); Info a 40px prompt keycap with a 2px grey rule that turns selection white on hover. Shade fades in, controls rise 8px and scale 0.9 to 1 (0.16s, no overshoot), Info 50ms later; Play gets a fresh coat (brighter maroon wiped on from the left through a growing clip, 0.2s), Info lights its rule and keycap |
| TextBox, PasswordBox, SearchBox, ComboBox | Options value: dark-grey plate with a ragged dry-ink top edge on the 2px rule; the rule lightens on hover and turns white on focus, where the plate is outlined in hand-inked crimson (no mark at rest) |
| ListBox, DetailsViewItemStyle | Options rows: grey text, white + duotone wash when selected / highlighted |
| ContextMenu, Menu, ComboBox(Item), ComboBoxList, FilterSelectionBox | RDR1 square black weapons/store box (`LocalMenuPanelTemplate`: 5px maroon top bar with torn right cut over a flat 2px grey rule), 30px rows, torn-end duotone wash highlight with sliding Dead Eye red arrow and selection-white label, flat 2px grey rule breaks with a maroon stub, square dark-grey prompt keycaps, Exit on a solid maroon torn-end slab with selection-white ink (8.75:1), checked/chosen rows a square Dead Eye red box with white tick (docs/themes/menus.md) |
| CheckBox, RadioButton | Grey outline; checked fills (box) or rings (radio) in glyph red with a white tick |
| Slider | 2px track with a dot |
| ProgressBar | Weapons stat bar: white on dark, 6px |
| ScrollViewer | 2px track, 4px square thumb |
| TabControl | Store tab line: title face, current tab red |
| GroupBox | Options section: maroon title over the 2px rule |
| GridViewItemStyle | White 2px frame around the selected cover, rule grey on hover |
| PlayButton | Header bar ("ORGANIZE AND COMPARE") with torn ends, label in the title face at 20px. Painted grain over the straight middle (`Images/fx/play-grain.png`: dry-brush streaks, flaking paint, chipped top and bottom edges; the 6px torn ends stay clean). Hover: a copy of the slab in the brighter maroon is wiped across it from the left (clip rectangle, 0.24s) while the label steps 3px right, and five small riders (jointed silhouettes, all in the dim background rank, each at its own point of the stride, a deep and a half-way shade of the slab's maroon, never black) gallop across it over two layers of lighter-maroon drifting mist (`RidersLayer`: `play-riders-0..7.png` are eight frames of one gallop stride cross-fading over 1.6s, the riders crossing a 256px tile in 5s; `play-fog-far/near.png` 28s and 14s per tile; all in one Canvas so the button never grows; the named `RidersRun` storyboard loops only while the pointer is over the slab and is removed on exit; collapsed while launching or running). Leaving wipes the paint off in 0.2s and fades the riders in 0.12s; pressed fades in a dark-red copy. Sprites come from `art/play-sprites.py` (original art) |
| More / Edit (game pages) | `LocalGameActionKeyButton` (in `PlayButton.xaml`): the Play slab in grey. Torn ends, the grey dry-brush grain (`play-grain-grey.png`), the lighter grey wiped on from the left on hover with the glyph lighting to selection white, the darker key on press. No red |
| PropertyItemButton | Values link-style; chips as the store's price tags |
| Running game (`RunningIndicatorBrush` = `rdr1-wire`) | The telegraph, in a theme-made wire blue (the menus have no cold colour; the radar draws allies in blue). Every surface carries a wire tint, a frame and a dash-dot-dash (10, 3, 10px keys) in the game's flat square shapes (the Play slab keeps its torn ends); the selected outline and the red selection wash stay outside or under it. **Launching:** a paint swipe (`RunningScan`, a soft-tailed band with a hard leading edge, like the hover's fresh coat of paint) crosses the row, the cover or the slab in 1.15s, a wire line along the foot (a black tape along the cover's foot) fills in step with it, and as it lands the three keys tap in turn (1.6s loop, 0.45s rest). The slab holds a 0.5 black scrim over the wire plate so the swipe reads. **Running:** the foot line stays full, the frame breathes 0.72 to 1 and the keys tap slowly one after another over 3.2s; the slab's scrim breathes 0.22 to 0.42 (white label on the wire plate: 4.6:1 at worst). **Hover on RUNNING:** the label turns to Cancel and a second scrim fades in; the red hover wipe is off while launching or running, and the hover binding is `Self`. Selected rows and covers keep the white or maroon selection outside the wire frame. |

## Deviations

- The duotone is approximated by layering maroon and black over full-color art (WPF has no blend modes or cheap desaturation), so some hue survives.
- Resting text is a6a6a6, not the game's 525252; captions take 6a6a6a. The game's ramp fails contrast on a desktop.
- Lists add a dark red wash behind the selected row; the game relies on white text alone.
- The game title on the game page is the game's own face, Chinese Rocks Rg (`src/Typography/ChineseRocksRg-Regular.otf`, Typodermic, **not an open font and not licensed for redistribution**: supplied by the user for their own use; remove it and its name in `LocalPosterFontFamily` before any release unless Typodermic's license is in hand, the title then falls back to Impact), not Rokkitt: white with a thin dark outline (eight black copies at 1.5px and a soft shadow, the way Joyride stacks its poster titles; WPF text has no stroke), worn by the dark distress sprite `rdr-title.png` printed over the letters only; 42px with a 46px icon on both game pages. Section headings, tabs, Play and scores stay Rokkitt.
- Rokkitt ExtraBold stands in for Chinese Rocks (it is wider than the game's condensed face); WPF has no text-transform and it has lowercase, so headings show the case they are typed in. Titles, headings, the Play label, tabs and scores wear a dark outline (`LocalTitleOutlineEffect`: a zero-depth, 3px black shadow, since WPF text has no stroke).
- No ink-spray texture except the paint splash, the torn Play ends and the Play slab's grain.

## Previews

`art/preview-details.html` and `art/preview-settings.html` are HTML replicas (same tokens, sizes, icons and shell), rendered to `art/screenshot-details.png` and `art/screenshot-settings.png` by `.\scripts\take-screenshots.ps1 -Extension tumbleweed`. Anton and Oswald stand in for the title and body faces. Motifs: the maroon paint splash behind the main menu, pause-stack red glyphs on the black rail (white when current), flat 2px grey rules, the red duotone banner under a 37px selection-white title, maroon section headings over full-width rules, and a Play bar with torn ends (title face at `FontSizeLarge`, 140px) beside icon-only 40x40 More (gear) and Edit (pencil) keycaps, 8px apart, always visible. Combo boxes keep 30px clear for the chevron. They are not Playnite captures.

## Not verified yet

- Everything in a real Playnite: build and validation pass, but the theme has not been run in the app (built on Linux; no Windows here).
- The paint splash overflowing the rail (negative margin) over the top bar; sidebar at Right, Top and Bottom.
- Bundled Oswald Light and Anton rendering and text fit.
- The Play bar's torn-end paths following the hover / pressed fill.
