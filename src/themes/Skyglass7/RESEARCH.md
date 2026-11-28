# Skyglass 7 — Visual Research (Windows Vista & Windows 7 Aero Glass)

Reference grounding for **Skyglass 7** (`key: skyglass7`, unofficial Playnite Desktop theme inspired by Microsoft Windows Vista / Windows 7 Aero Glass, `aero.msstyles`, and Windows 7 Games Explorer).

## 1. Reference Sources & Captures

All reference captures are archived in the session scratch directory (`scratch/aero-refs/`) and visually inspected alongside published open-source specifications:

| Ref | Source | What it grounds |
| --- | --- | --- |
| **Ref 1** (`ref1-steam-aero.jpg`, 1024×654) | User capture — Windows 7 Aero Ribbon Steam library skin | Translucent Aero glass window frame, glossy green/sky Play orb, pale ice-blue Explorer content header (`#BED2EC`) and pane body (`#E2E6EF`), luminous sky-blue selected game row (`#8ED5FC`), recessed search field, bottom status bar |
| **Ref 2** (`ref2-vista-desktop.jpg`, 1024×722) | User capture — Windows Vista Aero desktop (Explorer, Appearance Settings, Start Menu, Taskbar) | Aurora teal-cyan-lime desktop waves (`#237976` → `#6EB47B` → `#D3EDEE`), translucent frosted glass window chrome with diagonal reflection bands (`#288397`), Explorer teal/sky command bar (`#276780`), pale ice-blue bottom Details pane (`#EDFBFE`), split Start Menu (crisp `#FFFFFF` left column + frosted dark glass right column) |
| **Ref 3** (`ref3-aero-plus.jpg`, 1024×1024) | User capture — Windows 7 / Aero+ visual style | Saturated cerulean-sky Aero glass frame (`#2873B9`) with 1px inner white bevel and dark outer seam, pale blue Explorer command bar (`#E6F0FA`), crisp `#FFFFFF` document canvas, soft sky-blue Explorer nav selection (`#A8CDEE`), clean `Segoe UI` hierarchy |
| **Ref 4** (`ref4-aero11-controls.jpg`, 1024×576) | User capture — Windows 7 Aero Controls Showcase (`This PC`, `Windows Components Tester`, Start Menu, Context Menu) | 50%-split Aero push buttons (normal, default cyan-glow, disabled), recessed CheckBox & RadioButton, luminous emerald-green gloss progress bars (`#07B62B` → `#43D75A`), cerulean drive-storage bars (`#1B83A0` → `#48AACA`), pointed Aero slider thumbs, `#F0F0F0` Context Menu with etched vertical icon-gutter line & pale sky-blue bevelled hover pill, joined glass caption cluster with wider ruby-red Close button (`#B75849` / `#D54F36`) |
| **7.css** (`github.com/khang-nd/7.css`, MIT) | Open-source Windows 7 CSS specification (`_variables.scss`, `_button.scss`, `_progressbar.scss`, `_menu.scss`, `_window.scss`, `_textbox.scss`, `_dropdown.scss`, `_checkbox.scss`, `_radiobutton.scss`, `_slider.scss`, `_tabs.scss`, `_scrollbar.scss`, `_treeview.scss`) | Exact published Windows 7 Aero hex stops, 45%/50% specular glass splits, `3px` control radius, `6px` window radius, `54°` DWM diagonal reflection stripes, `#34DEFF` default-button glow, `#0BD82C` progress bar + traveling shimmer, `#F0F0F0` menu with `28px` vertical icon gutter, `#ABADB3` → `#5794BF` → `#3D7BAD` input borders |
| **Windows 7 UX Guidelines & WPF `PresentationFramework.Aero`** | Microsoft Windows User Experience Interaction Guidelines (Vista / Windows 7) & `dotnet/wpf` Aero metrics | `Segoe UI` typography standard (9pt/12px body, lighter hierarchy vs XP's bold Tahoma), Games Explorer (`GameUX`) box-art grid + ice-blue Details pane, DWM Aero Glass composition, lightweight whitespace grouping |

## 2. Value Ladder & Accent Budget

Windows 7 Aero is a **luminous light desktop OS** framed by **translucent sky-aurora glass chrome**:

- **~70% Crisp Light Canvas & Silver Sheets**: `#FFFFFF` (Explorer library list, game overview body, text inputs, tree view) and `#F0F0F0` (dialogs, Settings surface, popup menus) with `#F2F7FC` / `#E3EEF9` cool ice-blue Explorer Details & Navigation washes.
- **~18% Translucent Sky-Aurora Aero Glass Chrome**: `#3673B3` active top glass band & dialog title bars, `#23588E` deeper taskbar rail, `#183E66` outer glass seams, dressed with diagonal `54°` white DWM glass reflection streaks and subtle `#4EC8D9` aurora ribbons.
- **~12% Semantic Glass Accents (strictly separated by hue)**:
  - **Sky-Cerulean Interactive Selection & Hover**: `#EAF6FD` → `#BEE6FD` → `#A7D9F5` hover glass, `#CFE8FC` selection pills, `#3C7FB1` / `#7DA2CE` borders, `#34DEFF` focus/default aqua glow, `#1B75C9` links.
  - **Sapphire Command CTA (`Play`)**: `#1A6AC2` → `#2480DC` deep 50%-split Aero sapphire glass with white specular meniscus and `#34DEFF` hover halo.
  - **Aero Taskbar Emerald Green (`Running` & `ProgressBar`)**: `#0B8724` / `#0BD82C` iconic Windows 7 taskbar green progress glow & shimmering emerald glass fill.
  - **Action Center Amber-Gold (`Filter Active` / Warnings)**: `#E5860B` glowing taskbar alert amber.
  - **Aero Ruby-Crimson (`Close` & `Exit`)**: `#C82F1B` / `#EE6D56` → `#D42809` iconic Aero glass close button.

## 3. Material & Edge Anatomy

- **50%-Split Specular Glass (`45%` bright upper half / crisp horizon step / luminous lower bounce)**: Used on every Aero push button, toolbar glass pill, scrollbar thumb, progress bar, Play command plate, and caption button. Always paired with a `1px` inner `#FFFFFFCC` specular bevel inside a `1px` outer border (`#8E8F8F` at rest, `#3C7FB1` on hover, `#2C628B` when pressed).
- **DWM Diagonal Glass Reflections**: Active glass frames (`TopPanel`, `Sidebar`, `StandardWindowStyle` title band, `EmptyGameTemplate`) carry `54°` diagonal frosted glass reflection stripes (`glass-streaks-h.png` and `aurora-rail.png` pure-white alpha masks generated by `art/sprites.py`).
- **Joined Glass Caption Cluster**: Flush against the top-right window edge (`CornerRadius="0,0,5,5"`), `Minimize` (32px) and `Maximize` (32px) glow electric cyan (`#2ACEDA` / `#B6D9EE` → `#1A6CA1`) on hover while the wider `Close` pill (48px) wears constant muted ruby glass (`#D54F36`) that ignites to bright crimson-orange (`#EE6D56` → `#D42809`) on hover.
- **Etched Double-Line Hairlines**: Context menu icon gutters (`x=30px`), menu separators, and metadata group breaks pair a `1px` shaded groove (`#D7DCE2` / `#C4D7EC`) directly beside a `1px` crisp `#FFFFFF` highlight line.
- **Corner Radii**: `2px` on text inputs and small badges, `3px` (`ControlCornerRadius`) on buttons, chips, menu items, dropdowns, and Play, `4px` on Explorer panes, covers, and close buttons, `6px` on window chrome and GroupBox panels. Zero full-pill ovals on non-square controls.

## 4. Typography Voice

- **UI Body**: `Segoe UI` (`12px` small/captions, `14px` body, `15px` large). Drawn via bundled OFL `Selawik` in headless Chromium previews (zero `system font used` warnings).
- **Display & Headings**: `Segoe UI Semibold, Segoe UI` (`20px` section/dialog titles, `28px` game title, clean sentence case with tight tracking — faithful to Windows 7 UX guidelines, never uppercase military stencils).
- **Monospace / Scores / Shortcuts**: `Consolas` (drawn via bundled OFL `Cascadia Mono` in previews) for tabular ratings and numeric readouts; crisp `Segoe UI` for right-aligned Windows menu accelerators (`Alt+Q`, `F4`).

## 5. Observed UI Parts & State Transitions

| Surface | Idle | Hover | Selected / Focused | Pressed |
| --- | --- | --- | --- | --- |
| **Push Button** (`7.css _button.scss`) | `#F2F2F2 → #EBEBEB` (45%) / `#DDDDDD → #CFCFCF`, `#8E8F8F` rim, `#FFFFFFCC` inner bevel | Smooth `140ms` crossfade to `#EAF6FD → #BEE6FD` (45%) / `#A7D9F5`, `#3C7FB1` rim | Default/Focus adds `#34DEFF` inner aqua-cyan glow ring + `#3C7FB1` rim | `#E5F4FC → #C4E5F6` (50%) / `#98D1EF → #68B3DB`, `#2C628B` rim, inset top shade |
| **Explorer List Row** (Ref 1, 3, 4) | Transparent on `#FFFFFF`/`#F2F7FC`, `#111C28` text | Translucent `#F5FAFE → #E6F3FD` glass pill, `#B8D6FB` rim, `#FFFFFF` inner bevel | Glossy `#E4F2FD → #CFE8FC` / `#BFE0FA` pill, `#7DA2CE` rim, `#FFFFFFCC` inner bevel, `3px` `#1B75C9` left bar, `#0B2542` deep navy text | Brief deepened sky wash |
| **Context Menu** (`7.css _menu.scss`, Ref 4) | `#F0F0F0` sheet, `#979797` outer rim, `#FFFFFF` inner rim, etched `2px` vertical gutter at `x=30px` | Pale sky-glass pill `#F1F8FE → #CBE6FC`, `#7DA2CE` rim, `#FFFFFFCC` inner rim; Exit turns ruby-crimson glass with `#FFFFFF` text | Checked rows sit inside a `16×16` sky-glass recessed square with sapphire check | Instant confirm |
| **TextBox / ComboBox** (`7.css _textbox.scss`, `_dropdown.scss`) | `#FFFFFF` well, `#ABADB3` outer rim + subtle top inset shadow; ComboBox adds `24px` glossy silver split-cap right button | `#5794BF` outer rim + ice-blue inner edge gleam; ComboBox cap lights sky-glass | One-shot `180ms` `#3D7BAD` rim + `#79CEFA` aqua inner glass halo (ComboBox only while `IsDropDownOpen` or editable focus) | ComboBox cap deepens to `#C4E5F6 → #68B3DB` |
| **Progress Bar & Running State** (`7.css _progressbar.scss`, Ref 4) | Recessed silver-glass trough `#E6EAF0` | — | Launching: luminous `#0BD82C` emerald 50%-split gloss sweep (`RunningScan`) + emerald foot fill + 3 glowing emerald beads; Running: calm `3.0s` emerald glass pulse | — |
