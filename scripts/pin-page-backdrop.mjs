#!/usr/bin/env node
// Keeps a game page's painted layers still. A layer stretched over PageRoot is sized by the page, so every overview tab (each a
// different length) rescales or moves it. This wraps PageRoot's paint layers (the ones behind or just over HeroArt) in a viewport sized host that follows
// the scroll offset. Called by writeOverviews; run by hand for hand written overviews:
//   node scripts/pin-page-backdrop.mjs <overview.xaml> [...]
// tests/wpf/StaticBackgroundRegressionTests.ps1 checks the result.
import fs from 'node:fs';
import { pathToFileURL } from 'node:url';

const host = 'PinnedBackdrop';

// Direct child elements of the element whose start tag ends at `from`: [{ name, start, end }].
function children(xaml, from) {
  const token = /<!--[\s\S]*?-->|<\/?([\w:.]+)(?:\s+[\w:.]+\s*=\s*(?:"[^"]*"|'[^']*'))*\s*(\/?)>/g;
  token.lastIndex = from;
  const found = [];
  let depth = 0;
  let open = null;
  for (let match = token.exec(xaml); match; match = token.exec(xaml)) {
    const [text, name, selfClosing] = match;
    if (!name) continue;
    if (text.startsWith('</')) {
      if (depth === 0) break;
      depth -= 1;
      if (depth === 0) found.push({ ...open, end: token.lastIndex });
    } else {
      if (depth === 0) open = { name, start: match.index };
      if (!selfClosing) depth += 1;
      else if (depth === 0) found.push({ ...open, end: token.lastIndex });
    }
  }
  return found;
}

export function pinPageBackdrop(xaml) {
  if (xaml.includes(`x:Name="${host}"`)) return xaml;
  const root = /<Grid\b[^>]*x:Name="PageRoot"[^>]*>/.exec(xaml);
  if (!root) return xaml;
  const layers = [];
  let pastHero = false;
  for (const child of children(xaml, root.index + root[0].length)) {
    if (child.name.includes('.')) {
      if (child.name === 'Grid.RowDefinitions') return xaml;
      continue;
    }
    const body = xaml.slice(child.start, child.end);
    const startTag = body.slice(0, body.indexOf('>') + 1);
    const hero = /x:Name="Hero|PART_ImageBackground/.test(body);
    const page = /PART_HtmlDescription|GameDetailsMaxWidth|CloseGameSideBarCommand|LOCErrorNoGameSelected|EmptyGame/.test(body);
    // before the banner every layer is paint; after it only elements that say so
    const paint = !hero && !page && (!pastHero || /IsHitTestVisible="False"|Backdrop/.test(startTag));
    pastHero ||= hero;
    if (paint) layers.push(child);
    else if (layers.length) break;
  }
  if (!layers.length) return xaml;
  const start = layers[0].start;
  const end = layers[layers.length - 1].end;
  const lineStart = xaml.lastIndexOf('\n', start) + 1;
  const indent = /^[ \t]*/.exec(xaml.slice(lineStart))[0];
  const eol = xaml.includes('\r\n') ? '\r\n' : '\n';
  const open = [
    '<!-- Page layers stay put: sized to the viewport, never to the page, so switching overview tabs cannot rescale or move them. -->',
    `<Grid x:Name="${host}" VerticalAlignment="Top" Height="{Binding ViewportHeight, ElementName=PART_ScrollViewHost}" IsHitTestVisible="False">`,
    '    <Grid.RenderTransform>',
    '        <TranslateTransform Y="{Binding VerticalOffset, ElementName=PART_ScrollViewHost}" />',
    '    </Grid.RenderTransform>',
  ].join(eol + indent);
  return xaml.slice(0, start) + open + eol + indent + '    ' + xaml.slice(start, end) + eol + indent + '</Grid>' + xaml.slice(end);
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  for (const file of process.argv.slice(2)) {
    const before = fs.readFileSync(file, 'utf8');
    const after = pinPageBackdrop(before);
    if (after !== before) fs.writeFileSync(file, after);
    console.log(`${after === before ? 'unchanged' : 'pinned'} ${file}`);
  }
}
