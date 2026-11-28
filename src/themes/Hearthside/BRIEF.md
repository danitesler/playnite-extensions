# Hearthside 2.0 — creative brief

**Ambition:** Showcase — complete visual revamp grounded directly in Hearthstone's Collection Manager open tome, Book of Heroes carved walnut frame & Choose orb, Quests Journal modal, Shop iron hinges, and Game Board End Turn gold.

## 1. Candidate Lenses (3 -> Pick 1)
- **(a) Diegetic / Open Illuminated Tome in a Carved Walnut Box (CHOSEN):** Playnite's shell (sidebar + top bar) is the chunky sunlit carved-walnut tavern box with brass moldings, iron hinge accents, and crimson book-binding trim; the entire library canvas (Details, Grid, List) and Settings content page open onto luminous aged cream parchment (`#e7d3a5`) with crisp espresso ink, crowned by riveted wrought-iron nameplates and the glowing arcane Choose Play orb. Freshest and closest to the Collection Manager & Quests captures; completely distinct from dark brown dashboards and from Dewfield's pixel-art yellow farm ledger.
- **(b) Dark Chiseled Stone Hero-Select Screen (dropped):** Heavy dark slate (`#3b3839`) works for 10 hero portraits but turns dense game descriptions and metadata heavy and generic in Playnite.
- **(c) Shop Velvet Cabinet (dropped):** Deep plum velvet shelves work for promotional bundles, not long-form library browsing.

## 2. Source DNA (5 measured traits)
1. **Sunlit Carved Walnut + Aged Cream Parchment + Hammered Wrought Iron**: high-contrast warm tabletop materiality directly sampled from the live captures — warm medium-walnut outer frame (`#684424`/`#54351b`), bright aged parchment book pages (`#e7d3a5` with `#2a180b` ink), and bolted dark iron hardware (`#4a4542`/`#292625`).
2. **Chunky 3D Beveled Moldings & Hardware**: thick 6px carved timber edge moldings with sunlit catchlight, brass fillet, crimson binding seam, deep shadow groove, 4-corner brass L-clasps with dome rivets, and bolted iron end-ears on buttons and nameplates.
3. **Open-Tome Typography & Calligraphic Flourishes**: Belwe-style `Rakkas` headings in deep chestnut ink over tapered sepia-and-brass diamond flourishes; crisp white-outlined Rakkas lettering on the arcane Choose Play orb and riveted iron plaques; Franklin Gothic UI body text.
4. **Luminous Gold & Arcane Signals on Calm Vellum**: selected rows glow like Book of Heroes' cream-gold banner (`#f4e6c2` → `#f2cf66`), selected sidebar/top-bar tabs snap to sunlit parchment-gold (Quests modal), cards bloom electric cyan on hover (`#1ec8ff`), and running games glow Playable emerald (`#24c947`).
5. **Tactile Procedural Surface Craft**: every major surface wears real deterministic white-mask PNG textures from `art/sprites.py` (`wood-grain.png`, `wood-grain-v.png`, `parchment-grain.png`, `stone-grain.png`, `iron-grain.png`, `corner-clasp.png`, `glow-frame.png`, `arcane-swirl.png`).

## 3. Focal Hierarchy & Source UI Translations
- **Hero focal pieces (2):**
  1. **Choose-style Arcane Play Orb** (`PlayButton.xaml`) flanked by hammered-iron bolted square actions, seated on the warm parchment game page below the collectible gold-clasped card cover.
  2. **Carved-Walnut & Riveted-Iron Metadata Folio** (`DetailsViewGameOverview.xaml` / `GridViewGameOverview.xaml`): chunky dark-walnut outer frame with 4 brass corner clasps enclosing a recessed sunlit parchment dossier, crowned by a riveted wrought-iron `Game Details` nameplate and crimson bookmark ribbon.
- **Structural UI translations (7):**
  1. Collection Manager open book + crimson binding → `Library.xaml` continuous aged parchment ground framed by the carved walnut top beam & rail.
  2. Quests modal left vertical tab rail → `Sidebar.xaml` & `SidebarItem.xaml` (carved walnut rail, recessed dark-wood slots, sunlit parchment-gold active tab).
  3. Book of Heroes glowing selected adventure banner → `DetailsViewItemStyle.xaml` selected row (sunlit cream-gold gradient, burnished gold frame, left gold diamond clasp, foil glint).
  4. Collection Manager / Book of Heroes riveted iron header plaques → `StandardWindowStyle.xaml` dialog header & Metadata Folio `Game Details` header.
  5. `Back` / `Crafting` bolted iron-and-parchment buttons + `END TURN` gold button → `Button.xaml` & `ToggleButton.xaml`.
  6. Quests modal dark-wood + parchment dialog → `StandardWindowStyle.xaml` + `TreeView.xaml` (carved walnut nav rail beside aged parchment settings page).
  7. Mana crystal tray & Hero Power round coins → `Slider.xaml`, `ProgressBar.xaml`, `ProgressCapsule`, and `GridTileButton` 48×48 cover medallions.

## 4. Signature Levers
- **Background & side-panel textures**: `parchment-grain.png` + subtle warm edge vignette on library & settings pages; `wood-grain.png` (horizontal) on top/dialog beams; `wood-grain-v.png` (vertical) on sidebar, settings tree, filter/explorer panels; `iron-grain.png` on plaques and button casings. All collapse under `ShowBackgroundImageOnWindow="True"`, with text flipping to `WindowArtForegroundBrush`.
- **Fields (`LocalHearthsideFieldTemplate`)**: recessed sunlit-parchment scroll well (`#f4e6c2`), dark top inner shadow, 1.5px bronze rim, twin left/right miniature wrought-iron clasp studs at rest; hover brightens rim & studs to burnished gold; focus (`Tag="Active"`) sweeps an arcane mana-blue gleam across the top bevel and lights the studs cyan-blue. `ComboBox` adds a carved wrought-iron & brass 28px end-cap column with gold chevron (38px text clearance).
- **Menus (`ContextMenu.xaml` / `Menu.xaml`)**: carved walnut & wrought-iron tavern board with top brass-and-gold diamond clasp, lit walnut-plank highlight with sliding gold diamond cursor, sunken keycaps, crimson Exit plank, and Hearthside's 24 golden `Tavern` PNG menu icons.
- **Motion language**: Fast `100ms`, Base `180ms`, Slow `320ms`; tactile `CubicEase` + `BackEase` (`Amplitude 0.35–0.45`) for card lift, coin bounce, and bolted button press; 24s idle Choose vortex accelerating 4× on hover; 0 idle clutter on reading surfaces.

## 5. Restraint & Anti-Slop Commitment
- Game list rows stay clean, unboxed espresso text at rest on warm parchment.
- Grid view background stays calm textured parchment so game covers pop like cards on an open tome.
- Zero generic dark charcoal `#0D0F14` panels, zero neon 1px cyber lines, zero tech brackets or monospace micro-labels.
