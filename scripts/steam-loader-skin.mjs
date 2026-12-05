// Themes the inline Steam screenshots loading placeholder (the 16:9 box over five thumbnails shown while the Steam Screenshots plugin loads).
// The generator emits the stock version (flat ExpanderBackgroundBrush boxes); this pass swaps the tiles for a quiet theme-specific look and a slow pulse.
// Idempotent: the marker comment below is written once. Keyed by theme folder name (case-insensitive). Themes without an entry keep the stock boxes.
import { readFileSync, writeFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { motifs, MOTIF_OF } from './steam-skeleton-skin.mjs';

const MARKER = '<!-- steam-loader-skin -->';
const rect = (a) => `<Rectangle ${a} />`;
const ell = (a) => `<Ellipse ${a} />`;

// main = drawn on a 1600x900 canvas, thumb = drawn on 307x173. fill = scale to cover the tile (full-bleed motifs) instead of fit.
export function makeSkins(FG, gut = '{DynamicResource ShellBackgroundBrush}', withMark = true) {
  const mark = (sz, op = '0.3') => withMark ? `<Control Template="{DynamicResource BrandMarkTemplate}" Width="${sz}" Height="${sz}" HorizontalAlignment="Center" VerticalAlignment="Center" Foreground="${FG}" Opacity="${op}" Focusable="False" IsTabStop="False" />` : '';
return {
  wildhand: {
    rm: 48, rt: 20, dur: '1.0',
    main: `<Border Margin="26" CornerRadius="30" BorderBrush="${FG}" BorderThickness="10" Opacity="0.22" />` +
      `<Path Data="M0,-26 L20,0 L0,26 L-20,0 Z" Fill="${FG}" Opacity="0.3" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="86,86,0,0" />` +
      `<Path Data="M0,-26 L20,0 L0,26 L-20,0 Z" Fill="${FG}" Opacity="0.3" HorizontalAlignment="Right" VerticalAlignment="Bottom" Margin="0,0,86,86" />` + mark(300),
    thumb: `<Border Margin="8" CornerRadius="12" BorderBrush="${FG}" BorderThickness="4" Opacity="0.22" />` + mark(64),
  },
  tatterspire: {
    rm: 10, rt: 6, dur: '1.1',
    main: `<Canvas Width="1600" Height="900" Opacity="0.34"><Path Stroke="${FG}" StrokeThickness="9" StrokeDashArray="0.1 3.2" StrokeDashCap="Round" StrokeStartLineCap="Round" StrokeEndLineCap="Round" Data="M330,690 C520,560 560,420 760,430 C960,440 1020,300 1270,210" />` +
      [[330, 690], [760, 430], [1270, 210]].map(([x, y]) => `<Ellipse Canvas.Left="${x - 54}" Canvas.Top="${y - 54}" Width="108" Height="108" Stroke="${FG}" StrokeThickness="9" />`).join('') + '</Canvas>',
    thumb: ell(`Width="46" Height="46" Stroke="${FG}" StrokeThickness="4" Opacity="0.34"`) + ell(`Width="14" Height="14" Fill="${FG}" Opacity="0.34"`),
  },
  brushlight: {
    rm: 14, rt: 8, dur: '1.2',
    main: `<Rectangle Width="1200" Height="46" RadiusX="23" RadiusY="23" Fill="${FG}" Opacity="0.22" RenderTransformOrigin="0.5,0.5" Margin="0,-60,0,0"><Rectangle.RenderTransform><RotateTransform Angle="-9" /></Rectangle.RenderTransform></Rectangle>` +
      `<Rectangle Width="820" Height="22" RadiusX="11" RadiusY="11" Fill="${FG}" Opacity="0.18" RenderTransformOrigin="0.5,0.5" Margin="180,70,0,0"><Rectangle.RenderTransform><RotateTransform Angle="-9" /></Rectangle.RenderTransform></Rectangle>` + mark(220, '0.26'),
    thumb: `<Rectangle Width="150" Height="12" RadiusX="6" RadiusY="6" Fill="${FG}" Opacity="0.28" RenderTransformOrigin="0.5,0.5"><Rectangle.RenderTransform><RotateTransform Angle="-9" /></Rectangle.RenderTransform></Rectangle>`,
  },
  joyride: {
    rm: 0, rt: 0, dur: '0.9', fill: true,
    // One stage, no panel splits: the three fading bars (the collage's caption strip) are the whole motif.
    main: `<StackPanel Orientation="Horizontal" HorizontalAlignment="Left" VerticalAlignment="Bottom" Margin="56,0,0,56">` +
      rect(`Width="110" Height="16" Fill="${FG}" Opacity="0.55"`) + rect(`Width="110" Height="16" Fill="${FG}" Opacity="0.38" Margin="8,0,0,0"`) + rect(`Width="110" Height="16" Fill="${FG}" Opacity="0.22" Margin="8,0,0,0"`) + '</StackPanel>',
    thumb: rect(`Height="5" Width="60" VerticalAlignment="Bottom" Margin="0,0,0,18" Fill="${FG}" Opacity="0.5"`),
  },
  allegory: {
    rm: 4, rt: 3, dur: '1.2',
    main: ell(`Width="440" Height="440" Stroke="${FG}" StrokeThickness="5" Opacity="0.3"`) + ell(`Width="340" Height="340" Stroke="${FG}" StrokeThickness="3" StrokeDashArray="3 5" Opacity="0.3"`) +
      `<Rectangle Width="3" Height="640" Fill="${FG}" Opacity="0.2" RenderTransformOrigin="0.5,0.5"><Rectangle.RenderTransform><RotateTransform Angle="38" /></Rectangle.RenderTransform></Rectangle>` + mark(150),
    thumb: ell(`Width="76" Height="76" Stroke="${FG}" StrokeThickness="3" Opacity="0.3"`) + ell(`Width="8" Height="8" Fill="${FG}" Opacity="0.34"`),
  },
  checkpost: {
    rm: 2, rt: 1, dur: '1.0',
    main: [['M0,70 L0,0 L70,0', 'Left', 'Top', '44,44,0,0'], ['M0,0 L70,0 L70,70', 'Right', 'Top', '0,44,44,0'], ['M0,0 L0,70 L70,70', 'Left', 'Bottom', '44,0,0,44'], ['M0,70 L70,70 L70,0', 'Right', 'Bottom', '0,0,44,44']]
      .map(([d, h, v, m]) => `<Path Data="${d}" Stroke="${FG}" StrokeThickness="10" HorizontalAlignment="${h}" VerticalAlignment="${v}" Margin="${m}" Opacity="0.34" />`).join('') +
      `<StackPanel Orientation="Horizontal" HorizontalAlignment="Center" VerticalAlignment="Center">` + rect(`Width="36" Height="36" Fill="${FG}" Opacity="0.4"`) + rect(`Width="36" Height="36" Fill="${FG}" Opacity="0.28" Margin="22,0,0,0"`) + rect(`Width="36" Height="36" Fill="${FG}" Opacity="0.16" Margin="22,0,0,0"`) + '</StackPanel>',
    thumb: `<Path Data="M0,16 L0,0 L16,0" Stroke="${FG}" StrokeThickness="3" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="12,12,0,0" Opacity="0.36" />` +
      `<Path Data="M0,16 L16,16 L16,0" Stroke="${FG}" StrokeThickness="3" HorizontalAlignment="Right" VerticalAlignment="Bottom" Margin="0,0,12,12" Opacity="0.36" />`,
  },
  baylight: {
    rm: 60, rt: 30, dur: '1.4',
    main: `<Border CornerRadius="60" BorderBrush="${FG}" BorderThickness="3" Opacity="0.28" />` +
      `<Border CornerRadius="60" Opacity="0.5"><Border.Background><LinearGradientBrush StartPoint="0,0" EndPoint="0,1"><GradientStop Color="#26FFFFFF" Offset="0" /><GradientStop Color="#00FFFFFF" Offset="0.45" /></LinearGradientBrush></Border.Background></Border>` + mark(240, '0.26'),
    thumb: `<Border CornerRadius="30" BorderBrush="${FG}" BorderThickness="2" Opacity="0.28" />` +
      `<Border CornerRadius="30" Opacity="0.5"><Border.Background><LinearGradientBrush StartPoint="0,0" EndPoint="0,1"><GradientStop Color="#26FFFFFF" Offset="0" /><GradientStop Color="#00FFFFFF" Offset="0.45" /></LinearGradientBrush></Border.Background></Border>`,
  },
  trinary: {
    // Dark console: a 0.2 tile reads as black on the page, so the base is lifted (0.34). One centred selection ring, nothing near an edge
    // (the thumbnail tiles are close to square, so anything off-centre is cropped by UniformToFill).
    rm: 4, rt: 3, dur: '1.0', fill: true, base: '0.34',
    main: ell(`Width="300" Height="150" Stroke="${FG}" StrokeThickness="8" Opacity="0.5"`) + ell(`Width="20" Height="20" Fill="${FG}" Opacity="0.5"`),
    thumb: ell(`Width="34" Height="34" Fill="${FG}" Opacity="0.4"`),
  },
  // Reverie: a small atom (three tilted orbits) for the stage, one orbit and a dot for the thumbnails.
  reverie: {
    rm: 24, rt: 12, dur: '1.2',
    main: [0, 60, 120].map((a) => `<Ellipse Width="460" Height="170" Stroke="${FG}" StrokeThickness="5" Opacity="0.3" RenderTransformOrigin="0.5,0.5"><Ellipse.RenderTransform><RotateTransform Angle="${a}" /></Ellipse.RenderTransform></Ellipse>`).join('') +
      ell(`Width="44" Height="44" Fill="${FG}" Opacity="0.34"`),
    thumb: `<Ellipse Width="120" Height="44" Stroke="${FG}" StrokeThickness="3" Opacity="0.3" RenderTransformOrigin="0.5,0.5"><Ellipse.RenderTransform><RotateTransform Angle="-25" /></Ellipse.RenderTransform></Ellipse>` + ell(`Width="12" Height="12" Fill="${FG}" Opacity="0.36"`),
  },
};
}

// Skin dicts with and without the theme's BrandMarkTemplate (a theme that does not define it must not reference it).
const ownSkins = (withMark) => {
  const s = makeSkins('{DynamicResource TextBrush}', undefined, withMark);
  s.wildhand = { ...s.wildhand, still: true };
  return s;
};
const SKINS_MARK = ownSkins(true);
const SKINS_PLAIN = ownSkins(false);
const markCache = new Map();
/** True when a xaml file under the theme's src folder defines BrandMarkTemplate. */
export function themeHasMark(srcDir) {
  if (!srcDir) return true;
  if (markCache.has(srcDir)) return markCache.get(srcDir);
  const scan = (d) => readdirSync(d).some((n) => {
    const p = join(d, n);
    return statSync(p).isDirectory() ? scan(p) : p.endsWith('.xaml') && readFileSync(p, 'utf8').includes('x:Key="BrandMarkTemplate"');
  });
  const has = scan(srcDir);
  markCache.set(srcDir, has);
  return has;
}

const STAGE_HEIGHT = "{Binding ActualWidth, RelativeSource={RelativeSource AncestorType=StackPanel}, Converter={StaticResource MathConverter}, ConverterParameter='(x * 9 / 16 > 480) ? 599 : (x * 9 / 16 + 119)'}";

/** Index just past the </Border> that closes the <Border> opening at `start`. */
function borderEnd(xaml, start) {
  const re = /<Border(?=[\s>/])(?:[^>"]|"[^"]*")*?(\/?)>|<\/Border>/gs;
  re.lastIndex = start;
  let depth = 0;
  for (let m = re.exec(xaml); m; m = re.exec(xaml)) {
    if (m[0].startsWith('</')) depth -= 1;
    else if (m[1] !== '/') depth += 1;
    if (depth === 0) return m.index + m[0].length;
  }
  return -1;
}

const attrOf = (tag, name) => new RegExp(`(?<![A-Za-z.])${name}="([^"]*)"`).exec(tag)?.[1];

/** Skin dict for a theme: its own entry here, else the shared motif family assigned in steam-skeleton-skin.mjs. */
export function skinFor(themeKey, withMark = true, fg = '{DynamicResource TextBrush}') {
  const key = String(themeKey || '').toLowerCase();
  const own = (withMark ? SKINS_MARK : SKINS_PLAIN)[key];
  if (own) return own;
  const family = MOTIF_OF[key];
  if (!family) return null;
  const skin = motifs(withMark, fg)[family];
  // Rimewash is pale on pale: the 0.2 tile measured 25 levels against the page (the others 37-47), so lift it to match.
  return key === 'rimewash' ? { ...skin, base: '0.32' } : skin;
}

/**
 * Rebuild the inline Steam loading placeholder (the Border carrying NotifyOnTargetUpdated) with the contract geometry:
 * the Border keeps its own formula Height (599, or 16:9 + 119 when narrow) and zero margin, and holds a hero row (*) of 480 at most,
 * an 8px gap and a thumbnail row fixed at 111, drawn as themed tiles. The theme's own EventTrigger (12s show) is kept as it was.
 * Idempotent: the whole Border is rebuilt from the same inputs every time.
 */
export function applySteamLoaderSkin(xaml, themeKey, skin = skinFor(themeKey)) {
  if (!skin) return xaml;
  const stage = xaml.indexOf('x:Name="SteamScreenshots_SteamScreenshotsViewControl"');
  if (stage < 0) return xaml;
  const after = xaml.indexOf('</ContentControl>', stage);
  const next = /x:Name="\w*MediaPane(?:Trailer|Store|Captures)"/.exec(xaml.slice(after));
  const limit = next ? after + next.index : xaml.length;
  // Attribute values can hold '>' (the MathConverter formula), so a tag is matched with its quoted values intact.
  const tags = /<Border(?=[\s>/])(?:[^>"]|"[^"]*")*>/gs;
  const region = xaml.slice(after, limit);
  let open = null;
  for (let m = tags.exec(region); m && !open; m = tags.exec(region)) if (m[0].includes('NotifyOnTargetUpdated=True')) open = m;
  if (!open) return xaml;
  const start = after + open.index;
  const end = borderEnd(xaml, start);
  if (end < 0 || end > limit) return xaml;
  const tag = open[0];
  // Always the contract formula (599 wide, 16:9 + 119 narrow), never the pane's own ActualHeight: the lint and the height standard both read it.
  const height = attrOf(tag, 'Height') && STAGE_HEIGHT;
  const tagAttr = attrOf(tag, 'Tag');
  if (!height || !tagAttr) return xaml;
  const name = attrOf(tag, 'x:Name');
  const block = xaml.slice(start, end);
  const triggers = /<Border\.Triggers>.*?<\/Border\.Triggers>/s.exec(block)?.[0] ?? '';

  const fit = skin.fill ? 'UniformToFill' : 'Uniform';
  const fg = skin.fg || '{DynamicResource TextBrush}';
  const scale = (art) => (skin.k ? art.replace(/Opacity="([0-9.]+)"/g, (m, v) => `Opacity="${Math.min(0.8, parseFloat(v) * skin.k).toFixed(2)}"`) : art);
  const tile = (attr, radius, w, h, art0, noBase) => `<Grid ${attr} ClipToBounds="True">${noBase ? '' : `<Border Background="${fg}" Opacity="${skin.base || '0.2'}" CornerRadius="${radius}" />`}<Viewbox Stretch="${fit}"><Grid Width="${w}" Height="${h}">${scale(art0)}</Grid></Viewbox></Grid>`;
  const cols = [0, 1, 2, 3, 4].map((i) => '<ColumnDefinition Width="*" />' + (i < 4 ? '<ColumnDefinition Width="8" />' : '')).join('');
  const thumbs = [0, 2, 4, 6, 8].map((c) => tile(`Grid.Row="2" Grid.Column="${c}"`, skin.rt, 307, 173, skin.thumb, skin.thumbNoBase)).join('');
  const main = tile('Grid.Row="0" Grid.ColumnSpan="9"', skin.rm, 1600, 900, skin.main, skin.noBase);
  const pulseOpen = skin.still ? '<Grid VerticalAlignment="Stretch" HorizontalAlignment="Stretch">' : `<Grid VerticalAlignment="Stretch" HorizontalAlignment="Stretch"><Grid.Style><Style TargetType="Grid"><Style.Triggers><Trigger Property="IsVisible" Value="True"><Trigger.EnterActions><BeginStoryboard x:Name="SteamLoaderPulse"><Storyboard RepeatBehavior="Forever" AutoReverse="True"><DoubleAnimation Storyboard.TargetProperty="Opacity" From="1" To="0.5" Duration="0:0:${skin.dur}"><DoubleAnimation.EasingFunction><SineEase EasingMode="EaseInOut" /></DoubleAnimation.EasingFunction></DoubleAnimation></Storyboard></BeginStoryboard></Trigger.EnterActions><Trigger.ExitActions><RemoveStoryboard BeginStoryboardName="SteamLoaderPulse" /></Trigger.ExitActions></Trigger></Style.Triggers></Style></Grid.Style>`;
  const body = `${pulseOpen}<Grid.RowDefinitions><RowDefinition Height="*" /><RowDefinition Height="8" /><RowDefinition Height="111" /></Grid.RowDefinitions><Grid.ColumnDefinitions>${cols}</Grid.ColumnDefinitions>${main}${thumbs}</Grid>`;
  const fresh = `<Border${name ? ` x:Name="${name}"` : ''} Tag="${tagAttr}" Visibility="Collapsed" Height="${height}" Margin="0" Background="Transparent">${MARKER}${triggers}${body}</Border>`;
  return xaml.slice(0, start) + fresh + xaml.slice(end);
}

/**
 * The loading placeholder must be exactly as tall as the loaded media (599, or 16:9 + 119), so it carries no outer margin:
 * the plugin control it shares a cell with has none, and any extra pixels make the page jump when the placeholder hides.
 */
export function zeroSteamLoaderMargin(xaml) {
  const stage = xaml.indexOf('x:Name="SteamScreenshots_SteamScreenshotsViewControl"');
  if (stage < 0) return xaml;
  const after = xaml.indexOf('</ContentControl>', stage);
  const next = /x:Name="\w*MediaPane(?:Trailer|Store|Captures)"/.exec(xaml.slice(after));
  const limit = next ? after + next.index : xaml.length;
  const seg = xaml.slice(after, limit).replace(/<(?:Control|Border)\b(?:[^>"]|"[^"]*")*>/gs,
    (tag) => (/SteamScreenshotsSkeletonTemplate|NotifyOnTargetUpdated=True/.test(tag) ? tag.replace(/(\s)Margin="[^"]*"/, '$1Margin="0"') : tag));
  return xaml.slice(0, after) + seg + xaml.slice(limit);
}

/** Margin first, then the themed inline rebuild (a no-op for template-mode themes). */
export function applySteamLoaderGeometry(xaml, themeKey, themeSrcDir) {
  return applySteamLoaderSkin(zeroSteamLoaderMargin(xaml), themeKey, skinFor(themeKey, themeHasMark(themeSrcDir)));
}

export function applySteamLoaderSkinToFile(path, themeKey, themeSrcDir) {
  const before = readFileSync(path, 'utf8');
  const after = applySteamLoaderGeometry(before, themeKey, themeSrcDir);
  if (after !== before) writeFileSync(path, after, 'utf8');
  return after !== before;
}
