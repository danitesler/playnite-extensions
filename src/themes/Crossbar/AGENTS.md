# Crossbar — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0, **Showcase** mode) inspired by the **PlayStation 3 XMB** (firmware 3.x–4.x, default August violet theme, evening brightness). Dark, frameless, floating UI over a slowly drifting wave sky.

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

## Sources

Reference notes, measurements, and asset sources are documented in [`RESEARCH.md`](RESEARCH.md). Creative brief (ambition, source DNA, UI translation map, signature levers, motion language, branding): [`BRIEF.md`](BRIEF.md).

## Tokens

| Token (`src/tokens.css`) | Key (`Constants.template.xaml`) | Used for |
|--------------------------|---------------------------------|----------|
| `--xmb-sky-top` / `left` / `deep` / `low` / `hi` / `warm` | `LocalSkyBrush`, `LocalSkyHiGlowBrush`, `LocalSkyWarmGlowBrush`, `WindowBackgourndBrush` | Diagonal August violet sky gradient behind Library and dialog bodies |
| `--xmb-dusk` (`#2C2249`) | `MainColorDark`, `GameBannerTintBrush`, `LocalDuskBrush`, `ScrimBrush` | Hero banner darkening floor, Play running scrim, dark-glass discs |
| `--xmb-white` (`#FFFFFF`) | `GlyphBrush`, `FocusBrush`, `HeadingForegroundBrush`, `SelectedForegroundBrush`, `LocalInkBrush` | Selected text & icons (+ bloom), focus ring, active rims |
| `--xmb-row` (`#ECE6FA`) / `--xmb-dim` (`#D4D3EA`) / `--xmb-icon` (`#C3C6E2`) | `TextBrush`, `TextBrushDarker`, `SidebarItemForegroundBrush` | Unselected rows, captions/metadata labels, resting category icons |
| `--xmb-ink` (`#2C2249`) | `TextBrushDark` | Deep violet ink on white-flashed pressed buttons & checked checkboxes |
| `--xmb-rim` / `--xmb-rim-soft` / `--xmb-wash*` | `InputBorderBrush`, `ButtonBackgroundBrush`, `LocalCapsuleFillBrush`, `LocalCapsuleHotFillBrush`, `LocalCapsuleSheenBrush` | Clock-capsule glass rims, fills, top sheen, fading row washes |
| `--xmb-panel` (`#17121F`) -> `--xmb-panel-deep` (`#0B0910`), `--xmb-panel-edge` (`#6A6380`) | `PopupBackgroundBrush`, `PopupBorderBrush`, `LocalPanelBrush`, `LocalPanelEdgeBrush` | Options (△) popup menu column and lit left edge |
| `--xmb-modal` (`#101010`), `--xmb-rule` (`#9F9F9F`) | `WindowTitleBackgroundBrush`, `LocalModalBrush`, `LocalRuleBrush` | Install-dialog dark title band and closing fading rule |
| `--xmb-lime` (`#98C135`) -> `--xmb-lime-deep` (`#6A8D19`) | `RunningIndicatorBrush`, `ProgressBarForegroundBrush`, `PositiveRatingBrush`, `LocalLimeBrush` | Install progress bar, top-bar progress meter, launching/running game states |
| `--xmb-silver` / `--xmb-gold` / `--xmb-card-ink` | `LocalSilverBrush`, `LocalGoldBrush`, `LocalCardInkBrush`, `DataChangeNotifBrush` | Silver-glass trophy level score card, gold star/bar, active filter dot |
| `--xmb-red` (`#D9384C`) / `--xmb-red-text` (`#FF7A88`) | `DangerBrush`, `NegativeRatingBrush`, `LocalDangerTextBrush` | Close button hover, Exit menu item danger style |

Bundled font: **M PLUS 1p** (`Regular`, `Medium`, `Bold`, SIL OFL 1.1) in `src/Typography/`, standing in for FOT-Rodin (mixed case everywhere, never uppercase).

## ThemeModifier

Uses a custom `src/thememodifier.yaml` (`# custom`) exposing a single **Theme color** picker (`WindowBackgourndBrush`) that shifts the entire XMB sky gradient, corner glows, and popup menu tint automatically, alongside the standard Game page (`GameBannerHeight`, `GameBannerDarken`, `GameDetailsPaneWidth`, `GridDetailsPaneWidth`, `GameDetailsPanePosition`), Spacing (`ControlHeight`, `IconSize`) and **Background** controls.

### Background animation (`LocalBackgroundMotion`, `sys:Int32` 0-6, default 1)

| Value | Template (`Common.xaml`) | What moves | Mask (`art/sprites.py`) |
|-------|--------------------------|------------|-------------------------|
| 0 | none | Still gradient | - |
| 1 Wave | `LocalMotionWaveTemplate` | Two strand ribbons + sparkle dust | `wave-a`, `wave-b`, `sparkle` |
| 2 Silk | `LocalMotionSilkTemplate` | Three translucent sheets sliding and breathing | `silk` |
| 3 Swell | `LocalMotionSwellTemplate` | Handheld-XMB solid waves along the foot | `swell` |
| 4 Glow | `LocalMotionGlowTemplate` | Three wide pools of light wandering and breathing | `bloom` |
| 5 Sheen | `LocalMotionSheenTemplate` | Soft diagonal bands sliding across the window | `sheen` |
| 6 Contour | `LocalMotionContourTemplate` | Parallel hairlines flowing low on the screen | `contour` |

Rules when adding or changing a style:

- It is a background: no focal objects (particles, discs, orbiting lights, curtains), low opacity, slow periods. The first set of styles 4-7 was replaced for being too prominent.
- `LocalCrossbarSkyTemplate` swaps the template of its `Motion` control by `DataTrigger`, so only the picked style is built and animating. Its storyboard starts on `IsVisible` and is removed on exit.
- No desired size: fixed-size art goes in a 0x0 `Canvas`; tiled layers are `Rectangle`s with a negative margin of exactly one tile, so translating within `[-tile, 0]` never shows an edge. The `ImageBrush` viewport must match that tile.
- `Duration` seconds stay below 60 (`0:1:4`, not `0:0:64`), or the validator fails.
- ThemeModifier's int slider truncates and has no snapping; `DefaultControls/Slider.xaml` snaps the row tagged `LocalBackgroundMotion` to whole steps. A new style needs the range in `thememodifier.yaml` and its label updated.

## Component spacing (`src/Common.xaml`)

| Key | Value | PlayStation 3 XMB role |
|-----|-------|------------------------|
| `ControlHeight` | `32` | Clock-capsule fields, buttons, top-bar tools (28 in filter panel) |
| `ButtonPadding` | `16,5` | Airy horizontal room inside glass capsules |
| `InputPadding` | `10,5` | Clock-capsule text inset |
| `MenuPadding` / `MenuItemPadding` | `0,6` / `14,5` | Edge-to-edge 30px options-panel rows |
| `GameBannerHeight` | `340` | Tall PIC1 banner dissolving softly into the drifting wave sky |
| `ControlCornerRadius` | `6` | Scaled clock-capsule radius |

## Shell

| File | What it draws |
|------|---------------|
| `Views/Library.xaml` | Continuous August violet sky (`LocalCrossbarSkyTemplate`: the picked background animation behind the whole library, extending `-44px` under the rail; collapses under `ShowBackgroundImageOnWindow=True`) |
| `Views/Sidebar.xaml` + `CustomControls/SidebarItem.xaml` | Frameless 44px left rail crowned by the animated 44×48 XMB cross mark (`LocalCrossbarMenuMarkTemplate`); current item grows and blooms white |
| `Views/TopPanel.xaml` + `CustomControls/TopPanelItem.xaml` | Transparent 50px horizontal category bar: 244×32 clock-capsule search, filter toggle with 7px gold active dot, sorting-first icon view switches, 204×32 clock-capsule `ProgressCapsule` with mini-cross activity mark & lime foot meter, notifications |
| `DerivedStyles/StandardWindowStyle.xaml` + `DefaultControls/TreeView.xaml` | 44px `#101010` install-dialog title band closed by a `#9F9F9F` fading rule, `LocalCrossbarMarkTemplate`, `WindowSettings` & `WindowProgress` (+20px) triggers, `LocalCrossbarSkyTemplate` body backdrop, bare 28px white-blooming tree rows |

## Components

| Playnite file | PlayStation 3 XMB component |
|---------------|-----------------------------|
| `DefaultControls/{TextBox,PasswordBox,ComboBox}.xaml` | Clock-capsule glass field (`LocalCrossbarFieldTemplate`): top sheen, 1px top-edge glass glint, hover lift, one-shot white focus rim + top horizon glint + bloom; 30px glass chevron cap (`40px` right room) |
| `DefaultControls/{ContextMenu,Menu}.xaml` | Options (△) dark column (`LocalCrossbarMenuBoardTemplate`) sliding 12px from the right with 1px lit left edge, 30px fading-wash bloom rows, 8px hairline group breaks, plain 11px shortcuts, Exit in danger red, glowing checked dots |
| `DefaultControls/{CheckBox,RadioButton,Slider,ProgressBar}.xaml` | Translucent glass checkboxes/radios lighting white with bloom; glowing white orb slider; bevelled grey + lime PS3 install progress bar |
| `DerivedStyles/PlayButton.xaml` | Clock-capsule Play button with white bloom hover, white flash press, and solid lime running state (`LocalDuskBrush` scrim >4.5:1 contrast, comet sweep, `Cancel` on hover, 34px `PlayRoom`) |
| `DerivedStyles/{DetailsViewItemStyle,GridViewItemStyle,GridViewItemTemplate}.xaml` | Frameless XMB rows (bloom + 6px slide + `RowHoverAction`), growing covers with white rim + bloom + 50×50 circular glass hover discs |
| **Running game** (`PlayButton`, `DetailsViewItemStyle`, `GridViewItemStyle`, `ListView`) | PS3 install-lime (`#98C135`) across all 4 surfaces: soft comet `RunningScan` sweep (1.6s), bevelled 2px lime `RunningFill` foot bar, and pulsing XMB lime cross-node & rippling ring (`RowRoom` 34px, `PlayRoom` 34px); quiet 3.2s idle pulse while running |
| `Views/{DetailsViewGameOverview,GridViewGameOverview}.xaml` (`art/gen-overviews.mjs`) | Soft-fading PIC1 hero banner, glowing white title, borderless metadata with fading hairline group breaks, silver-glass PS3 Trophy Level score card (gold star + bar), 28×28 circular dark-glass `SidePanelCloseButton`, `EmptyGameTemplate`, responsive `GameDetailsPanePosition` |

## Previews

`art/preview-details.html` and `art/preview-settings.html` render to `art/screenshot-details.png` and `art/screenshot-settings.png` using `tokens.css`, `src/Images/fx/{wave-a,wave-b,sparkle,bloom}.png`, and bundled `M PLUS 1p`.

## Deviations

- Sky brightness is set to the XMB's evening level (~0.8x of daytime August captures) so 85% white unselected rows and 70% captions remain >= 4.5:1 across the lightest top-right sky corner.
- Store red (`#A92B2F`) is lifted to `#D9384C` (`--xmb-red`) for >= 4.5:1 white text on danger plates and `#FF7A88` (`--xmb-red-text`) on the dark options column.
