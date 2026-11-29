# Main menu mark (every theme, new ones included)

The main menu button (`PART_ElemMainMenu` in `Views/Sidebar.xaml`, and again in `Views/TopPanel.xaml` for when the sidebar is hidden) never shows Playnite's stock hamburger or a static `IconMainMenu` glyph. Each theme draws **its own mark**, built from that theme's source (its shapes, materials, motifs and motion personality), and animates it on **hover** and while the **menu is open**. No two themes may share a mark or a motion idea: the mark is the theme's signature, so a copy of another theme's hexagon, bars or timing fails review. **One exception: the OS families below**, where sharing is the rule.

Reference implementation for a theme-specific mark: Cloudbank `LocalMainMenuMarkTemplate` in `src/themes/Cloudbank/src/Common.xaml` (an upgrade-slot hexagon with memory pips: hover traces an outline and lights the rows, open turns the slot, collapses the rows into a lit node). Copy its *mechanics*, never its look.

## OS families: one shared mark per operating system

A theme whose source is an **operating system shell** does not invent a mark. Everyone who sees a Windows theme gets the same door, everyone who sees a macOS theme gets the same banana, in that theme's own colors. (Like the Windows four-square and the Apple bite, the point is a mark you recognise before you read it.)

| Family | Which themes | Mark | Reference look |
|---|---|---|---|
| `door` | Windows in any era or flavour: Fluence (Windows 11), Silver 98, Greenfield XP, Skyglass 7, any future Windows theme | a door | flat leaf, one square window (the Windows logo's pane), a round knob |
| `bananas` | macOS and Mac OS X in any era: Baylight, Pinstripe X, any future Mac theme | one banana | one big, plump crescent with a short stem; opening fans it into a hand of three |

Not in a family: a theme inspired by a console UI, a launcher or a single app (Xbox 360 blades, PSP XMB, ...). Those keep their own mark (Bladerun 360, the Xbox 360 theme, keeps its ring of light: Xbox is not Windows, so no door).

### Rules

1. **Shape and motion are fixed per family** and live in `scripts/sync-menu-marks.mjs`, never in a theme. A theme supplies colors only, in `scripts/data/menu-mark-families.json`, taken from its own tokens, never a stock yellow (the door in Skyglass 7 is aero glass, in Silver 98 it is Desktop Teal with a black edge, in Pinstripe X the banana is white Aqua gel and the two extra bananas are Aqua blue gel via `alt`; Baylight is graphite-white glass with accent-blue extras). Colors, `edge` (outline), `gloss`, `aliased` and `size` are the only levers.
2. **Abstract on purpose.** Flat shapes at the level of detail of the Windows and Apple logos: no frames, thresholds, panes, muntins, ridges, highlights or other furniture, no gradients beyond two stops. If a detail would not survive a 24px button, it is out. Changing the shape means changing it for the whole family in the generator.
3. **Never hand-edit the block** between `menu-mark begin/end` in `Common.xaml`. Edit the json or the generator, run `node scripts/sync-menu-marks.mjs`; `check-all` runs it with `--check` and fails on drift.
4. **Hosts are untouched**: `PART_ElemMainMenu`, `Sidebar.xaml` and `TopPanel.xaml` keep using `Local<Name>MenuMarkTemplate` (`<Control Template="{DynamicResource ...}" />`). The mark scales itself (`size` in the json, in px, inside a 32x32 canvas) so it fits the 44px rail and the 32px top bar host.
5. The family still follows the numbered requirements below (rest, hover, open, separate elements per state, exits restore every property, position variants, legible on window art).

### Choreography (identical for every member)

| State | Door | Banana |
|---|---|---|
| Rest | closed door, hinge on the left | one banana tilted -22 degrees |
| Hover | leaf nudges ajar (scale 0.84, BackEase 0.22s) and a sliver of light shows at the free edge; reverses in 0.18s | swings up 12 degrees about its stem (BackEase 0.26s); reverses in 0.2s |
| Open | leaf swings toward the viewer in perspective (quad points, BackEase 0.38s) onto the room light, which breathes (1.4s sine, forever) | two more bananas appear from behind it one after another (0.13s apart) and fan out about the shared stem like a hand of bananas (BackEase 0.42s, +17 and -14 degrees), then the three sway gently (1s sine, forever) |
| Close | leaf slams (CubicEase in, 0.22s) and the whole mark thumps (0.15s shake) | the hand folds back into the one banana (0.28s) |

Hover animates only `HoverS`/`Crack` (door) or `WR` (banana); open animates the rest (`FanB`, `FanC` and their opacity and sway), so they layer. Both exits restore every property their enter touches.

### Adding a theme to a family

1. Add an entry under `door` or `bananas` in `scripts/data/menu-mark-families.json` (`dir`, `key` = `Local<Name>MenuMarkTemplate`, `size`, colors from the theme's tokens; see the `_doc` field for the token list).
2. Run `node scripts/sync-menu-marks.mjs` (it inserts the block into `Common.xaml` if the theme has none) and point `Sidebar.xaml` and `TopPanel.xaml` at the key.
3. Rest SVG for the preview rail: `node scripts/sync-menu-marks.mjs --svg <key>` prints it; paste it into `art/preview-details.html`.
4. Render the states without a mouse: `powershell.exe -NoProfile -STA -File tests/wpf/MenuMarkRender.ps1 -Key <key> -Out <png>` (rest | hover | open +100/+350 ms | open settled | closing | hover+open). Then do the live check below.

## Requirements (themes with their own mark)


1. **Custom mark**: vector XAML (`Path`, `Canvas`, `Rectangle`, ...) drawn from the theme's own motif; fixed size inside the button (typically 24-30px in the 44x52 host; the top bar host is 32x32). Brushes only, from the theme's keys; sized so it reads as a menu affordance (a stack, grid, rows, a dial, a door, a cap, whatever the source supplies) at a glance.
2. **Rest state**: finished and calm; works at 100% and 175% scale.
3. **Hover** (`IsMouseOver` on the template's `Control`): a motion that fits the theme (trace, ignite, tick, slide, bloom, flip, shuffle, spark). 0.15-0.5s, eased, reverses on exit (`FillBehavior="Stop"` exit storyboard).
4. **Open** (`{Binding ContextMenu.IsOpen, RelativeSource={RelativeSource AncestorType={x:Type Border}}}` = True): Playnite sets a `ContextMenu` on `PART_ElemMainMenu`, so the nearest `Border` carries the state. A clearly different "engaged" pose that can idle (slow breathing, 1.5-4s, `RepeatBehavior="Forever"`) until the menu closes, with an exit storyboard that covers **every** property the enter storyboard animates.
5. **Separate elements per state**: hover and open never animate the same element or property, so they layer without fighting.
6. **One shared template**: define it in `Common.xaml` as a `Local<Name>MenuMarkTemplate` (`ControlTemplate` for `Control`; keys must start with `Local`) and use it in both `Sidebar.xaml` and `TopPanel.xaml` as `<Control Template="{DynamicResource Local...}" Focusable="False" IsTabStop="False" />`. Root `Grid` with `Background="Transparent"` so the whole button hovers. Keep `PART_ElemMainMenu`, its size, cursor and `WindowChrome.IsHitTestVisibleInChrome`.
7. **Position variants**: keep working for sidebar left, right, top and bottom (the host is 44x44 at top and bottom).
8. **Window art on**: the mark and any halo stay legible when the rail is transparent.
9. Keep `IconMainMenu` defined in `Media.xaml` (other files and tests use the key); it is just no longer drawn on this button.

## WPF traps (found live)

- Do not fade a masked halo layer in and out on hover: on a scaled display WPF repaints only a patch around the animated neighbour and leaves a faint box. Prefer animating transforms, dash offsets and the opacity of small unmasked shapes; keep halos static or breathing on the open state only, and use gradient masks, not image masks, for them.
- Animate `RenderTransform` only through named transforms inside the `ControlTemplate`; never from `Style.Triggers`.
- Looping storyboards: the exit storyboard (`BeginStoryboard` in `ExitActions`, default hand-off replaces the enter clock) must animate each property the loop touches, or the loop keeps running.
- `ScaleTransform` rest value 0.2 rather than 0 for parts that pop in.
- Start-up crashes only show in the live app: build with `-Launch` and check `playnite.log`.

## Verify (live, mandatory)

After `build-theme.ps1 -Extension <key> -Launch`, with Playnite visible, hover and open the real button and capture frames: copy the probe pattern from `.docs-local/tool--playnite-window-capture.ps1` (PrintWindow, DPI aware) and move the cursor onto the button (check `WindowFromPoint` belongs to Playnite first), click once, press Escape. Look at rest, hover (+60 ms, +260 ms, settled), open (+100 ms, +350 ms, +1 s), close. Also run `powershell.exe -NoProfile -STA -File tests/wpf/TopPanelLayoutRegressionTests.ps1 -Keys <key>` and `validate-extension.ps1 -Extension <key>`.

Update the theme's `art/preview-details.html` so the rail shows the new rest mark, re-render `screenshot-details.png` (`scripts/take-screenshots.ps1 -Extension <key>`), and record the mark and its motion in the theme's `AGENTS.md` Shell row.
