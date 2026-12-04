// Writes the ThemeExtras (felixkmh_Extras_Plugin) controls into a game overview's metadata pane: a Completion Status
// dropdown, a clickable User Score star row, Favorite and Hidden checkboxes and link buttons with site icons. All of
// them are drawn with the theme's own control styles and collapse to the native rows when the plugin is missing.
// Never ThemeExtras_Banner / BannerData: the plugin throws when no default banner exists (finding F5).
// Run: node scripts/theme-extras.mjs <overview.xaml> [...]   (writeOverviews calls applyThemeExtras itself)
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { pathToFileURL } from 'node:url';
import { elementEnd, findNamed, startTag } from './lib/xaml-elements.mjs';

const INSTALLED = '{PluginStatus Plugin=felixkmh_Extras_Plugin, Status=Installed}';
const ATTACHED = /\s(?:Grid|DockPanel|Canvas)\.\w+="[^"]*"/g;

// A <Type.Style> that shows (or hides) its element while the plugin is installed.
function pluginStyle(type, whenInstalled) {
  const [rest, installed] = whenInstalled ? ['Collapsed', 'Visible'] : ['Visible', 'Collapsed'];
  return `<${type}.Style><Style TargetType="${type}"><Setter Property="Visibility" Value="${rest}" /><Style.Triggers><DataTrigger Binding="${INSTALLED}" Value="True"><Setter Property="Visibility" Value="${installed}" /></DataTrigger></Style.Triggers></Style></${type}.Style>`;
}

// One plugin host. The plugin supplies an empty UserControl with a view model; `template` is what the theme draws in it.
function host(name, attributes, resources) {
  return `<ContentControl x:Name="${name}" Focusable="False" ${attributes}>${pluginStyle('ContentControl', true)}<ContentControl.Resources>${resources}</ContentControl.Resources></ContentControl>`;
}
const userControl = body => `<Style TargetType="UserControl"><Setter Property="Template"><Setter.Value><ControlTemplate TargetType="UserControl">${body}</ControlTemplate></Setter.Value></Setter></Style>`;

// The dropdown takes the theme's own ComboBox. It starts at the top of its row and never reaches above it: the metadata
// pane clips, so a negative top margin slices the field. Instead the native value is dropped by the same distance
// (metadata-alignment.mjs, STATUS_DROP) and the caption is calibrated to it. Not focusable: a focused ComboBox changes
// the status on mouse wheel while the page is being scrolled.
const statusHost = () => host('ThemeExtras_SettableCompletionStatus', 'VerticalAlignment="Top"', userControl(
  '<ComboBox Margin="0,0,0,-4" Tag="HideEmptyOption" MinWidth="0" Focusable="False" ItemsSource="{Binding CompletionStatusOptions}" SelectedItem="{Binding Value, Mode=TwoWay}"><ComboBox.ItemTemplate><DataTemplate><TextBlock Text="{Binding Name}" TextTrimming="CharacterEllipsis" /></DataTemplate></ComboBox.ItemTemplate></ComboBox>'));

// ThemeExtras lists an unnamed "no status" entry first, which draws as a blank row on top of the dropdown. Each theme's
// ComboBoxItem style leaves it out, only inside a ComboBox tagged HideEmptyOption.
const EMPTY_OPTION_TRIGGER = [
  '<!-- The ThemeExtras status dropdown leaves out its unnamed "no status" entry. -->',
  '<MultiDataTrigger>',
  '    <MultiDataTrigger.Conditions>',
  '        <Condition Binding="{Binding Tag, RelativeSource={RelativeSource AncestorType={x:Type ComboBox}}}" Value="HideEmptyOption" />',
  '        <Condition Binding="{Binding Name}" Value="" />',
  '    </MultiDataTrigger.Conditions>',
  '    <Setter Property="Visibility" Value="Collapsed" />',
  '</MultiDataTrigger>'];

// Adds the trigger to a theme's DefaultControls/ComboBox.xaml.
export function hideEmptyOption(xaml) {
  if (xaml.includes('Value="HideEmptyOption"')) return xaml;
  const open = /<Style\s+TargetType="(?:\{x:Type ComboBoxItem\}|ComboBoxItem)"[^>]*>/.exec(xaml);
  if (!open) throw new Error('no implicit ComboBoxItem style');
  const close = elementEnd(xaml, open.index) - '</Style>'.length;
  // The style's own Style.Triggers, not one nested in its template.
  let triggers = -1;
  const child = /<!--[\s\S]*?-->|<[A-Za-z]/g;
  child.lastIndex = open.index + open[0].length;
  for (let match; (match = child.exec(xaml)) && match.index < close;) {
    if (match[0].startsWith('<!--')) continue;
    const end = elementEnd(xaml, match.index);
    if (xaml.startsWith('<Style.Triggers>', match.index)) triggers = end - '</Style.Triggers>'.length;
    child.lastIndex = end;
  }
  const newline = xaml.includes('\r\n') ? '\r\n' : '\n';
  const at = triggers >= 0 ? triggers : close;
  const lineStart = xaml.lastIndexOf('\n', at) + 1;
  const indent = /^[ \t]*/.exec(xaml.slice(lineStart))[0] + '    ';
  const lines = triggers >= 0
    ? EMPTY_OPTION_TRIGGER.map(line => indent + line)
    : [indent + '<Style.Triggers>', ...EMPTY_OPTION_TRIGGER.map(line => indent + '    ' + line), indent + '</Style.Triggers>'];
  return xaml.slice(0, lineStart) + lines.join(newline) + newline + xaml.slice(lineStart);
}

// Applies hideEmptyOption to the theme an overview belongs to.
export function patchComboBoxFor(overviewFile) {
  const file = join(dirname(overviewFile), '..', 'DefaultControls', 'ComboBox.xaml');
  if (!existsSync(file)) return false;
  const source = readFileSync(file, 'utf8');
  const result = hideEmptyOption(source);
  if (result !== source) writeFileSync(file, result);
  return result !== source;
}

const toggleHost = (name, side) => host(name, `HorizontalAlignment="${side}" VerticalAlignment="Center"`, userControl(
  `<CheckBox MinWidth="0" MinHeight="0" HorizontalAlignment="${side}" VerticalAlignment="Center" IsChecked="{Binding Value, Mode=TwoWay}" />`));

// Stars in the ink of the pane's own values, so they stay readable on light metadata cards, then the score. The plugin
// reads the two Extras_* brushes by name. They paint with the ink through a DrawingBrush, so ThemeModifier colour edits
// reach them: a theme file may not StaticResource a brush from another file, nor read a Color key.
const starBrush = (key, ink, opacity) => `<DrawingBrush x:Key="${key}"${opacity}><DrawingBrush.Drawing><GeometryDrawing Brush="{DynamicResource ${ink}}" Geometry="M0,0 H1 V1 H0 Z" /></DrawingBrush.Drawing></DrawingBrush>`;
export const ratingCell = (ink, side = 'Left') => `<StackPanel Orientation="Horizontal"${side === 'Left' ? '' : ` HorizontalAlignment="${side}"`}>${host('ThemeExtras_UserRating', `HorizontalAlignment="${side}" VerticalAlignment="Center"`,
  starBrush('Extras_FilledStarBrush', ink, '') + starBrush('Extras_EmptyStarBrush', ink, ' Opacity="0.28"'))}<TextBlock Text="{Binding Game.UserScore}" Margin="8,0,0,0" VerticalAlignment="Center" Foreground="{DynamicResource ${ink}}" /></StackPanel>`;

// `textOnly`: the theme's plain PropertyItemButton draws its content as a string, so the icon sits beside the button.
function linksHost(panel, tag, textOnly, gap) {
  const tagSetter = tag ? `<Setter Property="Tag" Value="${tag}" />` : '';
  const icon = '<Viewbox Width="14" Height="14" Margin="0,0,5,0" VerticalAlignment="Center"><Viewbox.Style><Style TargetType="Viewbox"><Style.Triggers><DataTrigger Binding="{Binding Icon}" Value="{x:Null}"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger></Style.Triggers></Style></Viewbox.Style><ContentControl Focusable="False" Content="{Binding Icon}" /></Viewbox>';
  const button = 'Command="{Binding OpenLinkCommand}" ToolTip="{Binding Url}" Style="{DynamicResource PropertyItemButton}"';
  // The button keeps the style's own margin, so it sits where a native link sits. `gap` is added around it for styles
  // without a right margin, where one link would run into the next link's icon.
  const link = textOnly && tag !== 'Chip'
    ? `<StackPanel Orientation="Horizontal">${icon}<Button Content="{Binding Name}" VerticalAlignment="Center" ${button} /></StackPanel>`
    : `<Button ${button}><StackPanel Orientation="Horizontal">${icon}<TextBlock Text="{Binding Name}" VerticalAlignment="Center" Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" /></StackPanel></Button>`;
  const item = gap ? `<Border Padding="0,0,${gap},0">${link}</Border>` : link;
  return host('ThemeExtras_Links', '', `<Style TargetType="ItemsControl"><Setter Property="Focusable" Value="False" />${tagSetter}<Setter Property="ItemsPanel"><Setter.Value><ItemsPanelTemplate>${panel}</ItemsPanelTemplate></Setter.Value></Setter><Setter Property="ItemTemplate"><Setter.Value><DataTemplate>${item}</DataTemplate></Setter.Value></Setter></Style>`);
}

// The links twin of a native PART_ItemsLinks, with the same panel and tag. `linkStyle` is the theme's PropertyItemButton.xaml.
export function linksTwin(nativeLinks, linkStyle = '') {
  const panelOpen = nativeLinks.indexOf('<ItemsPanelTemplate');
  let panel = '<WrapPanel />';
  if (panelOpen >= 0) {
    const template = nativeLinks.slice(panelOpen, elementEnd(nativeLinks, panelOpen));
    panel = template.slice(startTag(template).length, template.lastIndexOf('</ItemsPanelTemplate>')).trim();
  }
  const tag = /\sTag="([^"{]*)"/.exec(startTag(nativeLinks))?.[1];
  const at = linkStyle.indexOf('x:Key="PropertyItemButton"');
  const plain = at < 0 ? '' : linkStyle.slice(at).split('<Style.Triggers>')[0];
  const margin = (/Property="Margin" Value="([^"{]*)"/.exec(plain)?.[1] ?? '0').split(',').map(Number);
  const right = margin.length === 4 ? margin[2] : margin[0];
  return linksHost(panel, tag, plain.includes('Text="{TemplateBinding Content}"'), tag === 'Chip' || right > 0 ? 0 : 12);
}

export const linkStyleFor = overviewFile => {
  const file = join(dirname(overviewFile), '..', 'DerivedStyles', 'PropertyItemButton.xaml');
  return existsSync(file) ? readFileSync(file, 'utf8') : '';
};

// Puts the native value part and its ThemeExtras twin in one cell that takes over the part's place in the row.
function swapValue(xml, partName, cellName, extra, nativeAttributes = '') {
  const part = findNamed(xml, partName);
  if (!part) throw new Error(`${partName} not found`);
  const open = startTag(part.text);
  const attached = (open.match(ATTACHED) ?? []).join('');
  const native = open.replace(ATTACHED, '') + part.text.slice(open.length);
  const cell = `<Grid x:Name="${cellName}"${attached}><Border${nativeAttributes}>${pluginStyle('Border', false)}${native}</Border>${extra}</Grid>`;
  return xml.slice(0, part.start) + cell + xml.slice(part.end);
}

// A new row cloned from the Completion Status row, so it wears the theme's caption, columns and spacing.
function extraRow(statusRow, rowName, caption, value) {
  let row = statusRow.replace(/\s(?:x:)?Name="PART_ElemCompletionStatus"/, '');
  const part = findNamed(row, 'PART_ButtonCompletionStatus');
  const attached = (startTag(part.text).match(ATTACHED) ?? []).join('');
  row = row.slice(0, part.start) + `<Grid${attached}>${value}</Grid>` + row.slice(part.end);
  const inner = [...row.matchAll(/\sx:Name="([^"]+)"/g)].map(m => m[1]).filter(n => !n.startsWith('ThemeExtras_'));
  for (const name of inner) row = row.replace(new RegExp(`((?:x:Name|ElementName|TargetName)=["']?)${name}(?=["',}\\s])`, 'g'), `$1${name}_${rowName}`);
  row = row.replace(/LOCCompletionStatus\b/g, caption);
  return `<Border x:Name="${rowName}">${pluginStyle('Border', true)}${row}</Border>`;
}

const after = (xml, name, block) => {
  const target = findNamed(xml, name);
  return target ? xml.slice(0, target.end) + '\n' + block + xml.slice(target.end) : null;
};

// The brush the pane's own values are written in.
export function valueInk(xml) {
  const played = findNamed(xml, 'PART_TextPlayTime');
  return (played && /\sForeground="\{(?:DynamicResource|StaticResource) (\w+)\}"/.exec(startTag(played.text))?.[1]) || 'TextBrush';
}

// The side the pane's values hug.
function valueSide(xml) {
  const played = findNamed(xml, 'PART_TextPlayTime');
  return played && /\s(?:HorizontalAlignment|TextAlignment)="Right"/.test(startTag(played.text)) ? 'Right' : 'Left';
}

export function applyThemeExtras(xml, linkStyle = '') {
  if (xml.includes('ThemeExtras_SettableCompletionStatus')) return xml;
  const prefix = /Name="(\w+?)MetadataGroups"/.exec(xml)?.[1];
  if (!prefix) throw new Error('no {prefix}MetadataGroups');
  const status = findNamed(xml, 'PART_ElemCompletionStatus');
  if (!status) throw new Error('no PART_ElemCompletionStatus');
  const ink = valueInk(xml);
  const side = valueSide(xml);

  const rating = extraRow(status.text, `${prefix}ExtrasUserRating`, 'LOCUserScore', ratingCell(ink, side));
  const favorite = extraRow(status.text, `${prefix}ExtrasFavorite`, 'LOCGameFavoriteTitle', toggleHost('ThemeExtras_SettableFavorite', side));
  const hidden = extraRow(status.text, `${prefix}ExtrasHidden`, 'LOCGameHiddenTitle', toggleHost('ThemeExtras_SettableHidden', side));

  let out = swapValue(xml, 'PART_ButtonCompletionStatus', `${prefix}ExtrasStatusCell`, statusHost(), ' Padding="0,6,0,0"');
  out = after(out, 'PART_ElemAdded', `${favorite}\n${hidden}`) ?? after(out, 'PART_ElemCompletionStatus', `${favorite}\n${hidden}`);
  // The star row stands in for the native User Score row, which Playnite hides for unrated games anyway.
  const score = findNamed(out, 'PART_ElemUserScore');
  out = score
    ? out.slice(0, score.start) + `<Border x:Name="${prefix}ExtrasNativeScore">${pluginStyle('Border', false)}${score.text}</Border>
${rating}` + out.slice(score.end)
    : after(out, 'PART_ElemCompletionStatus', rating);

  const links = findNamed(out, 'PART_ItemsLinks');
  if (links) out = swapValue(out, 'PART_ItemsLinks', `${prefix}ExtrasLinksCell`, linksTwin(links.text, linkStyle));
  return out;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  for (const file of process.argv.slice(2)) {
    const source = readFileSync(file, 'utf8');
    const result = applyThemeExtras(source, linkStyleFor(file));
    if (result !== source) writeFileSync(file, result);
    patchComboBoxFor(file);
    console.log(`${result === source ? 'unchanged' : 'written  '} ${file}`);
  }
}
