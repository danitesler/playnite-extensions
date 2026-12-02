#!/usr/bin/env node
// Applies the repo plugin integration standard (docs/themes/plugin-integration.md) to one or more themes.
// Usage:
//   node scripts/apply-plugin-standards.mjs --keys shade,slipstream
//   node scripts/apply-plugin-standards.mjs --all
import { execFileSync } from 'node:child_process';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  buildDuplicateHiderMediaBlock,
  buildPluginCommonBlock,
  copyDuplicateHiderIcons,
  inferThemePluginPalette,
  injectPluginIntegrations,
  normalizeSteamSkeletonTemplate,
  patchDetailsViewItemTemplatePlugins,
  patchGridViewItemTemplatePlugins,
  patchTabControlHeaderOnly,
  patchTopPanelPlugins,
} from './lib/theme-plugins.mjs';

const repoRoot = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const args = process.argv.slice(2);
let keyFilter = null;
let runAll = false;
for (let i = 0; i < args.length; i++) {
  if (args[i] === '--all') runAll = true;
  else if (args[i] === '--keys' && args[i + 1]) {
    keyFilter = new Set(args[++i].split(',').map(s => s.trim().toLowerCase()).filter(Boolean));
  } else if (args[i].startsWith('--keys=')) {
    keyFilter = new Set(args[i].slice(7).split(',').map(s => s.trim().toLowerCase()).filter(Boolean));
  }
}

if (!runAll && (!keyFilter || keyFilter.size === 0)) {
  console.error('Usage: node scripts/apply-plugin-standards.mjs --keys <k1,k2,...> | --all');
  process.exit(1);
}

const index = JSON.parse(readFileSync(join(repoRoot, 'src/extensions.json'), 'utf8'));
const themes = index.extensions.filter(
  e => e.kind === 'theme' && e.key !== 'baylight' && (runAll || keyFilter.has(e.key.toLowerCase()))
);

function preserveEol(original, updated) {
  const crlf = original.includes('\r\n');
  const norm = updated.replace(/\r\n/g, '\n');
  return crlf ? norm.replace(/\n/g, '\r\n') : norm;
}

function writeIfChanged(filePath, content) {
  const prev = existsSync(filePath) ? readFileSync(filePath, 'utf8') : '';
  const next = prev ? preserveEol(prev, content) : content;
  if (prev !== next) {
    writeFileSync(filePath, next, 'utf8');
    return true;
  }
  return false;
}

function patchConstants(filePath) {
  const raw = readFileSync(filePath, 'utf8');
  let out = raw;
  const needDH = !out.includes('x:Key="ShowDuplicateHiderIcons"');
  const needGP = !out.includes('x:Key="ShowGridPlayerCount"');
  if (!needDH && !needGP) return false;
  const additions = [];
  if (needDH) additions.push('    <sys:Boolean x:Key="ShowDuplicateHiderIcons">True</sys:Boolean>');
  if (needGP) additions.push('    <sys:Boolean x:Key="ShowGridPlayerCount">True</sys:Boolean>');
  const addBlock = '\n' + additions.join('\n');
  const gaRe = /(<sys:Boolean\s+x:Key="ShowGameActivity">[^<]*<\/sys:Boolean>)/;
  if (gaRe.test(out)) {
    out = out.replace(gaRe, `$1${addBlock}`);
  } else {
    out = out.replace(/<\/ResourceDictionary>/, `${addBlock}\n</ResourceDictionary>`);
  }
  return writeIfChanged(filePath, out);
}

function patchCustomThemeModifierYaml(filePath) {
  if (!existsSync(filePath)) return false;
  const raw = readFileSync(filePath, 'utf8');
  const eol = raw.includes('\r\n') ? '\r\n' : '\n';
  const lines = raw.split(/\r?\n/);

  const isGa = (l) => /^[ \t]*-[ \t]*"?ShowGameActivity"?[ \t]*:/.test(l);
  const isDh = (l) => /^[ \t]*-[ \t]*"?ShowDuplicateHiderIcons"?[ \t]*:/.test(l);
  const isGp = (l) => /^[ \t]*-[ \t]*"?ShowGridPlayerCount"?[ \t]*:/.test(l);
  const isPos = (l) => /^[ \t]*-[ \t]*"?GameDetailsPanePosition"?[ \t]*:/.test(l);

  const dhLine = lines.find(isDh) || '  - "ShowDuplicateHiderIcons": "Show launcher icons (DuplicateHider)"';
  const gpLine = lines.find(isGp) || '  - "ShowGridPlayerCount": "Show live player count in Grid View (NewsViewer)"';
  const filtered = lines.filter((l) => !isDh(l) && !isGp(l));

  const gaIdx = filtered.findIndex(isGa);
  if (gaIdx >= 0) {
    filtered.splice(gaIdx + 1, 0, dhLine, gpLine);
  } else {
    const gaLine = '  - "ShowGameActivity": "Show GameActivity summary"';
    const posIdx = filtered.findIndex(isPos);
    if (posIdx >= 0) {
      filtered.splice(posIdx + 1, 0, gaLine, dhLine, gpLine);
    } else {
      while (filtered.length > 0 && filtered[filtered.length - 1] === '') filtered.pop();
      filtered.push(gaLine, dhLine, gpLine, '');
    }
  }

  return writeIfChanged(filePath, filtered.join(eol));
}

function patchCommon(filePath, palette) {
  const raw = readFileSync(filePath, 'utf8');
  const block = buildPluginCommonBlock(palette);
  let out;
  const markerRe = /<!-- PLUGIN-INTEGRATION:START -->[\s\S]*?<!-- PLUGIN-INTEGRATION:END -->/;
  if (markerRe.test(raw)) {
    out = raw.replace(markerRe, block);
  } else {
    out = raw.replace(/<\/ResourceDictionary>\s*$/, `\n    ${block}\n</ResourceDictionary>\n`);
  }
  out = normalizeSteamSkeletonTemplate(out);
  return writeIfChanged(filePath, out);
}

function patchMedia(filePath) {
  const raw = readFileSync(filePath, 'utf8');
  let out = raw;
  if (!out.includes('xmlns:sys=')) {
    out = out.replace(
      /(<ResourceDictionary\b[^>]*?)(>)/,
      '$1\n                    xmlns:sys="clr-namespace:System;assembly=mscorlib"$2'
    );
  }
  const block = buildDuplicateHiderMediaBlock();
  const markerRe = /<!-- DUPLICATE-HIDER-ICONS:START -->[\s\S]*?<!-- DUPLICATE-HIDER-ICONS:END -->/;
  if (markerRe.test(out)) {
    out = out.replace(markerRe, block);
  } else if (!out.includes('x:Key="DuplicateHider_Default_Icon"')) {
    out = out.replace(/<\/ResourceDictionary>\s*$/, `\n    ${block}\n</ResourceDictionary>\n`);
  }
  return writeIfChanged(filePath, out);
}

const errors = [];
let updated = 0;

for (const theme of themes) {
  const themeDir = join(repoRoot, theme.dir);
  const srcDir = join(themeDir, 'src');
  try {
    const detPath = join(srcDir, 'Views/DetailsViewGameOverview.xaml');
    const gridPath = join(srcDir, 'Views/GridViewGameOverview.xaml');
    const detRaw = readFileSync(detPath, 'utf8');
    const palette = inferThemePluginPalette(srcDir, detRaw);

    patchConstants(join(srcDir, 'Constants.template.xaml'));
    patchCustomThemeModifierYaml(join(srcDir, 'thememodifier.yaml'));
    patchCommon(join(srcDir, 'Common.xaml'), palette);
    copyDuplicateHiderIcons(srcDir, palette.isLight);
    patchMedia(join(srcDir, 'Media.xaml'));

    const topPath = join(srcDir, 'Views/TopPanel.xaml');
    writeIfChanged(topPath, patchTopPanelPlugins(readFileSync(topPath, 'utf8')));

    const tabPath = join(srcDir, 'DefaultControls/TabControl.xaml');
    if (existsSync(tabPath)) {
      writeIfChanged(tabPath, patchTabControlHeaderOnly(readFileSync(tabPath, 'utf8')));
    }

    const gridTilePath = join(srcDir, 'DerivedStyles/GridViewItemTemplate.xaml');
    writeIfChanged(gridTilePath, patchGridViewItemTemplatePlugins(readFileSync(gridTilePath, 'utf8'), palette));

    const detailsRowPath = join(srcDir, 'DerivedStyles/DetailsViewItemTemplate.xaml');
    const detailsRowPrev = existsSync(detailsRowPath) ? readFileSync(detailsRowPath, 'utf8') : null;
    writeIfChanged(detailsRowPath, patchDetailsViewItemTemplatePlugins(detailsRowPrev));

    // Patch the theme's live overview XAML directly (preserves all earlier theme-specific XAML/color-family patches).
    // New themes calling overview-generator.mjs writeOverviews() also invoke injectPluginIntegrations automatically.
    writeIfChanged(detPath, injectPluginIntegrations(readFileSync(detPath, 'utf8'), 'Details', srcDir));
    writeIfChanged(gridPath, injectPluginIntegrations(readFileSync(gridPath, 'utf8'), 'Grid', srcDir));

    updated++;
    console.log(`OK: ${theme.key} (${palette.isLight ? 'light' : 'dark'}, card=${palette.cardBg}, active=${palette.activeBg})`);
  } catch (err) {
    errors.push({ key: theme.key, message: err.message || String(err) });
    console.error(`ERR: ${theme.key}: ${err.message || err}`);
  }
}

console.log(`\nDone: ${updated} updated, ${errors.length} failed.`);
if (errors.length > 0) process.exit(1);
