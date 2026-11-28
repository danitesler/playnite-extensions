# Ayywi — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0, Playnite 10.45+) in the **ayywi** design system (github.com/danitesler/ayywi), on its default `dark` theme: black page, white as the primary color, alpha hairlines, pill buttons, segmented pill tabs. `dark-soft` (charcoal) would be a token-only sibling theme.

Shared anatomy: **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

## Sources

Reference notes, measurements, and asset sources are documented in [`RESEARCH.md`](RESEARCH.md).

## Tokens

Radii: `ControlCornerRadius` = radius-control (12), `CornerRadiusSmall` = radius-lg (8), `CornerRadiusLarge` = radius-card (16), `CornerRadiusXLarge` = 24, `CornerRadiusFull` = pill, reserved for 1:1 square elements (repo rule); ayywi's pill buttons, chips and tabs use `ControlCornerRadius` because WPF distorts a full radius on non-square elements, and the notification count badge uses 8 (half its 16px height). Fonts: `./Typography/#Sora` for body and `./Typography/#Unbounded` for `HeadingFontFamily` (both bundled in `src/Typography/`, fallback to Segoe UI). Game titles: 26px (`FontSizeLargest`) · 700 · 1.2 (`LineHeight="31.2"`). Play button: 18px · 700 · 1.3 (`LineHeight="23.4"`).

*(Full token-to-key mapping: see `src/Constants.template.xaml`)*

## Component spacing (`src/Common.xaml`)

*(Control padding and dimensions: see `src/Common.xaml`)*

## Shell

| File | What it draws |
|------|---------------|
| `Views/Sidebar.xaml`, `CustomControls/SidebarItem.xaml` | 44px compact rail, 44x40 items with 32px rounded-square tiles and 16px glyphs, current item inverted (white fill, black icon); works at all four positions Main menu mark: `LocalAyywiMenuMarkTemplate`, a segmented pill with a thumb; hover slides the thumb to the next segment (0.22s), open fills the pill with a breathing wash and lengthens the dividers until the menu closes. |
| `Views/TopPanel.xaml`, `CustomControls/TopPanelItem.xaml` | 56px bar with a hairline under it; view/filter/sort items as 12px rounded-square buttons; 12px rounded search box; 168px kept clear for window buttons; progress is a 200x32 rounded card at the right (squashing rounded square, mono n/m, 3px foot meter, square cancel key) |
| `DerivedStyles/MainWindowStyle.xaml` | 46x32 ghost rounded window buttons, close hover in `DangerBrush` |
| `Views/FilterPanelView.xaml`, `ExplorerPanel.xaml` | 16px gutters, ghost icon buttons |

**Settings chrome.** Plain 44px header like an ayywi dialog: black band, the empty state's 28px icon tile (options glyph) before the title in Unbounded, one hairline rule, 40x32 ghost caption buttons. Section list (`DefaultControls/TreeView.xaml`): 30px rows (28 + 1px gaps), body font, rounded `ControlCornerRadius` plates inset 6px; hover = wash plate plus a faint dot, selected = inverted white plate with a solid dot; children under a hairline guide; width 256 in Settings, 280 in Add-ons.

## Game page

Skeleton and metadata pane as in `../AGENTS.md`; the pane is one card (`ExpanderBackgroundBrush`, 16px radius) with hairline rules between groups. Details view: 124px caption column; captions are body size (same as the values). Title in `HeadingFontFamily`. Play is the primary button (`ControlCornerRadius`). More and Edit are always-visible 48px square icon buttons (icon-only, the label in a `ToolTip`; repo rule). `GridViewItemTemplate.xaml` is overlaid: 12px rounded cover (transparent mask), round 44px Play and Info buttons (`GridTileButton`). With no game selected both overviews show an empty state (icon tile and title).

**Window background.** Playnite's Settings, Appearance, General, "Use game background image as window background" is the one way to show the game art behind everything (issue #22); Playnite's own "Darken background image" and blur amounts are the tint. `Library.xaml`'s `PART_ImageBackground` shows behind the views, and `{Settings ShowBackgroundImageOnWindow}` turns the top bar, filter and explorer panels and both `PageRoot`s transparent and collapses `HeroArt`, so `GameBannerHeight` has no effect and ThemeModifier greys out its banner sliders (repo rule in `../AGENTS.md`); the art's bottom edge fades into the page. Off, the banner band works as above, and ThemeModifier's "Banner darkening" (`GameBannerDarken`) lays `GameBannerTintBrush` (the page black) over the banner art.

## Components

*(Standard control mapping follows `../AGENTS.md`; see `src/DefaultControls/` and `src/DerivedStyles/`)*

| File | ayywi component and motion |
|------|----------------------------|
| `DefaultControls/Menu.xaml`, `ContextMenu.xaml`, `ComboBox.xaml`, `CustomControls/ComboBoxList.xaml`, `FilterSelectionBox.xaml` (menus) | ayywi dropdown menu on every menu and list (`LocalMenuSurfaceTemplate`; `TopPanelMenu` plain `BasedOn`): the raised 12px card with a line-strong edge and a faint line-hover highlight along its top; 32px items, highlight = wash-hover plate (0.15s, ease.standard spline) plus the white status dot popping in the lead gutter (BackEase), shortcuts as outline badges, group rule bleeding to both card edges, Lucide chevron and check, Exit on the destructive plate with primary-fg ink (docs/themes/menus.md) |
| `DerivedStyles/PlayButton.xaml` | Primary button. Hover 0.3s: plate dims to 90 percent, `shadow.glow` (9-sliced `Images/fx/glow.png` through `GlowFrameTemplate` in `Common.xaml`), 2px spring lift. Pressed cancels the lift and dims the plate to 80 percent. The outer grid keeps the hit area so the lift cannot flicker the hover. |
| `DerivedStyles/GridViewItemStyle.xaml` | Selected outline static; hover is a separate outline layer fading 0.3s in and out. No card lift or shadow (stays inside the spacing margin). |
| `DerivedStyles/GridViewItemTemplate.xaml` | Cover without `OpacityMask` (cell clip plus four 12px page-colour corner pieces, because the buttons animate over it). Hover: image zoom 1.03 (0.6s out-expo), scrim fade 0.15s, Play and Info fade 0.15s and rise 6px (0.3s out-expo, Info 50ms later). `GridTileButton` (Info) and an inline primary style on Play: fill and edge fade, 2px lift. Lucide glyphs. |
| `Views/*GameOverview.xaml` | Banner fade is a gradient on top (`PageRoot` on `ContentBackgroundBrush`) instead of a mask. Empty state: icon tile with the Lucide gamepad (inline path, because the validator allows no new `Icon*` keys) and the title in the heading font, 0.45s fade-in, no loop. |
| Running game (`RunningIndicatorBrush` = `ayy-color-success`) | Presence in the system's own calm: the success green in each item's radius (details rows `CornerRadiusSmall`, list rows square, covers the clip's `ControlCornerRadius`, the button `ControlCornerRadius`), a 0.16 tint, a frame, a 2px pill hairline at the foot and a 6px status dot at the far end (covers: a pill tape at the foot holding both). **Launching:** a soft symmetric glow bar (`RunningScan`, ease-out) glides across while the hairline fills in step; as it lands the dot lights and a ring pings out of it (1.8s loop, 0.55s rest). The slab holds a page-colour scrim (0.3) under the bar and `shadow.glow` in the running colour lifts behind it. **Running:** line full, layer breathes 0.72 to 1, the ring pings slowly and the glow and the plate scrim breathe 0.2 to 0.02 (3.4s); black label on the green plate stays above 4.5:1. **Hover on RUNNING:** the plate darkens (second scrim 0.5), the label turns light and reads Cancel; the white hover glow is recoloured and the dim plate cannot be faded (the plate is its own layer); hover binding is `Self`. Levers: symmetric glow band, ease-out, dot plus expanding ring, out-expo-like sweep, pill foot. |

Generated asset: `art/fx.py` writes `src/Images/fx/glow.png` and `art/fx-sheet.png` (deterministic).

## Deviations

- Hover lift (2px) and glow are drawn on Play and the cover buttons (a transform and one glow mask). Not drawn: card lift and `shadow.lift`, heading tracking, shimmer. The glow layer is 2x the CSS opacity (`RESEARCH.md` -> Motion).
- Unbounded (Medium, SemiBold, Bold) and Sora (Regular, Medium, SemiBold, Bold) are bundled in `src/Typography/`, only the weights the theme sets.
- Main window caption band is the whole 56px top bar (Default: 25px).
- `Expander` and `ExpanderEx` are not restyled (palette recolor only), so the game edit dialog sections are not cards.
- Progress bar indeterminate keeps Playnite's hider animation; it does not slide ayywi's 40% bar.
- Menu items are 33px tall, not 40.

## Not verified yet

Everything was checked statically (`build-theme.ps1`, `validate-extension.ps1 -Mode Package`) and never loaded in Playnite. In particular:

- All first-run checks in `../AGENTS.md`, on Windows with Playnite 10.60.
- Rounded popups (menus, tooltips, dropdowns) need popup transparency.
- Sidebar Library and Statistics icons trigger on `SideItem.Icon` equal to `SidebarLibraryIcon` / `SidebarStatisticsIcon`; if Playnite passes something else, Playnite's own glyphs show.
- `PasswordBox.SelectionOpacity`, the rotated horizontal scroll bar, and the `LOC*` caption keys in the metadata pane (a wrong key shows an empty caption).
- Hover and empty-state animations in Playnite at 125% and 150% display scaling (no dark patches behind Play or the cover buttons), and a ThemeModifier recolour of the glow and the empty tile.

## Preview and screenshots

Screenshots in `art/` (`screenshot-details.png` and `screenshot-settings.png`) are rendered from `art/preview-details.html` and `art/preview-settings.html` via `take-screenshots.ps1`.
