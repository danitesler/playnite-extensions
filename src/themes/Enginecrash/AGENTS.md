# Enginecrash — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0, `0.1.0`, dark) in the style of **MotorStorm: RC** (2012, Evolution Studios). Grounded in the game's scratched weathered concrete cutting-mat workbench (`#3E4140` / `#595C5A` / `#2B2D2C`), matte-black injection-molded RC plastic sprue frames (`#070809` runners with visible bridging sprue gates), ragged black ink-splatter chrome edges, Motorsport Amber (`#F2B418`) focus/CTA highlights, Racing Stage Emerald (`#38A84C`) running indicators, Signal Orange (`#E86A17`) notifications, and Crash Red (`#D9342B` / `#B8251E`) destructive/exit states.

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

## Sources

Reference notes, pixel measurements from 7 Game UI Database captures (`id=792`), and asset provenance are documented in [`RESEARCH.md`](RESEARCH.md). Creative brief (Showcase ambition, source DNA, game element map, signature moments, motion language, original branding): [`BRIEF.md`](BRIEF.md). Procedural white-mask FX sprites (`src/Images/fx/*.png`) are generated deterministically by `art/sprites.py` (seed `792`).

## Tokens

Source CSS tokens live in `src/tokens.css`; `scripts/build-theme.ps1` compiles `src/Constants.template.xaml` into `src/Constants.xaml`.

| Token | Key | Used for |
|-------|-----|----------|
| `--rc-mat-ground` (`#3E4140`) | `WindowBackgourndBrush`, `ContentBackgroundBrush` | Scratched concrete cutting-mat workbench canvas |
| `--rc-mat-deep` (`#2B2D2C`) | `BackgroundToneColor`, `ScrollBarTrackBrush`, `LocalMatDeepBrush` | Deep workbench gutter & scrollbar trough |
| `--rc-mat-light` (`#595C5A`) | `LocalMatLightBrush` | Center-right overhead workbench spotlight |
| `--rc-mat-grid` (`#4F5352`) | `LocalMatGridBrush` | Etched 16px/64px hobby cutting-mat drafting grid |
| `--rc-sprue-void` (`#070809`) | `LocalSprueVoidBrush`, `FrameBrush`, `InputBackgroundBrush`, `SelectedBrush`, `TooltipBackgroundBrush`, `MainMenuButtonBackgroundBrush` | Molded matte-black RC plastic outer sprue runners, input wells, selected plates |
| `--rc-sprue-black` (`#111315`) | `MainColorDark`, `ShellBackgroundBrush`, `TopPanelBackgroundBrush`, `WindowTitleBackgroundBrush`, `ButtonBackgroundBrush` | Top bar, sidebar rail, dialog title band, secondary buttons |
| `--rc-sprue-plate` (`#1A1D20`) | `MainColor`, `PopupBackgroundColor`, `ListItemHoverBrush`, `InputHoverBackgroundBrush`, `ExpanderBackgroundBrush` | Inner molded sprue plates, menu boards, hover surfaces |
| `--rc-sprue-raised` (`#24282C`) | `HoverColor`, `ButtonHoverBackgroundBrush`, `TopPanelItemHoverBackgroundBrush`, `PropertyItemHoverBackgroundBrush` | Raised interactive plastic plates |
| `--rc-sprue-rim` (`#34393E`) | `NormalBorderBrush`, `PopupBorderColor`, `InputBorderBrush`, `MenuSeparatorBrush`, `SlotBorderBrush` | Molded plastic bevel borders & runner seams |
| `--rc-sprue-rim-lit` (`#4E555C`) | `LocalSprueRimLitBrush`, `ButtonBorderBrush`, `InputHoverBorderBrush`, `ScrollBarThumbBrush` | Lit plastic edge on hover & scrollbar thumb |
| `--rc-amber` (`#F2B418`) | `GlyphColor`, `FocusBrush`, `SelectedBorderBrush`, `SelectedForegroundBrush`, `PrimaryButtonBackgroundBrush`, `ProgressBarForegroundBrush`, `LinkBrush` | Motorsport Amber primary CTA, active rail/list focus, progress bar, links |
| `--rc-amber-hot` (`#FFCA38`) | `PrimaryButtonHoverBackgroundBrush`, `PrimaryButtonBorderBrush`, `PrimaryButtonGlowBrush`, `SliderThumbHoverBorderBrush` | Hovered Play slab & focus lift |
| `--rc-green-stage` (`#38A84C`) | `RunningIndicatorBrush` | Racing Stage Emerald running/launching indicator (from Apocalypse stage `3` badge) |
| `--rc-green-bright` (`#52CC68`) | `PositiveRatingBrush`, `LocalGreenBrightBrush` | Start-gantry live lamps & positive score gauge |
| `--rc-orange-pin` (`#E86A17`) | `DataChangeNotifColor` | Signal Orange active-filter teardrop pin & notification badge |
| `--rc-red-crash` (`#D9342B`) | `DangerBrush` | Crash Red close button & destructive alerts |
| `--rc-red-deep` (`#B8251E`) | `LocalExitPlateBrush` | Exit (`Alt+Q`) highlight plate (>5.1:1 with white text) |
| `--rc-red-text` (`#F56A62`) | `NegativeRatingBrush`, `LocalExitTextBrush` | Text-safe coral Exit rest label & low score |
| `--rc-ink-white` (`#F4F6F7`) | `TextColor`, `ButtonForegroundBrush`, `HeadingForegroundBrush`, `DangerForegroundBrush` | Primary high-contrast ink |
| `--rc-ink-muted` (`#B5BCBF`) | `TextColorDarker`, `TabItemForegroundBrush`, `SidebarItemForegroundBrush` | Secondary captions & muted metadata |
| `--rc-ink-dark` (`#0D0F10`) | `TextColorDark`, `PrimaryButtonForegroundBrush` | Dark ink over Motorsport Amber plates |
| `--rc-banner-tint` (`#D63E4140`) | `GameBannerTintBrush` | Hero art lower scrim melting into the cutting-mat concrete |

Typography & shape:
- Display / headings / titles / scores: bundled static **Saira Condensed** (`./Typography/#Saira Condensed`, SIL OFL 1.1 with Reserved Font Name `"Saira"` — shipped unmodified).
- Body / UI controls / menus: bundled static **Barlow Semi Condensed** (`./Typography/#Barlow Semi Condensed`, subsetted to Latin + Cyrillic).
- Monospace shortcuts & counters: `Consolas`.
- Radii: `CornerRadiusSmall` `2px`, `ControlCornerRadius` `4px`, `CornerRadiusLarge` `6px`, `CornerRadiusXLarge` `8px`, `CornerRadiusFull` `999px`.

## ThemeModifier

Uses the shared opt-ins in `scripts/data/theme-keys.json` so `scripts/build-theme.ps1` generates `thememodifier.yaml`. Exposes main backgrounds (`WindowBackgourndBrush`, `ShellBackgroundBrush`, `TopPanelBackgroundBrush`, `GameBannerTintBrush`), button fills/text, selection, inputs, and layout controls (`GameDetailsPaneWidth`, `GridDetailsPaneWidth`, `GameDetailsPanePosition`, `GameBannerHeight`, `GameBannerDarken`).

## Component spacing (`src/Common.xaml`)

| Key | Value | MotorStorm: RC |
|-----|-------|----------------|
| `ControlHeight` | `32` | Molded settings & control row height (filter sidebar uses `28`) |
| `ButtonPadding` | `14,5` | Compact RC chassis action button padding |
| `InputPadding` | `10,5` | Input text room inside `32px` height |
| `MenuPadding` | `4,4` | Inner plate padding inside outer sprue runner border |
| `MenuItemPadding` | `10,5` | `30px` compact menu rows |
| `ComboBoxDropDownPadding` | `4,4` | Unified with menu board |
| `GroupBoxPadding` | `14,12,14,14` | Molded sprue frame body room |
| `TooltipPadding` | `10,6` | Compact telemetry callout |
| `GameBannerHeight` | `320` | Hero banner height (0 disables banner & collapses spacer to gutter) |
| `GameBannerDarken` | `0` | Optional ThemeModifier darkening slider (disabled under window art) |

## Shell

| File | What it draws |
|------|---------------|
| `Views/Library.xaml` | Continuous `LocalSprueWorkbenchBackdropTemplate` (concrete spotlight, etched cutting-mat grid, X-Acto gouges, vignette, bottom-right ink droplet splatter — collapses under window art) spanning game list, grid, and game page; vertical concrete divider |
| `Views/Sidebar.xaml` & `CustomControls/SidebarItem.xaml` | `44px` matte-black molded rail closed by `ink-splatter-v.png` ragged edge + `1px` rim, crowned by `44x48` jet-black main menu tile bearing `LocalEnginecrashMenuMarkTemplate` and bottom amber gate; active slot snaps into a jet-black sprue plate with `3px` Motorsport Amber spine and amber icon |
| `Views/TopPanel.xaml` & `CustomControls/TopPanelItem.xaml` | `50px` matte-black top bar closed by ragged `ink-splatter-h.png` edge + `240px` Motorsport Amber lead rule, `244x32` molded search well (`SearchBox`), sorting-first `PART_PanelMainItems` icon switches (active = Motorsport Amber tile with dark ink), Signal Orange teardrop active-filter pin (`DataChangeNotifBrush`), and `204x32` `ProgressCapsule` (3 cycling gantry lamps, ellipsis status, `n/m` counter, 3px amber foot meter with indeterminate sweep, square icon-only cancel key); `TopPanelMenu` is plain `BasedOn` `ContextMenu` |
| `DerivedStyles/MainWindowStyle.xaml` | Main window shell with `WindowBarButton` square molded chrome keys (Crash Red Close) |
| `DerivedStyles/StandardWindowStyle.xaml` | Settings / Add-ons / Extension / Progress dialogs with `CaptionHeight=44`, continuous cutting-mat workbench backdrop (collapsed under window art), `LocalEnginecrashEmblemTemplate` title badge, `WindowProgress` `+20px` content clearance (`0,64,0,0`), and standalone `WindowDesignStyle` |
| `Views/FilterPanelView.xaml` & `Views/ExplorerPanel.xaml` | Molded dark matte-black sidebars (`28px` filter controls, Signal Orange active-filter badge, square close key) |

## Components

Both `Views/DetailsViewGameOverview.xaml` and `Views/GridViewGameOverview.xaml` are generated by `art/gen-overviews.mjs` with `scripts/game-page-breakpoints.mjs` (`GameDetailsPanePosition`: `Right` default, `Left`, `Center`/`Stretch`; 3/2/1-column responsive metadata reflow; `300px` usable inner metadata width; `SteamScreenshotsGameScope` + 12s skeleton; designed `EmptyGameTemplate` centered over `PART_ScrollViewHost Visibility="Visible"`: abstract knobby off-road tyre tracks (`Images/fx/tyre-tracks.png`, lit rim copy under a jet-black sprue copy, one 0.8s settle-in, no mascot and no loop)).

| Playnite file | MotorStorm: RC component |
|---------------|--------------------------|
| `Common.xaml` (`LocalEnginecrashMenuMarkTemplate`) | Custom animated main menu mark: molded sprue bezel with top/bottom gates enclosing 3 racing-start gantry bars; bars sequentially ignite Amber and shift right on hover, while Racing-Green GO bezel + breathing start lamp activate when the menu is open |
| `DerivedStyles/PlayButton.xaml` | Motorsport Amber Start-Gantry Play slab with diagonal checkered-mesh tail collared in a 3px jet-black sprue frame + 4 connector gates; hover lifts to Start-Lamp Gold with sheen & `+1.5px` kick (strictly gated inside `IdleHoverGate` so running states never bleed amber); Launching/Running fills Racing Stage Emerald with segmented scan sweep, `RunningActionIndicator` 3-lamp start gantry, and instant crisp white `Cancel` on Running hover (`4.68:1` launching, `6.24:1` running) |
| `DerivedStyles/DetailsViewItemStyle.xaml`, `GridViewItemStyle.xaml`, `DefaultControls/ListView.xaml` | Molded dark sprue plates with `3px` Amber left spine + amber text on select, inline hover Play/Install buttons (`RowHoverPlay`/`RowHoverInstall`), and Racing Emerald segmented scan sweep + 3-lamp gantry badge (`RunningMarkPlate`) |
| `DerivedStyles/GridViewItemTemplate.xaml` | Molded sprue-framed cover mounts (`GridViewItemHoverBorderBrush` white hover, Amber select) with `50x50` circular `GridTileButton` Play/Info medallions |
| `DefaultControls/ContextMenu.xaml` & `DefaultControls/Menu.xaml` | Unified `LocalSprueMenuBoardTemplate` (outer `3px` jet-black sprue runner with top/bottom/side gates + `3px` Motorsport Amber crown bar + dark molded inner plate), `30px` rows, 24 bespoke bare duotone workshop/motorsport PNG menu icons (`art/menu-icons.json`), sprue runner separators with molded gate pips, detached keycap pills, Racing-Green circular check badge, and Crash-Red `Exit` (`Alt+Q`) plate |
| `DefaultControls/TextBox.xaml`, `PasswordBox.xaml`, `ComboBox.xaml`, `CustomControls/SearchBox.xaml` | Shared `LocalSprueFieldTemplate` (etched bottom sprue bar + top-left/bottom-right molded gate pips; lit rim on hover; Amber bar + glowing corner gates on focus/open); `ComboBox` adds a `30px` right-docked molded arrow keycap separated by a concrete groove (`40px` right room on `ContentSite` & `PART_EditableTextBox`, `PART_Popup` reusing `LocalSprueMenuBoardTemplate`, `FieldOverlay.Tag="Active"` strictly on `IsDropDownOpen` or editable focus) |
| `DefaultControls/CheckBox.xaml`, `RadioButton.xaml`, `Slider.xaml` | Molded square dark check sockets with Racing-Green/Amber fill; hub-cap concentric radio rings; MotorStorm `CONTROL OPTIONS` circular `(-)` / `(+)` end-node sliders with Amber fill bar (`GameBannerHeight`/`GameBannerDarken` disabled under window art) |
| `DefaultControls/TreeView.xaml` | Bare `28px` body-font section tree (`WindowSettings=248`, `WindowExtensions=280`, `16px` child indent, `VerticalScrollBarVisibility=Visible`, Amber active text + `3px` spine) |
| `DefaultControls/Button.xaml`, `ToggleButton.xaml`, `TabControl.xaml`, `GroupBox.xaml`, `ScrollViewer.xaml`, `ToolTip.xaml`, `ProgressBar.xaml` | Molded sprue plates (`Button.xaml` scales ThemeModifier `Width=41` color pickers to `32px`), sprue-framed content-sized `GroupBox` cards (Statistics-safe), Amber-capped tabs, concrete-trough scrollbars |

## Previews

`art/preview-details.html` and `art/preview-settings.html` render `art/screenshot-details.png` and `art/screenshot-settings.png` at `1280x720` via `scripts/take-screenshots.ps1 -Extension enginecrash`, using `var(--rc-*)` tokens injected from `src/tokens.css` and bundled `Saira Condensed` + `Barlow Semi Condensed` fonts (zero `system font used` warnings, `preview-layout.mjs` passing). Signature motifs drawn: scratched concrete cutting-mat workbench with etched grid & bottom-right black ink splatter, ragged ink-splatter chrome borders, 5px jet-black outer RC sprue frames with open concrete gutters and vertical connector gates around detached header bars and card bodies, Motorsport Amber Play slab with checkered mesh, circular `(-)/(+)` sliders, and Signal Orange filter pin.

## Deviations

- Game cover placeholders in `preview-details.html` use 6 explicit accent hex colors for cover artwork thumbnails (not theme UI chrome); all 187 UI colors in `preview-details.html` and all 135 colors in `preview-settings.html` use `var(--rc-*)` tokens.

## Not verified yet

- None (validated in `Package` mode, all 12 WPF regression suites, `RunningMotionFrames`, `MenuRender`, `render-menu-icons --check`, `preview-layout`, `check-all -Quick`, and live Playnite deployment verified).
