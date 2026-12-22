# Coinhop — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0), one dark variant: castle and overworld levels of the Super Mario platformer series. Dark stone behind the list and grid, blue sky behind the game page, gold as the accent, a multicolor block-letter title. Unofficial, with original art only (`info/NOTICE-Coinhop.txt`). Never add Nintendo characters, sprites, logos or official names to assets or titles.

Shared anatomy: **`../AGENTS.md`**. Loading rules: **`docs/themes/reference.md`**.

## Sources

[`RESEARCH.md`](RESEARCH.md) (captures and colors), [`BRIEF.md`](BRIEF.md) (which surface borrows what).

## Tokens

`src/tokens.css` (`--ch-*`). Token names describe the role in the chrome: `walnut*` is the dark chrome (rail, top bar) and the gray key plates, `parchment-page` the sky, the other `parchment*` the dark panels, `stone` the library wall, `cedar*` frames and brick, `meadow*` the gold Play block, `sky-*` the green running state. The names predate the current palette. Text on gold is always `ch-ink-deep`. All radii are 0. Fonts: Coinhop Block headings and Nunito Bold tabs (both bundled), Segoe UI body.

## Implementation

- Behavioral XAML wiring started from another theme's templates; the visible parts listed in `BRIEF.md` were redrawn. Buttons, checkboxes, fields, sliders, tabs and the settings tree still share their bevel structure with it and differ mainly in color.
- Game overviews are edited directly in `src/Views/` (no generator).
- Backdrops are templates in `Common.xaml`: `LocalStoneWallTemplate` (painted once in `Views/Library.xaml`) and `LocalSkyTemplate` (each game page, behind its ScrollViewer, so tabs and scrolling never move it). Both hide while game art fills the window. List, group headers and scroll gutters stay transparent. `ContentBackgroundBrush` recolors the stone, `WindowBackgourndBrush` the sky.
- Dialogs use the same stone: `LocalStoneTemplate` in the title band and navigation tree, `LocalStoneSoftTemplate` (the blurred `wall-soft-*` masks, no live effect) behind the page. Their `Background` is an optional translucent tone: `LocalStoneLightBrush` behind the page, none behind the navigation tree, `LocalStoneDeepBrush` in the title band. `--ch-stone` darkens or lightens all of it together with the library and the ledge.
- `LocalLedgeTemplate` under the banner: grass, then the same stone, masked by `dissolve.png` (8px cells in six alpha steps). The mask tiles with `FlipY`; plain `Tile` leaves a hairline at its foot.
- The game title is five stacked TextBlocks: `LocalTitleFontBack` (black outline and side) under `LocalTitleFont1`-`4`, each holding a quarter of the letters. `PART_TextDisplayName` is layer 1 and the others echo its text. All five fonts come from `art/font.py` with equal advance widths; rebuild them together. Letters outside Nunito fall back to Segoe UI in one color.
- Group headers (`Expander.xaml`): hover raises an outlined stone key and lights the arrow block gold, with no size change.
- Grid covers have a 2px black outline at rest; the gold frame appears on hover, a 2px gold line marks the selected one.
- Launcher icons (`Images/Icons`) are the white set, because the theme is dark (`Tags: [Dark, ...]` in the listing yaml decides this).
- Wall and ledge masks come from `art/sprites.py`; UI icons from `art/icons.py`; menu icons from `art/menu-icons.json`.

## Previews

`art/preview-details.html` and `art/preview-settings.html` are hand-written and use sample games.

## Not verified yet

- Seen live on Windows 11: details view, grid view with and without the details panel, top bar, sidebar, main menu, settings and add-ons windows. Still to check by hand: coin pop clipping, ledge position across banner heights, wall and sky sharpness at 125% / 175% scaling.
