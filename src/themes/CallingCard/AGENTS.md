# Calling Card — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0, Playnite 10.45+) after the **Persona 5 menus** (Persona 5, Royal, and the spin-offs Strikers and Tactica, which keep the same language). Dark only. Three colors: ink plates, paper text, one screaming red for whatever is current, plus the blue sliver Tactica offsets behind the current command. The signature shape is the **slanted plate**: a parallelogram tilted 12 degrees behind the current item, with a second plate dropped behind it. Minimal on purpose: no collage art, no ransom-note lettering; the plates, edges, halftone and type carry the look, and motion stays small (a pop, a slash, a wobble) and only while the pointer is on something.

**Unofficial fan theme.** Not affiliated with or endorsed by ATLUS or SEGA. No game files, logos, fonts or artwork are included (`info/NOTICE-CallingCard.txt`). The star mark, plates, sawtooth edge and halftone are drawn for this theme.

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

**Intended layout: the sidebar on the left** (Playnite's default; repo rule). Right mirrors it; top and bottom are fallback strips.

## Sources

Reference notes, measurements and asset sources (Persona 5 Tactica / Strikers / Royal store screenshots, the confidant-screen analysis, Heroicons, Playnite Default) are in [`RESEARCH.md`](RESEARCH.md). `src/tokens.css` tags each value with its capture (`[P5T]`, `[P5S]`, `[P5R]`, `[P5C]`, `[eye]`).

Fonts: the menus' lettering is custom art. `HeadingFontFamily` is **Impact, Haettenschweiler, Arial Black** (Impact ships with Windows, the closest heavy condensed face); body text is Segoe UI.

## Tokens

`src/tokens.css` keeps this theme's own names (`red`, `echo-blue`, `ink`, `paper`, `hp-teal`, ...). Mapping (full list in `src/Constants.template.xaml`):

| Token | Keys |
|-------|------|
| `red` | `GlyphColor`, `SelectedBrush`, `ListItemSelectedBrush`, `MenuItemHoverBrush`, `PrimaryButtonBackgroundBrush`, `ButtonPressedBackgroundBrush`, `ToggleButtonCheckedBackgroundBrush`, `TopPanelItemCheckedBackgroundBrush`, `MainMenuButtonBackgroundBrush`, `GridViewItemSelectedBorderBrush`, `PropertyItemHoverBackgroundBrush`, `TabItemIndicatorBrush`, `NegativeRatingBrush` |
| `echo-blue` | `SelectedBorderBrush` (the sliver behind the current plate), `FocusBrush` |
| `ink` / `ink-soft` / `coal` / `soot` | `WindowBackgourndBrush`, `ShellBackgroundBrush`, `PopupBackgroundColor` / `ContentBackgroundBrush`, `ButtonBackgroundBrush` / `MainColor`, `InputBackgroundBrush`, `ExpanderBackgroundBrush` / `ListItemHoverBrush` |
| `paper` | `TextColor`, `TextColorDark` (text on red), `PopupBorderColor`, `FrameBrush`, `ButtonBorderBrush`, `ButtonHoverBackgroundBrush`, `TooltipBackgroundBrush`, `PropertyItemBackgroundBrush`, `TopPanelItemHoverBackgroundBrush` |
| `fog` / `smoke` / `ash` | `TextColorDarker` / `NormalBorderBrush`, `InputBorderBrush`, `ScrollBarThumbBrush` / `WindowPanelSeparatorColor`, `TopPanelSeparatorBrush`, `SliderTrackBrush`, `ProgressBarTrackBrush` |
| `hp-teal` | `ProgressBarForegroundBrush`, `PositiveRatingBrush` |
| `amber` | `WarningBrush`, `MixedRatingBrush`, `DataChangeNotifColor` |

Radii: all 0 (`ControlCornerRadius`, `CornerRadiusSmall`, `CornerRadiusLarge`); `CornerRadiusFull` exists but nothing uses it. Edges are 2px (`ControlBorderThickness`, `PopupBorderThickness`).

Keys this theme added to `scripts/data/theme-keys.json`:
- **`SlantPlateTemplate`** (ControlTemplate for a plain `Control`, `Common.xaml`): the slanted plate. Background = body, BorderBrush/BorderThickness = edge, Foreground = the second plate offset 4px down and right (Transparent for none). Drawn behind content so text stays upright; hosts keep about 0.1 x height of room at the sides for the slanted corners. Every use sets `Focusable="False" IsTabStop="False" IsHitTestVisible="False"`.
- **`ButtonHoverForegroundBrush`**: button text while hovered, because the hover turns the plate over (paper fill, ink text).

## Component spacing (`src/Common.xaml`)

Measured at 1080p and scaled by 2/3 (Playnite's 14px body against the menus' 21px labels).

| Key | Value | From |
|-----|-------|------|
| `ButtonPadding` | 16,7 | Command plate, 34 tall |
| `InputPadding` | 10,7 | Field, 34 tall |
| `MenuPadding` / `MenuItemPadding` | 4 / 12,6,16,6 | Command list, rows 30 tall, room for the slant on the right |
| `ComboBoxDropDownPadding` / `ComboBoxItemPadding` | 4 / 12,6,16,6 | Same |
| `ListBoxItemPadding` | 12,6 | Rows 30 tall |
| `GroupBoxPadding` / `GroupBoxHeaderMargin` / `GroupBoxHeaderFontSize` | 0,10,0,4 / 0,0,0,4 / 20 | Section caption behind a red slash, 2px rule |
| `TooltipPadding` | 10,5 | White name plate |
| `IconSize` | 18 | |
| `GameBannerHeight` | 360 | Spacer 120 (details) and 84 (grid panel) at the default |

## Shell

| File | What it draws |
|------|---------------|
| `Views/Sidebar.xaml` | **Left (intended):** a 44px ink rail (`ShellBackgroundBrush`) with a 6px paper sawtooth (`FrameBrush` through a tiled triangle `OpacityMask`, teeth 10px apart) laid over the views by a negative margin. `MainMenuButton`: a 44 x 44 red block with the paper star; hover turns it to paper with a red star. **Right:** mirrored, starts 52px down. **Top/bottom:** a strip without teeth, 156px kept clear for the window buttons. Main menu mark: `LocalCallingCardMenuMarkTemplate`, a tilted calling card with a star; hover flips it (the face swaps for a solid card with the star cut out in 0.24s), open tilts it to 15 degrees and slams an accent star onto it until the menu closes. |
| `CustomControls/SidebarItem.xaml` | 44 x 40 tile, 16px glyph (fixed `14,12` plate padding, no `IconPadding`, per the Sidebar Icon Sizing rule, so add-on icons stay 16 x 16), fog at rest, paper on hover; current: a 30 x 26 slanted red plate with the blue sliver. Progress as a 3px teal bar. |
| `Views/TopPanel.xaml`, `CustomControls/TopPanelItem.xaml` | 52px, transparent, on a hard 2px ash rule (hidden with panel separators off). Search 260 x 34. View, filter, sort, explorer, filter and notifications toggles as 44 x 40 glyph buttons: hover a paper slanted plate with an ink glyph; on, the red plate with its sliver. Notification count in a 16px red square. Progress is a 200x40 slanted-plate capsule at the right (red star snapping round, heading n/m, 3px foot meter, square cancel key). |
| `DerivedStyles/MainWindowStyle.xaml` | 44 x 32 window buttons 10px from the top and right; hover paper with ink glyph, close red. 1px ash window edge. Caption band 52px. |
| `Views/Library.xaml` | Game art behind the top bar and the views only while Playnite's "Use game background image as window background" is on, at full strength: Playnite's darken and blur are the only treatment (no theme scrim, tint or mask). The top bar, side panels and game pages go see-through then; the banner collapses (repo rule "Window background"). The red halftone (`GlyphBrush` through an 8px dot mask) at 22% stays over the layer. |
| `Views/FilterPanelView.xaml`, `Views/ExplorerPanel.xaml` | Ink panels with a 1px ash edge; filter captions in heavy capitals. |

**Settings chrome.** The 44px ink band carries the title in Impact on the slanted red plate with the blue sliver dropped behind it, closed by the rail's paper sawtooth along the bottom edge (tiled triangle `OpacityMask`); 40x32 caption buttons. Section list (`DefaultControls/TreeView.xaml`): 30px rows in the body face on the ink rail; hover = soot `SlantPlateTemplate` plate and a half-lit paper chevron, selected = the red plate with the blue sliver behind it and the chevron at full strength; children under a 2px smoke line; width 256 (Settings), 280 (Add-ons).

## Game page

Skeleton and metadata pane as in `../AGENTS.md`, dressed as a status screen:
- **Title:** a battle name plate: `SlantPlateTemplate` with an ink body, 2px paper edge and a red drop; title in `HeadingFontFamily` at `FontSizeLargest` 44 (both views).
- **Cover (details view):** a 3px paper frame with a red plate dropped 6px behind it.
- **Headings** (screenshots, description, notes, details): `HeadingTextBlock` (Common.xaml) behind a 7 x 20 red slash.
- **Info box:** coal (`ExpanderBackgroundBrush`) in a 2px paper edge; group rules 2px ash, so the wrapper's top margin is -34 (2 x 12 + 2 + 8). Captions in heavy capitals, fog.
- Play 48 tall, 168 min wide (details); Play's plate is inset 6 / 10 / 4 so its corners and sliver stay inside the button.

Empty state (no game selected): both overviews hide the page and show a slanted red plate in a paper edge with the blue sliver wobbling behind it and the star turning on it (9s per turn), `LOCErrorNoGameSelected` in the heading capitals; loops run only while it shows. The page root is opaque (`ContentBackgroundBrush`) so the banner fades to it with a plain gradient (no `OpacityMask`); the library art no longer shows behind the game page.

## Components

| Playnite file | Menu element |
|---------------|--------------|
| `Button`, `ToggleButton`, `RepeatButton` | Command plate: ink, 2px paper edge; hover paper with ink text; pressed / checked red. Default button red. Not slanted (plugins reuse it at every size). |
| `TextBox`, `PasswordBox`, `ComboBox`, `SearchBox`, `HighlightBorder` | Coal field in a 2px smoke edge; paper on hover; red on keyboard focus or open. |
| `ContextMenu`, `Menu`, `ComboBox`, `ComboBoxList`, `FilterSelectionBox` | Calling Card command sheet (`LocalCallingCardPanelTemplate`: ink card, 2px paper edge, 4px offset red slab, 2px red crown + 5px paper sawtooth tear), 30px rows taking a -12° slanted red plate with Tactica blue sliver and 4-point paper star, slanted red slash + 2px ash rule group breaks, slanted coal/paper-flipping shortcut tags, inverted paper-with-red-border Exit plate with bold ink text, paper-rimmed 4-point star checked boxes. |
| `TabControl` | Heavy capitals, fog; selected on the slanted red plate. Strip on a 2px ash rule. |
| `GroupBox` | Heavy caption behind a red slash over a 2px ash rule. |
| `CheckBox` / `RadioButton` | 18px square, red fill and paper tick when checked / a 14px diamond with a red inner diamond. |
| `Slider` / `ProgressBar` | 4px ash rail with red fill and a slanted paper thumb / 6px HP-teal gauge. |
| `ToolTip` | White name plate: paper, ink semibold text, 2px ink edge. |
| `PlayButton` | Slanted red plate in a paper edge with the blue sliver, heavy capitals. Hover pops: plate grows 5% with overshoot, brighter red fades in, sliver thrown 3px out, a paper slash cuts across once, sliver wobbles while hovered; pressed squeezes to 96% and fades a darker red plate in; leaving settles back in 0.15s. |
| `PropertyItemButton` | Links paper, red on hover; chips are slanted paper labels with ink text, red with sliver on hover. |
| `GridViewItemStyle` | Selected: static 3px red frame with a blue frame echoed 4px down-right. Hover: 3px paper frame settles in from 6% too large with overshoot and a red slab is thrown out from behind the cover to 6px down-right (0.16s), wobbling while hovered; leaving 0.14s. |
| `GridViewItemTemplate` (+ `GridTileButton`) | Cover hover controls as slanted 46x40 command plates (ink, 2px paper edge, Play red) with the blue sliver behind and chunky solid glyphs (`IconPlay` cut arrowhead, `IconInfo` slanted plate with the i knocked out, `IconDownload` arrow over a slanted slab; 24 grid in `Media.xaml`); shade fades in, buttons rise 10px and scale 0.8 to 1 with a back-ease overshoot (Info 0.05s later); hover pops the plate, flips it to paper with an ink glyph and throws the sliver out; pressed squeezes it and washes it red |
| Running game (`RunningIndicatorBrush` = `--hp-teal`, the HP gauge) | a Calling Card cut: a bold slash with a thin one behind it (`RunningScan`, hard-edged, masked inside the -12 degree skew so it follows the row and plate), an HP-gauge foot and the card's four-point star. **Launching:** the cut crosses details rows, list rows, covers (inside a skewed tape) and the slab in 1.05s (1.65s loop), the gauge fills behind it and the star turns half a revolution (it is four-fold symmetric, so the loop is seamless) as the cut lands. **Running:** the gauge stays full, the frame breathes 0.72 to 1 and the star turns a quarter once per 3.6s while its glow rises and falls. The slab holds a 0.88 scrim over the plate while launching and breathes 0.55 to 0.68 while running under a light label; hover on RUNNING (button only, `Self`) swaps the label (unskewed) for Cancel, and the hover plate and white slash are off while launching or running. |

## Deviations

- **No ransom-note lettering.** The games mix letters cut from different typefaces and invert some of them; WPF has no per-letter styling of bound text, so titles use one heavy face.
- **No collage art or constant motion.** The menus animate constantly and pose characters behind them; the theme moves only on hover and on the empty page (RESEARCH.md -> Motion, timings chosen).
- **No `OpacityMask` on art:** banner and library art fade through plain gradients to the page color (masked art behind animated controls left dark boxes on scaled displays). The halftone keeps its dot mask, as a masked solid layer in its own `BitmapCache`.
- **Slant is a skew, not a cut polygon.** The game's plates are irregular quadrilaterals; a `SkewTransform` parallelogram is the closest shape that still sizes with its content.
- **Tactica's blue sliver** is used on every current plate; mainline Persona 5 draws a black or white drop more often. Blue keeps the current item distinct from plain red accents.
- **Fonts:** Impact stands in for the custom lettering.

## Previews

`art/preview-details.html` and `art/preview-settings.html` are 1280x720 HTML replicas (not Playnite captures) rendered to `art/screenshot-details.png` and `art/screenshot-settings.png` by `.\scripts\take-screenshots.ps1 -Extension callingcard`. Colors are `var(--token)` from `src/tokens.css`; icons are the theme's own `Media.xaml` Heroicons paths. `data-part` tags follow `docs/themes/previews.md` (top bar in the order of `Views/TopPanel.xaml`: search, icon-only view switches / group / sort, filter, notifications; the main menu button lives in the rail).

Game page actions: Play (plate, text) then More and Edit as equal 40 x 40 icon-only paper-edged squares, Edit always visible. ComboBox values keep 40px clear on the right for the chevron.

Signature motifs drawn: (1) the slanted red plate with the blue sliver on the current rail item, view button and list row; (2) the paper sawtooth edge on the rail; (3) the red halftone fading in from the corner; (4) the ink name plate in a paper edge with a red drop, and the red-edged cover; (5) Impact capitals with a red slash before headings and paper chips with ink text.

Fonts: Anton (OFL) stands in for Impact, Selawik (OFL) for Segoe UI; both come from `scripts/data/fonts.json`. Haettenschweiler and Arial Black are in the XAML stack only as Windows fallbacks and are not drawn.

Settings preview: the title band and the section list as `DefaultControls/TreeView.xaml` and `DerivedStyles/StandardWindowStyle.xaml` draw them (slanted plates, sawtooth).

## Not verified yet

Hover and empty state in Playnite at 125% and 150%: Play and cover pops (the sliver and slab draw 4 to 6px outside their item, clipped when grid spacing is small), the halftone's dot mask behind animated covers (if dark boxes appear there, replace it with generated stepped bands), ThemeModifier recolour of the slab, slash and star (`SelectedBrush`, `SelectedBorderBrush`, `PrimaryButtonForegroundBrush`).

Built and validated on Linux only (`build-theme.ps1`, `validate-extension.ps1 -Mode Package`); Playnite was not run. On Windows, check beyond the shared list:
- The rail's sawtooth `OpacityMask` (tiled `DrawingBrush`) and the library halftone render crisply at 100% and 150% scaling, and the halftone does not cost scrolling performance.
- Slanted plates do not clip at the edges of lists, menus and the tab strip (their corners reach 0.1 x height past the sides).
- The name plate on the game page with long, wrapping titles and with an icon.
- Play / context action alignment (Play is 48 tall, the context action 40, top-aligned).
- Add-on sidebar icons (Tumbleweed, ...) render 16 x 16 in the fixed-padding `SidebarItem` (the old template stacked `14,12` with `IconPadding` and collapsed them); check one in Playnite.
- The Settings tree and title band (`TreeView.xaml`, `StandardWindowStyle.xaml`) as drawn in the preview; the skewed plates' corners must not clip at the column edges.
