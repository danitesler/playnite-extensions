# Overworld — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0, Playnite 10.45+) after the **Minecraft Java Edition title screen and its menus** (the 1.20.5+ widget set: stone buttons, black text fields, dark tab bar, outlined list selection, the violet item tooltip, the yellow splash text), with **Bedrock's green Play button** for the one primary action. Dark only. Minimal on purpose: no dirt or stone textures, no panorama of its own, no logo; the widget shapes, outlines and colors carry the look, and the library shows each game's own art blurred behind the menus, as the game blurs its panorama. Unofficial and standalone: every file it ships lives in this folder, no Mojang asset is in it (`info/NOTICE-Overworld.txt`). Resource keys are the shared vocabulary; the game's own names stay in `tokens.css`.

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

**Intended layout: the sidebar on the left** (Playnite's default; repo rule): the title screen's icon buttons stacked into a 44px rail. Right mirrors it; top and bottom lay the same stone buttons out in a row with titles.

## Sources

Reference notes, measurements, and asset sources are documented in [`RESEARCH.md`](RESEARCH.md).

## Tokens

Type: body `Segoe UI` (readable at length); `HeadingFontFamily` bundled Pixelify Sans (`src/Typography/`), then `Monocraft, Minecraftia, Minecraft, Consolas` for buttons, tabs, titles and captions. Sizes 12 / 14 / 16 / 20 / 32. Corners are square (`ControlCornerRadius` 0). Inputs have a 2px edge (`InputBorderThickness`).

Key this theme added to `scripts/data/theme-keys.json`: **`TextShadowBrush`** (the game's label shadow). It reuses Ancient's `BevelLightBrush`, `BevelShadowBrush` and `BevelTemplate` keys with its own drawing.

*(Full token-to-key mapping: see `src/Constants.template.xaml`)*

## Component spacing (`src/Common.xaml`)

*(Control padding and dimensions: see `src/Common.xaml`)*

## Shell

| File | Behavior |
|------|----------|
| `Views/Sidebar.xaml` | **Left (intended):** a 44px compact rail on the darkest surface, closed on the library side by a separator pair (light, then dark). Main menu button at the top: a 44x40 stone button with a 20px pixel menu icon, then the items (10px below). **Right:** mirrored. **Top/bottom (fallback):** the same buttons in a row; 146px clear for the caption buttons at the top. Main menu mark: `LocalOverworldMenuMarkTemplate`, a pixel crafting grid; hover presses the grid in one hard step (1px down-right, outer cells to full), open turns the centre cell into an accent item that bobs in stepped 1px moves until the menu closes. |
| `CustomControls/SidebarItem.xaml` | **Rails:** a bare 16px pixel icon (Biome-sized) in a 44x40 cell; hovering and the current item fill the whole cell with the stone plate (highlighted sprite: white outline, lighter fill), so the selection is a full-bleed background, not a marker. Title as tooltip. **Top/bottom:** the title in the pixel font, at least 120px wide, with the fill on hover/selection. |
| `Views/TopPanel.xaml` | The tab strip: 52px of black at 86% over the art, a separator pair underneath; view, group, sort and filter icons at the left, 20px, in the inactive grey (the current or hovered tab fills the whole button background: stone fill, white icon); notifications and a 300px text field at the right. Keeps 146px clear for the caption buttons when it is the topmost bar. Progress is a 200x32 pixel-slot capsule at the right (blinking pixel heart, n/m, 4px foot meter, square cancel key). |
| `Views/Library.xaml` | Game art behind the top bar and the views only while Playnite's "Use game background image as window background" is on, at full strength: Playnite's darken and blur are the only treatment (no theme scrim, tint or mask). The top bar, side panels and game pages go see-through then; the banner collapses (repo rule "Window background"). |
| `DerivedStyles/MainWindowStyle.xaml` | Caption buttons 46x40, pixel icons in the inactive grey, centred on the 52px strip; dark red close hover; 1px black window edge. |
| `Views/FilterPanelView.xaml`, `ExplorerPanel.xaml` | Playnite's panels on the list background so they read over the art. |


**Settings chrome** (`DefaultControls/TreeView.xaml`, `DerivedStyles/StandardWindowStyle.xaml`, `WindowBarButton.xaml`): the Settings section list is the game's world-selection list, 30px rows in the body face. Hover is the unfocused list frame (1px grey on a faint veil) with a half-lit 6px pixel cursor; selected is the focused selection, a black plate in a 2px white frame with the cursor fully lit. Children sit under a 2px pixel guide. The title band is 40px: the title sits in the active tab (black body, 2px white underline) in the pixel face with the 2px label shadow, a few 4px pixel blocks are dithered into the right end, and the header separator pair closes the band; caption buttons are 44x38.

## Game page

Follows the shared skeleton, generated by `art/gen-overviews.mjs` (edit it, then rerun). Details view: 150px of art above the title; title in the pixel font at 42px, white with a 3px text shadow (a second TextBlock bound to `PART_TextDisplayName`); beside it the **splash**: the game's completion status plus "!" in yellow, rotated -20 degrees, hidden when the game has none; a separator pair; Play 220x48 (green stone button) beside More and Edit (stone buttons). The metadata pane is a list panel with a 1px black outline and 16px of padding on every side, groups split by separators, captions beside values at the same size as the values (`FontSize`, 14) in both views. Grid panel: title at `FontSizeLargest`, the splash under it, Play 44px tall, captions beside values.

**Empty page** (`LocalOverworldEmptyTemplate`, both views): one floating block island straight on the page, generated by `python art/empty.py` (sprites in `src/Images/empty/`, plus the `OVERWORLD-EMPTY` block of `Common.xaml`; edit the script, never the block). At rest the island bobs, the torch flickers and the "Hisser" peeks from behind it now and then. Clicking it ("Do not poke.") plays the easter egg once (10.4s): the Hisser tiptoes on, says its line in chat, blows the island apart, "You Died! Score: 0 games selected", and the island respawns. Loops run only while the page is visible, at 30fps, and not at all with Windows animations off. Keep it to this one scene; the lines are hard-coded English (themes ship no strings). See `docs/themes/empty-states.md` -> Easter egg; all art is original.

## Components

**Grid cover hover controls** (`DerivedStyles/GridViewItemTemplate.xaml`): 40px square stone buttons, Play in Bedrock green and Info in plain stone (white outline and lighter fill when highlighted, nothing fades), with solid 2px-cell pixel glyphs (play, info, download) and the 2px label shadow. Motion is stepped like the game: the pair pops in over three 60ms steps rising 6, 3, 0px (Info 60ms later), the glyph hops 4px and settles at 2px, two gold pixels (the splash color) blink at opposite corners, and pressing drops the glyph onto its shadow. Hover motion follows the Windows animation setting; opacity and offsets use discrete key frames and the transforms are set on the elements inside the template, never from a Style.

*(Standard control mapping follows `../AGENTS.md`; see `src/DefaultControls/` and `src/DerivedStyles/`)*

| Playnite file | Drawn as |
|---------------|----------|
| Running game (`RunningIndicatorBrush` = `xp`) | XP bar. **Launching** (1.8s loop, 1.2s travel, hard-in spline): a hard-edged block (0.3 wide) crosses the row, cover or slab under a tiled `DrawingBrush` mask on its parent, so it steps in pixel cells (vertical bars on rows and slab, horizontal scanlines rising on covers); a segmented foot fills in step (rows: masked ScaleX; covers and the Play cell: the nine XP segments revealed by a travelling mask), and the 12px XP orb hops 3px as the block lands. **Running:** frame, tint and orb breathe 0.72 to 1 over 3.2s, the orb bobs 2px, the foot stays full. Slab: plate in `xp` under a `RunningBreath` scrim, black ink label (9:1 at worst) since the plate is light; Cancel only on RUNNING + hover of the button (`Self`), idle hover fill off while launching or running. Running layer sits above selection layers. |
| Menus (`ContextMenu`, `Menu`, `ComboBox`, `ComboBoxList`, `FilterSelectionBox`) | 30px rows in a dark GUI panel (`LocalOverworldMenuPanelTemplate`) with 2px black pixel border, 2px light/shadow bevel and 1px violet tooltip inner hairline; stepped highlight (50ms) draws a black `AbstractSelectionList` plate in a 2px white pixel outline with a splash-yellow pixel cursor; 10px `header_separator` light-over-dark pair with 2px pixel end-caps; stone keybind micro-buttons in Pixelify Sans; Exit (`Alt+Q`) uses solid §4 dark-red (`DangerBrush`) plate + white pixel outline + white text (7.66:1); checked rows show a 14x14 slot with a splash-yellow pixel check. |

## Deviations

- **Not the game's font.** Mojangles is Mojang's. The heading face is the bundled Pixelify Sans (OFL); body text stays Segoe UI so descriptions read well.
- **Text shadow** is a second TextBlock behind string labels (buttons, Play, title, splash, top/bottom sidebar labels). Labels that are not strings (icons, templates) have none.
- **No textures:** the fill noise of the button sprite, dirt backgrounds and the panorama are left out; the library shows the game's own art, blurred.
- **Splash** does not pulse (a forever animation would keep WPF rendering every frame) and shows the completion status instead of a random phrase.
- **No pressed state** in the game; buttons keep the highlighted look while pressed (Play darkens one step).
- **Radio buttons** do not exist in the game; they reuse the checkbox sprite.
- **Tooltip corners:** the game's notched corners (the panel stops one pixel short at the corners) are square here.
- Playnite templates this theme does not replace (DataGrid, DatePicker, TreeView, notification panel, add-on views) take the colors only.

## Not verified yet

Screenshots in `art/` (`screenshot-details.png` and `screenshot-settings.png`) are rendered from `art/preview-details.html` and `art/preview-settings.html` via `take-screenshots.ps1`.

First run, most likely to need a fix: the `BlurEffect` on the library art (cost on large windows, and the blur pulling in transparent edges); the text-shadow DataTemplates in Button and PlayButton (access keys, wrapped labels); `BevelTemplate` at small heights (dialog buttons under 24px); the splash binding (`Game.CompletionStatus.Name`) and its rotation clipping inside the header; the ComboBox editable mode on the stone plate; and every `[eye]` value in `tokens.css`.
