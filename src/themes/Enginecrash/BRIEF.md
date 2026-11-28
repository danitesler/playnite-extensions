# Enginecrash — creative brief

Mode: **Showcase**. Grounded directly in `RESEARCH.md` captures (`01`–`07` from *MotorStorm: RC*, Game UI Database #792). The reviewed Pass 2 HTML previews lock the art direction before any XAML is authored.

## 1. Candidate lenses (3 -> pick 1)

| Lens | Concept | Fit & comparison against last 5 themes (`Henchwork`, `Umbralune`, `Neonrust`, `Overpass`, `Skyglass 7`) |
|------|---------|---------------------------------------------------------------------------------------------------------|
| **(a) Diegetic / Artifact — Molded RC Model-Kit Sprue & Cutting-Mat Workbench *(PICKED)*** | Scratched concrete-grey hobby cutting-mat workbench (`#343635`–`#4A4D4B` with drafting grid, X-Acto gouges, bottom-right ink splatters) framed by matte-black ragged ink-splatter shell chrome; injection-molded matte-black plastic RC sprue frames (outer tubular runner + bridging sprue gates + circular arrow nodes) holding metadata, menus, and active selections with Motorsport Amber-Gold (`#F2B418`) focus ignition. | Completely distinct from `Henchwork` (blueprint navy/mustard), `Umbralune` (midnight sapphire filigree), `Neonrust` (petrol-teal/magenta spray), `Overpass` (pitch-black B&W Liberty street map), and `Skyglass 7` (white/sky Aero glass). Captures the unmistakable signature object of *MotorStorm: RC* across 6 of 7 captures (`01`, `02`, `03`, `04`, `06`, `07`). |
| **(b) HUD / Telemetry — Carbon-Mesh Stopwatch & Start Gantry** | Dark silver-rimmed micro-mesh telemetry boxes across every pane, patterned on `05-hud-race-start.png`. | *Dropped as primary lens:* too dark/generic when stretched to full chrome and risks drifting into generic racing-HUD boilerplate. Kept selectively for high-signal telemetry translations (Score bezels, Start-Gantry Running/Launching indicator, Top Bar Progress Capsule, Signal-Orange teardrop Filter mark). |
| **(c) Title / Pause Menu — Tilted Translucent Pause Strips** | Heavy 4° tilted floating translucent bars over dimmed art (`04-pause-overlay.png`). | *Dropped as primary lens:* tilting multi-column Playnite views and dense descriptions harms readability and desktop ergonomics. Kept selectively for calm hover/inactive contrast in menus and the Settings tree. |

## 2. Source DNA (5 measured traits -> capture -> Playnite surface)

1. **Concrete Cutting-Mat Workbench vs. Matte-Black Molded Plastic (`01`, `02`, `03`, `06`, `07`)** -> Continuous weathered concrete-grey workbench (`#343635` with radial overhead lamp, `cutting-mat-grid.png`, `mat-scratches.png`, and `ink-splatter-corner.png`) painted once in `Views/Library.xaml` & dialog bodies, contrasting sharply against matte-black `#0B0C0D` shell chrome, sprue cards, inputs, and popup trays.
2. **Ragged Black Ink-Splatter Horizontal/Vertical Chrome Edges (`01`, `02`, `03`, `04`, `06`, `07`)** -> Organic ragged splatter masks (`ink-splatter-h.png`, `ink-splatter-v.png`) terminating the 50px top bar, 44px left rail, hero banner foot, and 44px Settings title band.
3. **Injection-Molded Plastic Sprue Runners & Connector Gates (`01`, `02`, `03`, `06`, `07`)** -> Outer tubular black runner framing the game metadata dossier, Play button collar, active cover frames, popup menu board, and option-style twin-socket ComboBox/fields with visible 3px bridging sprue gates.
4. **Motorsport Amber-Gold Focus Ignition on Crisp White/Black (`01`, `02`, `03`, `05`, `06`)** -> Disciplined ~8% accent budget: `#F2B418` lights focused option text, active counters (`16/274`, `6/36`), active view switch, Play CTA slab, focus trace on inputs, and selected row/tree markers while body prose remains crisp `#F2F5F6` white.
5. **Squared Condensed Motorsport Grotesque (`01`–`07`)** -> Bundled **`Saira Condensed`** (`HeadingFontFamily`) for uppercase kit headers, game titles, Play CTA, scores, and counts paired with **`Barlow Semi Condensed`** (`FontFamily`) for crisp mixed-case UI labels and descriptions.

## 3. Focal hierarchy & observed UI translations

- **Hero focal pieces (2):**
  1. **RC Kit Box-Art Banner + Molded Start-Gantry Play Slab**: Box-art hero banner framed in a matte-black molded rim with ragged splatter dissolve, anchoring the Motorsport Amber-Gold `#F2B418` Play slab collared by a tubular sprue runner with 4 connector gates and diagonal checkered-mesh tail (`checkered-mesh.png`).
  2. **Molded Sprue-Tree Metadata Dossier**: Outer rounded tubular black sprue runner bridged via visible 3px plastic gates across a 4px cutting-mat gutter to the matte-black Spec-Sheet body, crowned by a black kit header tab + green stage stud.
- **Observed UI translations (6):**
  1. **RC Model-Kit Sprue Card (`01`, `06`)** -> Metadata Dossier frame & Popup Menu board (`LocalSprueMenuBoardTemplate`).
  2. **`DISPLAY / CONTROL OPTIONS` Split Key Sockets (`02`, `03`)** -> `ComboBox` right-docked 30px molded arrow socket, `PropertyItemButton` tag chips, and menu shortcut keycaps.
  3. **5-Light Race Start Gantry (`05`)** -> `RunningIndicator` (3-lamp gantry sequential ignition in Racing Emerald `#38A84C` while launching, calm GO pulse while running) & Top Bar `ProgressCapsule` idling 3-lamp indicator + `Slider` track/dial.
  4. **Checkered `Laps 0/4` & `00:00.000` Stopwatch Bezel (`05`)** -> `TextBlockGameScore` silver-rimmed micro-mesh capsules & Play/selected row checkered tail fade.
  5. **Circular Molded Sprue Arrow Nodes & Padlock Badges (`01`, `06`, `07`)** -> `50×50` circular `GridTileButton` hover controls (`IconPlay`, `IconDownload`, `IconInfo`) and Racing Green checked-row disc badges.
  6. **Signal-Orange `#6` Race Position Teardrop Pin (`05`)** -> `8×10px` Signal Orange (`#E86A17`) active filter mark on `PART_ToggleFilter`.

## 4. Material & FX plan (`art/sprites.py`, built in Phase A)

Flat vector fills alone would look sterile next to *MotorStorm: RC*'s scratched cutting mat and ragged ink-splatter trim. `art/sprites.py` (deterministic seed `792`) generates 8 pure-white (`255, 255, 255`) RGBA alpha-mask PNGs under `src/Images/fx/`:
- `cutting-mat-grid.png` (256×256 tileable cutting-mat drafting grid + major `+` ticks)
- `mat-scratches.png` (512×512 tileable concrete tooth, diagonal X-Acto gouges, scuff arcs)
- `ink-splatter-h.png` (512×32 horizontal ragged black ink-splatter bar edge)
- `ink-splatter-v.png` (32×512 vertical ragged black ink-splatter rail edge)
- `ink-splatter-corner.png` (320×220 bottom-right ink droplet spray cluster)
- `checkered-mesh.png` (192×48 diagonal motorsport checkered-flag / HUD micro-mesh fade)
- `sprue-sheen.png` (256×64 molded injection-plastic diagonal highlight sweep)
- `workbench-vignette.png` (512×512 radial workbench overhead spotlight falloff)

## 5. Signature levers (Shell, Game Page, Menus, Fields, Menu Mark, Progress)

- **Hero banner transition:** Molded matte-black RC kit box-art edge with subtle silver hairline, dark concrete-black `GameBannerTintBrush` (`#161817`), and ragged ink-splatter lower dissolve into the concrete cutting mat.
- **Play button (`DerivedStyles/PlayButton.xaml`):** Motorsport Amber-Gold (`#F2B418`) slab with `#0B0C0D` condensed ink, diagonal `checkered-mesh.png` tail, nested inside an outer matte-black molded sprue collar with 4 tiny connector gates; hover shifts +1px, ignites `sprue-sheen.png` sweep and `#FFCA38` lit plate; pressed depresses into matte-black sprue plate with glowing Amber text.
- **Metadata container & group break:** Outer tubular matte-black sprue runner + 4px cutting-mat gutter + 3px connector gates wrapping `#111314` spec sheet (`GameDetailsPaneWidth` / `GridDetailsPaneWidth` = 300px inner usable width); group breaks (`Meta*`) are horizontal molded runner bars with twin vertical gate stubs and a centered amber pin.
- **Chip & score silhouette:** Chips = detached `CONTROL OPTIONS` rounded matte-black sockets (`4px` radius, `#383B3D` top rim, tiny left sprue gate nub, Amber text on hover); Scores = silver-rimmed `05` HUD Stopwatch micro-mesh capsules with tabular `Saira Condensed` digits.
- **Row & cover selection mark:** Details rows sit calm on the concrete cutting mat at rest -> matte-black molded capsule on hover -> solid jet-black `#0A0B0C` sprue bar with 3px Amber left connector gate, checkered tail fade, and Motorsport Amber `#F2B418` text on select. Grid covers wear `5px` matte-black kit frames -> outer silver tubular sprue runner + 4 gate tabs & `-2px` lift on hover -> Amber-Gold sprue runner + checkered foot trim on select, with `50×50` circular molded-ring `GridTileButton` hover discs.
- **Side-panel close plate (`28×28`):** Custom molded black circular-notched sprue square (`4px` radius, `2px` outer sprue ring, twin top/bottom micro-gates, crisp `14px` white `IconWindowClose`), flushing to `DangerBrush` (`#D9342B`) with white glyph over `0.12s` on hover.
- **7 Popup menu levers (`ContextMenu.xaml`, `Menu.xaml`, `ComboBox.xaml`):**
  1. *Panel (`LocalSprueMenuBoardTemplate`):* Molded matte-black outer sprue runner (`2px` `#3A3D3F` plastic rim, 4 inner top/bottom connector gates) framing `#131516` tray topped by a `4px` Amber start-line strip with twin black checkered blocks on the left.
  2. *Highlight (`30px` rows):* Solid jet-black `#08090A` capsule with `1px` silver rim and `3px` Amber left gate slides/fades in (`110ms`), miniature molded `▸` chevron pops in, label turns `#F2B418` and nudges `2px` right.
  3. *Group break:* `10px` molded horizontal sprue bar (`2px` `#2A2C2D`) with twin `4px` vertical gate nubs at icon and right edges.
  4. *Icons:* 24 bespoke bare duotone icons (`art/menu-icons.json`, `skewX: -6`, `"bevel"` finish, full-frame `gs: 0.94`, dark contour + tight contrast rim for 16px legibility on both `#131516` rest and `#08090A` hover plates).
  5. *Shortcuts:* Detached `CONTROL OPTIONS` jet-black key sockets (`3px` radius, `#404345` rim, uppercase condensed tabular text, lighting Amber rim + text on highlight).
  6. *Submenu mark:* Crisp bold chevron turning Amber when highlighted/open with held dark-sprue header plate.
  7. *Marked rows:* `Alt+Q` Exit has Crash-Red `#E04A40` label/keycap at rest -> solid `#B8251E` molded capsule with `#FFFFFF` label/keycap (>5.8:1) on highlight; checked rows show a `13px` Racing Green stage-badge disc with crisp white tick.
- **6 Field levers (`LocalSprueFieldTemplate` in `TextBox.xaml`, hosted in `TextBox`, `PasswordBox`, `ComboBox`):**
  1. *Edge:* Recessed matte-black molded socket (`#0D0E0F`) with `1px` `#3B3E40` molded rim and inner top lip.
  2. *Rest mark:* Twin `2×6px` vertical molded sprue-gate nubs on left & right inner edges (`#4C5052`) + faint `2px` foot track.
  3. *Hover:* Outer rim lifts to `#6F7376`, fill lifts to `#16181A`, twin sprue nubs brighten to `#CFD3D5`.
  4. *Focus (`Tag="Active"`, one-shot `160ms`):* `2px` Motorsport Amber-Gold start-line wipes across the field foot (`ScaleX` 0->1) while both side sprue-gate nubs ignite `#F2B418`.
  5. *ComboBox arrow cap:* Right-docked `30px` molded key-socket separated by a `2px` groove (`ContentSite` & `PART_EditableTextBox` reserve `40px` right margin = `30px` cap + `10px` left inset); chevron lights Amber on hover, cap fills solid Amber with dark rotated chevron when open.
  6. *Check & radio:* Recessed black option sockets (`02`) filling solid Amber-Gold with dark ink check (checkbox) and circular Start-Gantry Fresnel lamp bezel lighting Amber (radio).
- **Main menu mark (`LocalEnginecrashMenuMarkTemplate` in `Common.xaml`):** `26×26` molded sprue frame with top/bottom connector gates enclosing 3 racing-start gantry bars (top bar Motorsport Amber, lower two crisp white-silver). *Hover:* bars sequentially ignite Amber and shift 2px right while the sprue rim brightens (`200ms`). *Open:* dedicated checkered/green GO bezel glow + breathing start-lamp ring (`2.4s` loop on separate elements from hover).
- **Top bar progress (`ProgressCapsule` in `Views/TopPanel.xaml`):** Fixed `204×32` molded HUD Stopwatch/Start-Gantry capsule right-aligned in the top bar: 3 miniature circular gantry lamps cycling sequentially on the left as the idling activity mark, ellipsis-trimmed `PART_TextProgressText`, Amber tabular `ProgressCount` (`n/m`), `3px` checkered-amber foot meter with `Canvas.Left` indeterminate sweep, and `24×24` square cross cancel key flipping Danger Red on hover.

## 6. Interactive moments & motion language

- **Personality:** Crisp, mechanical RC servo / snap-fit plastic click — zero mushy float or slow fantasy drift.
- **Durations:** Fast `110ms` (hovers, menu rows, button kick, close plate), Base `170ms` (field focus wipe, selection lock, Play sheen), Slow `300ms` (modal/progress fade-in, cover settle).
- **Easing:** `CubicEase` (`EaseOut` on enter, `EaseInOut` on exit); mechanical `0.15,0 0.2,1` splines on launching gantry sweeps; `50ms` stagger on cover `GridTileButton` entrance (Play then Info).
- **Ambient loops (2 sparse only):** Launching/Running 3-lamp Start Gantry (`RunningIndicator`) and Top Bar `ProgressCapsule` idling lamps while active.

## 7. Brand & notice

- **Name:** `Enginecrash` (key: `enginecrash`, folder: `src/themes/Enginecrash`). Original abstract name referencing RC model-kit sprues and race start/cutting-mat grids — no Sony or Evolution Studios trademarks.
- **Custom vector mark (`art/mark.svg`):** Molded rounded-square RC sprue frame with top/bottom connector gates enclosing a stylized spoked RC wheel / checkered start crossbar — reused in the Settings title band, Empty Game page (`LOCErrorNoGameSelected`), and orange `info/icon.png` tile.
- **`GameBannerTintBrush`:** `#161817` (deep matte concrete-sprue charcoal, solid no alpha).
- **`info/NOTICE-Enginecrash.txt`:** Explicit unofficial fan-theme non-affiliation notice + OFL-1.1 font notices.

## 8. Restraint & anti-slop rules

- **Stays quiet:** Game list rows (transparent on cutting mat at rest, no busy boxes around every item), grid canvas (calm cutting mat, zero clutter over cover art), description & notes copy (clean `#F2F5F6` prose on calm concrete surface), Settings tree rows (bare `28px` lines at rest, no idle boxes).
- **Forbidden clichés:** Zero `#0D0F14` dark-navy SaaS glassmorphism, zero neon cyan/magenta glows, zero 45° sci-fi HUD corner chamfers or `[ ]` target brackets, zero `DropShadowEffect`, zero uppercase monospace `SYSTEM // 01` micro-labels, zero card borders wrapping every individual metadata field.
