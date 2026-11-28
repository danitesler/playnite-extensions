# Top bar progress capsule (every theme, new ones included)

While Playnite imports libraries, downloads metadata or scans install sizes, `Views/TopPanel.xaml` shows three parts it binds from code: `PART_ProgressGlobal` (`Value`, `Maximum`, `Visibility`), `PART_TextProgressText` (`Text`, `Visibility`) and `PART_ButtonProgressCancel` (`Command`, `Visibility`). Every theme puts them in **one compact capsule** with its own look, instead of a 12px bar under free-floating text and a worded Cancel button that changes size with the text.

Reference implementation: Neonrust (`src/themes/Neonrust/src/Views/TopPanel.xaml`, marker comment `ProgressCapsule`). Copy its *mechanics*, never its look.

## What Playnite sends (Playnite 10, `MainViewModelBase`)

| Task | Text | `Value` / `Maximum` |
|------|------|---------------------|
| Library import, one plugin after another | "Importing Xbox games..." per plugin | 0 / 1 the whole time (no per-library count exists) |
| "Library import finished" pause | fixed | 0 / 1 |
| Metadata for new games | "Downloading metadata... [3/40]" | 3 / 40 |
| Install size scan | fixed | n / games + 1 |
| Sorting name autofill | fixed | leftover values |

So a real `n/m` count exists only for metadata and install size. Library import shows an indeterminate sweep. A "2/5 libraries" count is impossible from a theme. The status strings are Playnite's localization, and a theme cannot shorten them without overriding every language, so the capsule trims them instead.

## Requirements

1. **One capsule**: an element named `ProgressCapsule` (usually a `Border`) holds all three parts plus `ProgressCount`. It takes the place of the old `StackPanel` in the top bar's `DockPanel` (last child), aligned to the right end of the free space (`HorizontalAlignment="Right"`, beside notifications and the window buttons; never centered), keeps `WindowChrome.IsHitTestVisibleInChrome="True"`, and binds `Visibility="{Binding Visibility, ElementName=PART_ProgressGlobal}"` so it is gone when nothing runs.
2. **Toolbar height, fixed width**: `Height` equals `PART_PanelMainItems`' `Height` (the toolbar buttons; 26-40px when that host has none or is a full-height tab strip taller than 40px, as in Attache). `Width` is fixed at 180-220px (200 typical: room for "Importing Xbox games…" and the cancel key; longer lines trim), so the capsule never jumps as the text changes.
3. **Status text**: `PART_TextProgressText` in the middle column, `FontSize="{DynamicResource FontSizeSmall}"`, `TextTrimming="CharacterEllipsis"`, `TextWrapping="NoWrap"`, 6-8px from the mark and the count. The capsule's `ToolTip` is `{Binding Text, ElementName=PART_TextProgressText}`, so the full line is one hover away.
4. **Count**: a `TextBlock` named `ProgressCount` shows `{}{0:0}/{1:0}` from a `MultiBinding` of `Value` and `Maximum` on `PART_ProgressGlobal`, in the theme's number face (mono, poster or heading) and accent. Two `DataTrigger`s collapse it while `Maximum` is `0` or `1`.
5. **Foot meter**: `PART_ProgressGlobal` is a 2-4px meter along the capsule's foot (`MinHeight="0"`, a local `ControlTemplate` with `PART_Track` and a left-aligned `PART_Indicator`), clipped to the capsule. Never the theme's 8-12px implicit `ProgressBar`.
6. **Indeterminate sweep**: while `Value` is `0` and the bar is visible (`MultiDataTrigger`), a short band in the theme's accent slides across the foot, looping 1-1.6s, removed on exit. Animate `Canvas.Left` (band inside a `Canvas`), `Opacity` or `Width`, **never `RenderTransform` from a `Style` trigger**: inside a template that crashes Playnite at first draw ("Cannot animate '(0).(1)' on an immutable object instance").
7. **Activity mark**: a small (6-12px) mark at the left, drawn from the theme's own motif (the filter pip's shape, a rune, a pixel, a gear tooth, a lamp), idling while visible (pulse, blink, turn by `Opacity` or a template-named transform). It is the capsule's signature: no two themes share mark and motion.
8. **Cancel key**: `PART_ButtonProgressCancel` is an icon-only square (`Width == Height`, 20-26px) with a local template whose root has a background, a cross glyph from the theme's line or `IconWindowClose`, `ToolTip="{DynamicResource LOCCancelLabel}"`, and a hover that uses `DangerBrush` / `DangerForegroundBrush` or the theme's close-button hover. No "Cancel" word.
9. **Entrance**: the capsule fades in (`Opacity` 0 to 1, 0.18-0.25s, eased) from a `Style` trigger on `IsVisible`, with the storyboard removed on exit. `Opacity` rest value 0 in the style.
10. **Theme material**: the capsule wears the theme's own field or panel material (search-well fill, plate, bevel, cut corner, frame, paper), its radius rule and its border; brushes only, from the theme's keys. It must read on the top bar with window art on.

`validate-extension.ps1` (`Test-ProgressCapsule`) fails a theme without the capsule, a height that differs from the toolbar, a width outside 180-220, untrimmed text, a missing count, a worded or non-square cancel key, a thick bar, or a `RenderTransform` animation in a style trigger.

## Check

Build with `-Launch` and check `playnite.log` for start-up errors. Then watch a library update (Update Library in the main menu) and capture the window: the capsule appears with the sweep, the text trims, the cancel key turns red on hover. Metadata download for new games shows the count.
