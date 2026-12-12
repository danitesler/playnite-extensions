// Steam player count pill (NewsViewer_PlayersInGameViewerControl): compact, Twitch-style number.
// NewsViewer's button Content is a bare int (InGamePlayersCount), so the theme formats it in its own template:
// 999 -> 999, 1000 -> 1K, 1250 -> 1.2K, 142965 -> 142.9K, 1900000 -> 1.9M, 2500000000 -> 2.5B.
// One decimal, truncated (never rounded up: 1999 is 1.9K, not 2K), ".0" dropped, "." whatever the culture.
// Used in Views/DetailsViewGameOverview.xaml, Views/GridViewGameOverview.xaml and DerivedStyles/GridViewItemTemplate.xaml.

/** MathConverter 2.2.1 expression (Playnite's global {StaticResource MathConverter}), XML-escaped for an attribute. */
export const PLAYER_COUNT_FORMAT =
  "x == null ? '' : (x &lt; 1000 ? Format('{0:0}', x) : (x &lt; 1000000 ? Format('{0:0.#}K', Floor(x / 100) / 10) : " +
  "(x &lt; 1000000000 ? Format('{0:0.#}M', Floor(x / 100000) / 10) : Format('{0:0.#}B', Floor(x / 100000000) / 10))))";

export const PLAYER_COUNT_TEXT_NAME = 'PlayerCountText';

/** The TextBlock that replaces the pill's ContentPresenter (inside the Button ControlTemplate). */
export function playerCountTextBlock(indent = '') {
  return [
    `<TextBlock x:Name="${PLAYER_COUNT_TEXT_NAME}" VerticalAlignment="Center" Foreground="{TemplateBinding Foreground}">`,
    `    <TextBlock.Text>`,
    `        <Binding Path="Content" RelativeSource="{RelativeSource TemplatedParent}" Converter="{StaticResource MathConverter}" ConverterCulture="en-US"`,
    `                 ConverterParameter="${PLAYER_COUNT_FORMAT}" />`,
    `    </TextBlock.Text>`,
    `</TextBlock>`,
  ].map((l, i) => (i ? indent + l : l)).join('\n');
}

const PRESENTER = /<ContentPresenter\b[^>]*\/>/;

/**
 * Swap the raw count for the compact one in every NewsViewer_PlayersInGameViewerControl of a XAML file.
 * Idempotent; a file without the control comes back unchanged.
 */
export function applyPlayerCountFormat(source) {
  const marker = 'x:Name="NewsViewer_PlayersInGameViewerControl"';
  let out = '';
  let from = 0;
  for (let at = source.indexOf(marker); at >= 0; at = source.indexOf(marker, at + marker.length)) {
    const end = source.indexOf('</ContentControl>', at);
    if (end < 0) break;
    let seg = source.slice(at, end);
    if (!seg.includes(`x:Name="${PLAYER_COUNT_TEXT_NAME}"`)) {
      const m = seg.match(PRESENTER);
      if (!m) throw new Error('NewsViewer_PlayersInGameViewerControl: no ContentPresenter to replace in its Button template');
      const lineStart = seg.lastIndexOf('\n', m.index) + 1;
      const indent = seg.slice(lineStart, m.index).match(/^[ \t]*/)[0];
      seg = seg.slice(0, m.index) + playerCountTextBlock(indent) + seg.slice(m.index + m[0].length);
    }
    out += source.slice(from, at) + seg;
    from = end;
  }
  return out + source.slice(from);
}
