// CheckLocalizations flags in the game page's top-right corner (both overviews, every theme), the way the plugin's
// author shows them: a row of language flags on a dark plate over the banner. The metadata sidebar's Languages card
// keeps the plugin button and the "All Languages" list.
//
// The plugin sets Visibility on its host ContentControl itself (a local value), so the plate's own triggers read the
// host's Visibility, HasContent and the flag count rather than styling the host.
import { parseXamlTree } from './theme-plugins.mjs';

const nameOf = n => n?.attrs?.['x:Name'] || n?.attrs?.Name || '';

export function buildFlagsOverlay(prefix) {
  const host = 'CheckLocalizations_PluginFlags';
  return `<!-- CheckLocalizations flags, top-right corner of the game page (docs/themes/plugin-integration.md). -->
<Border x:Name="${prefix}LocalizationFlags" HorizontalAlignment="Right" VerticalAlignment="Top" Margin="0,14,14,0" Panel.ZIndex="20"
        MaxWidth="360" Padding="6,5" Background="#B3000000" BorderBrush="#33FFFFFF" BorderThickness="1"
        CornerRadius="{DynamicResource ControlCornerRadius}" SnapsToDevicePixels="True">
    <Border.Style>
        <Style TargetType="Border">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{PluginSettings Plugin=CheckLocalizations, Path=HasData, FallbackValue=False}" Value="True" />
                        <Condition Binding="{PluginSettings Plugin=CheckLocalizations, Path=EnableIntegrationFlags, FallbackValue=False}" Value="True" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
                <DataTrigger Binding="{Binding Visibility, ElementName=${host}}" Value="Collapsed"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                <DataTrigger Binding="{Binding HasContent, ElementName=${host}}" Value="False"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                <DataTrigger Binding="{Binding Content.Visibility, ElementName=${host}}" Value="Collapsed"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                <DataTrigger Binding="{Binding Content.DataContext.ItemsSource.Count, ElementName=${host}, FallbackValue=0}" Value="0"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                <DataTrigger Binding="{Binding Game, FallbackValue={x:Null}}" Value="{x:Null}"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
            </Style.Triggers>
        </Style>
    </Border.Style>
    <ContentControl x:Name="${host}" Focusable="False" VerticalAlignment="Center" />
</Border>`;
}

/** The Grid that holds both the banner and the hero header: the page itself, before any content column margins. */
function findPageGrid(nodes, prefix) {
  const hero = nodes.find(n => nameOf(n) === 'HeroArt') || nodes.find(n => nameOf(n) === 'PART_ImageBackground');
  const layout = nodes.find(n => nameOf(n) === `${prefix}HeroHeaderLayout`);
  if (!hero || !layout) return null;
  const ancestors = new Set();
  for (let a = hero.parent; a; a = a.parent) ancestors.add(a);
  let c = layout.parent;
  while (c && !ancestors.has(c)) c = c.parent;
  while (c && c.tag !== 'Grid') c = c.parent;
  return c || null;
}

/** Remove the sidebar's flags ScrollViewer (the flags now sit in the page corner). */
function removeSidebarFlags(source, prefix) {
  const { nodes } = parseXamlTree(source);
  const flags = nodes.find(n => nameOf(n) === 'CheckLocalizations_PluginFlags');
  if (!flags || nameOf(flags.parent) === `${prefix}LocalizationFlags`) return source;
  const unit = flags.parent?.tag === 'ScrollViewer' ? flags.parent : flags;
  const lineStart = source.lastIndexOf('\n', unit.start) + 1;
  const from = /^[ \t]*$/.test(source.slice(lineStart, unit.start)) ? lineStart : unit.start;
  let to = unit.end;
  if (source.startsWith('\r\n', to)) to += 2; else if (source[to] === '\n') to += 1;
  return source.slice(0, from) + source.slice(to);
}

/** Idempotently place CheckLocalizations_PluginFlags in a top-right plate over the page, out of the sidebar. */
export function upsertLocalizationFlags(source, prefix) {
  let out = removeSidebarFlags(source, prefix);
  if (out.includes(`x:Name="${prefix}LocalizationFlags"`)) return out;
  const { nodes } = parseXamlTree(out);
  const grid = findPageGrid(nodes, prefix);
  if (!grid) throw new Error(`${prefix}: no page grid holds both the banner and ${prefix}HeroHeaderLayout`);
  const eol = out.includes('\r\n') ? '\r\n' : '\n';
  const closeLineStart = out.lastIndexOf('\n', grid.closeStart) + 1;
  const closeLead = /^[ \t]*/.exec(out.slice(closeLineStart, grid.closeStart))[0];
  const lead = closeLead + '    ';
  let overlay = buildFlagsOverlay(prefix);
  if (grid.children.some(c => c.tag === 'Grid.RowDefinitions')) overlay = overlay.replace('<Border x:Name=', '<Border Grid.RowSpan="100" x:Name=');
  if (grid.children.some(c => c.tag === 'Grid.ColumnDefinitions')) overlay = overlay.replace('<Border ', '<Border Grid.ColumnSpan="100" ');
  const body = overlay.split('\n').map(l => (l ? lead + l : l)).join(eol) + eol;
  const at = /^[ \t]*$/.test(out.slice(closeLineStart, grid.closeStart)) ? closeLineStart : grid.closeStart;
  return out.slice(0, at) + body + out.slice(at);
}
