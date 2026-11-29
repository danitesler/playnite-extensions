# Pinstripe X — Creative Brief

**Mode:** `Faithful` (Classic Mac OS X 10.0–10.3 Aqua OS UI — exact sampled value ladder, pinstripe material, lickable gel optics, traffic-light jewels, and smooth Aqua easing; zero invented gaming glows or dark-mode clichés).

## 1. Candidate Lenses (3 -> 1)
1. **(a) Classic Mac OS X 10.0–10.2 Finder & Pinstripe Workspace — CHOSEN**: Pure `#FFFFFF` Finder reading canvas + cool ice-blue Source List (`#EDF2F9`), 4px horizontal silver-white pinstripe toolbar/menus/dialogs (`pinstripe-h.png`), iconic **Aqua Blue Swirl + Frosted Glass Dock** 44px left rail (`aqua-swirl-rail.png`), glossy Aqua Blue & Silver-White gel capsules, Get Info Pinstripe Inspector metadata card, and Traffic-Light jewels. Directly honors all 4 user captures and sits cleanly apart from the last 5 repo themes (`Enginecrash` scratched dark concrete/sprue, `Skyglass 7` dark-sapphire Vista/7 glass + 54° streaks, `Overpass` dark Swiss monochrome map, `Neonrust` dark oxidized datapad, `Umbralune` nocturnal sapphire tarot) as well as `Baylight 27` (dark modern macOS 27 Liquid Glass).
2. **(b) Brushed Metal QuickTime / iTunes 2002 Console — DROPPED**: Heavy dark-metallic aluminum noise everywhere hides the airy pure-white Finder canvas and iconic horizontal pinstripes featured across the captures.
3. **(c) System Preferences Utility Grid — DROPPED**: Flat grey-pinstripe-only icon sheet lacks Finder's luminous white reading hierarchy needed for Playnite's details overview and descriptions. Reserved instead for Playnite's Settings window chrome.

## 2. Source DNA (5 Measured Traits)
1. **Horizontal Silver Pinstripes (`pinstripe-h.png`)**: Crisp 4px alternating `#FFFFFF`/`#EFEFEF` bands on TopPanel, Popup menus, Settings window chrome, GroupBoxes, and the Get Info metadata Inspector — contrasted against pure `#FFFFFF` reading space.
2. **4-Layer Lickable Gel Optics (`gel-sheen.png`)**: Crisp rim + top white specular reflection dome + saturated optical core + bright cyan/pearl lower internal caustic glow across Play, default/normal buttons, active tabs, ComboBox caps, checkboxes, radios, progress bars, and scrollbar thumbs.
3. **Aqua Blue Swirl + Frosted Dock Rail (`aqua-swirl-rail.png`)**: Deep cobalt-to-sky flowing silk waves behind the 44px left rail with a frosted white glass Dock strip and glowing cyan-white active indicator bar.
4. **Traffic-Light Gel Jewels & Emerald Online State**: 3D glossy Coral-Red, Amber-Gold, and Emerald-Green orbs for window chrome, side-panel close hover, red active-filter bead, and **Aqua Emerald Jewel (`#1E7E26`)** for running/launching games (distinct from Blue Play/Selection!).
5. **Friendly Early-2000s Humanist Clarity (`Open Sans` stand-in for Lucida Grande)**: Wide, open-aperture sentence-case Regular/SemiBold/Bold typography with crisp dark `#14181F` ink on light surfaces and pure `#FFFFFF` on saturated Aqua Blue gel bars.

## 3. Focal Hierarchy & Source Translations
- **Hero Focal Pieces (2)**:
  1. **Aqua Blue Default Gel `PlayButton`** (staged in its luminous hovered state in `preview-details.html`: deep sapphire rim, glossy upper white dome, bright `#A8EAFF` lower caustic bounce, soft translucent Aqua Blue outer focus halo, and gliding specular gleam).
  2. **Aqua Pinstripe Finder Shell + Aqua Blue Swirl Dock Rail** (horizontal pinstripe toolbar with segmented Aqua Blue active view pill, classic pill Search field, Traffic-Light window jewels, and the Aqua Blue Swirl 44px left Dock rail crowned by the Aqua Gel Droplet Medallion).
- **Structural UI Translations (6 — all directly from captures)**:
  1. Classic Mac OS X **Toolbar & Pill Search Field** -> `Views/TopPanel.xaml` + `SearchBox.xaml`
  2. Classic **Aqua Blue Swirl Desktop + Frosted Dock** -> `Views/Sidebar.xaml` + `SidebarItem.xaml` + Empty Game Page abstract horizon
  3. **Get Info Pinstripe Inspector Drawer** -> Metadata pane in `DetailsViewGameOverview.xaml` / `GridViewGameOverview.xaml` with etched bevel dividers + Finder Color Label chips (`PropertyItemButton.xaml`)
  4. **Mac OS X Pull-Down Pinstripe Menu** (`ref_2.png`) -> `ContextMenu.xaml` / `Menu.xaml` / `ComboBox.xaml` (`LocalPinstripeMenuBoardTemplate`)
  5. **Aqua Blue Gel `▲▼` Pop-Up Button & Glowing Focus Ring** (`ref_1.png`, `ref_4.png`) -> `LocalPinstripeFieldTemplate` + `ComboBox.xaml`
  6. **Aqua Candy-Bar Diagonal-Stripe Progress & Gel Scrollbar** (`ref_4.png`) -> `ProgressBar.xaml`, `ProgressCapsule` (with 8-spoke radial Aqua spinner), `ScrollViewer.xaml`, and Emerald Candy-Stripe Running Indicator!

## 4. Material & FX Plan (`art/sprites.py` -> `src/Images/fx/`)
Deterministic pure-white (`255, 255, 255`) RGBA alpha masks (fixed seed `20010324`) shared between HTML (`-webkit-mask`) and WPF (`OpacityMask`):
- `pinstripe-h.png` (`64×64` tileable): Smooth 4px horizontal Aqua pinstripes for toolbar, menus, Inspector card, and Settings chrome.
- `aqua-swirl-rail.png` (`44×720`): Smooth S-curve Aqua Blue desktop swirl highlights for the 44px Dock rail.
- `aqua-swirl-bg.png` (`640×360`): Wide Aqua Blue silk-wave highlight mask for Settings desktop backdrop & Empty Game Page horizon.
- `gel-sheen.png` (`256×96`): Rounded curved top glass specular reflection dome + soft lower crescent internal caustic mask for gel pills/buttons/tabs.
- `candy-stripes.png` (`64×32` tileable): Classic 45° diagonal Mac OS X barber-pole candy stripes for indeterminate progress & launching sweeps.

## 5. Signature Levers

### Shell, Texture & Component Levers
- **Background & side-panel textures**: Crisp `#FFFFFF` Finder overview canvas; cool ice-blue `#EDF2F9` Source List (`DetailsView` list, Filter/Explorer panels, Settings `TreeView`); `4px` horizontal `pinstripe-h.png` across TopPanel, Inspector card, GroupBoxes, and Settings body (all collapsed under `ShowBackgroundImageOnWindow=True`, where light-theme `WindowArtForegroundBrush = #FFFFFF` flips unplated text).
- **Layout & structural dividers**: Aqua etched bevel rules (`1px` `#C0C6D0` over `1px` `#FFFFFF` catchlight), led in the Inspector metadata pane by a `5px` glossy Aqua Blue glass bead.
- **Left-side menus & navigation**: 44px Aqua Blue Swirl rail + frosted white Dock glass rim, crowned by `LocalPinstripeMenuMarkTemplate` (`28×28` Aqua Gel Droplet Medallion with 3 pinstripe bars; hover expands concentric ripple ring + slides dome gleam; menu-open pulses outer Aqua focus halo + brightens cyan core); Settings `TreeView` uses `28px` bare rows on `#EDF2F9` Source List with glossy Aqua Blue gel selection pill + `3px` cyan edge bar and `16px` child indent.
- **Inputs & search (`LocalPinstripeFieldTemplate`)**: Recessed `#FFFFFF` wells (`ControlHeight=32`, `28` in FilterPanel) with top-weighted inset bevel shadow at rest; hover washes a cool sky rim (`#6EA5E8`); focus (`Tag="Active"`) blooms Mac OS X's translucent `2.5px` Aqua Blue outer focus ring (`160ms CubicEase`, one-shot); `ComboBox` appends the iconic `24px` glossy Aqua Blue gel cap with stacked `▲▼` black triangles (`34px` right margin on `ContentSite` / `PART_EditableTextBox`); `SearchBox` wears a classic pill-rounded recessed well with persistent Aqua Blue magnifier and circular `×` clear button.
- **Checkboxes, radios & sliders**: Glossy Aqua Blue gel square `CheckBox` with bold crisp check (silver-white gel unchecked); glossy Aqua Blue gel circular `RadioButton` orb with crisp center dot (silver gel unselected); `4px` recessed pearl groove `Slider` with glossy Aqua Blue gel fill and glossy silver-blue teardrop/orb thumb; glossy Aqua Blue candy-bar `ProgressBar` and `ScrollBar` pill thumbs!
- **Hero banner transition**: Crisp Finder-header 2px silver-white top bevel over `PART_ImageBackground` dissolving smoothly into `#FFFFFF` over the lower 45% (`GameBannerTintBrush = #1F4486` deep Aqua cobalt swirl).
- **Play button architecture (`PlayButton.xaml`)**: Glossy 4-layer Aqua Blue gel lozenge (`ControlCornerRadius=10`), white upper dome (`gel-sheen.png`), luminous cyan lower caustic, pure white bold text; hover blooms translucent Aqua focus halo + brightens caustic + glides specular highlight; press deepens to sapphire + gentle `0.985` settle. Secondary More/Edit are equal `40×40` glossy Silver-White gel squares (`ControlCornerRadius=10`).
- **Metadata container & group break**: Get Info Pinstripe Inspector card (`#F4F5F7` + `pinstripe-h.png`, `1px` `#B8BEC8` rim + `#FFFFFF` inner bevel, `12px` radius, `300px` usable width inside padding) with glossy silver Inspector top bar (3 miniature Aqua jewel pips on right) and etched double-line group dividers with `5px` Aqua Blue beads.
- **Chip & score silhouette**: Finder Color Label gel chips (`ControlCornerRadius=10`, soft sky-glass fill `#E7F1FC`, `#94BBE8` rim, top gloss sliver -> flips glossy Aqua Blue + white text on hover); recessed silver-pearl score capsule paired with a glossy rating jewel orb (Emerald / Amber / Coral).
- **Row & cover selection mark**: Details rows rest crisp white/ice-tint -> hover glides pale sky-glass wash (`120ms`) -> select locks glossy Mac OS X Aqua Blue gel selection bar (`#4E8EE9` -> `#2260C8`, `#FFFFFF` label, `150ms`); covers (`8px` radius) gently magnify (`1.035`, `-3px` lift, `180ms BackEase`) with glass rim sheen on hover, lock a `3px` glowing Aqua Blue focus ring on selection, and reveal **50×50 circular glossy Aqua glass medallions** (`GridTileButton`: Aqua Blue Play disc + Silver-White Info disc).
- **Side-panel close plate (`SidePanelCloseButton`)**: Custom `28×28` circular glossy Silver-White Aqua glass orb (`×`) transforming smoothly (`120ms`) into the glossy **Red Traffic-Light Close Jewel** with white `×` on hover!

### 7 Popup Menu Levers (`LocalPinstripeMenuBoardTemplate`)
1. **Panel**: Translucent-feel classic Mac OS X Pinstriped White sheet (`#F5F6F8` + `4px` `pinstripe-h.png`), `#A8B0BC` rim + `#FFFFFF` inner bevel, `6px` corners, crowned by a `3px` glossy Aqua Blue menu-bar anchor strip (NO vertical etched gutter).
2. **Highlight**: Full-width glossy Aqua Blue gel menu band (`#5A9BF0` -> `#2564CE` -> `#3678DE`, `100ms CubicEase`), flipping label, icon, chevron, and shortcut to pure `#FFFFFF`.
3. **Group break**: `9px` horizontal etched double hairline (`#C8CED8` over `#FFFFFF`) centered on a `4px` frosted silver bead.
4. **Icons**: 24 bespoke bare full-frame glossy Aqua gel duotone 48×48 PNGs (`art/menu-icons.json`, `mode: "duotone"`, `finish: "gloss"`, tight white-silver contrast `halo`, zero background plates).
5. **Shortcuts**: Clean right-aligned sans shortcuts in `#5D6878`, turning `#FFFFFF` on highlight (matching `ref_2.png`).
6. **Submenu mark**: Classic solid Mac OS X right-pointing triangle (`▶`), turning pure `#FFFFFF` on highlight; open submenu header holds a steady Aqua Blue band.
7. **Marked rows**: Exit (`Alt+Q`) uses Traffic-Light Crimson `#C62D23` at rest and a glossy Crimson Gel band (`#E6584B` -> `#C2271D`) with `#FFFFFF` ink (`5.5:1`) on highlight; checked rows show Mac OS X's crisp bold checkmark (`✓`).

### Top Bar Progress (`ProgressCapsule`) & Running Game Indicator
- **`ProgressCapsule`**: Fixed `204×32` recessed pearl-white Aqua pill trough right-aligned beside notifications; `12×12` rotating 8-spoke classic Aqua radial spinner mark; `12px` ellipsis-trimmed status; tabular bold Aqua Blue `n/m` count; `3px` glossy Aqua Blue foot meter with sliding `candy-stripes.png` barber-pole sweep when indeterminate; `22×22` circular silver glass cancel button flashing into the Red Traffic-Light jewel on hover.
- **Running Game (`RunningIndicatorBrush = #1E7E26`)**: Distinct **Aqua Emerald Jewel** across details rows, list rows, covers (`Margin="4"` inset), and Play/ContextAction plate (`RunningBreath` scrim keeping `>=5.1:1` white ink contrast); launching sweeps diagonal `candy-stripes.png` + lime-emerald caustic foot bar + 3 staggered glossy emerald gel droplets; running breathes calmly (`3.0s`) with gently bobbing emerald droplets inside reserved `RowRoom`/`PlayRoom`.

## 6. Motion Language
- **Personality**: Smooth, liquid, buoyant classic Aqua (`CubicEase` Out for focus/hover/bars, subtle `BackEase` 0.25 for Dock cover magnification and pill settle).
- **Durations**: Fast `100–130ms` (menu highlight, hover washes, traffic-light hover), Base `160–220ms` (Aqua focus ring bloom, selection bars, cover lift, Play hover halo), Slow `300–400ms` (Play specular sweep, empty-state ripple, Dock settle).
- **Ambient loops (sparse only)**: Indeterminate candy-bar progress sweep (`1.2s`), 8-spoke progress spinner (`1.0s`), open main-menu Aqua pulse (`1.6s`), launching/running emerald indicator (`1.6s` / `3.0s`). Zero looping animations on idle inputs, buttons, or rows.

## 7. Branding & Restraint Commitment
- **Brand**: **Pinstripe X** (`pinstripex`), unofficial community theme inspired by Mac OS X Aqua. Original vector mark (`art/mark.svg`): glossy crystalline Aqua Ripple Droplet-X (zero Apple logo or copyrighted art).
- **Quiet areas**: Dense game list rows, grid cover ground, overview description prose, and Settings form interiors stay crisp `#FFFFFF` / `#F5F6F8` with zero noisy textures behind text. No neon outlines, no dark charcoal frames, no uppercase monospace telemetry tags, no DropShadowEffect.
