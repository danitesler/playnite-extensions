# Pinstripe X — Visual Research (Mac OS X Aqua)

> Unofficial community Playnite Desktop theme inspired by classic **Mac OS X 10.0–10.3 Aqua** (Cheetah / Puma / Jaguar / early Panther era, 2000–2003). No Apple assets, fonts, trademarks, icons, or wallpaper files are used or shipped.

## Reference Captures (saved in session scratch)

| Capture | Resolution | Source / Era | What it establishes |
| --- | --- | --- | --- |
| `ref_1.png` | `1024×641` | User capture — Mac OS X 10.7.5 with Aqua Preferences ("Général" Safari Prefs, "À propos de ce Mac", and pinstripe Trash confirmation sheet) | Glossy Aqua Blue default gel pill (`Vider la corbeille`), Silver-White gel cancel pill (`Annuler`), recessed white URL input, Aqua Blue double-arrow (`▲▼`) pop-up caps, Aqua Blue checkbox & radio jewel, subtle grey pinstripe chrome |
| `ref_2.png` | `1024×768` | User capture — Classic Mac OS X 10.0/10.1 Desktop (Menu Bar + open `View` menu, Finder, QuickTime Player, TextEdit `Save` sheet, translucent Dock over Aqua Blue Swirl wallpaper) | 2px–4px horizontal white/silver pinstripes on Menu Bar, pulled-down menu, Finder toolbar, and Save sheet; glossy Aqua Blue menu highlight with white text & right-aligned `⌘` shortcuts + black `✓`; Traffic-Light gel orbs (Red, Amber, Green); Aqua Blue Swirl desktop wallpaper; frosted translucent blue-edged Dock |
| `ref_3.png` | `1024×768` | User capture — Classic Mac OS X 10.0/10.1 Finder `Applications` window over Aqua Blue Swirl | Airy pure-white `#FFFFFF` Finder reading canvas contrasted against pinstripe toolbar & titlebar; glossy pill toolbar-toggle button on top-right; vertical Aqua Blue gel scrollbar inside recessed pearl channel |
| `ref_4.png` | `300×300` (lossless PNG) | User capture — Pixel-crisp Mac OS X Aqua UI widget specimen sheet | Exact lossless pixel profiles of 4px horizontal pinstripes, Traffic-Light jewels, Aqua Blue gel Progress Bar, ComboBox with Aqua Blue `▲▼` cap, Aqua Blue Selected Tab vs Silver Unselected Tab, CheckBox & RadioButton gel orbs, Focused Aqua Blue Gel Pill vs Normal Silver Gel Pill, and vertical/horizontal Aqua Blue Gel Scrollbar thumbs |

Additional published reference consulted: Apple *Aqua Human Interface Guidelines* (2001–2003) — pinstripe sheets, pulsing default gel buttons, translucent blue outer focus rings, Lucida Grande UI typography.

## Measured Color Profiles (Pixel-Sampled via Pillow)

### 1. Value Ladder & Accent Budget
Classic Mac OS X Aqua is an **airy, luminous light UI** — never dark charcoal:
- **~60% Pure Client Canvas**: `#FFFFFF` (Finder client window, reading overview, input wells) paired with `#EDF2F9` / `#F3F6FA` cool ice-tint source list (left game list & Settings tree).
- **~26% Pinstripe Chrome**: `#F5F6F8` / `#F0F1F4` light silver-pearl window chrome overlaid with crisp 4px horizontal pinstripes (measured from `ref_4.png` `y=138..145`: `#FFFFFF` -> `#F7F7F7` -> `#EFEFEF` -> `#F7F7F7`, and `ref_2.png` menu bar `#FFFFFF` / `#E9E9E9`, Save sheet `#EAECE7` / `#D6DBD5`).
- **~6% Aqua Blue Swirl & Translucent Dock Chrome**: Deep cobalt-to-periwinkle silk waves (measured from `ref_2.png` & `ref_3.png`: `#2E559E` deep cobalt, `#476CAA` / `#5777B1` mid swirl, `#728DBC` / `#8CA8D4` luminous ridge; Dock frosted tint `#92A5C6` with crisp white glass rim). Deep swirl `#1F4486` serves as `GameBannerTintBrush`.
- **~8% Saturated Gel Accents**:
  - **Aqua Gel Blue (Primary / Selection / Active)**: Measured from `ref_4.png` & `ref_2.png`:
    - Outer sapphire rim: `#18529C` / `#134494`
    - Top specular glass dome: `#C6DEFA` -> `#8CB5E7` (with crisp white inner crescent `#FFFFFFCC`)
    - Optical midline core: `#3875D7` / `#2461C8` / `#265599` (menu bar `View` highlight `#3C70C6` -> `#265599`, giving `>5.7:1` contrast with `#FFFFFF` text!)
    - Lower internal cyan caustic glow: `#9CCEF7` -> `#B5E7FF` -> `#D6FFFF`
    - Soft translucent outer Focus Ring: `#6BA8EE` / `#4E92E4`
  - **Normal Silver-White Gel (Secondary controls & toolbar pills)**: Measured from `ref_4.png` & `ref_1.png`:
    - Rim `#8A929E` / `#7A7A7A`, top specular dome `#FFFFFF` -> `#ECEEEF`, midline `#D9DDE2`, bright lower pearl bounce `#F7F8FA` -> `#FFFFFF`.
  - **Traffic-Light Gel Jewels**: Measured from `ref_4.png` & `ref_2.png`:
    - Close (Coral-Crimson): rim `#9C3830`, core `#D94B3E` / `#C62D23` (danger plate `#C2271D` gives `5.5:1` with white text), lower caustic `#FFA89E`.
    - Minimize (Amber-Gold): rim `#A5741A`, core `#EFA529`, lower caustic `#FFFD94`.
    - Zoom / Online Emerald (Running Indicator!): rim `#4A7B31`, core `#6FB33C` / deep readable `#1E7E26` (`5.14:1` with white text!), lower caustic `#CAFF87` / `#A6F572`.
  - **Crisp Ink**: `#14181F` primary text (`17.6:1` on `#FFFFFF`), `#4E5868` secondary metadata labels (`7.1:1`), `#758090` muted placeholders/hints (`4.0:1` large/icons; `#5A6474` `5.9:1` for interactive muted labels). Light-theme `WindowArtForegroundBrush` = `#FFFFFF`.

## Material & Edge Anatomy
- **Horizontal Pinstripes**: 4px vertical period subtle light-and-silver bands across toolbars, dialog title bars, popup menus, settings pages, and Inspector panels — NEVER inside dense reading content (`#FFFFFF` game overview prose or dense list rows).
- **Lickable Gel Optical Physics**: Every interactive Aqua gel object (Primary CTA, Silver push button, Active Tab, Scrollbar Thumb, Progress Bar, ComboBox right cap, CheckBox, RadioButton, Traffic Lights) exhibits 4 optical layers: (1) crisp tinted 1px perimeter border, (2) bright rounded white-tinted specular reflection dome on the top ~42%, (3) saturated optical midline core where contrast holds crisp text, and (4) luminous lighter lower bounce-light caustic along the bottom ~28%.
- **Etched Double Hairlines**: Window chrome, toolbar footers, Inspector group dividers, and menu separators pair a `1px` cool grey recess (`#C0C6D0`) directly above a `1px` bright `#FFFFFF` catchlight.
- **No Harsh Dark Drop Shadows**: Aqua uses soft specular rims, crisp `1px` inset bevel shadows on sunken white inputs (`#8F98A6` top border + subtle inner top shade), and translucent blue outer halos on focus.

## Typography Voice
- **Source Face**: Mac OS X Aqua used **Lucida Grande** (`Regular 400` and `Bold 700`) for 100% of menus, window titles, buttons, tabs, and Finder labels, with **Monaco** for monospace shortcuts/paths.
- **Open Stand-In (Bundled)**: **Open Sans** (SIL OFL 1.1, no Reserved Font Name; static `Regular`, `SemiBold`, `Bold` bundled in `src/Typography/`, subset to Latin + Cyrillic) closely mirrors Lucida Grande's tall x-height (~0.535), open humanist apertures (`a`, `c`, `e`, `g`, `s`), wide legible bowls, and friendly early-2000s UI rhythm. Monospace uses `Cascadia Mono` / `Consolas`.
- **Hierarchy**: Clean sentence-case labels (never forced ALL-CAPS micro-tags or wide monospace tracking), crisp Bold (`700`) for game titles, window captions, and prominent Aqua buttons, SemiBold (`600`) for active tabs/headers, Regular (`400`) for body copy and dense list rows.

## Observed UI Parts & States
- **Menu Bar & Pulled-Down Menus (`ref_2.png`)**: Pinstriped white-silver sheet; edge-to-edge glossy Aqua Blue highlight bar (`#4F8EE8` -> `#2461C8`) with pure white text; solid black `✓` checkmarks; right-aligned clean shortcuts; crisp `▶` submenu triangles.
- **Push Buttons (`ref_1.png`, `ref_2.png`, `ref_4.png`)**: Rounded gel pills (`ControlCornerRadius = 10` for 32px controls so they form smooth Aqua capsules without oval distortion). Default/Primary = glossy Aqua Blue gel (pulses softly on hover with cyan lower bounce & outer focus halo; deepens on press). Normal = glossy Silver-White gel (brightens sky-tinted rim on hover; dips to cool pearl on press).
- **Text Inputs & Pop-Up / ComboBox (`ref_1.png`, `ref_2.png`, `ref_4.png`)**: Recessed `#FFFFFF` well with top-weighted inset bevel shadow; focus blooms a translucent Aqua Blue outer focus ring (`160ms`). Pop-Up/ComboBox pairs a silver gel or white editable face with the unmistakable **24px Glossy Aqua Blue Right Cap** holding stacked black `▲▼` double arrows.
- **Progress Bars & Scrollbars (`ref_4.png`)**: Recessed silver trough holding glossy Aqua Blue gel bars/thumbs (diagonal candy-bar stripes sweep across indeterminate progress).
- **Traffic Lights (`ref_2.png`, `ref_4.png`)**: Three 13–14px 3D glossy gel jewels (Red, Amber, Green) that sit calm at rest and reveal dark symbols (`×`, `–`, `+`) on hover; grey pearlescent when inactive.
