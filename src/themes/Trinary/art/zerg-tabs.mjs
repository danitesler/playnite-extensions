// Dresses the game page tabs and the Achievements / News / DLC / Notes / Related pages as Zerg screens, like the metadata pane.
// The shared plugin generator writes them in the theme's neutral plugin styles; run this after anything regenerates the overviews.
// Usage: node src/themes/Trinary/art/zerg-tabs.mjs   (safe to run twice)
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const views = fileURLToPath(new URL('../src/Views/', import.meta.url));
const MARK = '<!-- ZERG-PAGE -->';

const resources = `<StackPanel.Resources>
    <Style TargetType="Separator">
        <Setter Property="Template" Value="{DynamicResource LocalZergBreakTemplate}" />
        <Setter Property="Margin" Value="0,10" />
    </Style>
    <Style TargetType="Button">
        <Setter Property="Cursor" Value="Hand" />
        <Setter Property="Template" Value="{DynamicResource LocalZergButtonTemplate}" />
        <Setter Property="Foreground" Value="{DynamicResource LocalFleshPaleBrush}" />
        <Setter Property="Background" Value="{DynamicResource LocalScreenBrush}" />
        <Setter Property="BorderBrush" Value="{DynamicResource LocalFleshBrush}" />
        <Setter Property="Padding" Value="12,4" />
    </Style>
    <ControlTemplate x:Key="LocalTrinaryFieldTemplate" TargetType="Control">
        <Border IsHitTestVisible="False" BorderBrush="{DynamicResource LocalFleshBrush}" BorderThickness="2" CornerRadius="8" />
    </ControlTemplate>
</StackPanel.Resources>`;

// Same inset as the Info page (content StackPanel Margin 20,18,20,16); 4px more on top because the Info page opens on the
// media switch, which sits centred in its 42px header.
const open = `${MARK}
<Grid>
    <Border Padding="20,22,20,16">
        <StackPanel>`;

// The Related shelf also follows the Info page, inside the same screen: there a tendril parts it from the description.
const relatedHead = (p) => `<Control Focusable="False" IsTabStop="False" IsHitTestVisible="False">
    <Control.Style>
        <Style TargetType="Control">
            <Setter Property="Template" Value="{DynamicResource LocalZergBreakTemplate}" />
            <Setter Property="Height" Value="8" />
            <Setter Property="Margin" Value="-15,0,-15,16" />
            <Style.Triggers>
                <DataTrigger Binding="{Binding Visibility, ElementName=${p}PanelRelatedActive}" Value="Visible">
                    <Setter Property="Template" Value="{x:Null}" />
                    <Setter Property="Margin" Value="0,0,0,14" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Control.Style>
</Control>`;
const close = `        </StackPanel>
    </Border>
</Grid>
${MARK.replace('ZERG-PAGE', '/ZERG-PAGE')}`;

const pad = (text, n) => text.split('\n').map(l => ' '.repeat(n) + l);
const indentOf = (l) => l.length - l.trimStart().length;
// Line of the tag that closes the element opened on line `start` (counts nesting; indentation in the generated XAML is not reliable).
const closerOf = (lines, start, tag) => {
  const token = new RegExp(String.raw`<!--[\s\S]*?-->|<${tag}(?=[\s/>])(?:"[^"]*"|[^">])*?(/?)>|</${tag}>`, 'g');
  const text = lines.slice(start).join('\n');
  let depth = 0;
  for (const m of text.matchAll(token)) {
    if (m[0].startsWith('<!--')) continue;
    if (m[0].startsWith('</')) depth--;
    else if (m[1] !== '/') depth++;
    if (depth === 0) return start + text.slice(0, m.index).split('\n').length - 1;
  }
  throw new Error(`No </${tag}> for line ${start + 1}`);
};

// Wraps everything between the property element (`</X.Style>`) and the closer of the panel in one Zerg screen.
function wrap(lines, start, end) {
  const ind = indentOf(lines[start]) + 4;
  const body = lines.slice(start + 1, end).join('\n')
    .replace(/\{DynamicResource LocalPluginSectionCardStyle\}"( Padding="[^"]*")?/g, '{DynamicResource LocalZergSectionStyle}"')
    .replaceAll('LocalPluginSectionCardStyle', 'LocalZergSectionStyle')
    .replaceAll('LocalMediaSubtabButtonStyle', 'LocalZergSegment')
    .replaceAll('LocalRarityBadgeToggleStyle', 'LocalZergChip')
    .replaceAll('{DynamicResource ExpanderBackgroundBrush}', '{DynamicResource LocalScreenBrush}')
    .replace(/\{DynamicResource (SlotBorderBrush|NormalBorderBrush)\}/g, '{DynamicResource LocalFleshBrush}')
    .replaceAll('{DynamicResource WindowPanelSeparatorBrush}', '{DynamicResource LocalFleshBrush}')
    .replaceAll('{DynamicResource ButtonBackgroundBrush}', '{DynamicResource LocalFleshDeepBrush}')
    .replace('<ComboBox x:Name=', '<ComboBox Background="{DynamicResource LocalScreenBrush}" x:Name=')
    // "Show all" has its own style with visibility triggers: Zerg chip look through setters (a cross-file BasedOn breaks theme load).
    .replace(/(<Style TargetType="ToggleButton") BasedOn="\{StaticResource \{x:Type ToggleButton\}\}">/g,
      '$1><Setter Property="Template" Value="{DynamicResource LocalZergChipTemplate}" /><Setter Property="Foreground" Value="{DynamicResource LocalFleshPaleBrush}" /><Setter Property="Background" Value="{DynamicResource LocalScreenBrush}" /><Setter Property="BorderBrush" Value="{DynamicResource LocalFleshBrush}" /><Setter Property="Padding" Value="12,4" />')
    .split('\n');
  return [lines[start], ...body, ...pad(close, ind), ...lines.slice(end)];
}

for (const [file, p] of [['DetailsViewGameOverview.xaml', 'Details'], ['GridViewGameOverview.xaml', 'Grid']]) {
  const path = views + file;
  const raw = readFileSync(path, 'utf8');
  if (raw.includes(MARK)) { console.log(`${file}: already Zerg`); continue; }
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  let lines = raw.split(/\r?\n/);

  const find = (re, from = 0) => {
    const i = lines.findIndex((l, n) => n >= from && re.test(l));
    if (i < 0) throw new Error(`${file}: missing ${re}`);
    return i;
  };

  // Tab strip: Zerg screen, level with the top of the metadata pane.
  const tabs = find(new RegExp(`<TabControl x:Name="${p}TabControl"`));
  lines[tabs] = lines[tabs].replace('<TabControl ', '<TabControl Style="{DynamicResource LocalZergTabStrip}" ');
  const strip = find(new RegExp(`<Grid x:Name="${p}TabStrip"`));
  lines[strip] = lines[strip].replace(/Margin="[^"]*"/, 'Margin="0"');

  // One screen behind the whole column (tabs and every page): the Info page's own screen moves up to the column.
  const overview = find(new RegExp(`<StackPanel x:Name="${p}PanelOverview"`));
  const screen = find(/<Control Template="\{DynamicResource LocalZergScreenTemplate\}"/, overview);
  lines[screen - 1] = lines[screen - 1].replace('Margin="0,15,0,0"', 'Margin="0"');
  const cut = lines.splice(screen, closerOf(lines, screen, 'Control') - screen + 1);
  const column = find(new RegExp(`<Grid x:Name="${p}MainColumn"`));
  const stack = find(/^\s*<StackPanel>\s*$/, column);
  lines[stack] = lines[stack].replace('<StackPanel>', '<StackPanel Margin="0,15,0,0">');
  lines.splice(stack, 0, cut[0].replace('<Control ', '<Control Margin="0,15,0,0" '), ...cut.slice(1));

  for (const name of ['Achievements', 'NewsReviews', 'DlcSpecs', 'Notes']) {
    const panel = find(new RegExp(`<StackPanel x:Name="${p}Panel${name}"`));
    const styleEnd = find(/<\/StackPanel\.Style>/, panel);
    const end = closerOf(lines, panel, 'StackPanel');
    const ind = indentOf(lines[panel]) + 4;
    const head = lines.slice(0, styleEnd + 1).concat(pad(resources, ind), pad(open, ind));
    const rest = wrap(lines.slice(styleEnd, end + 1), 0, end - styleEnd).slice(1);
    lines = head.concat(rest, lines.slice(end + 1));
  }

  // Related shelf (under Info, and the Related tab): the StackPanel inside the grid that follows the DetailsHasAnyRelated gate.
  const scroll = find(new RegExp(`<ScrollViewer x:Name="${p}RelatedScroll"`));
  let panel = scroll;
  while (panel > 0 && !(indentOf(lines[panel]) < indentOf(lines[scroll]) && /^\s*<StackPanel>\s*$/.test(lines[panel]))) panel--;
  const end = closerOf(lines, panel, 'StackPanel');
  const ind = indentOf(lines[panel]) + 4;
  const rest = wrap(lines.slice(panel, end + 1), 0, end - panel).slice(1);
  lines = lines.slice(0, panel + 1).concat(pad(resources, ind), pad(open.replace('20,22,20,16', '20,0,20,16'), ind), pad(relatedHead(p), ind + 12), rest, lines.slice(end + 1));
  for (let i = panel; i > 0; i--) {
    if (lines[i].includes('<Setter Property="Margin" Value="0,20,0,0" />')) { lines[i] = lines[i].replace('0,20,0,0', '0'); break; }
  }

  // The media source switch on the Info page is a Zerg segment too.
  const media = find(new RegExp(`<Border x:Name="${p}MediaSubtabs"`));
  const mediaEnd = closerOf(lines, media, 'Border');
  for (let i = media; i <= mediaEnd; i++) {
    lines[i] = lines[i].replaceAll('LocalMediaSubtabButtonStyle', 'LocalZergSegment')
      .replaceAll('{DynamicResource ExpanderBackgroundBrush}', '{DynamicResource LocalScreenBrush}')
      .replace(/\{DynamicResource (SlotBorderBrush|NormalBorderBrush)\}/g, '{DynamicResource LocalFleshBrush}');
  }

  writeFileSync(path, lines.join(eol), 'utf8');
  console.log(`${file}: Zerg tabs and pages written`);
}
