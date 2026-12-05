// Replaces a theme's flat grey SteamScreenshotsSkeletonTemplate (the loading placeholder: a 16:9 stage over five thumbnails) with a quiet motif
// family chosen for the theme. The geometry is the one every theme must keep (Viewbox 1600x900 capped at 480 + Viewbox 1600x173 capped at 111,
// 599 tall in total), so only the tiles' look changes. Tiles and marks are the host's Foreground at low opacity, so ThemeModifier recolours them.
// Themes with a hand-made loader are not listed here and are never touched. Idempotent through the marker comment.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { makeSkins } from './steam-loader-skin.mjs';

const TEMPLATE_FG = '{TemplateBinding Foreground}';
const FG = TEMPLATE_FG;
const rect = (a) => `<Rectangle ${a} />`;
const ell = (a) => `<Ellipse ${a} />`;

export function motifs(withMark, FG = TEMPLATE_FG) {
  const s = makeSkins(FG, '{DynamicResource ShellBackgroundBrush}', withMark);
  const mark = (sz, op = '0.28') => withMark
    ? `<Control Template="{DynamicResource BrandMarkTemplate}" Width="${sz}" Height="${sz}" HorizontalAlignment="Center" VerticalAlignment="Center" Foreground="${FG}" Opacity="${op}" Focusable="False" IsTabStop="False" />` : '';
  return {
    glass: s.baylight,
    brackets: s.checkpost,
    rings: s.allegory,
    route: s.tatterspire,
    strokes: s.brushlight,
    // Three CRT scan bars and a mark: terminals, holotapes, neon.
    scan: {
      rm: 6, rt: 3, dur: '1.1',
      main: `<StackPanel VerticalAlignment="Center" HorizontalAlignment="Center">` +
        [0.2, 0.14, 0.1, 0.14, 0.2].map((o, i) => rect(`Width="${1100 - Math.abs(i - 2) * 140}" Height="14" Fill="${FG}" Opacity="${o * 1.6}" Margin="0,0,0,34"`)).join('') + '</StackPanel>' + mark(140, '0.3'),
      thumb: `<StackPanel VerticalAlignment="Center" HorizontalAlignment="Center">` + [0.34, 0.24, 0.16].map((o, i) => rect(`Width="${150 - i * 34}" Height="5" Fill="${FG}" Opacity="${o}" Margin="0,0,0,8"`)).join('') + '</StackPanel>',
    },
    // An inset plate edge with four rivets: industrial and mechanical themes.
    plate: {
      rm: 8, rt: 4, dur: '1.2',
      main: `<Border Margin="40" BorderBrush="${FG}" BorderThickness="6" CornerRadius="4" Opacity="0.26" />` +
        [['Left', 'Top', '70,70,0,0'], ['Right', 'Top', '0,70,70,0'], ['Left', 'Bottom', '70,0,0,70'], ['Right', 'Bottom', '0,0,70,70']]
          .map(([h, v, m]) => ell(`Width="30" Height="30" Fill="${FG}" Opacity="0.34" HorizontalAlignment="${h}" VerticalAlignment="${v}" Margin="${m}"`)).join('') + mark(220),
      thumb: `<Border Margin="9" BorderBrush="${FG}" BorderThickness="2" Opacity="0.26" />` +
        ell(`Width="9" Height="9" Fill="${FG}" Opacity="0.34" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="16,16,0,0"`) +
        ell(`Width="9" Height="9" Fill="${FG}" Opacity="0.34" HorizontalAlignment="Right" VerticalAlignment="Bottom" Margin="0,0,16,16"`),
    },
    // A lozenge between two rules: heraldic, fantasy and ornamental themes.
    heraldic: {
      rm: 6, rt: 3, dur: '1.3',
      main: rect(`Width="250" Height="250" Stroke="${FG}" StrokeThickness="7" Opacity="0.3" RenderTransformOrigin="0.5,0.5"><Rectangle.RenderTransform><RotateTransform Angle="45" /></Rectangle.RenderTransform></Rectangle`).replace('/><Rectangle.', '><Rectangle.').replace('</Rectangle />', '</Rectangle>') +
        rect(`Width="80" Height="80" Fill="${FG}" Opacity="0.3" RenderTransformOrigin="0.5,0.5"><Rectangle.RenderTransform><RotateTransform Angle="45" /></Rectangle.RenderTransform></Rectangle`).replace('/><Rectangle.', '><Rectangle.').replace('</Rectangle />', '</Rectangle>') +
        rect(`Width="360" Height="4" Fill="${FG}" Opacity="0.24" HorizontalAlignment="Left" Margin="150,0,0,0"`) + rect(`Width="360" Height="4" Fill="${FG}" Opacity="0.24" HorizontalAlignment="Right" Margin="0,0,150,0"`),
      thumb: rect(`Width="40" Height="40" Stroke="${FG}" StrokeThickness="3" Opacity="0.32" RenderTransformOrigin="0.5,0.5"><Rectangle.RenderTransform><RotateTransform Angle="45" /></Rectangle.RenderTransform></Rectangle`).replace('/><Rectangle.', '><Rectangle.').replace('</Rectangle />', '</Rectangle>'),
    },
    // One big stage over five small tiles, nothing split inside them: comics, collages, split-screen. The mark alone tells the theme.
    panels: {
      rm: 4, rt: 3, dur: '1.0',
      main: mark(200, '0.26'),
      thumb: '',
    },
  };
}

// theme folder (case-insensitive) -> motif family
export const ASSIGN = {
  glass: ['shade', 'chakram', 'materia', 'primo', 'fluence', 'launchpad', 'ayywi', 'hexfall', 'cloudbank', 'starveil', 'swallowtail'],
  brackets: ['codex', 'dropzone', 'cordon', 'blacklist', 'callingcard', 'attache', 'ace', 'clutch', 'gumshoe', 'gildedrift'],
  scan: ['holotape', 'nightcity', 'uplink', 'glyphbit', 'visorline', 'vicedusk'],
  rings: ['guidingwind', 'overworld', 'tumbleweed', 'backbeat', 'whalebone'],
  route: ['questlog', 'libertalia', 'relay', 'stormrift', 'starlane', 'overpass'],
  strokes: ['biome', 'fernscroll', 'rimewash', 'inkbolt', 'dewfield'],
  panels: ['slipstream', 'rumpus', 'payload', 'mannco', 'emberline', 'foldcraft', 'crossbar'],
  plate: ['plumbline', 'blackbox', 'cogplate', 'ironward', 'verst', 'tarnish', 'canister', 'enginecrash'],
  heraldic: ['ancient', 'medallion', 'hallowtide', 'runeskald', 'coldseat', 'hearthside', 'lastflame', 'bloodpetal', 'umbralune', 'wyldcrown'],
};
export const MOTIF_OF = Object.fromEntries(Object.entries(ASSIGN).flatMap(([m, ts]) => ts.map((t) => [t, m])));

// Exact contract geometry: a 16:9 hero capped at 480, an 8px gap and a thumbnail row fixed at 111 = 599 (x * 9 / 16 + 119 when narrower).
// The thumbnail row takes the hero's own width, so the two stay one column without a hard-coded width.
export function build(d) {
  const cols = [0, 1, 2, 3, 4].map((i) => '<ColumnDefinition Width="*" />' + (i < 4 ? '<ColumnDefinition Width="8" />' : '')).join('');
  const base = (r) => (d.noBase ? '' : `<Border Background="${FG}" Opacity="0.2" CornerRadius="${r}" />`);
  const fit = d.fill ? 'UniformToFill' : 'Uniform';
  const thumbs = [0, 2, 4, 6, 8].map((c) => `<Grid Grid.Column="${c}" ClipToBounds="True">${d.thumbNoBase ? '' : base(d.rt)}<Viewbox Stretch="${fit}"><Grid Width="307" Height="173">${d.thumb}</Grid></Viewbox></Grid>`).join('');
  const ease = '<DoubleAnimation.EasingFunction><SineEase EasingMode="EaseInOut" /></DoubleAnimation.EasingFunction>';
  return `<ControlTemplate x:Key="SteamScreenshotsSkeletonTemplate" TargetType="{x:Type Control}">
        <Grid x:Name="SkeletonRoot" IsHitTestVisible="False" SnapsToDevicePixels="True">
            <Grid.RowDefinitions>
                <RowDefinition Height="Auto" />
                <RowDefinition Height="8" />
                <RowDefinition Height="111" />
            </Grid.RowDefinitions>
            <Viewbox x:Name="SkeletonHero" Grid.Row="0" Stretch="Uniform" MaxHeight="480" HorizontalAlignment="Center">
                <Grid Width="1600" Height="900">
                    ${base(d.rm)}
                    ${d.main}
                </Grid>
            </Viewbox>
            <Grid Grid.Row="2" Width="{Binding ActualWidth, ElementName=SkeletonHero}" HorizontalAlignment="Center">
                <Grid.ColumnDefinitions>${cols}</Grid.ColumnDefinitions>
                ${thumbs}
            </Grid>
        </Grid>
        <ControlTemplate.Triggers>
            <Trigger Property="IsVisible" Value="True">
                <Trigger.EnterActions>
                    <BeginStoryboard x:Name="SkeletonPulse">
                        <Storyboard RepeatBehavior="Forever" AutoReverse="True">
                            <DoubleAnimation Storyboard.TargetName="SkeletonRoot" Storyboard.TargetProperty="Opacity" From="1" To="0.5" Duration="0:0:${d.dur}">${ease}</DoubleAnimation>
                        </Storyboard>
                    </BeginStoryboard>
                </Trigger.EnterActions>
                <Trigger.ExitActions>
                    <RemoveStoryboard BeginStoryboardName="SkeletonPulse" />
                </Trigger.ExitActions>
            </Trigger>
        </ControlTemplate.Triggers>
    </ControlTemplate>`;
}

function walk(dir) {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.xaml') ? [p] : [];
  });
}

/** Skin the skeleton template of one theme folder (…/src/themes/<Name>). Returns the files changed. */
export function skinThemeSkeleton(themeDir, themeKey) {
  const motif = MOTIF_OF[String(themeKey).toLowerCase()];
  if (!motif) return [];
  const srcDir = join(themeDir, 'src');
  const hasMark = walk(srcDir).some((f) => readFileSync(f, 'utf8').includes('x:Key="BrandMarkTemplate"'));
  const d = motifs(hasMark)[motif];
  const marker = `<!-- steam-skeleton-skin:${motif} -->`;
  const changed = [];
  for (const f of walk(srcDir)) {
    let s = readFileSync(f, 'utf8');
    const k = s.indexOf('x:Key="SteamScreenshotsSkeletonTemplate"');
    if (k < 0) continue;
    let i = s.lastIndexOf('<ControlTemplate', k);
    const j = s.indexOf('</ControlTemplate>', k) + '</ControlTemplate>'.length;
    const prev = /<!-- steam-skeleton-skin:[a-z]+ -->\s*$/.exec(s.slice(0, i));
    if (prev) i -= prev[0].length;
    s = s.slice(0, i) + marker + '\n    ' + build(d) + s.slice(j);
    writeFileSync(f, s, 'utf8');
    changed.push(f);
  }
  return changed;
}
