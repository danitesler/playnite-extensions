# Skyglass 7 — Creative Brief

Mode: **Faithful** (authentic Windows Vista / Windows 7 Aero Glass: exact 50%-split specular controls, DWM diagonal frosted glass reflections, Vista/7 Aurora taskbar rail, Explorer ice-blue Details pane, etched-gutter context menus, and luminous emerald taskbar progress sweeps). Unofficial theme inspired by Microsoft Windows Vista and Windows 7 Aero; zero Microsoft binaries, icons, wallpapers, or trademarks (see [`RESEARCH.md`](RESEARCH.md) and `info/NOTICE-Skyglass7.txt`).

## 1. Candidate Lenses -> Pick 1

Last 5 themes in `src/themes/AGENTS.md`: **Overpass** (GTA IV stark `#0A0B0C` Swiss monochrome + Liberty map), **Neonrust** (RAGE 2 dark petrol datapad + hot magenta), **Umbralune** (Bayonetta 2 midnight sapphire + baroque gold filigree), **Henchwork** (Evil Genius 2 dark navy lair console + mustard blocks), **Canister** (TMNT nocturnal chalk + mutagen splatter). Existing Microsoft themes: **Silver 98** (flat grey 3D bevels, 0px, VGA pixels), **Greenfield XP** (opaque Royal Blue plastic, warm `#ECE9D8` beige, Luna Orange hover, green Start), **Fluence** (dark flat Windows 11 Mica).

- **(a) Diegetic / Artifact — Windows Media Center 7 Ten-Foot Dark Glass**: Full-bleed dark sapphire living-room carousel with giant translucent tiles. *Dropped*: clashes with Playnite Desktop's dense mouse-driven library, Settings tree, and light Explorer controls, and drifts into another dark blue theme.
- **(b) HUD / Telemetry — Windows Vista Sidebar Gadgets**: Floating circular analog clock, CPU dial, and glassy mini-widgets stacked over dark aurora wallpaper. *Dropped*: turns game metadata into decorative widget clutter and loses the crisp Explorer document hierarchy.
- **(c) Windows 7 Aero Glass Explorer & Games Explorer Shell — CHOSEN**: Playnite dressed as a native Windows 7 Aero Glass desktop application — crisp `#FFFFFF` Explorer client surface and `#F2F7FC` ice-blue Details pane framed by translucent Sky-Aurora Aero Glass chrome (`#3673B3` top bar with `54°` DWM glass reflections, `#23588E` vertical taskbar rail with flowing Vista/7 Aurora ribbons and animated Four-Facet Prismatic Glass Start Orb, joined top-right glass caption buttons with wider ruby-red Close), authentic 50%-split glossy buttons, pale sky-blue Explorer selection pills with deep navy ink, etched-gutter `#F0F0F0` context menus, and Windows 7's iconic luminous emerald-green taskbar progress sweeps for launching/running games. Immediately distinct from every recent dark theme AND unmistakably separated from `Greenfield XP` and `Silver 98`.

## 2. Source DNA (5 Measured Traits)

| Measured Trait | Source Capture / Spec | Where It Lands in Playnite |
| --- | --- | --- |
| **Translucent Sky-Aurora Glass Frame with `54°` DWM Reflection Streaks** (`#3673B3` / `#23588E`, `#FFFFFF` inner bevel, `#183E66` outer seam) | Ref 2, Ref 3, Ref 4, `7.css _window.scss` | 44px left taskbar rail (`Sidebar.xaml` + `aurora-rail.png`), 50px top bar (`TopPanel.xaml` + `glass-streaks-h.png`), 42px dialog title bands (`StandardWindowStyle.xaml`), joined caption cluster (`MainWindowStyle.xaml`, `WindowBarButton.xaml`) |
| **50%-Split Specular Gloss Controls** (45% luminous top half → crisp horizon step → reflected lower bounce, `#8E8F8F` → `#3C7FB1` hover + `#34DEFF` aqua focus pulse) | Ref 4, `7.css _button.scss`, `_scrollbar.scss`, `_dropdown.scss` | `Button`, `ToggleButton`, `RepeatButton`, `PlayButton` (Sapphire Command Glass), `ComboBox` right cap, `ScrollBar` thumbs, `PropertyItemButton` chips |
| **Ice-Blue Explorer Selection & Details Pane** (`#F2F7FC` / `#E3EEF9` subtle wash, `#CFE8FC` glossy pale-sky selection pills with `#7DA2CE` outer rim + `#FFFFFF` inner bevel + deep `#0B2542` ink) | Ref 1, Ref 2, Ref 3, Ref 4 | `DetailsViewItemStyle`, `ListViewItem`, `TreeView` Settings sidebar, `DetailsViewGameOverview` / `GridViewGameOverview` metadata pane |
| **Etched-Gutter `#F0F0F0` Aero Menus & Recessed Inputs** (`2px` `#D7DCE2`/`#FFFFFF` vertical icon gutter at `x=30px`, `#ABADB3` → `#5794BF` → `#3D7BAD` fields with aqua focus bloom) | Ref 4, `7.css _menu.scss`, `_textbox.scss` | `ContextMenu`, `Menu`, `ComboBox` popup (`LocalSkyglass7MenuBoardTemplate`), shared `LocalSkyglass7FieldTemplate` across `TextBox`, `PasswordBox`, closed `ComboBox` |
| **Luminous Emerald Aero Glass Progress & Taskbar Sweep** (`#0BD82C` / `#0B8724` split-gloss green glass + traveling specular shimmer) | Ref 4, `7.css _progressbar.scss`, Windows 7 Taskbar | `ProgressBar`, `PART_ProgressGlobal` (`Height="12"`), and all four `RunningIndicator` surfaces (details row, list row, cover tile, Play/ContextAction button) |

## 3. Focal Hierarchy & Source Translations

- **Hero Focal Pieces (2)**:
  1. **Aero Glass Shell Frame + Four-Facet Prismatic Start Orb** (`Sidebar` Aurora Glass taskbar rail + `TopPanel` DWM reflection bar + joined glass caption cluster with ruby-red Close).
  2. **Aero Glossy Sapphire Command Play Slab** (`PlayButton.xaml`: 50%-split deep sapphire glass `#5EB2F2 → #2984D4 / #1460AC → #2891E4` with crisp `#FFFFFFAA` inner glass bevel, diagonal reflection sweep `glass-sheen.png`, and luminous `#34DEFF` cyan-aqua hover halo).
- **Source UI Translations (6 unmistakable on sight)**:
  1. **Windows 7 Start Orb** → `PART_ElemMainMenu` (`LocalSkyglass7MenuMarkTemplate`: glossy glass sphere with 4 luminous angled glass facets; hover blooms an aqua halo and rotates the prism `+18°`; menu-open breathes an aurora sky ring).
  2. **Windows 7 Explorer Instant Search Box** → `PART_TextMainSearch` (crisp white recessed search well embedded in the Aero glass top bar with sky-blue magnifier).
  3. **Windows 7 Explorer Details Pane** → Game page metadata dossier (`#F1F7FD → #E6F0FA` glass-rimmed card crowned by a glossy Explorer Command header band and etched double hairlines).
  4. **Windows 7 Drive / WEI Rating Bar** → `TextBlockGameScore` (crisp white glass badge with glossy 50%-split emerald/amber/crimson left gauge bar).
  5. **Windows 7 Taskbar Green Progress Glow** → `RunningIndicator` & `ProgressBar` (luminous emerald glass horizontal shimmer sweep while launching; calm emerald glass breath while running).
  6. **Windows 7 Context Menu with Vertical Gutter** → `LocalSkyglass7MenuBoardTemplate` (shared across main menu, top-bar dropdowns, game menus, and `ComboBox` popups).

## 4. Material & FX Plan (`art/sprites.py`)

Flat XAML gradients alone cannot convey DWM's angled glass reflections or Aurora light curtains. Build 4 deterministic pure-white (`255, 255, 255`) RGBA alpha masks in Phase A via `art/sprites.py` (fixed seed, inspected on a scratch contact sheet) shared by HTML (`-webkit-mask`) and XAML (`OpacityMask`):
- `src/Images/fx/glass-streaks-h.png` (960×120): `54°` Windows 7 DWM diagonal glass reflection stripes for `TopPanel`, `StandardWindowStyle` title band, and `EmptyGameTemplate`.
- `src/Images/fx/aurora-rail.png` (88×720): Flowing Vista/7 Aurora light ribbons + subtle diagonal glass streaks for the 44px left taskbar rail.
- `src/Images/fx/glass-sheen.png` (320×80): Curved diagonal glass reflection sweep for `PlayButton` hover, cover hover, and Explorer Command headers.
- `src/Images/fx/pane-glow.png` (420×300): Whisper-soft top-right glass caustic glow for the light Explorer Details pane and dialog surfaces (collapsed under `ShowBackgroundImageOnWindow=True`).

## 5. Shell, Texture & Component Levers

| Lever | Choice |
| --- | --- |
| **Background & side-panel textures** | Crisp `#FFFFFF` library canvas + `#F2F7FC` ice-blue nav/details tint + subtle `pane-glow.png` caustic; `aurora-rail.png` on the 44px glass rail; `glass-streaks-h.png` across the 50px glass top bar and 42px Settings title band. All chrome fills & textures collapse/turn transparent under `ShowBackgroundImageOnWindow=True`. |
| **Layout & structural dividers** | Etched Aero double hairline (`1px` `#C4D7EC` groove over `1px` `#FFFFFF` highlight) led by a `16×2` sky-cerulean glass glint bar. |
| **Left-side menus & navigation** | 44px translucent Aero glass rail crowned by the `44×48` Prismatic Glass Start Orb, frosted glass taskbar plates (`#69E2FF` lower active glow bar), subtle Windows 7 "Show Desktop" foot sliver; Settings `TreeView` with calm `28px` bare rows lighting into pale sky-glass pills + `2px` `#1B75C9` left bar when selected. |
| **Inputs & search** | `LocalSkyglass7FieldTemplate` (shared across `TextBox`, `PasswordBox`, closed `ComboBox`): recessed Aero bevel with subtle top shadow & bottom-left silver glint at rest; `#5794BF` border + `#D9F0FC` inner ice gleam on hover; one-shot `180ms` `#3D7BAD` rim + `#79CEFA` aqua glass bloom on focus (`Tag="Active"`). `SearchBox` embeds a white Instant Search well in the glass top bar. |
| **Dropdowns & popup menus** | Dedicated `24px` glossy 50%-split right arrow cap on `ComboBox` (`34px` right margin on `ContentSite`/`PART_EditableTextBox`); unified `LocalSkyglass7MenuBoardTemplate` (`#F0F0F0` sheet, `#979797` rim, `#FFFFFF` inner bevel, `2px` etched vertical gutter at `x=30px`, `3px` Aero Sky glass top cap). |
| **Checkboxes, radios & sliders** | Exact 7.css recessed square `CheckBox` (`#8E8F8F` → `#3C7FB1` + `#DEF9FA` sky glow, deep sapphire `#1E3F7A` check), circular glossy `RadioButton` with `#7CD3EB → #1985C0` glass sphere dot, pentagonal downward-pointing glassy `Slider` thumb on recessed `3px` track, and luminous `#0BD82C` glossy `ProgressBar`. |
| **Buttons & bespoke icons** | 50%-split glossy silver Aero push buttons (`#F2F2F2 → #CFCFCF` turning `#EAF6FD → #A7D9F5` sky glass on hover); bespoke Aero-proportioned vector `Icon<Role>` geometries in `Media.xaml`; 24 bare glossy Aero glass duotone PNG menu icons (`art/menu-icons.json` → `src/Images/Skyglass7/*.png`). |
| **Hero banner transition** | Full-bleed banner with crisp `1px` top glass inset, smooth lower fade into `#FFFFFF`, and a `2px` sky-cerulean Explorer Command horizon rule (`#7CB8E8 → #1B75C9 → #D5E6F7`). |
| **Metadata container & group break** | Rounded `4px` `#F1F7FD → #E6F0FA` Explorer Details glass card (`#B6CDE5` outer rim, `#FFFFFF` inner bevel) crowned by a glossy `#FFFFFF → #DCE7F6` Command header band; groups separated by etched `#C4D7EC`/`#FFFFFF` double hairlines with `16px` sky glint ticks. |
| **Chip & score silhouette** | `3px`-rounded glossy silver-blue Aero tag buttons (`#EEF4FA`, `#9AB8D6` rim, `#FFFFFF` inner bevel) turning sky glass on hover; `TextBlockGameScore` white glass badges with a `4px` 50%-split emerald/amber/crimson rating bar. |
| **Row & cover selection mark** | Details row: pale `#EAF6FD` glass hot-track pill (`110ms`) → glossy `#CFE8FC` Explorer sky pill with `#7DA2CE` rim, `#FFFFFFCC` bevel, `3px` `#1B75C9` left bar, and `#0B2542` ink. Grid cover: `4px` Games Explorer glass box-art frame lighting with sky-glass halo + `glass-sheen.png` sweep on hover, locking `#3C7FB1` double bevel on select; `50×50` glossy Aero Glass Orb `GridTileButton`s. |
| **Side-panel close plate** | `28×28` `4px`-rounded Aero Glass caption plate (frosted silver glass + dark `×` at rest; fades `120ms` into glowing Aero Ruby-Crimson glass `#EE6D56 → #D42809` with white `×` on hover). |

## 6. Popup Menu Levers (`docs/themes/menus.md`)

| Lever | Choice |
| --- | --- |
| **Panel** (`LocalSkyglass7MenuBoardTemplate`) | `30px` rows on `#F0F0F0` Aero sheet (`CornerRadius="3"`), `#979797` outer rim, `#FFFFFF` inner bevel, signature `2px` etched vertical icon-gutter seam (`#D7DCE2` + `#FFFFFF` at `x=30px`), and a `3px` glossy Aero Sky-Glass top reflection strip (`#64A8E6 → #3673B3`). |
| **Highlight** | Authentic Aero 50%-split pale sky-glass pill (`#F1F8FE → #E4F3FD` 48% / `#CBE6FC → #DCEFFD`) with `#7DA2CE` rim, `#FFFFFFCC` inner bevel, and `3×14` `#1B75C9` left accent pip fading in over `110ms` (`CubicEase`); deep `#0B2542` ink (> 11:1). |
| **Group break** | `9px` Aero etched double horizontal rule (`1px` `#D7DCE2` over `1px` `#FFFFFF`) starting from the vertical icon-gutter line (`Margin="32,0,4,0"`). |
| **Icons** | 24 bare full-frame glossy Aero glass duotone PNGs (`Images/Skyglass7/*.png`, `finish: ["gloss","bevel"]`, crisp white contour halo) legible on both `#F0F0F0` rest and `#CFE8FC` sky hover; `TextElement.Foreground` set on `TargetName="Icon"` in `IsHighlighted` / Exit triggers. |
| **Shortcuts** | Right-aligned `Segoe UI` muted slate (`#4D5D6E`) accelerators shifting to deep Aero sapphire (`#13467C`) on the sky-glass highlight pill. |
| **Submenu mark** | Crisp right-pointing Aero triangle (`IconSubmenu`), slate at rest, deep sapphire on highlight and held sky-glass pill on `IsSubmenuOpen`. |
| **Marked rows** | `Alt+Q` Exit wears `#B82517` crimson text at rest and highlights with the Aero glossy Ruby-Crimson Close glass pill (`#EE6D56 → #D42809`, `#9E1F0F` rim, `#FFFFFF66` inner bevel) + pure `#FFFFFF` text (`5.4:1`); checked rows show a `16×16` sky-glass recessed square (`#E4F2FD → #C3E2FA`, `#7DA2CE` rim) with deep sapphire checkmark. |

## 7. Motion Language

- **Durations**: Fast `110ms` (Aero hot-track glass pills, caption button cyan/red ignition, menu highlight), Base `180ms` (input aqua focus bloom, row/cover selection settle, Start orb hover prism turn), Slow `340ms` (Start orb open aurora pulse, dialog/banner settles).
- **Easing**: Smooth glassy `CubicEase` (`EaseOut`) matching Windows 7 DWM's fluid alpha-crossfade transitions (no bouncy cartoon overshoots, no stepped pixel jumps).
- **Hero Moment**: `PlayButton` hover crossfades the 50%-split sapphire glass brighter, sweeps `glass-sheen.png` diagonally across the face, and ignites a crisp `#34DEFF` aqua-cyan glass inner rim; press shifts `1px` down into deepened `#135299` glass.
- **Running / Launching (`RunningIndicatorBrush` = `#0B8724`)**: Launching sweeps a glossy `#0BD82C` emerald glass band (`RunningScan`) + fills a 2px emerald glass foot bar + ripples 3 glowing emerald glass beads (`1.7s` loop); Running holds the emerald glass frame with a calm `3.0s` breath (`0.72 → 1.0`).

## 8. Brand & Restraint

- **Name**: **Skyglass 7** (`key: skyglass7`, directory: `src/themes/Skyglass7`).
- **Original Mark (`art/mark.svg` & `LocalSkyglass7MenuMarkTemplate`)**: **Four-Facet Prismatic Glass Orb** — a glossy circular glass orb enclosing four beveled diamond-pane facets tilted in light refraction (zero Microsoft flag or trademarked emblem), used in `PART_ElemMainMenu`, the Settings title band, `EmptyGameTemplate`, and `info/icon.png`.
- **`GameBannerTintBrush`**: `#183E66` (`--aero-glass-deep`, deep Aero Sapphire Glass) so banner darkening integrates smoothly with the glass frame.
- **Restraint & Anti-Slop Rules**: Keep the library list, grid canvas, and description text crisp, airy, and readable on `#FFFFFF` / `#F2F7FC` with zero heavy card borders on every row, zero unmotivated neon outlines, zero dark-slate dashboard drift, zero uppercase monospace sci-fi labels, and zero XP orange hover borders or Win98 flat grey bevels.
