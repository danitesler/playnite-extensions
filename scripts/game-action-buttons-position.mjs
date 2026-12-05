// Standardizes game action button placement across both DetailsViewGameOverview.xaml and GridViewGameOverview.xaml.
// Default (2) places Play, ContextAction, RunningActionIndicator, BackToGame, DuplicateHider, More, Edit, and HLTB
// to the right of the game title; ThemeModifier lets the user choose 0 Bottom, 1 Left, 2 Right, or 3 Top.
// Usage: node scripts/game-action-buttons-position.mjs [--all | <...ViewGameOverview.xaml> ...]
import { readFileSync, writeFileSync } from 'node:fs';
import { basename, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

export const actionButtonsPositionKey = 'GameActionButtonsPosition';

function parse(source) {
  const root = { children: [] };
  const stack = [root];
  const tags = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<(?:[^>"']|"[^"]*"|'[^']*')*>/g;
  for (const match of source.matchAll(tags)) {
    const token = match[0];
    if (token.startsWith('<!') || token.startsWith('<?')) continue;
    if (token.startsWith('</')) {
      const node = stack.pop();
      if (!node || node.tag !== token.slice(2, -1).trim()) {
        throw new Error(`Unexpected closing tag: ${token}`);
      }
      node.closeStart = match.index;
      node.end = match.index + token.length;
    } else {
      const node = {
        tag: /^<([^\s/>]+)/.exec(token)[1],
        start: match.index,
        openEnd: match.index + token.length,
        closeStart: match.index + token.length,
        end: match.index + token.length,
        selfClosing: token.endsWith('/>'),
        attrs: Object.fromEntries(
          [...token.matchAll(/([^\s=<>]+)\s*=\s*(["'])([\s\S]*?)\2/g)].map(m => [m[1], m[3]])
        ),
        children: [],
        parent: stack.at(-1),
      };
      node.parent.children.push(node);
      if (!node.selfClosing) stack.push(node);
    }
  }
  if (stack.length !== 1) throw new Error(`Unbalanced XAML (open: ${stack.slice(1).map(n => n.tag).join(', ')})`);
  const nodes = [];
  const visit = n => { if (n.tag) nodes.push(n); n.children.forEach(visit); };
  visit(root);
  return { root, nodes };
}

const nodeName = n => n?.attrs?.['x:Name'] || n?.attrs?.Name || '';
const findByName = (nodes, target) => nodes.find(n => nodeName(n) === target) || null;
const hasDesc = (node, pred) => node.children.some(c => pred(c) || hasDesc(c, pred));
const isAncestor = (anc, desc) => {
  for (let cur = desc; cur; cur = cur.parent) if (cur === anc) return true;
  return false;
};
const nonPropChildren = node => node.children.filter(c => !c.tag.includes('.'));

function setAttr(openTag, key, value) {
  const escaped = key.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const pattern = new RegExp(`\\s+${escaped}\\s*=\\s*(?:"[^"]*"|'[^']*')`, 'g');
  if (value === null || value === undefined || value === '') return openTag.replace(pattern, '');
  if (pattern.test(openTag)) return openTag.replace(pattern, ` ${key}="${value}"`);
  return openTag.replace(/\s*(\/?>)$/, ` ${key}="${value}"$1`);
}

function updateOpeningTag(snippet, updates) {
  const m = /^<(?:[^>"']|"[^"]*"|'[^']*')*>/.exec(snippet);
  if (!m) return snippet;
  let head = m[0];
  for (const [k, v] of Object.entries(updates)) head = setAttr(head, k, v);
  return head + snippet.slice(m[0].length);
}

function parseMargin(val) {
  if (!val) return [0, 0, 0, 0];
  const parts = String(val).split(',').map(s => Number(s.trim()));
  if (parts.some(Number.isNaN)) return [0, 0, 0, 0];
  if (parts.length === 1) return [parts[0], parts[0], parts[0], parts[0]];
  if (parts.length === 2) return [parts[0], parts[1], parts[0], parts[1]];
  return [parts[0] || 0, parts[1] || 0, parts[2] || 0, parts[3] || 0];
}

function formatMargin(m) {
  if (!m || m.every(v => v === 0)) return '';
  return m.join(',');
}

function ensureStarPlayColumnMinWidth(actionXml) {
  // Grid views whose actions <Grid> stretches Play via <ColumnDefinition Width="*" [MaxWidth="..."] />
  // would collapse Play to text width when aligned Left/Right unless the column carries a MinWidth.
  return actionXml.replace(/<ColumnDefinition\b[^>]*Width="\*"[^>]*\/>/g, tok => {
    if (/\bMinWidth=/.test(tok)) return tok;
    const maxMatch = /\bMaxWidth="(\d+(?:\.\d+)?)"/.exec(tok);
    if (maxMatch) {
      const minW = Math.min(Number(maxMatch[1]), 160);
      return setAttr(tok, 'MinWidth', String(minW));
    }
    return setAttr(setAttr(tok, 'MinWidth', '150'), 'MaxWidth', '180');
  });
}

function cleanActionBoxXml(rawXml) {
  let xml = updateOpeningTag(rawXml, {
    'DockPanel.Dock': null,
    'Margin': null,
    'Grid.Row': null,
    'Grid.Column': null,
    'Grid.RowSpan': null,
    'Grid.ColumnSpan': null,
    'HorizontalAlignment': null,
    'VerticalAlignment': null,
  });
  // If the outer actions StackPanel wraps an inner horizontal StackPanel with HorizontalAlignment="Left"
  // (e.g. Launchpad Details), drop that inner Left alignment so Right mode aligns cleanly.
  const { nodes } = parse(xml);
  const outer = nodes[0];
  if (outer && outer.tag === 'StackPanel') {
    const firstChild = nonPropChildren(outer)[0];
    if (firstChild && firstChild.tag === 'StackPanel' && firstChild.attrs.Orientation === 'Horizontal' && firstChild.attrs.HorizontalAlignment === 'Left') {
      const updatedChild = updateOpeningTag(xml.slice(firstChild.start, firstChild.end), { HorizontalAlignment: null });
      xml = xml.slice(0, firstChild.start) + updatedChild + xml.slice(firstChild.end);
    }
  }
  return ensureStarPlayColumnMinWidth(xml);
}

function buildHeroHeaderLayout(prefix, titleInnerXml, actionInnerXml, outerAttrs = {}) {
  const isGrid = prefix === 'Grid';
  const layoutName = `${prefix}HeroHeaderLayout`;
  const titleHostName = `${prefix}HeroTitleHost`;
  const actionsHostName = `${prefix}HeroActionsHost`;

  const attrList = [
    `x:Name="${layoutName}"`,
    `Tag="{DynamicResource ${actionButtonsPositionKey}}"`,
  ];
  const mergedOuter = { ...outerAttrs };
  if (isGrid && !mergedOuter['Panel.ZIndex']) mergedOuter['Panel.ZIndex'] = '2';
  // Never constrain HeroHeaderLayout horizontally so Right (2) always reaches the right edge.
  if (mergedOuter.HorizontalAlignment && mergedOuter.HorizontalAlignment !== 'Stretch') {
    delete mergedOuter.HorizontalAlignment;
  }
  for (const [k, v] of Object.entries(mergedOuter)) {
    if (v !== null && v !== undefined && v !== '') attrList.push(`${k}="${v}"`);
  }

  const titleZAttr = isGrid ? ' Panel.ZIndex="2"' : '';

  return `<Grid ${attrList.join(' ')}>
    <Grid.ColumnDefinitions>
        <ColumnDefinition Width="Auto" />
        <ColumnDefinition Width="*" />
        <ColumnDefinition Width="Auto" />
    </Grid.ColumnDefinitions>
    <Grid.RowDefinitions>
        <RowDefinition Height="Auto" />
        <RowDefinition Height="Auto" />
        <RowDefinition Height="Auto" />
    </Grid.RowDefinitions>
    <StackPanel x:Name="${titleHostName}"${titleZAttr}>
        <StackPanel.Style>
            <Style TargetType="StackPanel">
                <Setter Property="Grid.Row" Value="1" />
                <Setter Property="Grid.Column" Value="0" />
                <Setter Property="Grid.ColumnSpan" Value="3" />
                <Setter Property="VerticalAlignment" Value="Center" />
                <Style.Triggers>
                    <DataTrigger Binding="{Binding Tag, ElementName=${layoutName}}" Value="1">
                        <Setter Property="Grid.Column" Value="1" />
                        <Setter Property="Grid.ColumnSpan" Value="2" />
                    </DataTrigger>
                    <DataTrigger Binding="{Binding Tag, ElementName=${layoutName}}" Value="2">
                        <Setter Property="Grid.Column" Value="0" />
                        <Setter Property="Grid.ColumnSpan" Value="2" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </StackPanel.Style>
${titleInnerXml}
    </StackPanel>
    <Grid x:Name="${actionsHostName}">
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Grid.Row" Value="2" />
                <Setter Property="Grid.Column" Value="0" />
                <Setter Property="Grid.ColumnSpan" Value="3" />
                <Setter Property="HorizontalAlignment" Value="Left" />
                <Setter Property="VerticalAlignment" Value="Center" />
                <Setter Property="Margin" Value="0,14,0,0" />
                <Style.Triggers>
                    <DataTrigger Binding="{Binding Tag, ElementName=${layoutName}}" Value="1">
                        <Setter Property="Grid.Row" Value="1" />
                        <Setter Property="Grid.Column" Value="0" />
                        <Setter Property="Grid.ColumnSpan" Value="1" />
                        <Setter Property="HorizontalAlignment" Value="Left" />
                        <Setter Property="Margin" Value="0,0,18,0" />
                    </DataTrigger>
                    <DataTrigger Binding="{Binding Tag, ElementName=${layoutName}}" Value="2">
                        <Setter Property="Grid.Row" Value="1" />
                        <Setter Property="Grid.Column" Value="2" />
                        <Setter Property="Grid.ColumnSpan" Value="1" />
                        <Setter Property="HorizontalAlignment" Value="Right" />
                        <Setter Property="Margin" Value="18,0,0,0" />
                    </DataTrigger>
                    <DataTrigger Binding="{Binding Tag, ElementName=${layoutName}}" Value="3">
                        <Setter Property="Grid.Row" Value="0" />
                        <Setter Property="Grid.Column" Value="0" />
                        <Setter Property="Grid.ColumnSpan" Value="3" />
                        <Setter Property="HorizontalAlignment" Value="Left" />
                        <Setter Property="Margin" Value="0,0,0,14" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
${actionInnerXml}
    </Grid>
</Grid>`;
}

/**
 * Find the complete actions container (Play, ContextAction, RunningActionIndicator, BackToGame,
 * DuplicateHider, More, Edit, and any adjacent HowLongToBeat progress bar wrapper) without
 * climbing into title, cover, banner, or body containers.
 */
function findActionBox(nodes, prefix) {
  const play = findByName(nodes, 'PART_ButtonPlayAction');
  if (!play) return null;
  const more = findByName(nodes, 'PART_ButtonMoreActions');
  const edit = findByName(nodes, 'PART_ButtonEditGame');
  const required = [play, more, edit].filter(Boolean);

  let box = play;
  while (box.parent && !required.every(n => n === box || hasDesc(box, x => x === n))) {
    box = box.parent;
  }

  const forbidden = n => {
    const nm = nodeName(n);
    return nm === 'PART_TextDisplayName'
      || nm === 'PART_ImageIcon'
      || nm === 'PART_ImageCover'
      || nm === `${prefix}HeroHeaderStack`
      || nm === `${prefix}OverviewBody`
      || nm === `${prefix}BannerSpacer`
      || nm === 'BannerSpacer'
      || nm === 'ActionBar'
      || nm === 'TitleBand'
      || nm === 'PART_ScrollViewHost';
  };

  // Climb through pure action-group wrappers (e.g. WrapPanel holding [Play/More/Edit Grid, BackToGame, DuplicateHider],
  // StackPanel holding [Horizontal buttons/WrapPanel, HLTB Border], or Chakram's VerticalAlignment="Center" StackPanel).
  const isActionCompanion = s => {
    const nm = nodeName(s);
    if (nm === 'HowLongToBeat_PluginProgressBar' || nm === 'DuplicateHider_ContentControl') return true;
    if (s.attrs?.Tag === '{DynamicResource ShowDuplicateHiderIcons}') return true;
    if (s.attrs?.Style === '{DynamicResource LocalBackToGameButtonStyle}') return true;
    if (s.attrs?.Command && s.attrs.Command.includes('Plugin=BackToGame')) return true;
    return hasDesc(s, x => {
      const xnm = nodeName(x);
      return xnm === 'HowLongToBeat_PluginProgressBar'
        || xnm === 'DuplicateHider_ContentControl'
        || x.attrs?.Tag === '{DynamicResource ShowDuplicateHiderIcons}'
        || x.attrs?.Style === '{DynamicResource LocalBackToGameButtonStyle}'
        || (x.attrs?.Command && x.attrs.Command.includes('Plugin=BackToGame'));
    });
  };
  while (box.parent && (box.parent.tag === 'StackPanel' || box.parent.tag === 'Grid' || box.parent.tag === 'WrapPanel')) {
    const p = box.parent;
    if (forbidden(p) || hasDesc(p, forbidden)) break;
    const siblings = nonPropChildren(p);
    const allActionRelated = siblings.every(s => s === box || isActionCompanion(s));
    if (!allActionRelated) break;
    box = p;
  }
  return box;
}

/**
 * Pre-normalize Subway360's fixed-height TitleBand & HeroArt duplicate dark strip,
 * and move Subway360 Grid's detached actions inside TitleBand so Details & Grid match.
 */
function preprocessSubway360(source, prefix) {
  let out = source;
  const { nodes } = parse(out);
  const titleBand = findByName(nodes, 'TitleBand');
  if (!titleBand) return out;

  // 1. Remove the fixed-height #9E000000 Rectangle inside HeroArt (TitleBand paints its own shade cleanly).
  const heroArt = findByName(nodes, 'HeroArt');
  if (heroArt) {
    const shadeRect = heroArt.children.find(c => c.tag === 'Rectangle' && c.attrs.Fill === '#9E000000');
    if (shadeRect) {
      out = out.slice(0, shadeRect.start) + out.slice(shadeRect.end);
    }
  }

  // 2. Make TitleBand grow dynamically (MinHeight + vertical Padding + permanent #9E000000 Background).
  const { nodes: n2 } = parse(out);
  const band = findByName(n2, 'TitleBand');
  if (band) {
    const minH = prefix === 'Grid' ? '88' : '100';
    const pad = prefix === 'Grid' ? '0,10,0,10' : '0,12,0,12';
    const bandStyle = band.children.find(c => c.tag === 'Border.Style');
    if (bandStyle) {
      out = out.slice(0, bandStyle.start) + out.slice(bandStyle.end);
    }
    const { nodes: n3 } = parse(out);
    const band3 = findByName(n3, 'TitleBand');
    const updatedHead = updateOpeningTag(out.slice(band3.start, band3.openEnd), {
      Height: null,
      MinHeight: minH,
      Padding: pad,
      Background: '#9E000000',
      'RenderOptions.EdgeMode': 'Aliased',
      SnapsToDevicePixels: 'True',
      ...(prefix === 'Grid' ? { 'Panel.ZIndex': '2' } : {}),
    });
    out = out.slice(0, band3.start) + updatedHead + out.slice(band3.openEnd);
  }

  // 3. In Subway360 Grid, move the actions StackPanel (sibling immediately after TitleBand) inside TitleBand's inner DockPanel.
  if (prefix === 'Grid') {
    const { nodes: n4 } = parse(out);
    const band4 = findByName(n4, 'TitleBand');
    const actionBox = findActionBox(n4, prefix);
    if (band4 && actionBox && !isAncestor(band4, actionBox)) {
      const innerDock = nonPropChildren(band4)[0];
      if (innerDock && innerDock.tag === 'DockPanel') {
        const actionXml = out.slice(actionBox.start, actionBox.end);
        // Remove detached actionBox first (it comes after TitleBand), then insert inside innerDock.
        out = out.slice(0, actionBox.start) + out.slice(actionBox.end);
        const { nodes: n5 } = parse(out);
        const band5 = findByName(n5, 'TitleBand');
        const innerDock5 = nonPropChildren(band5)[0];
        out = out.slice(0, innerDock5.closeStart) + '\n' + actionXml + '\n' + out.slice(innerDock5.closeStart);
      }
    }
  }
  return out;
}

/**
 * Pre-normalize Launchpad Details: move actions out of the bottom-docked ActionBar (outside PART_ScrollViewHost)
 * into the hero header area inside PART_ScrollViewHost so all 4 positions work cleanly.
 */
function preprocessLaunchpadDetails(source, prefix) {
  if (prefix !== 'Details') return source;
  const { nodes } = parse(source);
  const actionBar = findByName(nodes, 'ActionBar');
  const scroll = findByName(nodes, 'PART_ScrollViewHost');
  const titleStack = findByName(nodes, 'DetailsHeroHeaderStack');
  if (!actionBar || !scroll || !titleStack || isAncestor(scroll, actionBar)) return source;

  const actionBox = findActionBox(nodes, prefix);
  if (!actionBox || !isAncestor(actionBar, actionBox)) return source;
  const actionXml = source.slice(actionBox.start, actionBox.end);

  // Remove ActionBar (which precedes PART_ScrollViewHost), then inject actionXml into titleStack's inner DockPanel.
  let out = source.slice(0, actionBar.start) + source.slice(actionBar.end);
  const { nodes: n2 } = parse(out);
  const ts2 = findByName(n2, 'DetailsHeroHeaderStack');
  const innerDock = nonPropChildren(ts2).find(c => c.tag === 'DockPanel');
  if (!innerDock) return source;
  out = out.slice(0, innerDock.openEnd) + '\n' + updateOpeningTag(actionXml, { 'DockPanel.Dock': 'Right' }) + out.slice(innerDock.openEnd);
  return out;
}

/**
 * Pre-normalize Tatterspire Details: hoist the LocalScrimBrush full-bleed Border outside DetailsHeroHeaderStack
 * so DetailsPlayersInGamePillHost + Title + Actions all sit cleanly inside the scrim band.
 */
function preprocessTatterspireDetails(source, prefix) {
  if (prefix !== 'Details') return source;
  const { nodes } = parse(source);
  const ts = findByName(nodes, 'DetailsHeroHeaderStack');
  if (!ts) return source;
  const tsChildren = nonPropChildren(ts);
  const scrimBorder = tsChildren.find(c => c.tag === 'Border' && c.attrs.Background === '{DynamicResource LocalScrimBrush}');
  if (!scrimBorder) return source;
  const pill = tsChildren.find(c => nodeName(c) === 'DetailsPlayersInGamePillHost');
  const innerDock = nonPropChildren(scrimBorder).find(c => c.tag === 'DockPanel');
  if (!pill || !innerDock) return source;

  const actionBox = findActionBox(nodes, prefix);
  if (!actionBox || !isAncestor(innerDock, actionBox)) return source;

  const actionXml = cleanActionBoxXml(source.slice(actionBox.start, actionBox.end));
  const dockWithoutAction = source.slice(innerDock.start, actionBox.start) + source.slice(actionBox.end, innerDock.end);
  const pillXml = source.slice(pill.start, pill.end);
  const newTitleStack = `<StackPanel x:Name="DetailsHeroHeaderStack">\n${pillXml}\n${dockWithoutAction}\n</StackPanel>`;
  const layout = buildHeroHeaderLayout(prefix, newTitleStack, actionXml, {});

  // Combine Margin from DetailsHeroHeaderStack (-28,0,-28,0) with LocalScrimBrush Border.
  const borderOpen = updateOpeningTag(source.slice(scrimBorder.start, scrimBorder.openEnd), {
    Margin: ts.attrs.Margin || null,
  });
  const replacement = `${borderOpen}\n${layout}\n</Border>`;
  return source.slice(0, ts.start) + replacement + source.slice(ts.end);
}

/**
 * Left (1) / Right (2) center the buttons on the game icon + title row itself, not on everything
 * stacked around it. Invisible mirrors in the actions host repeat what sits above/below that row
 * (the player-count pill, the HowLongToBeat bar under the buttons, any title companion under
 * {prefix}HeroHeaderStack), so both centers land on the same line. Idempotent.
 */
export function applyActionButtonsCentering(source, prefix) {
  const hostName = `${prefix}HeroActionsHost`;
  const stackName = `${prefix}HeroActionsStack`;
  const pillName = `${prefix}PlayersInGamePillHost`;
  const hltbName = `${prefix}HeroHltbHost`;
  const companionName = `${prefix}HeroTitleCompanion`;
  let out = source;
  let { nodes } = parse(out);
  if (!findByName(nodes, hostName) || findByName(nodes, stackName)) return out;

  const hltbOf = ns => {
    const bar = findByName(ns, 'HowLongToBeat_PluginProgressBar');
    return bar && isAncestor(findByName(ns, hostName), bar) ? bar.parent : null;
  };
  const edit = (node, updates) => {
    out = out.slice(0, node.start) + updateOpeningTag(out.slice(node.start, node.openEnd), updates) + out.slice(node.openEnd);
    ({ nodes } = parse(out));
  };

  // Buttons-and-bar grids ([StackPanel(buttons, HLTB), More, Edit]): give the bar its own row so
  // More and Edit stay on the Play button's line instead of centering over buttons + bar.
  let hltb = hltbOf(nodes);
  const column = hltb?.parent;
  const grid = column?.parent;
  if (column?.tag === 'StackPanel' && grid?.tag === 'Grid' && nodeName(grid) !== hostName
      && nonPropChildren(grid).some(c => nodeName(c) === 'PART_ButtonMoreActions')
      && !grid.children.some(c => c.tag === 'Grid.RowDefinitions')) {
    const barXml = updateOpeningTag(out.slice(hltb.start, hltb.end), { 'Grid.Row': '1' });
    const rows = '\n<Grid.RowDefinitions><RowDefinition Height="Auto" /><RowDefinition Height="Auto" /></Grid.RowDefinitions>';
    out = out.slice(0, grid.openEnd) + rows + out.slice(grid.openEnd, hltb.start)
      + out.slice(hltb.end, column.end) + '\n' + barXml + out.slice(column.end);
    ({ nodes } = parse(out));
    hltb = hltbOf(nodes);
  }

  const mirrorOf = (target, margin) => {
    const m = formatMargin(margin);
    return `        <Border Height="{Binding ActualHeight, ElementName=${target}}" Visibility="{Binding Visibility, ElementName=${target}}"${m ? ` Margin="${m}"` : ''} />`;
  };
  const above = [];
  const below = [];

  const pill = findByName(nodes, pillName);
  if (pill) above.push(mirrorOf(pillName, parseMargin(pill.attrs.Margin)));
  if (hltb) {
    if (!nodeName(hltb)) edit(hltb, { 'x:Name': hltbName });
    hltb = hltbOf(nodes);
    const [l, t, r, b] = parseMargin(hltb.attrs.Margin);
    above.push(mirrorOf(nodeName(hltb), [l, b, r, t]));
  }

  const titleHost = findByName(nodes, `${prefix}HeroTitleHost`);
  const titleParts = titleHost ? nonPropChildren(titleHost) : [];
  const stackIndex = titleParts.findIndex(c => nodeName(c) === `${prefix}HeroHeaderStack`);
  const companions = stackIndex < 0 ? 0 : titleParts.length - stackIndex - 1;
  for (let i = 0; i < companions; i++) {
    const name = `${companionName}${i || ''}`;
    const host = findByName(nodes, `${prefix}HeroTitleHost`);
    const parts = nonPropChildren(host);
    const part = parts[parts.length - companions + i];
    if (!nodeName(part)) edit(part, { 'x:Name': name });
    const current = nonPropChildren(findByName(nodes, `${prefix}HeroTitleHost`)).at(i - companions);
    const [l, t, r, b] = parseMargin(current.attrs.Margin);
    below.push(mirrorOf(nodeName(current), [l, b, r, t]));
  }

  const host = findByName(nodes, hostName);
  const boxes = nonPropChildren(host);
  const first = boxes[0].start;
  const last = boxes.at(-1).end;
  return out.slice(0, first)
    + `<StackPanel x:Name="${stackName}">\n${mirrorGroup(prefix, 'Top', above)}${out.slice(first, last)}\n${mirrorGroup(prefix, 'Bottom', below)}</StackPanel>`
    + out.slice(last);
}

/** Invisible spacers in the actions host, shown only for Left (1) / Right (2). */
function mirrorGroup(prefix, suffix, items) {
  return items.length ? `    <StackPanel x:Name="${prefix}HeroActionsMirror${suffix}" IsHitTestVisible="False">
        <StackPanel.Style>
            <Style TargetType="StackPanel">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <DataTrigger Binding="{Binding Tag, ElementName=${prefix}HeroHeaderLayout}" Value="1">
                        <Setter Property="Visibility" Value="Visible" />
                    </DataTrigger>
                    <DataTrigger Binding="{Binding Tag, ElementName=${prefix}HeroHeaderLayout}" Value="2">
                        <Setter Property="Visibility" Value="Visible" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </StackPanel.Style>
${items.join('\n')}
    </StackPanel>\n` : '';
}

/**
 * Left (1) puts the player-count pill over the buttons: the title block spans the whole header, so
 * the pill starts at its left edge, and the icon + title row (plus any companion under it) is inset
 * by the width of the actions column. Idempotent.
 */
export function applyActionButtonsPillOverButtons(source, prefix) {
  const rowName = `${prefix}HeroTitleRow`;
  const layoutName = `${prefix}HeroHeaderLayout`;
  let out = source;
  let { nodes } = parse(out);
  const titleHost = findByName(nodes, `${prefix}HeroTitleHost`);
  if (!titleHost || findByName(nodes, rowName)) return out;

  const style = out.slice(titleHost.start, titleHost.end);
  const spanned = style.replace(
    /(<DataTrigger Binding="\{Binding Tag, ElementName=\w+HeroHeaderLayout\}" Value="1">\s*<Setter Property="Grid\.Column" Value=")1("\s*\/>\s*<Setter Property="Grid\.ColumnSpan" Value=")2(")/,
    '$10$23$3'
  );
  if (spanned === style) throw new Error(`${prefix}HeroTitleHost has no Left (1) column trigger to widen`);
  out = out.slice(0, titleHost.start) + spanned + out.slice(titleHost.end);
  ({ nodes } = parse(out));

  const inset = suffix => `    <Border x:Name="${prefix}HeroTitleInset${suffix}" DockPanel.Dock="Left" Margin="0,0,18,0"
            Width="{Binding ActualWidth, ElementName=${prefix}HeroActionsHost}">
        <Border.Style>
            <Style TargetType="Border">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <DataTrigger Binding="{Binding Tag, ElementName=${layoutName}}" Value="1">
                        <Setter Property="Visibility" Value="Visible" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </Border.Style>
    </Border>`;
  const wrap = (node, name, suffix) => {
    out = out.slice(0, node.start) + `<DockPanel x:Name="${name}">\n${inset(suffix)}\n${out.slice(node.start, node.end)}\n</DockPanel>` + out.slice(node.end);
    ({ nodes } = parse(out));
  };

  const host = findByName(nodes, `${prefix}HeroTitleHost`);
  const companion = nonPropChildren(host).find(c => nodeName(c).startsWith(`${prefix}HeroTitleCompanion`));
  if (companion) wrap(companion, `${prefix}HeroTitleCompanionRow`, 'Companion');
  const stack = findByName(nodes, `${prefix}HeroHeaderStack`);
  const rows = stack ? nonPropChildren(stack).filter(c => nodeName(c) !== `${prefix}PlayersInGamePillHost`) : [];
  if (rows.length !== 1) throw new Error(`${prefix}HeroHeaderStack should hold the pill and one icon + title row, found ${rows.length} other element(s)`);
  wrap(rows[0], rowName, '');
  return out;
}

/**
 * The pill must never crowd the buttons under it: in Left (1) the title row is at least as tall as
 * the button row plus 6 above and below, so the pill (with its own bottom margin) always clears
 * Play, even in themes whose buttons are taller than the icon + title. Idempotent.
 */
export function applyActionButtonsPillGap(source, prefix) {
  const insetName = `${prefix}HeroTitleInset`;
  let out = source;
  let { nodes } = parse(out);
  let inset = findByName(nodes, insetName);
  if (!inset || inset.attrs.Height) return out;

  const buttonsRowOf = ns => {
    const actions = findByName(ns, `${prefix}HeroActionsHost`);
    const bar = findByName(ns, 'HowLongToBeat_PluginProgressBar');
    if (bar && isAncestor(actions, bar)) {
      const wrapper = bar.parent;
      const siblings = nonPropChildren(wrapper.parent);
      return siblings[siblings.indexOf(wrapper) - 1];
    }
    return nonPropChildren(findByName(ns, `${prefix}HeroActionsStack`))
      .find(c => !nodeName(c).startsWith(`${prefix}HeroActionsMirror`));
  };
  const edit = (node, updates) => {
    out = out.slice(0, node.start) + updateOpeningTag(out.slice(node.start, node.openEnd), updates) + out.slice(node.openEnd);
    ({ nodes } = parse(out));
  };

  let buttons = buttonsRowOf(nodes);
  if (!buttons) throw new Error(`${prefix}: no button row to keep the player-count pill clear of`);
  const buttonsName = nodeName(buttons) || `${prefix}HeroButtonsRow`;
  if (!nodeName(buttons)) edit(buttons, { 'x:Name': buttonsName });
  edit(findByName(nodes, insetName), { Margin: '0,6,18,6', Height: `{Binding ActualHeight, ElementName=${buttonsName}}` });
  // The taller row keeps the icon + title in its middle.
  edit(nonPropChildren(findByName(nodes, `${prefix}HeroTitleRow`)).at(-1), { VerticalAlignment: 'Center' });
  return out;
}

/**
 * A long title grows down from its first line. The icon, the buttons and the player-count pill stay where a
 * one-line title puts them, centered on that first line, and only what sits under the header moves down:
 * - {prefix}HeroTitleLine: hidden, zero-width one-line TextBlock in the icon + title row with the title's font,
 *   so its ActualHeight is the height of one title line.
 * - PART_TextDisplayName: bottom Margin minus (its height - one line), so its layout footprint is always one
 *   line and the extra lines draw below it. Never Stretch (its own height feeds the margin).
 * - {prefix}HeroTitleOverflow: spacer right under the icon + title row, as tall as those extra lines, so they
 *   never cover what follows; mirrored first in {prefix}HeroActionsMirrorBottom so Left/Right stay centered.
 * Replaces the older two-line {prefix}HeroTitleReserve. Every position (0-3). Idempotent.
 */
// Whole extra lines only (x = title height, y = one-line reference). Never "x - y": these margins feed back into the
// title's own height, which wobbles by a device pixel at fractional DPI and loops layout forever.
export const titleOverflowExpr = 'Max(0, (Round(x / Max(1, y)) - 1) * Round(y))';

export function applyActionButtonsTitleOverflow(source, prefix) {
  const t = 'PART_TextDisplayName';
  const lineName = `${prefix}HeroTitleLine`;
  const overflowName = `${prefix}HeroTitleOverflow`;
  const rowName = `${prefix}HeroTitleRow`;
  let out = source;
  let { nodes } = parse(out);
  if (!findByName(nodes, rowName) || !findByName(nodes, t)) return out;
  const reparse = () => ({ nodes } = parse(out));
  const eol = out.includes('\r\n') ? '\r\n' : '\n';

  // 1. One-line reference (drop the old two-line reserve).
  const reserve = findByName(nodes, `${prefix}HeroTitleReserve`);
  if (reserve) {
    let s = reserve.start;
    while (s > 0 && /[ \t]/.test(out[s - 1])) s--;
    if (out[s - 1] === '\n') s--;
    if (out[s - 1] === '\r') s--;
    out = out.slice(0, s) + out.slice(reserve.end);
    reparse();
  }
  // Top, never stretched by the row: its height must be exactly one line.
  const existingLine = findByName(nodes, lineName);
  if (existingLine && existingLine.attrs.VerticalAlignment !== 'Top') {
    out = out.slice(0, existingLine.start) + updateOpeningTag(out.slice(existingLine.start, existingLine.openEnd), { VerticalAlignment: 'Top' }) + out.slice(existingLine.openEnd);
    reparse();
  }
  if (!findByName(nodes, lineName)) {
    const row = findByName(nodes, rowName);
    if (row.tag !== 'DockPanel') throw new Error(`${rowName} should be a DockPanel`);
    const bind = p => `{Binding ${p}, ElementName=${t}}`;
    const line = `${eol}    <TextBlock x:Name="${lineName}" DockPanel.Dock="Left" VerticalAlignment="Top" Width="0" Text="A" TextWrapping="NoWrap" Visibility="Hidden" IsHitTestVisible="False" Focusable="False"
               FontFamily="${bind('FontFamily')}" FontSize="${bind('FontSize')}" FontWeight="${bind('FontWeight')}"
               FontStyle="${bind('FontStyle')}" FontStretch="${bind('FontStretch')}" LineHeight="${bind('LineHeight')}"
               LineStackingStrategy="${bind('LineStackingStrategy')}" Padding="${bind('Padding')}" Typography.Capitals="{Binding (Typography.Capitals), ElementName=${t}}" />`;
    out = out.slice(0, row.openEnd) + line + out.slice(row.openEnd);
    reparse();
  }

  // 2. One-line footprint (bottom Margin minus the extra lines). When the title shares a vertical StackPanel
  //    with other lines (subtitle, tagline), that StackPanel carries it, so those lines move down with the
  //    extra title lines instead of covering them. Otherwise the title and every echo layer of it (shadow,
  //    outline: Text bound to the title) carry it.
  //    Echo layers can be what the user sees (Emberline: transparent title, upper-cased copies on top), and
  //    upper case wraps sooner, so when the title and its echoes share an overlay Grid, that Grid
  //    ({prefix}HeroTitleText) is what gets measured and carries the footprint.
  const isEcho = n => n.tag === 'TextBlock' && /^\{Binding\s+(Path=)?Text,\s*ElementName=PART_TextDisplayName[,}]/.test(n.attrs.Text || '');
  const isFootprint = n => n.tag.endsWith('.Margin') && /ConverterParameter="[^"]* - Max\(0, [^"]*x[^"]*\)"/.test(out.slice(n.start, n.end));
  {
    const title = findByName(nodes, t);
    const box = title.parent;
    const kids = nonPropChildren(box);
    if (box.tag === 'Grid' && kids.some(isEcho) && kids.every(c => c === title || isEcho(c)) && !nodeName(box)) {
      out = out.slice(0, box.start) + updateOpeningTag(out.slice(box.start, box.openEnd), { 'x:Name': `${prefix}HeroTitleText` }) + out.slice(box.openEnd);
      reparse();
    }
  }
  const overlayOf = () => {
    const box = findByName(nodes, t).parent;
    return box.tag === 'Grid' && nonPropChildren(box).some(isEcho) && nodeName(box) ? box : null;
  };
  const measureName = nodeName(overlayOf()) || t;
  // A one-line overlay is taller than one line by its layers' vertical margins (a shadow nudged 2-3px):
  // that constant is not an extra line.
  const literalMargin = n => {
    const fp = n.children.find(isFootprint);
    return parseMargin(fp ? /ConverterParameter="([^"]*?) - Max/.exec(out.slice(fp.start, fp.end))[1] : n.attrs.Margin);
  };
  const overlay0 = overlayOf();
  const nudge = overlay0 ? Math.max(0, ...nonPropChildren(overlay0).map(c => { const m = literalMargin(c); return m[1] + m[3]; })) : 0;
  // In parent units: scale (a literal LayoutTransform ScaleTransform) x (height - one-line height, at least MinHeight).
  const measured = findByName(nodes, measureName);
  const scaleNode = measured.children.find(c => c.tag.endsWith('.LayoutTransform'))?.children.find(c => c.tag === 'ScaleTransform');
  const scale = Number(scaleNode?.attrs.ScaleY ?? 1);
  if (!Number.isFinite(scale)) throw new Error(`${prefix}: ${measureName} LayoutTransform ScaleY must be a literal`);
  const minH = /^[\d.]+$/.test(measured.attrs.MinHeight || '') ? Number(measured.attrs.MinHeight) : 0;
  // The same, less the overlay nudge, with a title block's MinHeight and LayoutTransform scale.
  const lines = `Round(${nudge ? `(x - ${nudge})` : 'x'} / Max(1, y))`;
  let inner = minH
    ? `${minH + 0.5} &lt; x ? ${lines} * Round(y) - Max(Round(y), ${minH}) : 0`
    : `(${lines} - 1) * Round(y)`;
  if (scale !== 1) inner = `${scale} * (${inner})`;
  const extraExpr = nudge || minH || scale !== 1 ? `Max(0, ${inner})` : titleOverflowExpr;
  const marginBlock = (tag, l, top, r, b) => `<${tag}.Margin>
    <MultiBinding Converter="{StaticResource MathConverter}" ConverterParameter="${l},${top},${r},${b} - ${extraExpr}">
        <Binding Path="ActualHeight" ElementName="${measureName}" />
        <Binding Path="ActualHeight" ElementName="${lineName}" />
    </MultiBinding>
</${tag}.Margin>`.replace(/\n/g, eol);
  const targetsOf = () => {
    const title = findByName(nodes, t);
    const row = findByName(nodes, rowName);
    for (let cur = title; cur.parent?.tag && cur.parent !== row; cur = cur.parent) {
      const p = cur.parent;
      if (p.tag === 'StackPanel' && p.attrs.Orientation !== 'Horizontal' && nonPropChildren(p).length > 1) return [p];
    }
    const overlay = overlayOf();
    if (overlay) return [overlay];
    return nodes.filter(n => n === title || isEcho(n));
  };
  // Drop footprints that are misplaced or out of date (restoring the literal Margin they replaced).
  for (;;) {
    const targets = targetsOf();
    const stale = nodes.find(n => isFootprint(n) && (!targets.includes(n.parent)
      || out.slice(n.start, n.end) !== marginBlock(n.parent.tag, ...(/ConverterParameter="([^"]*?) - Max/.exec(out.slice(n.start, n.end))[1].split(',')))));
    if (!stale) break;
    const literal = /ConverterParameter="([^"]*?) - Max/.exec(out.slice(stale.start, stale.end))[1];
    let s = stale.start;
    while (s > 0 && /[ \t]/.test(out[s - 1])) s--;
    if (out[s - 1] === '\n') s--;
    if (out[s - 1] === '\r') s--;
    const owner = stale.parent;
    out = out.slice(0, owner.start)
      + updateOpeningTag(out.slice(owner.start, owner.openEnd), { Margin: literal === '0,0,0,0' ? null : literal })
      + out.slice(owner.openEnd, s) + out.slice(stale.end);
    reparse();
  }
  for (let target = targetsOf().find(n => !n.children.some(isFootprint)); target; target = targetsOf().find(n => !n.children.some(isFootprint))) {
    if (target.attrs.Margin && !/^[\d.,\s-]+$/.test(target.attrs.Margin)) throw new Error(`${prefix}: ${nodeName(target) || target.tag} Margin must be a literal, found ${target.attrs.Margin}`);
    const [l, top, r, b] = parseMargin(target.attrs.Margin);
    const updates = { Margin: null };
    // A target whose own height feeds its Margin (the title, or the overlay Grid): never let the row stretch it.
    if (nodeName(target) === measureName && (!target.attrs.VerticalAlignment || target.attrs.VerticalAlignment === 'Stretch')) updates.VerticalAlignment = 'Top';
    let open = updateOpeningTag(out.slice(target.start, target.openEnd), updates);
    const margin = marginBlock(target.tag, l, top, r, b);
    if (target.selfClosing) {
      open = open.replace(/\s*\/>$/, '>');
      out = out.slice(0, target.start) + open + eol + margin + eol + `</${target.tag}>` + out.slice(target.end);
    } else {
      out = out.slice(0, target.start) + open + eol + margin + out.slice(target.openEnd);
    }
    reparse();
  }

  // 3. Room for the extra lines, right under the icon + title row (rewritten when the measured element changes).
  const spacer = `<Border x:Name="${overflowName}" IsHitTestVisible="False">
    <Border.Height>
        <MultiBinding Converter="{StaticResource MathConverter}" ConverterParameter="${extraExpr}">
            <Binding Path="ActualHeight" ElementName="${measureName}" />
            <Binding Path="ActualHeight" ElementName="${lineName}" />
        </MultiBinding>
    </Border.Height>
</Border>`.replace(/\n/g, eol);
  const existingSpacer = findByName(nodes, overflowName);
  if (existingSpacer && out.slice(existingSpacer.start, existingSpacer.end) !== spacer) {
    out = out.slice(0, existingSpacer.start) + spacer + out.slice(existingSpacer.end);
    reparse();
  } else if (!existingSpacer) {
    const row = findByName(nodes, rowName);
    if (row.parent?.tag !== 'StackPanel') throw new Error(`${rowName} should sit in a StackPanel, found ${row.parent?.tag}`);
    out = out.slice(0, row.end) + eol + spacer + out.slice(row.end);
    reparse();
  }

  // 4. Left / Right: the buttons mirror that room below them, so they stay on the first line.
  const mirrorName = `${prefix}HeroTitleOverflowMirror`;
  if (!findByName(nodes, mirrorName)) {
    const mirror = `        <Border x:Name="${mirrorName}" Height="{Binding ActualHeight, ElementName=${overflowName}}" />`;
    const bottom = findByName(nodes, `${prefix}HeroActionsMirrorBottom`);
    if (bottom) {
      const firstKid = nonPropChildren(bottom)[0];
      const at = firstKid ? firstKid.start : bottom.closeStart;
      out = out.slice(0, at) + mirror.trimStart() + eol + (firstKid ? '        ' : '') + out.slice(at);
    } else {
      const stack = findByName(nodes, `${prefix}HeroActionsStack`);
      if (!stack) throw new Error(`${prefix}HeroActionsStack is missing; run applyActionButtonsCentering first`);
      out = out.slice(0, stack.closeStart) + mirrorGroup(prefix, 'Bottom', [mirror]).replace(/\n/g, eol) + out.slice(stack.closeStart);
    }
  }
  return out;
}

/**
 * A header anchored Bottom or Center beside the cover would climb when its title wraps. The anchored element
 * hands the extra height back (negative bottom margin), so it and the cover lay out as with a one-line title,
 * and the row around them takes the same height as bottom margin, pushing the page down. Idempotent.
 */
export function applyActionButtonsTitleAnchor(source, prefix) {
  const spacer = `${prefix}HeroTitleOverflow`;
  const eol = source.includes(String.fromCharCode(13, 10)) ? String.fromCharCode(13, 10) : String.fromCharCode(10);
  let anchor = findByName(parse(source).nodes, `${prefix}HeroHeaderLayout`);
  while (anchor && !(/^(Bottom|Center)$/.test(anchor.attrs?.VerticalAlignment || '')
      && anchor.parent?.tag === 'DockPanel' && nonPropChildren(anchor.parent).length > 1)) {
    anchor = anchor.parent;
  }
  if (!anchor) return source;
  const row = anchor.parent;
  const bound = node => node.children.some(c => c.tag === `${node.tag}.Margin`
    && source.slice(c.start, c.end).includes(`ElementName="${spacer}"`));
  if (bound(anchor)) return source;

  const withMargin = (node, sign) => {
    const open = source.slice(node.start, node.openEnd);
    const indent = /[ 	]*$/.exec(source.slice(0, node.start))[0];
    const [l, t, r, b] = parseMargin(node.attrs?.Margin);
    const block = [
      `${indent}    <${node.tag}.Margin>`,
      `${indent}        <MultiBinding Converter="{StaticResource MathConverter}" ConverterParameter="${l},${t},${r},${b} ${sign} x">`,
      `${indent}            <Binding Path="ActualHeight" ElementName="${spacer}" />`,
      `${indent}        </MultiBinding>`,
      `${indent}    </${node.tag}.Margin>`,
    ].join(eol);
    return { start: node.start, end: node.openEnd, text: setAttr(open, 'Margin', null) + eol + block };
  };

  let out = source;
  for (const edit of [withMargin(anchor, '-'), withMargin(row, '+')].sort((a, b) => b.start - a.start)) {
    out = out.slice(0, edit.start) + edit.text + out.slice(edit.end);
  }
  return out;
}

/**
 * Apply standardized 4-position GameActionButtonsPosition layout (0 Bottom, 1 Left, 2 Right default, 3 Top)
 * to a DetailsViewGameOverview.xaml or GridViewGameOverview.xaml string. Idempotent.
 */
export function applyActionButtonsPosition(source, prefix) {
  if (!prefix) {
    if (source.includes('DetailsOverviewBody')) prefix = 'Details';
    else if (source.includes('GridOverviewBody')) prefix = 'Grid';
    else throw new Error('Could not infer view prefix (Details or Grid)');
  }
  const centered = applyActionButtonsCentering(applyActionButtonsLayout(source, prefix), prefix);
  const wrapped = applyActionButtonsTitleOverflow(applyActionButtonsPillGap(applyActionButtonsPillOverButtons(centered, prefix), prefix), prefix);
  const gapped = applyActionButtonsTitleAnchor(wrapped, prefix);
  return prefix === 'Grid' ? applyGridLeftCloseButton(gapped) : gapped;
}

/**
 * Grid view, Left (1): the compact-banner close X leaves the spot beside the title and sits left of the
 * Play button (first item of the title row, before the actions-width inset). The actions host and every
 * title inset shift right by the X slot (38 = 28 + 10) so Play and the title still line up. Idempotent.
 */
export function applyGridLeftCloseButton(source) {
  if (!source.includes('x:Name="InlineSidePanelCloseButton"')) return source;
  const installed = source.includes('x:Name="LeftSidePanelCloseButton"');
  const eol = source.includes('\r\n') ? '\r\n' : '\n';
  const layout = 'GridHeroHeaderLayout';
  const tagIs1 = `<Condition Binding="{Binding Tag, ElementName=${layout}}" Value="1" />`;
  const mathVisible = '{Binding Tag, ElementName=SidePanelCloseButton, Converter={StaticResource MathConverter}, ConverterParameter=\'x &lt; 120 ? `Visible` : `Collapsed`\'}';
  let out = source;

  if (!installed) {
  // 1. Original X: hidden in Left (1).
  const inline = findByName(parse(out).nodes, 'InlineSidePanelCloseButton');
  const btn = out.slice(inline.start, inline.end);
  const hidden = `<DataTrigger Binding="{Binding Tag, ElementName=${layout}}" Value="1"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>`;
  const patched = btn.replace(/<\/Style\.Triggers>/, `${hidden}</Style.Triggers>`);
  if (patched === btn) throw new Error('InlineSidePanelCloseButton has no Style.Triggers to extend');
  out = out.slice(0, inline.start) + patched + out.slice(inline.end);

  // 2. Left X: first child of the title row.
  const row = findByName(parse(out).nodes, 'GridHeroTitleRow');
  if (!row) throw new Error('GridHeroTitleRow missing: run the pill-over-buttons layout first');
  const left = `<Button x:Name="LeftSidePanelCloseButton" DockPanel.Dock="Left" HorizontalAlignment="Left" VerticalAlignment="Center"
        Margin="0,0,10,0" Width="28" Height="28" Padding="0" Focusable="False" Cursor="Hand"
        ToolTip="{DynamicResource LOCCloseLabel}" Command="{MainViewModel CloseGameSideBarCommand}"
        Template="{Binding Template, ElementName=SidePanelCloseButton}">
    <Button.Style>
        <Style TargetType="Button" BasedOn="{StaticResource {x:Type Button}}">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        ${tagIs1}
                        <Condition Binding="${mathVisible}" Value="Visible" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        ${tagIs1}
                        <Condition Binding="{Settings ShowBackgroundImageOnWindow}" Value="True" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
            </Style.Triggers>
        </Style>
    </Button.Style>
    <Button.RenderTransform>
        <TranslateTransform Y="{Binding ContentVerticalOffset, ElementName=PART_ScrollViewHost}" />
    </Button.RenderTransform>
</Button>`.replace(/\r?\n/g, eol);
  out = out.slice(0, row.openEnd) + eol + left + out.slice(row.openEnd);
  }

  // 3. Play shifts by the X slot (38 = 28 + 10) only while the X is visible, so a hidden X leaves no gap.
  // The X sits in the title row ahead of the insets, so the insets need no shift (undo the first version).
  for (const name of ['GridHeroTitleInset', 'GridHeroTitleInsetCompanion']) {
    const node = findByName(parse(out).nodes, name);
    if (!node) continue;
    const tag = out.slice(node.start, node.openEnd).replace(/Margin="38,(0|6),18,(0|6)"/, 'Margin="0,$1,18,$2"');
    out = out.slice(0, node.start) + tag + out.slice(node.openEnd);
  }
  const host = findByName(parse(out).nodes, 'GridHeroActionsHost');
  let hostXml = out.slice(host.start, host.end).replace('Value="38,0,18,0"', 'Value="0,0,18,0"');
  if (!hostXml.includes('ElementName=LeftSidePanelCloseButton')) {
    const slot = `<DataTrigger Binding="{Binding Visibility, ElementName=LeftSidePanelCloseButton}" Value="Visible"><Setter Property="Margin" Value="38,0,18,0" /></DataTrigger>`;
    const withSlot = hostXml.replace(/<\/Style\.Triggers>/, `${slot}</Style.Triggers>`);
    if (withSlot === hostXml) throw new Error('GridHeroActionsHost has no Style.Triggers to extend');
    hostXml = withSlot;
  }
  out = out.slice(0, host.start) + hostXml + out.slice(host.end);

  // 4. Opaque plate under every close X (all three share SidePanelCloseButton's template), so it never
  // mixes with the art behind it.
  const corner = findByName(parse(out).nodes, 'SidePanelCloseButton');
  if (corner) {
    const cornerXml = out.slice(corner.start, corner.end);
    const filled = cornerXml.replace(/(<Button\.Template>\s*<ControlTemplate[^>]*>\s*<Grid )Background="Transparent"/, '$1Background="{DynamicResource PopupBackgroundBrush}"');
    out = out.slice(0, corner.start) + filled + out.slice(corner.end);
  }
  return out;
}

function applyActionButtonsLayout(source, prefix) {
  const layoutName = `${prefix}HeroHeaderLayout`;
  if (source.includes(`x:Name="${layoutName}"`) && source.includes(`{DynamicResource ${actionButtonsPositionKey}}`)) {
    return source;
  }

  let out = source;
  out = preprocessSubway360(out, prefix);
  out = preprocessLaunchpadDetails(out, prefix);
  out = preprocessTatterspireDetails(out, prefix);
  if (out.includes(`x:Name="${layoutName}"`)) return out;

  const { nodes } = parse(out);
  const titleStack = findByName(nodes, `${prefix}HeroHeaderStack`);
  const actionBox = findActionBox(nodes, prefix);
  if (!titleStack || !actionBox) {
    throw new Error(`Missing ${prefix}HeroHeaderStack (${!!titleStack}) or action box (${!!actionBox})`);
  }

  const isGrid = prefix === 'Grid';
  const OUTER_ATTRS = ['Margin', 'MaxWidth', 'Grid.Row', 'Grid.Column', 'Grid.RowSpan', 'Grid.ColumnSpan', 'DockPanel.Dock', 'Panel.ZIndex', 'VerticalAlignment'];

  // ---------------------------------------------------------------------------
  // CASE A: actionBox is INSIDE titleStack (e.g. inside titleStack's inner DockPanel)
  // ---------------------------------------------------------------------------
  if (isAncestor(titleStack, actionBox)) {
    const innerDock = actionBox.parent;
    const coverSibling = nonPropChildren(innerDock).find(c =>
      c !== actionBox && (nodeName(c) === 'PART_ImageCover' || hasDesc(c, x => nodeName(x) === 'PART_ImageCover'))
    );

    const outerAttrs = {};
    const titleStrip = {};
    for (const k of OUTER_ATTRS) {
      if (titleStack.attrs[k] !== undefined) {
        outerAttrs[k] = titleStack.attrs[k];
        titleStrip[k] = null;
      }
    }
    if (isGrid) titleStrip['Panel.ZIndex'] = '2';

    const actionXml = cleanActionBoxXml(out.slice(actionBox.start, actionBox.end));

    // Cut actionBox (and coverSibling if present) out of titleStack cleanly.
    const removals = [actionBox];
    let coverXml = '';
    if (coverSibling) {
      coverXml = out.slice(coverSibling.start, coverSibling.end);
      removals.push(coverSibling);
    }
    removals.sort((a, b) => b.start - a.start);
    let cleanTitleStack = out.slice(titleStack.start, titleStack.end);
    for (const r of removals) {
      cleanTitleStack = cleanTitleStack.slice(0, r.start - titleStack.start) + cleanTitleStack.slice(r.end - titleStack.start);
    }
    cleanTitleStack = updateOpeningTag(cleanTitleStack, titleStrip);

    let replacement;
    if (coverSibling) {
      // Lift cover into an outer DockPanel beside HeroHeaderLayout so Cover stays on the edge.
      const dockAttrs = [];
      for (const [k, v] of Object.entries(outerAttrs)) {
        if (v !== null && v !== undefined && v !== '') dockAttrs.push(`${k}="${v}"`);
      }
      const layout = buildHeroHeaderLayout(prefix, cleanTitleStack, actionXml, { VerticalAlignment: 'Bottom' });
      replacement = `<DockPanel${dockAttrs.length ? ' ' + dockAttrs.join(' ') : ''}>\n${coverXml}\n${layout}\n</DockPanel>`;
    } else {
      replacement = buildHeroHeaderLayout(prefix, cleanTitleStack, actionXml, outerAttrs);
    }

    return out.slice(0, titleStack.start) + replacement + out.slice(titleStack.end);
  }

  // ---------------------------------------------------------------------------
  // CASE B: actionBox is OUTSIDE titleStack; find their lowest common ancestor
  // ---------------------------------------------------------------------------
  let lca = titleStack.parent;
  while (lca && !isAncestor(lca, actionBox)) lca = lca.parent;
  if (!lca) throw new Error(`Could not find common ancestor of ${prefix}HeroHeaderStack and action box`);

  const branchOf = (anc, desc) => {
    let cur = desc;
    while (cur && cur.parent !== anc) cur = cur.parent;
    return cur;
  };
  const titleBranch = branchOf(lca, titleStack);
  const actionBranch = branchOf(lca, actionBox);
  const siblings = nonPropChildren(lca);
  const ti = siblings.indexOf(titleBranch);
  const ai = siblings.indexOf(actionBranch);
  const lo = Math.min(ti, ai);
  const hi = Math.max(ti, ai);
  const between = siblings.slice(lo + 1, hi);

  // Special B1: Chakram Details (actionBranch is a DockPanel holding [Cover(Dock=Left), Actions])
  if (actionBranch.tag === 'DockPanel' && hasDesc(actionBranch, x => nodeName(x) === 'PART_ImageCover')) {
    const coverChild = nonPropChildren(actionBranch).find(c => nodeName(c) === 'PART_ImageCover' || hasDesc(c, x => nodeName(x) === 'PART_ImageCover'));
    const coverXml = out.slice(coverChild.start, coverChild.end);
    const actionXml = cleanActionBoxXml(out.slice(actionBox.start, actionBox.end));
    const cleanTitle = updateOpeningTag(out.slice(titleBranch.start, titleBranch.end), {
      Margin: null,
      ...(isGrid ? { 'Panel.ZIndex': '2' } : {}),
    });
    const layout = buildHeroHeaderLayout(prefix, cleanTitle, actionXml, { VerticalAlignment: 'Center' });
    const replacement = `<DockPanel>\n${coverXml}\n${layout}\n</DockPanel>`;
    return out.slice(0, siblings[lo].start) + replacement + out.slice(siblings[hi].end);
  }

  // Special B2: lca is a DockPanel (e.g. Subway360 Details/Grid, Shade/Hallowtide/Fernscroll Details)
  if (lca.tag === 'DockPanel') {
    const coverInLca = siblings.find(c => c !== titleBranch && c !== actionBranch && (nodeName(c) === 'PART_ImageCover' || hasDesc(c, x => nodeName(x) === 'PART_ImageCover')));
    const actionXml = cleanActionBoxXml(out.slice(actionBox.start, actionBox.end));
    const cleanTitle = updateOpeningTag(out.slice(titleStack.start, titleStack.end), {
      Margin: null,
      VerticalAlignment: null,
      'DockPanel.Dock': null,
      ...(isGrid ? { 'Panel.ZIndex': '2' } : {}),
    });

    if (!coverInLca && siblings.length === 2) {
      // Replace the entire DockPanel with HeroHeaderLayout, preserving DockPanel's outer attrs.
      const outerAttrs = {};
      for (const k of OUTER_ATTRS) {
        if (lca.attrs[k] !== undefined) outerAttrs[k] = lca.attrs[k];
      }
      const replacement = buildHeroHeaderLayout(prefix, cleanTitle, actionXml, outerAttrs);
      return out.slice(0, lca.start) + replacement + out.slice(lca.end);
    }

    // DockPanel also contains Cover (e.g. Fernscroll Details): keep Cover in DockPanel, replace [actionBranch, titleBranch] with HeroHeaderLayout.
    const layout = buildHeroHeaderLayout(prefix, cleanTitle, actionXml, { VerticalAlignment: titleBranch.attrs.VerticalAlignment || 'Bottom' });
    return out.slice(0, siblings[lo].start) + layout + out.slice(siblings[hi].end);
  }

  // Standard B3: siblings inside a vertical StackPanel or Grid (including Overworld Grid splash,
  // ColdSeat Grid rows, Hallowtide Grid divider, and Shade/Primo/Chakram/Fluence Grid covers).
  const keepInsideTitle = [];
  const moveAfterLayout = [];
  for (const b of between) {
    const isCover = nodeName(b) === 'PART_ImageCover' || hasDesc(b, x => nodeName(x) === 'PART_ImageCover');
    const isDivider = b.tag === 'Control' || b.tag === 'Border';
    if (isCover || isDivider) {
      moveAfterLayout.push(out.slice(b.start, b.end));
    } else {
      // Decorative title companion (Overworld Grid's rotated completion-status splash Grid)
      keepInsideTitle.push(out.slice(b.start, b.end));
    }
  }

  const outerAttrs = {};
  for (const k of ['MaxWidth', 'Grid.Row', 'Grid.Column', 'Grid.RowSpan', 'Grid.ColumnSpan', 'DockPanel.Dock', 'Panel.ZIndex', 'VerticalAlignment']) {
    if (titleBranch.attrs[k] !== undefined) outerAttrs[k] = titleBranch.attrs[k];
  }

  // Merge outer Margin: top/left from first element, bottom from last element (preserving spacing to OverviewBody,
  // while discarding old inter-title-and-actions spacing and ColdSeat Grid's legacy 34px right inset).
  const tm = parseMargin(titleBranch.attrs.Margin);
  const am = parseMargin(actionBranch.attrs.Margin);
  const rightMargin = (isGrid && tm[2] === 34 && am[2] === 0) ? 0 : Math.max(tm[2], am[2]);
  const combinedMargin = formatMargin([tm[0], tm[1], rightMargin, am[3]]);
  if (combinedMargin) outerAttrs.Margin = combinedMargin;

  // Clean titleBranch opening tag (preserving HorizontalAlignment="Left" on CallingCard's title stack!).
  const cleanTitle = updateOpeningTag(out.slice(titleBranch.start, titleBranch.end), {
    Margin: null,
    MaxWidth: null,
    'Grid.Row': null,
    'Grid.Column': null,
    'Grid.RowSpan': null,
    'Grid.ColumnSpan': null,
    'DockPanel.Dock': null,
    VerticalAlignment: null,
    ...(isGrid ? { 'Panel.ZIndex': '2' } : {}),
  });
  const titleInnerXml = [cleanTitle, ...keepInsideTitle].join('\n');
  const actionXml = cleanActionBoxXml(out.slice(actionBox.start, actionBox.end));

  const layout = buildHeroHeaderLayout(prefix, titleInnerXml, actionXml, outerAttrs);
  const replacement = moveAfterLayout.length ? [layout, ...moveAfterLayout].join('\n') : layout;
  return out.slice(0, siblings[lo].start) + replacement + out.slice(siblings[hi].end);
}

// CLI execution
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const args = process.argv.slice(2);
  let files = [];
  if (args.includes('--all')) {
    const repoRoot = fileURLToPath(new URL('..', import.meta.url));
    const exts = JSON.parse(readFileSync(join(repoRoot, 'src/extensions.json'), 'utf8')).extensions
      .filter(e => e.kind === 'theme');
    for (const ext of exts) {
      files.push(join(repoRoot, ext.dir, 'src/Views/DetailsViewGameOverview.xaml'));
      files.push(join(repoRoot, ext.dir, 'src/Views/GridViewGameOverview.xaml'));
    }
  } else {
    files = args;
  }
  let changed = 0;
  for (const file of files) {
    const prefix = basename(file).startsWith('Grid') ? 'Grid' : 'Details';
    const before = readFileSync(file, 'utf8');
    const after = applyActionButtonsPosition(before, prefix);
    if (after !== before) {
      writeFileSync(file, after, 'utf8');
      changed++;
    }
  }
  console.log(`Updated ${changed} of ${files.length} overview file(s).`);
}
