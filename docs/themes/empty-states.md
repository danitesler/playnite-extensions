# Empty states

The page a theme shows when no game is selected (`LOCErrorNoGameSelected`, `EmptyGameTemplate` or the theme's own `Local<Name>Empty...Template`). The wiring (null `Game`, `PART_ScrollViewHost`, close button in the grid view) is in [reference.md](reference.md) -> Interactive layer. This file is about what it looks like.

## The rule: the page itself, no container

An empty state is drawn **straight on the page background** (the library layer behind it, the theme's own texture or colour). It is never a card, panel, window, dialog, plate, polaroid, poster, frame or bordered box with the artwork inside.

- No outer `Border` with a `Background`, `BorderBrush` or `BorderThickness`, no inner hairline frame, no drop shadow card, no corner brackets framing the whole composition, no dashed slot outline.
- No fake UI chrome as the container either (a Win98 dialog, an Explorer window, an LCARS frame, a console bezel, a sign board). If the source game is a window, draw its *material or motion* on the page, not a window.
- A small mark (the brand mark, a gauge, a lamp row) may use its own shape and strokes: that is the artwork, not a container. The test is whether it encloses the rest of the composition.
- The composition is abstract and in the theme's own language: marks, streaks, tread, dust, pips, gauges, rules, light, grain. It hints at the source's world and style; it never draws a mascot, a character or a cartoon of the game's vehicle or hero (a toy buggy with dust clouds read as comical and was replaced by tyre tracks).
- Size it for the visible area, not a fixed card: a block of about 360-520px wide, centred, whose outer edges fade out (opacity masks, fades, tapering strokes) so there is no hard silhouette that reads as a box.

## Recipe

1. **One idea from the source**, expressed as 2-4 layered abstract elements built from the theme's own brushes and marks: e.g. tyre tread and a locked-wheel smear (Enginecrash), slanted speed streaks and a charging Drive Gauge (Rushdown).
2. **Depth without a frame**: a lit copy of the same mask nudged 1-2px under a dark copy ("pressed into the page"), a soft glow, grain from the theme's own texture, or a faint wash behind. Never a plate.
3. **Caption**: `LOCErrorNoGameSelected` in the heading face, centred under the artwork, with the theme's own divider/rule if it has one. No extra text.
4. **Motion** is optional and must be calm: one settle-in, a slow breathing mark, or a stepped gauge. Loops run only while the empty state is visible (`ControlTemplate.Triggers` `IsVisible`, named storyboard removed on exit) and never animate a `RenderTransform` from a `Style`.
5. **Generated masks** (tyre tread, grain, splatter) come from the theme's `art/sprites.py` as white masks and are tinted with theme brushes through `OpacityMask`, so ThemeModifier recolours them.
6. **Both views**: the same template serves `DetailsViewGameOverview.xaml` and `GridViewGameOverview.xaml` (and `art/gen-overviews.mjs` where the overview is generated). The grid view keeps its top-left close button outside the empty state.

## Checklist

- [ ] No `Border` with a visible background or border wrapping the composition. Not linted yet: check it in the render.
- [ ] Reads on the theme's page colour at 100% and 150% scaling, centred in both views.
- [ ] Nothing hard-edged at the outer bounds: it dissolves into the page.
- [ ] Idle motion stops when a game is selected.
- [ ] Caption has 4.5:1 contrast against the page.
- [ ] Looks like this theme and no other (a different motif, not a recoloured copy).

## Render it without clicking

Playnite keeps the previous selection when a filter matches nothing, so the empty state cannot be reached from the library by search. Render the template instead with the WPF harness (`.docs-local/tool--wpf-render-harness-generic.ps1`, a sample `<Control Template="{DynamicResource EmptyGameTemplate}" />` on the theme's page colour) and look at the real PNG. Then check it live once by clearing the selection.
