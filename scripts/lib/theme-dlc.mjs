// DLCs tab of the game page (both overviews, every theme): CheckDlc's owned / not-owned lists with an empty state.
//
// CheckDlc's PluginListDlc control binds its own Height to the host ContentControl's Height and its inner ListBox to
// that container's ActualHeight. A host with only MaxHeight (Height = NaN) therefore lays the list out at 0px: the
// section titles showed but no DLC did. Each host here gets an explicit Height from the list's item count instead
// (Content.DataContext.ItemsSource is the plugin's public PPluginListDlcDataContext), and a section whose filtered
// list is empty collapses, because the plugin keeps both lists visible whenever the game has any DLC data.
import { findNamed } from './xaml-elements.mjs';
import { parseXamlTree } from './theme-plugins.mjs';

// One DLC row: 10px margins, a FontSizeLarge title, a 10px gap and a 120px cover image, plus item chrome.
export const DLC_ROW_HEIGHT = 196;
export const DLC_VISIBLE_ROWS = 3;

const CHECKDLC_LOADED = (value) =>
  `<DataTrigger Binding="{PluginSettings Plugin=CheckDlc, Path=HasData, FallbackValue=PluginUnavailable}" Value="${value}"><Setter Property="Visibility" Value="Visible" /></DataTrigger>`;

/** Triggers for {prefix}TabDlcSpecsHost: the DLCs tab shows whenever CheckDlc is installed and loaded, data or not. */
export function dlcTabHostTriggers() {
  return `${CHECKDLC_LOADED('True')}\n${CHECKDLC_LOADED('False')}`;
}

function countBinding(listName, extra = '') {
  return `Content.DataContext.ItemsSource.Count, ElementName=${listName}${extra}`;
}

function dlcSection(prefix, kind, title, brush, bottomMargin) {
  const listName = `CheckDlc_PluginListDlc${kind}`;
  const height = `{Binding Content.DataContext.ItemsSource.Count, RelativeSource={RelativeSource Self}, Converter={StaticResource MathConverter}, ConverterParameter='Min(Max(x, 1) * ${DLC_ROW_HEIGHT}, ${DLC_ROW_HEIGHT * DLC_VISIBLE_ROWS})', FallbackValue=0}`;
  return `<StackPanel x:Name="${prefix}Dlc${kind}Section" Margin="0,0,0,${bottomMargin}">
    <StackPanel.Style>
        <Style TargetType="StackPanel">
            <Style.Triggers>
                <DataTrigger Binding="{Binding HasContent, ElementName=${listName}}" Value="False"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                <DataTrigger Binding="{Binding Visibility, ElementName=${listName}}" Value="Collapsed"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                <DataTrigger Binding="{Binding Content.Visibility, ElementName=${listName}}" Value="Collapsed"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                <DataTrigger Binding="{Binding ${countBinding(listName, ', FallbackValue=0')}}" Value="0"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
            </Style.Triggers>
        </Style>
    </StackPanel.Style>
    <TextBlock FontSize="12" FontWeight="SemiBold" Foreground="{DynamicResource ${brush}}" Margin="0,0,0,6"><Run Text="${title}" /><Run Text="{Binding ${countBinding(listName, ", Mode=OneWay, StringFormat=' ({0})', FallbackValue=''")}}" /></TextBlock>
    <!-- Explicit Height: CheckDlc sizes its list from the host's Height (a MaxHeight-only host lays it out at 0px). -->
    <ContentControl x:Name="${listName}" Height="${height}" />
</StackPanel>`;
}

/** The DLCs panel ({prefix}PanelDlcSpecs, name kept for the overview's "no other panel" trigger and older checks). */
export function buildDlcPanel(prefix) {
  return `<StackPanel x:Name="${prefix}PanelDlcSpecs">
    <StackPanel.Style>
        <Style TargetType="StackPanel">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabDlcSpecs}" Value="True" />
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}TabDlcSpecsHost}" Value="Visible" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
            </Style.Triggers>
        </Style>
    </StackPanel.Style>
    <Border Style="{DynamicResource LocalPluginSectionCardStyle}">
        <StackPanel>
            <DockPanel Margin="0,0,0,10" LastChildFill="True">
                <ContentControl x:Name="CheckDlc_PluginButton" DockPanel.Dock="Right" VerticalAlignment="Center" Focusable="False" />
                <TextBlock Text="Downloadable Content" Style="{DynamicResource LocalPluginSectionHeaderStyle}" Margin="0" VerticalAlignment="Center" TextTrimming="CharacterEllipsis" />
            </DockPanel>
${dlcSection(prefix, 'Owned', 'Owned DLC', 'PositiveRatingBrush', 12)
  .split('\n').map(l => '            ' + l).join('\n')}
${dlcSection(prefix, 'NotOwned', 'Not Owned DLC', 'MixedRatingBrush', 0)
  .split('\n').map(l => '            ' + l).join('\n')}
            <TextBlock x:Name="${prefix}DlcEmptyState" Text="No DLC found for this game." FontSize="13" Foreground="{DynamicResource TextBrushDarker}"
                       HorizontalAlignment="Center" TextAlignment="Center" TextWrapping="Wrap" Margin="0,12,0,12">
                <TextBlock.Style>
                    <Style TargetType="TextBlock">
                        <Setter Property="Visibility" Value="Collapsed" />
                        <Style.Triggers>
                            <DataTrigger Binding="{PluginSettings Plugin=CheckDlc, Path=HasData, FallbackValue=False}" Value="False"><Setter Property="Visibility" Value="Visible" /></DataTrigger>
                            <MultiDataTrigger>
                                <MultiDataTrigger.Conditions>
                                    <Condition Binding="{Binding Visibility, ElementName=${prefix}DlcOwnedSection}" Value="Collapsed" />
                                    <Condition Binding="{Binding Visibility, ElementName=${prefix}DlcNotOwnedSection}" Value="Collapsed" />
                                </MultiDataTrigger.Conditions>
                                <Setter Property="Visibility" Value="Visible" />
                            </MultiDataTrigger>
                        </Style.Triggers>
                    </Style>
                </TextBlock.Style>
            </TextBlock>
        </StackPanel>
    </Border>
</StackPanel>`;
}

/** The tab's visibility host ({prefix}TabDlcSpecsHost). */
export function buildDlcTabHost(prefix) {
  return `<FrameworkElement x:Name="${prefix}TabDlcSpecsHost" Width="0" Height="0">
    <FrameworkElement.Style><Style TargetType="FrameworkElement"><Setter Property="Visibility" Value="Collapsed" /><Style.Triggers>
${dlcTabHostTriggers().split('\n').map(l => '        ' + l).join('\n')}
    </Style.Triggers></Style></FrameworkElement.Style>
</FrameworkElement>`;
}

/** Replace the element named `name` with `xml`, re-indented to the original element's column. */
export function replaceNamedElement(source, name, xml) {
  const hit = findNamed(source, name);
  if (!hit) return source;
  const lineStart = source.lastIndexOf('\n', hit.start) + 1;
  const lead = /^[ \t]*/.exec(source.slice(lineStart, hit.start))[0];
  const eol = source.includes('\r\n') ? '\r\n' : '\n';
  const body = xml.split('\n').map((l, i) => (i === 0 || !l ? l : lead + l)).join(eol);
  return source.slice(0, hit.start) + body + source.slice(hit.end);
}

/**
 * Idempotently bring an overview's DLC tab to the current standard: DLCs header, CheckDlc-only panel with sized lists
 * and an empty state, tab shown whenever CheckDlc is loaded. Older panels also held SystemChecker's hardware card;
 * SystemChecker keeps its Compatibility row (and plugin button) in the metadata sidebar.
 */
export function upsertDlcTab(source, prefix) {
  if (!findNamed(source, `${prefix}PanelDlcSpecs`)) return source;
  let out = removeSidebarDlcRow(source, prefix);
  out = replaceNamedElement(out, `${prefix}TabDlcSpecsHost`, buildDlcTabHost(prefix));
  out = replaceNamedElement(out, `${prefix}PanelDlcSpecs`, buildDlcPanel(prefix));
  out = out.replace(new RegExp(`(<TabItem\\b[^>]*x:Name="${prefix}TabDlcSpecs"[^>]*Header=")[^"]*(")`), '$1DLCs$2');
  return out;
}

/** Remove the metadata sidebar's old "DLC" row (CheckDlc_PluginButton outside the DLCs tab) and its card trigger. */
export function removeSidebarDlcRow(source, prefix) {
  let out = source;
  const { nodes } = parseXamlTree(out);
  const panel = nodes.find(n => (n.attrs['x:Name'] || n.attrs.Name) === `${prefix}PanelDlcSpecs`);
  const button = nodes.find(n => (n.attrs['x:Name'] || n.attrs.Name) === 'CheckDlc_PluginButton'
    && !(panel && n.start > panel.start && n.end < panel.end));
  if (button && button.parent?.tag === 'DockPanel') {
    const row = button.parent;
    const lineStart = out.lastIndexOf('\n', row.start) + 1;
    const from = /^[ \t]*$/.test(out.slice(lineStart, row.start)) ? lineStart : row.start;
    let to = row.end;
    if (out.startsWith('\r\n', to)) to += 2; else if (out[to] === '\n') to += 1;
    out = out.slice(0, from) + out.slice(to);
  }
  const card = findNamed(out, `${prefix}DlcSpecsPanel`);
  if (card) {
    const cleaned = card.text.replace(/[ \t]*<MultiDataTrigger>(?:(?!<\/MultiDataTrigger>)[\s\S])*?Plugin=CheckDlc[\s\S]*?<\/MultiDataTrigger>\r?\n/g, '');
    out = out.slice(0, card.start) + cleaned + out.slice(card.end);
  }
  return out;
}
