# Clutch — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0, Playnite 10.45+) in the style of the **Counter-Strike 2 main menu** (dark only; the game has no light mode): translucent black panels over the game's art, `#cccccc` text, one pale blue (`selectedNavColor` `#82D8FF`) for the selected tab and focus, a green GO button, 64px navbar with uppercase tabs split by thin rules, map-tile covers.

**Unofficial fan theme.** Not affiliated with or endorsed by Valve. No Valve logos, icons, fonts, images or game files are included (see `info/NOTICE-Clutch.txt`). The crosshair mark is hand-drawn.

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

## Sources

Reference notes, measurements, and asset sources are documented in [`RESEARCH.md`](RESEARCH.md).

## Tokens

`src/tokens.css` keeps the game's `@define` names verbatim (`baseText`, `selectedNavColor`, ...) and names the rest after their selector. `Constants.template.xaml` maps them:

Library art: `Views/Library.xaml` shows the game art only while Playnite's window background setting is on, at full strength with Playnite's own darken and blur (repo rule "Window background").

Type: 12 / 14 / 16 / 20 / 35. `HtmlTextView` reads the Colors of the brushes on its `TextElement.Foreground` and `Tag`, so ThemeModifier brush edits reach the description too.

*(Full token-to-key mapping: see `src/Constants.template.xaml`)*

## Component spacing (`src/Common.xaml`)

*(Control padding and dimensions: see `src/Common.xaml`)*

## Shell

| File | What it draws |
|------|---------------|
| `Views/TopPanel.xaml` | The main menu navbar: 64px on black 75%. Search at the left; the view switches as icon buttons in the middle (`TopPanelSwitch*ViewTemplate` -> `IconDetailsView` / `IconGridView` / `IconListView`, no text; the item's Title is the tooltip), selected in `selectedNavColor` on its wash; Playnite's two section separators are `Canvas`es, drawn as 1px white-30% rules by an implicit `Canvas` style. Filter (uppercase label when active), notifications and progress at the right, 150px kept clear for the window buttons. Progress is a 200x36 search-field capsule at the right (three rev bars filling, heading n/m, 3px foot meter, square cancel key). |
| `Views/Sidebar.xaml`, `CustomControls/SidebarItem.xaml` | 44px icon rail on the navbar color with the crosshair (main menu) on top; 32px plates, selected = wash + blue glyph. Top/bottom docking: a 64px strip where view items become uppercase tabs. Main menu mark: `LocalClutchMenuMarkTemplate`, a crosshair; hover blooms the four ticks outward (2.5px), open pulls them in tight, pops a pale blue dot and closes a breathing ring around it (the scoped-in pose) until the menu closes. |
| `DerivedStyles/MainWindowStyle.xaml` | 44x32 caption buttons (Material window icons), red close hover, 64px caption height. |
| `Views/MainWindow.xaml` | Default layout, notifications slide in from the right. |
| `Views/Library.xaml` | Game art behind the top bar and the views only while Playnite's "Use game background image as window background" is on, at full strength: Playnite's darken and blur are the only treatment (no theme scrim, tint or mask). The top bar, side panels and game pages go see-through then; the banner collapses (repo rule "Window background"). |
**Settings chrome.** The CS2 navbar as a 44px band: the crosshair mark in `selectedNavColor`, a thin white-30% vertical rule, the title in Bahnschrift, a giant crosshair ghosted at 8% into the right end and the navbar's 1px rule closing it; 40x32 caption buttons. Section list (`DefaultControls/TreeView.xaml`): 30px rows, body face, navbar tabs laid vertically; hover = white-5% wash with a faint underline, selected = pale-blue tab wash, `selectedNavColor` type and a solid 2px underline across the row; children under a 1px navbar-separator rule; width 256 (Settings), 280 (Add-ons).

## Game page

Follows the shared skeleton. Differences:

- Header: name in Bahnschrift bold 35px (`FontSizeLargest`) (Playnite sets its text, so it keeps its case); actions at the **right** of the title in the details view (GO button, then square Options and edit buttons), under the title in the grid panel.
- Steam screenshots live in the left column above the description (not full width); metadata stays on the right.
- Section titles (Description, Notes, Steam screenshots) are the game's settings section titles: uppercase Bahnschrift, 40% white, 1px rule under them. Uppercasing goes through a `ContentControl` whose inline `DataTemplate` runs `StringToUpperCaseConverter` on the `LOC` string.
- Metadata pane on a black 75% panel with 3px corners; in the details view the cover sits above it. Rhythm: 12px around group rules, 6px around fields, caption column 128px (details), proportional caption/value columns (grid).
- Banner scrim: the map tile gradient (`.map-selection-btn__gradient`, black to 70% at the bottom) in `ScrimBrush`.
- The two views share every block (banner, section titles, metadata groups); change them in pairs.

## Components

Standard control mapping follows `../AGENTS.md`; see `src/DefaultControls/` and `src/DerivedStyles/`. The interactive layer takes its numbers from the game's Panorama CSS (`RESEARCH.md` -> Motion):

| Playnite file | Game component |
|---------------|----------------|
| `PlayButton` | GO button as a FlatButton: hover fades a brighter green plate in over 0.25s ease-in-out, cross-fades the label to white, lifts the end glows and bars; pressed is its own deep-green layer with a short vertical squash (the game flips the button away) |
| `GridViewItemStyle` | Map tile: selected = static 3px frame (`maptile-selected`); hover = a 2px white-40% edge fading in over 0.25s; inside the item spacing |
| `GridViewItemTemplate` (+ `GridTileButton`) | Cover hover as the map tile: the cover image zooms 1 to 1.02 (0.25s, clipped), the 50% black tile blur fades in, two IconButtons (40px squares, Material Symbols glyphs `IconPlay` / `IconDownload` / `IconInfo` already in `Media.xaml`) rise 8px, Info 60ms after Play. Hover on a button: white 10% wash, lit edge, glyph washes to `selectedNavColor` (Play: GO greens, glyph to white) |
| Empty game page (`DetailsViewGameOverview`, `GridViewGameOverview`) | Content hidden; the crosshair with its arms breathing out and in (1.4s) above `LOCErrorNoGameSelected` in uppercase heading face; the loop runs only while it shows |
| Running game (`RunningIndicatorBrush` = `--t-color`, the T side gold) | the C4 and its LED, in T gold: a thin symmetric laser beam (`RunningScan`, 0.07 of the width each side) slams across details rows, list rows, covers and the plate with an ease-in (it accelerates like the bomb's beeps), a hairline foot fills behind it, and the LED at the far end beeps faster and faster. **Launching:** five accelerating beeps, then the LED holds lit as the beam lands (1.3s travel, 1.9s loop). **Running:** the foot stays full, the frame breathes 0.72 to 1 and the LED gives one slow beep per 3.2s. The plate holds a 0.88 scrim over the gold while launching and breathes 0.55 to 0.68 while running under a light label; hover on RUNNING (button only, `Self`) swaps the label for Cancel, and the lit plate, white label copy, bar and glow are off while launching or running. |
| Menus (`ContextMenu.xaml`, `Menu.xaml`, `ComboBox.xaml`, `ComboBoxList.xaml`, `FilterSelectionBox.xaml`) | CS2 Panorama steel panel (`LocalPanoramaMenuPanelTemplate`: 3px corners, 1px edge, 48px sky-blue top accent bar over navbar rule, top-right crosshair reticle), 30px rows taking a navbar tab wash with a sweeping 2px sky-blue bottom underline and 9px crosshair reticle, 1px rule + three tactical ticks group breaks, Bahnschrift HUD-underlined shortcuts, negative-red Exit plate with white text, sky-blue foot-barred check badges. |

## Deviations

- **Banner fades through gradients, not an `OpacityMask`**: the Play button sits over the banner and animates, and a masked image repainted in part leaves dark seams on scaled displays (reference.md). The banner now ends in the scrim colour (opaque) instead of fading to the translucent panel, so its bottom edge is a touch darker than before; the library art under the pane is already near black there (menu vignette).
- **Map tile zoom** is on the cover image inside the tile (clipped) only for the hovered tile; the old note about skipping it was about scaling whole items.
- **GO press**: the game flips the button away (`rotateX(100deg)`); WPF has no 3D flip on a Button, so it squashes.
- **No box-shadow**: the GO glow is a green rectangle faded through an `OpacityMask`, not a blur.
- **Fonts**: Bahnschrift and Segoe UI stand in for Stratum2 and Noto Sans; Playnite also applies the user's font setting over `FontFamily`.
- **Map tiles** in the game zoom 2% on hover; WPF tiles get a 40% white edge instead (a scale transform on hundreds of covers costs too much).
- **Grid side panel** keeps the shared two-column layout; at Playnite's default 350px panel width the description column gets narrow, as in the other themes here.
- **List view column headers** keep Playnite's Default header style (not restyled).

## Not verified yet

Seen running (Playnite 10.60 under Wine, stand-in fonts): details, grid (with side panel), list, main menu. Not yet checked on Windows: settings tabs and group boxes, game edit dialog, top panel dropdowns, filter panel, notifications, progress dialog, the sidebar at top/bottom/right, ThemeModifier edits.

Motion, not checked in Playnite yet: GO hover, press and leave-while-pressed, the tile hover (edge and zoom, no leftovers) and the cover buttons at 125% and 150%, the empty page in both overviews, the dark seam check at the banner bottom, ThemeModifier recolour of the greens, edge and glyph wash.

## Preview and screenshots

Screenshots in `art/` (`screenshot-details.png` and `screenshot-settings.png`) are rendered from `art/preview-details.html` and `art/preview-settings.html` via `take-screenshots.ps1`.

The details preview draws the header actions as the XAML does: GO (48 tall, 180 min) then More and Edit as equal 48 x 48 icon-only squares (Edit always visible). Settings buttons are uppercase like the Button template, and ComboBox values keep 32px clear for the chevron.
