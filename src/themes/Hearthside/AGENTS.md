# Hearthside — theme notes

## What this is

Playnite **Desktop** theme (`ThemeApiVersion` 2.9.0) inspired by the interface of **Hearthstone** (Blizzard Entertainment, 2014 onward) — rebuilt around Hearthstone's **Collection Manager** open illuminated parchment tome, **Book of Heroes** sunlit carved-walnut box frame & glowing Choose orb, **Quests** wrought-iron & parchment journal modal, **Shop** iron hinges, and **Game Board** End Turn gold. Hearthside pairs three warm, tactile materials — **luminous aged cream parchment** (`#e7d3a5`) with crisp espresso/chestnut ink (`#2a180b`), **sunlit carved tavern walnut** (`#684424`/`#54351b`) with horizontal and vertical timber grain, and **hammered wrought iron & burnished gold** (`#4a4542`/`#ebb938`) for riveted nameplates, bolted button casings, and collectible card bezels — accented by Choose arcane blue, End Turn gold, Playable emerald, crimson book-binding/wax seals, and Legendary amber.

**Unofficial fan theme.** It contains no Blizzard assets. The hearth-flame compass mark, brass corner clasps, carved walnut woodgrain, aged vellum parchment grain, stone/iron textures, 9-slice glow aura, riveted iron nameplates, and arcane swirl are original; UI icons are Phosphor and menu icons are the custom `Tavern` bare-icon PNG set (`art/menu-icons.json`). `HeadingFontFamily` leads with the bundled open look-alike **Rakkas** (`src/Typography/Rakkas-Regular.ttf`, OFL, trimmed to Latin; one heavy weight, so heading text is `FontWeight` Normal), then Bookman Old Style / Georgia. Body text uses Franklin Gothic Medium / Segoe UI. Hearthstone and Blizzard are trademarks of Blizzard Entertainment.

Shared anatomy (file map, shell rules, game page skeleton, metadata pane, build and first-run checks): **`../AGENTS.md`**. Loading rules and build checks: **`docs/themes/reference.md`**.

## Sources & Brief

- Visual research and sampled palette measurements: [`RESEARCH.md`](RESEARCH.md)
- Creative direction, element map, and motion language: [`BRIEF.md`](BRIEF.md)
- Procedural white-mask sprite generator (`Pillow` + `NumPy`, fixed seed): `art/sprites.py` → `src/Images/fx/*.png` (`wood-grain.png`, `wood-grain-v.png`, `parchment-grain.png`, `parchment-sheet.png`, `stone-grain.png`, `glow-frame.png`, `corner-clasp.png`, `hearth-halo.png`, `metal-sheen.png`, `arcane-swirl.png`, `iron-grain.png`). Pure white RGB with alpha so ThemeModifier recolors every texture automatically via `DynamicResource` brushes.

## Shell & Dialog Chrome

| File | What it draws |
|------|---------------|
| `Views/Sidebar.xaml`, `CustomControls/SidebarItem.xaml` | 44px sunlit carved walnut rail (`LocalRailBeamBrush` + `LocalWoodGrainVTemplate`), chunky 5px carved wood/brass molding, foot wrought-iron hinge plate, glowing 33px Mana Compass Medallion with animated faceted crystal mark (`LocalHearthsideMenuMarkTemplate`), and Quests-style vertical rail items (selected = sunlit parchment-gold `LocalSelectPlaqueBrush` with espresso glyph, gold aura & left diamond cursor). |
| `Views/TopPanel.xaml`, `CustomControls/TopPanelItem.xaml` | 56px sunlit carved walnut header beam (`LocalTopBeamBrush` + `LocalWoodGrainTemplate`) closed by a chunky 6px brass & crimson book-binding molding with centered gold diamond clasp; sunlit parchment search well (`260×34`), 36px toolbar items (toggled = sunlit parchment-gold), Legendary amber diamond filter mark, crimson wax-seal notification pip, and 200×36 recessed walnut & iron `ProgressCapsule`. |
| `Views/Library.xaml` | Continuous Open-Tome Aged Parchment page (`ContentBackgroundBrush` + `LocalParchmentBackdropTemplate`) spanning Details, Grid, and List views seamlessly; collapses cleanly when `ShowBackgroundImageOnWindow` is enabled, with light-theme text flipping to `WindowArtForegroundBrush`. |
| `DerivedStyles/StandardWindowStyle.xaml`, `DefaultControls/TreeView.xaml` | Quests-modal dialog chrome: 3px hammered wrought-iron outer frame + brass keyline + 4 riveted brass corner clasps, 44px carved walnut title band with brass/crimson molding, mana medallion, riveted wrought-iron `PART_TextTitle` nameplate, carved walnut left section rail (`TreeView`) with sunlit parchment-gold active row & mana diamond, and luminous aged parchment dialog body. |
| `Views/FilterPanelView.xaml`, `Views/ExplorerPanel.xaml` | Recessed aged-parchment drawers framed by a 3px carved walnut edge molding, preserving crisp espresso readability on all filter controls. |

## Game Page & Components

- **Hero & Collectible Cover** (`DetailsViewGameOverview.xaml`, `GridViewGameOverview.xaml`): Banner art fades smoothly into the aged parchment page; espresso `Rakkas` title (flips to `WindowArtForegroundBrush` over full-window art); collectible gold-bezel cover with 4 brass corner clasps; **Choose-style Arcane Play Orb** (`PlayButton.xaml`) with bolted wrought-iron housing, turning `arcane-swirl.png`, cyan hover bloom, and Playable-emerald running sweep; flanked by 42×42 hammered-iron `More` and `Edit` squares.
- **Carved-Walnut Metadata Folio**: Chunky 5px carved-walnut outer frame with woodgrain & 4 riveted brass clasps enclosing a recessed aged-parchment ledger, crowned by a riveted wrought-iron `Game Details` nameplate and crimson bookmark ribbon, dark iron stat sockets, and carved walnut tag chips (`PropertyItemButton`).
- **Deck-List Rows & Covers**: `DetailsViewItemStyle` keeps clean espresso titles at rest on parchment, lifts warm parchment bevels on hover, locks into Book-of-Heroes glowing cream-gold banners (`LocalSelectPlaqueBrush`) with a left diamond clasp on selection, and frames running games in Playable emerald. `Thumb.xaml` draws the Book-of-Heroes carved walnut & brass spine divider. `GridViewItemStyle` / `GridViewItemTemplate` frame covers in sculpted gold bezels that lift with cyan hover blooms and bounce up 48×48 circular Hero Power Play/Info medallions.
- **Fields & Menus**: `LocalHearthsideFieldTemplate` (`TextBox`, `PasswordBox`, `ComboBox`) gives every input a sunlit cream-parchment scroll well with recessed top bevel, wrought-iron clasp studs, hover brass lift, and one-shot arcane mana-blue focus gleam (`ComboBox` adds a 28px hammered-iron arrow end-cap with 38px value clearance). `ContextMenu` / `Menu` use a carved walnut & wrought-iron tavern board with brass diamond clasp, warm ivory labels, and the 24 custom `Tavern` PNG menu icons.
- **Buttons & Controls**: `Button` wears the bolted wrought-iron housing with sunlit parchment face (`Back`/`Crafting`) or End Turn gold (`IsDefault`); `CheckBox` fills carved walnut with a gold check; `RadioButton` fills hammered iron with a mana-blue diamond; `Slider` uses an 8px carved walnut mana trough with a faceted mana crystal thumb.

## Previews

`art/preview-details.html` and `art/preview-settings.html` are 1280×720 HTML replicas using `src/tokens.css` variables, bundled open fonts (`Rakkas`, `Libre Franklin`), and the exact `src/Images/fx/*.png` white-mask sprites. Re-render with `.\scripts\take-screenshots.ps1 -Extension hearthside`.
