# Enginecrash — research & sources

Visual grounding for **Enginecrash**, an unofficial *MotorStorm: RC*-inspired Playnite Desktop theme (Evolution Studios / Sony Computer Entertainment, 2012). All colors and structural observations were measured directly from 7 full-resolution captures collected from [Game UI Database #792](https://www.gameuidatabase.com/gameData.php?id=792).

## Visual captures inspected (saved in session scratch)

| Capture | Source URL / origin | What it shows (UI parts, states, lighting) |
|---------|---------------------|--------------------------------------------|
| `01-main-menu-hub.png` | `https://www.gameuidatabase.com/uploads/MotorStorm-RC05162021-010944-67113.jpg` | Main menu hub: active `COLLECTION` injection-molded black plastic RC sprue card (2x4 vehicle box-art grid, `MODELS COLLECTED 16/274` with amber `16`, molded `(->)` circular sprue arrow node), dimmed unfocused `FESTIVAL` card with `MEDALS 28/144` & `GLOBAL RANK` / `FRIENDS` rows (`EddCoates` amber), scratched concrete cutting-mat drafting grid, top/bottom ragged black ink-splatter trim, bottom-right ink droplet cluster |
| `02-settings-display.png` | `https://www.gameuidatabase.com/uploads/MotorStorm-RC05162021-010942-5240.jpg` | `DISPLAY OPTIONS` molded sprue card: solid black rounded header bar (`DISPLAY OPTIONS`), tubular outer sprue runner joined by tiny vertical sprue gates, focused row (`Screen Adjust` in Motorsport Amber `#E8A818`), disabled dark-grey rows (`3D/SimulView`, `3D Strength`), active white rows (`OSD Opacity`, `Ghost Opacity`) paired with separate rounded-square black numeric value sockets (`10`) across a cutting-mat gutter |
| `03-settings-controls.png` | `https://www.gameuidatabase.com/uploads/MotorStorm-RC05162021-010942-46370.jpg` | `CONTROL OPTIONS` molded sprue card: focused amber `STEERING TYPE` row paired with crisp `ALTERNATIVE` black pill socket, white condensed uppercase binding rows (`STEER`, `ACCELERATE`, `BRAKE / REVERSE`, `VIBRATION STRENGTH`) with detached right-side square key sockets (`L`, `R2`, `L2`, PlayStation glyphs, `66%`), bottom prompt bar |
| `04-pause-overlay.png` | `https://www.gameuidatabase.com/uploads/MotorStorm-RC05162021-010944-49190.jpg` | Mid-race pause overlay: scratched graph-grid scrim over live track with ragged black ink-splatter top/bottom bars, centered stacked bars (`RESUME` active solid opaque matte black + pure white uppercase text; `RESTART`, `QUIT`, `OPTIONS` inactive semi-transparent dark charcoal + muted grey text) |
| `05-hud-race-start.png` | `https://www.gameuidatabase.com/uploads/MotorStorm-RC05162021-010948-35970.jpg` | In-race HUD: top-left `1st`/`2nd`/`3rd` medal target bars (silver-rimmed dark micro-mesh capsules with circular sockets and amber rank text), top-center `00:00.000` amber digital stopwatch + 5-light F1/RC start gantry (5 recessed circular sockets in silver-rimmed black bezel, amber Fresnel lamp lit), top-right checkered `Laps 0/4` capsule, signal-orange teardrop vehicle pin (`6`), bottom-center `Break the Ice` / `RACE` objective card with checkered flag |
| `06-stage-festival-select.png` | `https://www.gameuidatabase.com/uploads/MotorStorm-RC05162021-010945-68198.jpg` | 3-card Festival carousel: focused `APOCALYPSE` sprue card with top-right white-rimmed Racing Green circular stage badge (`3`), gold helmet medal + `MEDALS 6/36`, `GLOBAL RANK` / `GLOBAL` jet-black data rows; dimmed `ARCTIC EDGE` (`2`) and locked `PRO-AM` (`--/--`); top-right `TOTAL MEDALS 28` black sprue strip |
| `07-vehicle-details-livery.png` | `https://www.gameuidatabase.com/uploads/MotorStorm-RC05162021-010949-60636.jpg` | Vehicle detail/livery sprue card (`Italia Strano`): RC model-kit box art inside a rounded sprue frame, circular white-rimmed padlock status badge, 4 livery swatch squares with white focus outline, detached rounded-rectangle black unlock criteria banner (`Collect all 3 medals on the "On the Edge" event.`), adjacent dimmed `Wulff GRXii` and `Monarch Vestige-R` |

## Measured visual anatomy

- **Value ladder & accent budget (pixel-sampled from `01`–`07`):**
  - **Ink-splatter top/bottom letterbox chrome & molded sprue plastic:** `#040404` – `#0E0E0E` (pure matte sprue black, ~15–22% of menu screen area for chrome and card frames)
  - **Molded plastic bezel / sprue specular rim & dark capsule fills:** `#131516` – `#262625` (capsule body) with `#3F403E` – `#5C5F5F` molded edge catchlights
  - **Scratched concrete / hobby cutting-mat workbench ground:** `#2C2E2D` (outer vignette shadows) → `#434442` (mid concrete field) → `#646563` – `#828588` (overhead lamp highlight + fine etched drafting grid lines & diagonal knife scratches). For Playnite legibility on open text areas, the workbench base sits at `#343635` with a soft overhead spotlight to `#484B49` and `#232524` perimeter vignette (`>10:1` white text contrast while staying unmistakably weathered concrete grey, never generic `#0D0F14` navy-charcoal)
  - **Crisp UI Ink (primary labels & headers):** `#F2F5F6` – `#F5F8F9` (pure crisp white on matte black sprue plates and concrete ground); secondary/inactive text `#A1A4A6`; disabled text `#5A5D5E`
  - **Primary Accent — Motorsport Amber-Gold (~6–9% of screen area):** median `#E8A629` / p90 `#F2B83D` / `#F7B51E` (active focus labels `Screen Adjust` / `STEERING TYPE`, timer digits `00:00.000`, `16`/274 & `6`/36 counters, lit Fresnel start lamp, active player rank `EddCoates`)
  - **Secondary Functional Accents (<3% total):**
    - **Racing Stage Emerald Green:** median `#6E8D35` / `#769A5F`, refined to crisp high-contrast `#38A84C` / `#2A8B3E` for Playnite's `RunningIndicatorBrush` & `PositiveRatingBrush` (from the `APOCALYPSE` `3` stage badge + race GO light)
    - **Vehicle Marker Signal Orange:** median `#E0672B` / `#DB8628` (`#E86A17`, from the `6` race teardrop pin) for `DataChangeNotifBrush` (active filter pin)
    - **Crash / Alert Red:** `#D9342B` / `#B8251E` for `DangerBrush` (Exit / Close / Negative score)
- **Material & edge anatomy:**
  - **Two-part molded sprue architecture:** Every menu block consists of an **outer rounded tubular black plastic runner** (`4–5px` stroke, `5–6px` corner radius, subtle `#36393B` molded highlight edge) bridged by **short 3–4px perpendicular sprue connector gates** across a narrow cutting-mat gutter to solid matte-black inner rounded capsules (`4px` radius).
  - **Workbench texture:** Scratched concrete-grey cutting mat featuring a fine drafting grid (minor grid + major `+` intersections), diagonal X-Acto blade scratches, subtle concrete grain, and **organic ragged black ink-splatter edges** bleeding out from the top and bottom black bars plus an asymmetric **black ink droplet cluster** in the bottom-right corner.
  - **HUD bezels (`05`):** Rounded `4px` jet-black digital displays framed by crisp `1.5px` silver-grey rims (`#B4B9BC`) over subtle diagonal checkered/carbon micro-mesh.
  - **Shadows:** Zero soft drop shadows (`DropShadowEffect` unused). Depth comes from matte-black sprue silhouettes floating over the lighter scratched concrete mat and subtle hard molded rim catchlights.
- **Typography voice:**
  - **Display / Headers / Counters:** Tightly tracked, squared-curve bold condensed grotesque ALL-CAPS (`COLLECTION`, `DISPLAY OPTIONS`, `CONTROL OPTIONS`, `APOCALYPSE`, `TOTAL MEDALS`, `00:00.000`). Bundled OFL stand-in: **`Saira Condensed`** (Regular 400, SemiBold 600, Bold 700, ExtraBold 800; SIL OFL 1.1, Reserved Font Name `"Saira"`, shipped unmodified in `src/Typography/`).
  - **Body / Row Labels / Descriptions:** Clean semi-condensed industrial grotesque in mixed case (`Screen Adjust`, `OSD Opacity`, `Italia Strano`, `Collect all 3 medals on the "On the Edge" event.`). Bundled OFL stand-in: **`Barlow Semi Condensed`** (Regular 400, Medium 500, SemiBold 600, Bold 700; SIL OFL 1.1).
  - **Monospace / Shortcuts:** `Consolas` (`Cascadia Mono` in preview stand-ins) / tabular `Saira Condensed` for timers, ranks, and key sockets.
- **Proportions & negative space:**
  - Generous open cutting-mat breathing room around compact, tightly assembled black sprue cards; crisp 2–4px gutters between stacked black row capsules; clear separation between left labels and detached right-hand value/key sockets (`10`, `66%`, `ALTERNATIVE`).
- **Observed UI parts & state transitions:**
  - **Menu rows (`02`, `03`, `04`):** Inactive = dark charcoal or translucent bar with muted silver/white label; Focused/Active = opaque jet-black sprue capsule with **Motorsport Amber-Gold (`#F2B418`)** text (or stark white on opaque black in Pause); Disabled = dark muted grey `#5A5D5E` text with empty black socket.
  - **Cards / Vehicle boxes (`01`, `06`, `07`):** Unfocused = dimmed/muted (~45–50% value contrast); Focused = full-contrast matte-black sprue frame with crisp white inner box-art trim, molded left/right `(<-)` `(->)` circular sprue nodes, and active amber counter digits.
  - **HUD start sequence (`05`):** 5 circular recessed lamp sockets lighting sequentially in amber Fresnel glow before race GO.

## Sources

| What | Where (package, URL, version, license) |
|------|----------------------------------------|
| UI captures (7 screens) | Game UI Database #792 (*MotorStorm: RC*, Evolution Studios / SCE, 2012): `https://www.gameuidatabase.com/gameData.php?id=792` (reference research only; zero game assets shipped) |
| Display font | **Saira Condensed** (Omnibus-Type, `https://github.com/google/fonts/tree/main/ofl/sairacondensed`, SIL OFL 1.1, Reserved Font Name `"Saira"`, shipped unmodified) |
| Body font | **Barlow Semi Condensed** (Jeremy Tribby, `scripts/fonts/barlowsemicondensed/`, SIL OFL 1.1) |
| UI & Menu Icons | Original bespoke XAML `StreamGeometry` vectors (`src/Media.xaml`) + bespoke bare-icon recipe (`art/menu-icons.json`, `scripts/render-menu-icons.mjs`); Playnite Default base MIT (`info/LICENSE-Playnite.txt`) |
| Material FX masks | Procedural deterministic white-mask RGBA PNGs (`art/sprites.py`, seed `792`, Pillow + NumPy) |
