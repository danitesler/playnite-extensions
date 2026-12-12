// Game cover on the game page (both overviews, every theme), placed by ThemeModifier's GameCoverPosition.
//
//   Right: on the right edge. With the action buttons on the right
//         (GameActionButtonsPosition 2) the cover stands on top of them; with the buttons elsewhere it sits beside
//         the title, its foot on the header's foot, right above the metadata pane or description.
//   Left (default): above the game title (above the buttons too when they sit on top of the title, mode 3).
//   Center / Stretch: like Left, but horizontally centered in the header.
//
// Playnite binds PART_ImageCover's Source and Visibility itself (Settings > Appearance > Details view > Cover image),
// so the slot collapses when the game has no cover or that setting is off.
//
// The slot is a zero-height Canvas in {prefix}HeroHeaderLayout: the cover rises from its anchor over the banner and
// never moves the title. The banner spacer's MinHeight grows to the cover's height while it shows, so the cover
// always has room above the header, and a right-side cover reserves its width beside the title.
//
// A theme that already had a cover keeps its own frame (the largest ancestor of PART_ImageCover that holds nothing
// but the cover and its decoration), moved into the slot; a theme without one gets a plain framed cover.
import { parseXamlTree } from './theme-plugins.mjs';
import { findNamed } from './xaml-elements.mjs';

export const coverPositionKey = 'GameCoverPosition';

const nameOf = n => n?.attrs?.['x:Name'] || n?.attrs?.Name || '';
const isPropertyElement = n => n.tag.includes('.');

const FOREIGN_NAME = /^PART_(?!ImageCover$)|Hero|Title|Header|Action|Players|Steam|Media|Metadata|Tab|Body|Banner|Spacer|Play|Button|Icon|Overflow|Description|Scroll|PageRoot|Content$/;
const FOREIGN_TAG = new Set(['Button', 'ContentControl', 'HtmlTextView', 'ItemsControl', 'ListBox', 'ScrollViewer', 'TabControl', 'FadeImage', 'ControlTemplate', 'ToggleButton', 'CheckBox', 'ComboBox']);

function foreign(node) {
  if (nameOf(node) === 'PART_ImageCover') return false;
  if (FOREIGN_TAG.has(node.tag) || FOREIGN_NAME.test(nameOf(node))) return true;
  return node.tag === 'TextBlock' && /\{Binding|\{Settings/.test(node.attrs.Text || '');
}

function containsForeign(node) {
  // Property elements (Grid.Style, Border.OpacityMask...) are the element's own look, not foreign content.
  if (isPropertyElement(node)) return false;
  return foreign(node) || node.children.some(containsForeign);
}

/** The largest ancestor of PART_ImageCover that holds nothing but the cover and its decoration (frame, mask, shade). */
export function findCoverUnit(nodes) {
  const img = nodes.find(n => nameOf(n) === 'PART_ImageCover');
  if (!img) return null;
  let unit = img;
  for (let p = unit.parent; p && p.tag && !isPropertyElement(p); p = p.parent) {
    if (foreign(p) || /ScrollViewer|ControlTemplate/.test(p.tag)) break;
    if (p.children.some(c => c !== unit && containsForeign(c))) break;
    unit = p;
  }
  return unit;
}

const LAYOUT_ATTRS = ['DockPanel.Dock', 'Grid.Row', 'Grid.Column', 'Grid.RowSpan', 'Grid.ColumnSpan', 'Panel.ZIndex',
  'Canvas.Left', 'Canvas.Top', 'Canvas.Right', 'Canvas.Bottom', 'Margin', 'HorizontalAlignment', 'VerticalAlignment'];

function removeAttr(tag, key) {
  return tag.replace(new RegExp(`\\s+${key.replace(/\./g, '\\.')}\\s*=\\s*("[^"]*"|'[^']*')`), '');
}

function getAttr(tag, key) {
  const m = new RegExp(`\\s${key.replace(/\./g, '\\.')}\\s*=\\s*"([^"]*)"`).exec(tag);
  return m ? m[1] : null;
}

function addAttrs(tag, attrs) {
  const extra = attrs.map(([k, v]) => ` ${k}="${v}"`).join('');
  return tag.endsWith('/>') ? tag.slice(0, -2).replace(/\s*$/, '') + extra + ' />' : tag.slice(0, -1).replace(/\s*$/, '') + extra + '>';
}

/** A literal Collapsed/Hidden only ever hid the cover (Fernscroll shipped a collapsed dummy); bindings stay. */
function dropLiteralHide(tag) {
  return tag.replace(/\s+Visibility\s*=\s*"(?:Collapsed|Hidden)"/, '');
}

function openTagAt(xml, index) {
  const m = /<[A-Za-z][\w.:]*(?:"[^"]*"|'[^']*'|[^"'<>])*>/y;
  m.lastIndex = index;
  return m.exec(xml)[0];
}

function dedent(text) {
  const lines = text.split('\n');
  const rest = lines.slice(1).filter(l => l.trim());
  const min = rest.length ? Math.min(...rest.map(l => /^ */.exec(l)[0].length)) : 0;
  return [lines[0], ...lines.slice(1).map(l => l.slice(Math.min(min, /^ */.exec(l)[0].length)))].join('\n');
}

/** Normalise the PART_ImageCover tag inside `xml`: visible, a height when it has none, a grid-panel cap. */
function normaliseImage(xml, prefix) {
  const at = xml.search(/<Image\b[^>]*\s(?:x:)?Name="PART_ImageCover"/);
  if (at < 0) return xml;
  const open = openTagAt(xml, at);
  let tag = dropLiteralHide(open);
  const add = [];
  if (getAttr(tag, 'Height') === null && getAttr(tag, 'MaxHeight') === null) add.push(['Height', '{Settings GameDetailsCoverHeight}']);
  if (prefix === 'Grid' && getAttr(tag, 'MaxHeight') === null) add.push(['MaxHeight', '260']);
  if (getAttr(tag, 'Stretch') === null) add.push(['Stretch', 'Uniform']);
  if (getAttr(tag, 'RenderOptions.BitmapScalingMode') === null) add.push(['RenderOptions.BitmapScalingMode', 'Fant']);
  if (add.length) tag = addAttrs(tag, add);
  return xml.slice(0, at) + tag + xml.slice(at + open.length);
}

/** Plain frame for themes without a cover of their own (or a bare Image): rounded mask and a hairline edge. */
function defaultFrame(prefix, imageXml) {
  return `<Grid x:Name="${prefix}CoverFrame">
    <Grid>
        <Grid.OpacityMask>
            <VisualBrush Visual="{Binding ElementName=${prefix}CoverMask}" />
        </Grid.OpacityMask>
        <Border x:Name="${prefix}CoverMask" CornerRadius="{DynamicResource ControlCornerRadius}" Background="Black" />
${imageXml.split('\n').map(l => '        ' + l).join('\n')}
    </Grid>
    <Border CornerRadius="{DynamicResource ControlCornerRadius}" BorderThickness="1" BorderBrush="{DynamicResource NormalBorderBrush}" IsHitTestVisible="False" />
</Grid>`;
}

const DEFAULT_IMAGE = '<Image x:Name="PART_ImageCover" Height="{Settings GameDetailsCoverHeight}" Stretch="Uniform" StretchDirection="Both" RenderOptions.BitmapScalingMode="Fant" />';

const GAP = 14;

function rightBeside(layout, v) {
  return `<MultiDataTrigger>
    <MultiDataTrigger.Conditions>
        <Condition Binding="{Binding Tag, ElementName=${layout}}" Value="${v}" />
    </MultiDataTrigger.Conditions>
    @@SETTERS@@
</MultiDataTrigger>`;
}

function leftMode(layout, v) {
  return `<MultiDataTrigger>
    <MultiDataTrigger.Conditions>
        <Condition Binding="{Binding Tag, RelativeSource={RelativeSource Self}}" Value="Left" />
        <Condition Binding="{Binding Tag, ElementName=${layout}}" Value="${v}" />
    </MultiDataTrigger.Conditions>
    @@SETTERS@@
</MultiDataTrigger>`;
}

const setters = (o) => Object.entries(o).map(([k, v]) => `<Setter Property="${k}" Value="${v}" />`).join('\n    ');

function buildSlot(prefix, unitXml) {
  const layout = `${prefix}HeroHeaderLayout`;
  const slot = `${prefix}CoverSlot`;
  const beside = { 'Grid.Row': 0, 'Grid.RowSpan': 3, 'Grid.Column': 0, 'Grid.ColumnSpan': 3, VerticalAlignment: 'Bottom' };
  const over = (row, col, span) => ({ 'Grid.Row': row, 'Grid.RowSpan': 1, 'Grid.Column': col, 'Grid.ColumnSpan': span, VerticalAlignment: 'Top' });
  const triggers = [
    // Right, buttons not on the right: beside the title, foot on the header's foot.
    ...['0', '1', '3'].map(v => rightBeside(layout, v).replace('@@SETTERS@@', setters(beside))),
    // Left: above the title (above the buttons when they sit on top of it).
    leftMode(layout, '0').replace('@@SETTERS@@', setters(over(1, 0, 3))),
    leftMode(layout, '1').replace('@@SETTERS@@', setters(over(1, 1, 2))),
    leftMode(layout, '2').replace('@@SETTERS@@', setters(over(1, 0, 3))),
    leftMode(layout, '3').replace('@@SETTERS@@', setters(over(0, 0, 3))),
    `<DataTrigger Binding="{Binding Source, ElementName=PART_ImageCover}" Value="{x:Null}"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>`,
    `<DataTrigger Binding="{Binding Visibility, ElementName=PART_ImageCover}" Value="Collapsed"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>`,
    `<DataTrigger Binding="{Binding Game, FallbackValue={x:Null}}" Value="{x:Null}"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>`,
  ];
  // Right is the fallback for every value but Left (Center and Stretch included), so Left comes last and wins.
  const hostTriggers = [
    ...['0', '1', '3'].map(v => `<DataTrigger Binding="{Binding Tag, ElementName=${layout}}" Value="${v}"><Setter Property="Margin" Value="0" /></DataTrigger>`),
    `<DataTrigger Binding="{Binding Tag, ElementName=${slot}}" Value="Left"><Setter Property="Canvas.Left" Value="0" /><Setter Property="Margin" Value="0,0,0,${GAP}" /></DataTrigger>`,
  ];
  const ind = (s, n) => s.split('\n').map(l => (l ? ' '.repeat(n) + l : l)).join('\n');
  return `<!-- Game cover (GameCoverPosition; scripts/lib/theme-cover.mjs): a zero-height slot, the cover rises from it. -->
<Canvas x:Name="${slot}" Tag="{DynamicResource ${coverPositionKey}}" Height="0" Panel.ZIndex="3" ClipToBounds="False">
    <Canvas.Style>
        <Style TargetType="Canvas">
            ${setters({ 'Grid.Row': 1, 'Grid.RowSpan': 1, 'Grid.Column': 2, 'Grid.ColumnSpan': 1, VerticalAlignment: 'Top' }).replace(/\n    /g, '\n            ')}
            <Style.Triggers>
${ind(triggers.join('\n'), 16)}
            </Style.Triggers>
        </Style>
    </Canvas.Style>
    <Border x:Name="${prefix}CoverHost" Canvas.Bottom="0">
        <Border.Style>
            <Style TargetType="Border">
                <Setter Property="Canvas.Right" Value="0" />
                <Setter Property="Margin" Value="0,0,0,${GAP}" />
                <Style.Triggers>
${ind(hostTriggers.join('\n'), 20)}
                </Style.Triggers>
            </Style>
        </Border.Style>
${ind(unitXml, 8)}
    </Border>
</Canvas>`;
}

/** Insert `xml` (one or more lines) right before the closing tag of `node`, indented one level deeper. */
function insertBeforeClose(source, node, xml) {
  const eol = source.includes('\r\n') ? '\r\n' : '\n';
  const lineStart = source.lastIndexOf('\n', node.closeStart) + 1;
  const onOwnLine = /^[ \t]*$/.test(source.slice(lineStart, node.closeStart));
  const closeLead = onOwnLine ? /^[ \t]*/.exec(source.slice(lineStart, node.closeStart))[0] : '';
  const lead = closeLead + '    ';
  const body = xml.split('\n').map(l => (l ? lead + l : l)).join(eol) + eol;
  const at = onOwnLine ? lineStart : node.closeStart;
  return source.slice(0, at) + (onOwnLine ? '' : eol) + body + source.slice(at);
}

/** Add triggers (and optional default setters) to the Style held by node's <X.Style> property element. */
function extendStyle(source, node, { defaults = '', triggers = '' }) {
  const styleProp = node.children.find(c => c.tag.endsWith('.Style'));
  const style = styleProp?.children.find(c => c.tag === 'Style');
  if (!style) throw new Error(`${nameOf(node)}: no inline Style to extend`);
  const eol = source.includes('\r\n') ? '\r\n' : '\n';
  const lineLead = i => /^[ \t]*/.exec(source.slice(source.lastIndexOf('\n', i) + 1))[0];
  const styleLead = lineLead(style.start);
  const inner = styleLead + '    ';
  const fmt = (s, lead) => s.split('\n').map(l => (l ? lead + l : l)).join(eol) + eol;
  const trig = style.children.find(c => c.tag === 'Style.Triggers');
  let out = source;
  if (triggers) {
    if (trig) {
      const ls = out.lastIndexOf('\n', trig.closeStart) + 1;
      const at = /^[ \t]*$/.test(out.slice(ls, trig.closeStart)) ? ls : trig.closeStart;
      out = out.slice(0, at) + fmt(triggers, inner + '    ') + out.slice(at);
    } else {
      const ls = out.lastIndexOf('\n', style.closeStart) + 1;
      const at = /^[ \t]*$/.test(out.slice(ls, style.closeStart)) ? ls : style.closeStart;
      out = out.slice(0, at) + fmt(`<Style.Triggers>\n${triggers.split('\n').map(l => '    ' + l).join('\n')}\n</Style.Triggers>`, inner) + out.slice(at);
    }
  }
  if (defaults) {
    // Right after the Style's opening tag (positions before the triggers are unchanged by the edit above).
    const open = openTagAt(out, style.start);
    const at = style.start + open.length;
    out = out.slice(0, at) + eol + fmt(defaults, inner).replace(new RegExp(`${eol}$`), '') + out.slice(at);
  }
  return out;
}

/**
 * Idempotently give an overview the standard cover slot. Returns the source unchanged when the slot exists.
 */
export function applyGameCover(source, prefix) {
  if (source.includes(`x:Name="${prefix}CoverSlot"`)) return upgradeCoverSlot(source, prefix);
  let out = source;
  let { nodes } = parseXamlTree(out);
  const layoutName = `${prefix}HeroHeaderLayout`;
  if (!nodes.some(n => nameOf(n) === layoutName)) throw new Error(`${prefix}: no ${layoutName}`);

  // 1. Take the theme's own cover unit out of wherever it was.
  let unitXml;
  const unit = findCoverUnit(nodes);
  if (unit) {
    const ls = out.lastIndexOf('\n', unit.start) + 1;
    const ownLine = /^[ \t]*$/.test(out.slice(ls, unit.start));
    let text = (ownLine ? out.slice(ls, unit.start) : '') + out.slice(unit.start, unit.end);
    text = dedent(text.replace(/\r\n/g, '\n').replace(/^[ \t]+/, ''));
    let to = unit.end;
    if (out.startsWith('\r\n', to)) to += 2; else if (out[to] === '\n') to += 1;
    out = out.slice(0, ownLine ? ls : unit.start) + out.slice(ownLine ? to : unit.end);
    // Strip where the old layout put it; the slot decides now.
    let root = openTagAt(text, 0);
    let cleaned = root;
    for (const k of LAYOUT_ATTRS) cleaned = removeAttr(cleaned, k);
    cleaned = dropLiteralHide(cleaned);
    text = cleaned + text.slice(root.length);
    if (unit.tag === 'Image') unitXml = defaultFrame(prefix, normaliseImage(text, prefix));
    else unitXml = normaliseImage(text, prefix);
  } else {
    unitXml = defaultFrame(prefix, normaliseImage(DEFAULT_IMAGE, prefix));
  }

  // 2. The slot, last child of the header layout (drawn above the title and buttons).
  ({ nodes } = parseXamlTree(out));
  const layout = nodes.find(n => nameOf(n) === layoutName);
  out = insertBeforeClose(out, layout, buildSlot(prefix, unitXml));

  // 3. A right-side cover beside the title (buttons not on the right) reserves its width from the title.
  ({ nodes } = parseXamlTree(out));
  const titleHost = nodes.find(n => nameOf(n) === `${prefix}HeroTitleHost`);
  if (titleHost) {
    const reserve = ['0', '1', '3'].map(v => `<MultiDataTrigger>
    <MultiDataTrigger.Conditions>
        <Condition Binding="{Binding Tag, ElementName=${layoutName}}" Value="${v}" />
        <Condition Binding="{Binding Visibility, ElementName=${prefix}CoverSlot}" Value="Visible" />
    </MultiDataTrigger.Conditions>
    <Setter Property="Margin" Value="{Binding ActualWidth, ElementName=${prefix}CoverHost, Converter={StaticResource MathConverter}, ConverterParameter='0,0,x+24,0'}" />
</MultiDataTrigger>`).join('\n') + `\n<DataTrigger Binding="{Binding Tag, ElementName=${prefix}CoverSlot}" Value="Left"><Setter Property="Margin" Value="0" /></DataTrigger>`;
    out = extendStyle(out, titleHost, { triggers: reserve });
  }

  // 4. Room above the header: the banner spacer is at least as tall as the cover needs while it shows.
  ({ nodes } = parseXamlTree(out));
  const spacer = nodes.find(n => /BannerSpacer$/.test(nameOf(n)));
  if (spacer) {
    const floor = spacer.attrs.MinHeight ?? '0';
    let open = openTagAt(out, spacer.start);
    const stripped = removeAttr(open, 'MinHeight');
    out = out.slice(0, spacer.start) + stripped + out.slice(spacer.start + open.length);
    ({ nodes } = parseXamlTree(out));
    const sp = nodes.find(n => nameOf(n) === nameOf(spacer));
    // Clear the CheckLocalizations flags plate in the page's top-right corner (14px inset, about 30px tall).
    const above = GAP + 44;
    const room = `<DataTrigger Binding="{Binding Visibility, ElementName=${prefix}CoverSlot}" Value="Visible">
    <Setter Property="MinHeight" Value="{Binding ActualHeight, ElementName=${prefix}CoverHost, Converter={StaticResource MathConverter}, ConverterParameter='Max(${floor}, x + ${above})'}" />
</DataTrigger>
${['0', '1', '3'].map(v => `<MultiDataTrigger>
    <MultiDataTrigger.Conditions>
        <Condition Binding="{Binding Visibility, ElementName=${prefix}CoverSlot}" Value="Visible" />
        <Condition Binding="{Binding Tag, ElementName=${layoutName}}" Value="${v}" />
    </MultiDataTrigger.Conditions>
    <Setter Property="MinHeight">
        <Setter.Value>
            <MultiBinding Converter="{StaticResource MathConverter}" ConverterParameter="Max(${floor}, x + 44 - y)">
                <Binding Path="ActualHeight" ElementName="${prefix}CoverHost" />
                <Binding Path="ActualHeight" ElementName="${layoutName}" />
            </MultiBinding>
        </Setter.Value>
    </Setter>
</MultiDataTrigger>`).join('\n')}
<MultiDataTrigger>
    <MultiDataTrigger.Conditions>
        <Condition Binding="{Binding Visibility, ElementName=${prefix}CoverSlot}" Value="Visible" />
        <Condition Binding="{Binding Tag, ElementName=${prefix}CoverSlot}" Value="Left" />
    </MultiDataTrigger.Conditions>
    <Setter Property="MinHeight" Value="{Binding ActualHeight, ElementName=${prefix}CoverHost, Converter={StaticResource MathConverter}, ConverterParameter='Max(${floor}, x + ${above})'}" />
</MultiDataTrigger>`;
    out = extendStyle(out, sp, { defaults: `<Setter Property="MinHeight" Value="${floor}" />`, triggers: room });
  }
  return upgradeCoverSlot(out, prefix);
}

const CENTER_VALUES = ['Center', 'Stretch'];

/**
 * Idempotently teach a cover slot about Center and Stretch: every trigger keyed on Left (slot position, title margin,
 * banner spacer room) gets Center and Stretch copies, and the cover host centers itself in the slot canvas.
 */
export function upgradeCoverSlot(source, prefix) {
  const slot = `${prefix}CoverSlot`;
  const canvas = findNamed(source, slot);
  if (!canvas || /RelativeSource Self\}\}" Value="Center"/.test(canvas.text)) return source;
  const eol = source.includes('\r\n') ? '\r\n' : '\n';
  const dup = (m, swap) => [m, ...CENTER_VALUES.map(v => swap(m, v))].join(eol);
  const simple = (m, v) => m.replace('Value="Left"', `Value="${v}"`);
  const centered = (m, v) => simple(m, v).replace('<Setter Property="Canvas.Left" Value="0" />',
    `<Setter Property="Canvas.Left"><Setter.Value><MultiBinding Converter="{StaticResource MathConverter}" ConverterParameter="Max(0, (x - y) / 2)"><Binding Path="ActualWidth" ElementName="${slot}" /><Binding Path="ActualWidth" RelativeSource="{RelativeSource Self}" /></MultiBinding></Setter.Value></Setter>`);
  const slotTag = `\\{Binding Tag, ElementName=${slot}\\}`;
  const dataTrigger = new RegExp(`[ \\t]*<DataTrigger Binding="${slotTag}" Value="Left">[\\s\\S]*?</DataTrigger>`, 'g');
  const spacerTrigger = new RegExp(`[ \\t]*<MultiDataTrigger>(?:(?!</MultiDataTrigger>)[\\s\\S])*?<Condition Binding="${slotTag}" Value="Left" />[\\s\\S]*?</MultiDataTrigger>`, 'g');
  const selfTrigger = /[ \t]*<MultiDataTrigger>(?:(?!<\/MultiDataTrigger>)[\s\S])*?<Condition Binding="\{Binding Tag, RelativeSource=\{RelativeSource Self\}\}" Value="Left" \/>[\s\S]*?<\/MultiDataTrigger>/g;
  const outside = s => s.replace(dataTrigger, m => dup(m, simple)).replace(spacerTrigger, m => dup(m, simple));
  const inside = canvas.text
    .replace(selfTrigger, m => dup(m, simple))
    .replace(dataTrigger, m => dup(m, m.includes('Canvas.Left') ? centered : simple));
  return outside(source.slice(0, canvas.start)) + inside + outside(source.slice(canvas.end));
}
