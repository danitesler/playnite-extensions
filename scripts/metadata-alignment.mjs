// Puts every metadata caption on the baseline of its value. WPF has no baseline alignment across grid columns, so the
// offsets are measured in real WPF (tests/wpf/MetadataAlignmentRegressionTests.ps1 -Report) and stored per theme and
// view in scripts/data/metadata-alignment.json as the caption's VerticalAlignment and Margin. writeOverviews applies
// them after every regeneration.
//
// After changing a metadata font, size or row layout (repeat until the test passes, normally two rounds):
//   pwsh -STA -File tests/wpf/MetadataAlignmentRegressionTests.ps1 -Keys <key> -Report report.json
//   node scripts/metadata-alignment.mjs --calibrate report.json
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { findNamed, startTag } from './lib/xaml-elements.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const dataFile = join(root, 'scripts', 'data', 'metadata-alignment.json');
// The ThemeExtras status dropdown shares its caption with the native row. STATUS_DROP is how far the native value sits
// below the top of its row so that it, the caption and the dropdown text share a baseline; a negative value pushes the
// dropdown down instead. Neither element may leave the row upwards: the pane clips it.
const STATUS_DROP = 'CompletionStatusDrop';
const DEFAULT_DROP = 6;

function applyStatusDrop(xml, drop, top = Math.max(-drop, 0)) {
  const prefix = /Name="(\w+?)ExtrasStatusCell"/.exec(xml)?.[1];
  const cell = prefix === undefined ? null : findNamed(xml, `${prefix}ExtrasStatusCell`);
  if (!cell) return xml;
  const at = cell.text.indexOf('<Border', startTag(cell.text).length);
  const tag = startTag(cell.text, at);
  let text = cell.text.slice(0, at) + setAttribute(tag, 'Padding', `0,${Math.max(drop, 0)},0,0`) + cell.text.slice(at + tag.length);
  text = text.replace(/(<ComboBox Margin=)"[^"]*"/, `$1"0,${top},0,-4"`);
  return xml.slice(0, cell.start) + text + xml.slice(cell.end);
}
// TEXT_ROW_PADDING is set by hand ({"padding":"0,4"}) for a theme whose plain-text rows sit too close together. It goes
// on those rows only: chips and score art bring their own air.
const TEXT_ROW_PADDING = 'TextRowPadding';
const TEXT_ROWS = ['CompletionStatus', 'PlayTime', 'LastPlayed', 'RecentActivity', 'Added', 'ExtrasFavorite', 'ExtrasHidden',
  'Developers', 'Publishers', 'ReleaseDate', 'Series', 'AgeRating', 'Region', 'Library', 'Source', 'Version', 'InstallSize',
  'InstallDirectory'];

function applyTextRowPadding(xml, padding) {
  let out = xml;
  for (const field of TEXT_ROWS) {
    const row = findNamed(out, rowName(out, field));
    if (!row) continue;
    // An added ThemeExtras row is a named visibility wrapper around the cloned row box.
    const at = field.startsWith('Extras') ? row.text.indexOf('<Border ', startTag(row.text).length) : 0;
    if (at < 0) continue;
    const tag = startTag(row.text, at);
    const text = row.text.slice(0, at) + setAttribute(tag, 'Padding', padding) + row.text.slice(at + tag.length);
    out = out.slice(0, row.start) + text + out.slice(row.end);
  }
  return out;
}

const load = () => existsSync(dataFile) ? JSON.parse(readFileSync(dataFile, 'utf8')) : {};

function setAttribute(tag, name, value) {
  const re = new RegExp(`(\\s${name}=)"[^"]*"`);
  if (re.test(tag)) return tag.replace(re, `$1"${value}"`);
  return tag.replace(/^<[\w.:]+/, `$& ${name}="${value}"`);
}

// The caption is the first TextBlock or ContentControl element inside the row.
function captionAt(rowText) {
  const re = /<!--[\s\S]*?-->|<(TextBlock|ContentControl)(?=[\s/>])/g;
  re.lastIndex = startTag(rowText).length;
  // Some rows put the value first, so Playnite's value parts are never the caption.
  for (let match; (match = re.exec(rowText));) if (match[1] && !/\sx?:?Name="PART_/.test(startTag(rowText, match.index))) return match.index;
  return -1;
}

const rowName = (xml, field) => field.startsWith('Extras')
  ? `${/Name="(\w+?)ExtrasStatusCell"/.exec(xml)?.[1] ?? ''}${field}`
  : `PART_Elem${field}`;

export function applyMetadataAlignment(xml, entries) {
  // AccessText does not wrap by default, which cut long upper-cased captions off ("INSTALLATION FOLD").
  let out = xml.replace(/<AccessText (?![^>]*TextWrapping)(?=[^>]*StringToUpperCaseConverter)/g, '<AccessText TextWrapping="Wrap" ');
  for (const [field, entry] of Object.entries(entries ?? {})) {
    if (field === STATUS_DROP) {
      out = applyStatusDrop(out, entry.drop, entry.top);
      continue;
    }
    if (field === TEXT_ROW_PADDING) {
      out = applyTextRowPadding(out, entry.padding);
      continue;
    }
    const row = findNamed(out, rowName(out, field));
    if (!row) continue;
    const at = captionAt(row.text);
    if (at < 0) continue;
    const tag = startTag(row.text, at);
    let next = tag;
    if (entry.align) next = setAttribute(next, 'VerticalAlignment', entry.align);
    if (entry.margin) next = setAttribute(next, 'Margin', entry.margin);
    const text = row.text.slice(0, at) + next + row.text.slice(at + tag.length);
    out = out.slice(0, row.start) + text + out.slice(row.end);
  }
  return out;
}

const overviewPath = (dir, view) => join(root, 'src', 'themes', dir, 'src', 'Views', `${view}ViewGameOverview.xaml`);

export function applyToFile(file, data = load()) {
  const view = /^(Details|Grid)ViewGameOverview/.exec(basename(file))?.[1];
  const dir = basename(resolve(dirname(file), '..', '..'));
  const source = readFileSync(file, 'utf8');
  const result = applyMetadataAlignment(source, data[`${dir}/${view}`]);
  if (result !== source) writeFileSync(file, result);
  return result !== source;
}

// Turns one measurement report into new offsets. A centred or bottom-aligned caption is first pinned to the top, and
// its margin corrected on the next round, once the pinned position has been measured.
export function calibrate(rows, data) {
  const round = value => Math.round(value * 100) / 100;
  const touched = new Set();
  for (const row of rows.filter(r => r.state === 'extras' && r.field === 'CompletionStatus' && !r.stacked)) {
    const native = rows.find(r => r.dir === row.dir && r.view === row.view && r.field === row.field && r.state === 'native');
    if (Math.abs(row.delta) <= 1.5 || (native && Math.abs(native.delta) > 1.01)) continue;
    const key = `${row.dir}/${row.view}`;
    const current = data[key]?.[STATUS_DROP]?.drop ?? DEFAULT_DROP;
    // `top` is set by hand for a pane that cuts into its first row: the dropdown starts that far down.
    (data[key] ??= {})[STATUS_DROP] = { ...data[key]?.[STATUS_DROP], drop: Math.round(current + row.delta) };
    touched.add(key);
  }
  // A ThemeExtras twin shares its caption with the native row, so the native measurement decides where there is one.
  const hasNative = r => rows.some(n => n.state === 'native' && n.dir === r.dir && n.view === r.view && n.field === r.field);
  const measured = rows.filter(r => !(r.state === 'extras' && hasNative(r)));
  for (const row of measured) {
    if (row.stacked) continue;
    const pin = row.align === 'Center' || row.align === 'Bottom';
    const loose = ['ExtrasUserRating', 'ExtrasFavorite', 'ExtrasHidden'].includes(row.field) || row.state === 'extras';
    if (!pin && Math.abs(row.delta) <= (loose ? 1.5 : 0.75)) continue;
    const key = `${row.dir}/${row.view}`;
    const [left, top, right, bottom] = row.margin;
    const margin = [left, pin ? top : Math.round(top + row.delta), right, bottom].map(round).join(',');
    (data[key] ??= {})[row.field] = { align: 'Top', margin };
    touched.add(key);
  }
  return touched;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const [flag, report] = process.argv.slice(2);
  const data = load();
  let keys;
  if (flag === '--calibrate') {
    let rows = JSON.parse(readFileSync(report, 'utf8').replace(/^﻿/, ''));
    rows = Array.isArray(rows) ? rows : rows.value;
    keys = calibrate(rows, data);
    const sorted = Object.fromEntries(Object.entries(data).sort(([a], [b]) => a.localeCompare(b)));
    writeFileSync(dataFile, '{\n' + Object.entries(sorted).map(([k, v]) => `  ${JSON.stringify(k)}: ${JSON.stringify(v)}`).join(',\n') + '\n}\n');
    keys = new Set([...keys, ...rows.map(r => `${r.dir}/${r.view}`)]);
  } else keys = new Set(Object.keys(data));
  let written = 0;
  for (const key of keys) {
    const [dir, view] = key.split('/');
    if (applyToFile(overviewPath(dir, view), data)) written++;
  }
  console.log(`metadata alignment: ${written} overview(s) rewritten`);
}
