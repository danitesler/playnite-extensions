// Subway360 icon set: one source for Media.xaml geometries and the preview sprite.
// 16x16 grid, filled shapes (even-odd), flat Metro-tile glyphs: 1.6-2px strokes, square ends, round bowls.
//
//   node src/themes/Subway360/art/icons.mjs --write
//
// rewrites the generated blocks between the markers in:
//   src/Media.xaml                       (<Geometry x:Key="Icon...">)
//   art/preview-details.html, art/preview-settings.html   (<symbol id="i-...">)
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(here, "..");

const ring = (cx, cy, ro, ri) =>
  `M${cx},${cy - ro} A${ro},${ro} 0 1 0 ${cx},${cy + ro} A${ro},${ro} 0 1 0 ${cx},${cy - ro} Z` +
  (ri ? ` M${cx},${cy - ri} A${ri},${ri} 0 1 1 ${cx},${cy + ri} A${ri},${ri} 0 1 1 ${cx},${cy - ri} Z` : "");
const disc = (cx, cy, r) => ring(cx, cy, r, 0);

// Role keys follow scripts/data/theme-keys.json (Icon<Role>); Local* are this theme's own.
export const icons = {
  IconSearch: `${ring(6.6, 6.6, 4.9, 3.0)} M9.8,11.2 L11.2,9.8 L15,13.6 L13.6,15 Z`,
  IconClear: "M3.2,2 L8,6.8 L12.8,2 L14,3.2 L9.2,8 L14,12.8 L12.8,14 L8,9.2 L3.2,14 L2,12.8 L6.8,8 L2,3.2 Z",
  IconFilter: "M1.5,2 H14.5 V3.7 L9.7,8.7 V14.2 L6.3,12.5 V8.7 L1.5,3.7 Z",
  IconFilterPresets: "M3,1.5 H13 V14.5 L8,10.9 L3,14.5 Z",
  IconSort: "M4.5,1.5 L8,6 H5.6 V14.5 H3.4 V6 H1 Z M11.5,14.5 L15,10 H12.6 V1.5 H10.4 V10 H8 Z",
  IconDetailsView: "M1,2 H15 V14 H1 Z M2.8,3.8 V12.2 H5.6 V3.8 Z M7.4,3.8 V12.2 H13.2 V3.8 Z",
  IconGridView: "M1.5,1.5 H7 V7 H1.5 Z M9,1.5 H14.5 V7 H9 Z M1.5,9 H7 V14.5 H1.5 Z M9,9 H14.5 V14.5 H9 Z",
  IconListView: "M1.5,2.5 H3.7 V4.7 H1.5 Z M5.5,2.5 H14.5 V4.7 H5.5 Z M1.5,6.9 H3.7 V9.1 H1.5 Z M5.5,6.9 H14.5 V9.1 H5.5 Z M1.5,11.3 H3.7 V13.5 H1.5 Z M5.5,11.3 H14.5 V13.5 H5.5 Z",
  IconGroup: "M1.5,2 H14.5 V4.8 H1.5 Z M3.5,6.6 H14.5 V9.4 H3.5 Z M5.5,11.2 H14.5 V14 H5.5 Z",
  IconViewSettings: "M1.5,3 H6.5 V4.6 H1.5 Z M11.5,3 H14.5 V4.6 H11.5 Z M7.2,1.6 H10.8 V6 H7.2 Z M1.5,7.2 H3.5 V8.8 H1.5 Z M8.5,7.2 H14.5 V8.8 H8.5 Z M4.2,5.8 H7.8 V10.2 H4.2 Z M1.5,11.4 H8.5 V13 H1.5 Z M13.5,11.4 H14.5 V13 H13.5 Z M9.2,10 H12.8 V14.4 H9.2 Z",
  IconNotifications: "M8,1.2 C5.3,1.2 3.7,3.2 3.7,5.8 V8.5 L2,11 V12.2 H14 V11 L12.3,8.5 V5.8 C12.3,3.2 10.7,1.2 8,1.2 Z M6.2,13.1 H9.8 C9.8,14.2 9,15 8,15 C7,15 6.2,14.2 6.2,13.1 Z",
  IconMainMenu: "M1.5,1.5 H5.5 V6 H1.5 Z M6.5,1.5 H9.5 V14.5 H6.5 Z M10.5,1.5 H14.5 V6 H10.5 Z M1.5,7.5 H5.5 V14.5 H1.5 Z M10.5,7.5 H14.5 V14.5 H10.5 Z",
  IconLibrary: "M4.6,4 H11.4 C13.6,4 14.9,6.8 15,10.4 C15,12.3 14.2,13 13.2,13 C12.2,13 11.6,12.2 11,11.2 H5 C4.4,12.2 3.8,13 2.8,13 C1.8,13 1,12.3 1,10.4 C1.1,6.8 2.4,4 4.6,4 Z M4.1,6.4 V7.6 H3 V8.9 H4.1 V10.1 H5.4 V8.9 H6.5 V7.6 H5.4 V6.4 Z M10.2,6.9 H11.5 V8.2 H10.2 Z M12,8.6 H13.3 V9.9 H12 Z",
  IconStatistics: "M1.5,9 H4.5 V14.5 H1.5 Z M6.5,5 H9.5 V14.5 H6.5 Z M11.5,1.5 H14.5 V14.5 H11.5 Z",
  IconUpdate: "M8,2.2 A5.8,5.8 0 1 0 13.8,8 H11.9 A3.9,3.9 0 1 1 8,4.1 V6.4 L12.4,3.2 L8,0 Z",
  IconExplorer: "M1.5,3 H6.2 L7.8,4.8 H14.5 V13.5 H1.5 Z M3.1,6.4 V11.9 H12.9 V6.4 Z",
  IconRandom: "M2,2 H14 V14 H2 Z M3.8,3.8 V12.2 H12.2 V3.8 Z M5,5 H7 V7 H5 Z M9,9 H11 V11 H9 Z M9,5 H11 V7 H9 Z M5,9 H7 V11 H5 Z",
  IconViewRandom: "M2,2 H14 V14 H2 Z M3.8,3.8 V12.2 H12.2 V3.8 Z M5,5 H7 V7 H5 Z M9,9 H11 V11 H9 Z M9,5 H11 V7 H9 Z M5,9 H7 V11 H5 Z",
  IconWindowMinimize: "M2.5,11.5 H13.5 V13.2 H2.5 Z",
  IconWindowMaximize: "M2.5,2.5 H13.5 V13.5 H2.5 Z M4.2,4.2 V11.8 H11.8 V4.2 Z",
  IconWindowRestore: "M5.5,1.8 H14.2 V10.5 H12.5 V3.5 H5.5 Z M1.8,5.5 H10.5 V14.2 H1.8 Z M3.5,7.2 V12.5 H8.8 V7.2 Z",
  IconWindowClose: "M3.2,2 L8,6.8 L12.8,2 L14,3.2 L9.2,8 L14,12.8 L12.8,14 L8,9.2 L3.2,14 L2,12.8 L6.8,8 L2,3.2 Z",
  IconDropDown: "M2.5,5 L8,10.5 L13.5,5 L12.1,3.6 L8,7.7 L3.9,3.6 Z",
  IconSubmenu: "M5,2.5 L10.5,8 L5,13.5 L3.6,12.1 L7.7,8 L3.6,3.9 Z",
  IconCheck: "M2,8.6 L3.6,7 L6.4,9.8 L12.4,3.4 L14,5 L6.4,13 Z",
  IconAdd: "M7,2 H9 V7 H14 V9 H9 V14 H7 V9 H2 V7 H7 Z",
  IconEdit: "M11.4,1.5 L14.5,4.6 L5.6,13.5 L1.5,14.5 L2.5,10.4 Z M10.4,4.4 L4,10.8 L3.7,12.3 L5.2,12 L11.6,5.6 Z",
  IconRemove: "M5.5,1.5 H10.5 V3 H14 V4.6 H2 V3 H5.5 Z M3.2,5.6 H12.8 V14.5 H3.2 Z M4.8,7.2 V12.9 H11.2 V7.2 Z",
  IconOptions: "M1.6,6.7 H4.4 V9.5 H1.6 Z M6.6,6.7 H9.4 V9.5 H6.6 Z M11.6,6.7 H14.4 V9.5 H11.6 Z",
  IconPlay: "M3.5,1.8 L14,8 L3.5,14.2 Z",
  IconInfo: `${ring(8, 8, 6.7, 5.1)} M7.1,7.1 H8.9 V11.7 H7.1 Z M7.1,4.5 H8.9 V6.1 H7.1 Z`,
  IconDownload: "M7,1.5 H9 V8 H11.7 L8,12.2 L4.3,8 H7 Z M2,13 H14 V14.6 H2 Z",
  IconBurst: "M8,1 L9.6,6.4 L15,8 L9.6,9.6 L8,15 L6.4,9.6 L1,8 L6.4,6.4 Z",
  // Open Tray disc: the Play tile and the empty state's glyph
  LocalDiscGeometry: `${ring(8, 8, 6.8, 4.6)} ${disc(8, 8, 2.3)}`,
  // Ring with an X: the side panel close plate
  LocalCloseRingGeometry: `${ring(8, 8, 7, 5.5)} M5.2,4.4 L8,7.2 L10.8,4.4 L11.6,5.2 L8.8,8 L11.6,10.8 L10.8,11.6 L8,8.8 L5.2,11.6 L4.4,10.8 L7.2,8 L4.4,5.2 Z`,
  // Metadata group glyphs (blade tiles)
  LocalGlyphProgress: `${ring(8, 8, 6.7, 5)} M7.2,4.7 H8.8 V7.6 L10.9,8.8 L10.1,10.2 L7.2,8.6 Z`,
  LocalGlyphScores: "M8,1.2 L9.9,5.6 L14.7,6 L11.1,9.1 L12.2,13.8 L8,11.3 L3.8,13.8 L4.9,9.1 L1.3,6 L6.1,5.6 Z",
  LocalGlyphAbout: `${disc(8, 4.9, 3)} M2.5,14.4 C2.5,10.8 5,9 8,9 C11,9 13.5,10.8 13.5,14.4 Z`,
  LocalGlyphTags: `M1.5,2 H8.3 L14.5,8.2 L8.2,14.5 L1.5,7.8 Z ${disc(4.6, 5, 1.4)}`,
  LocalGlyphLibrary: `${ring(8, 8, 6.7, 4.2)} ${disc(8, 8, 1.6)}`,
  LocalGlyphLinks: "M9,1.5 H14.5 V7 H12.9 V4.6 L7.7,9.8 L6.2,8.3 L11.4,3.1 H9 Z M2,3.5 H7 V5.1 H3.6 V12.4 H10.9 V9 H12.5 V14 H2 Z",
};

// The brand mark is drawn as five tiles (two small, one large, two small) in the templates, not as an icon.

function block(kind, lines) {
  return lines.join("\n");
}

function geometryXaml() {
  return Object.entries(icons)
    .map(([k, d]) => `    <Geometry x:Key="${k}">${d}</Geometry>`)
    .join("\n");
}

function spriteHtml() {
  const syms = Object.entries(icons)
    .map(([k, d]) => `<symbol id="i-${k}" viewBox="0 0 16 16"><path fill-rule="evenodd" d="${d}"/></symbol>`)
    .join("\n");
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>\n${syms}\n</defs></svg>`;
}

function replaceBetween(text, begin, end, body) {
  const i = text.indexOf(begin);
  const j = text.indexOf(end);
  if (i < 0 || j < 0 || j < i) return null;
  return text.slice(0, i + begin.length) + "\n" + body + "\n    " + text.slice(j);
}

if (process.argv.includes("--write")) {
  const targets = [
    { file: path.join(root, "src", "Media.xaml"), begin: "<!-- icons:begin (generated by art/icons.mjs) -->", end: "<!-- icons:end -->", body: geometryXaml() },
    { file: path.join(root, "art", "preview-details.html"), begin: "<!--icons:begin-->", end: "<!--icons:end-->", body: spriteHtml() },
    { file: path.join(root, "art", "preview-settings.html"), begin: "<!--icons:begin-->", end: "<!--icons:end-->", body: spriteHtml() },
  ];
  for (const t of targets) {
    if (!fs.existsSync(t.file)) { console.log("skip (missing)", path.relative(root, t.file)); continue; }
    const text = fs.readFileSync(t.file, "utf8");
    const out = replaceBetween(text, t.begin, t.end, t.body);
    if (out === null) { console.log("skip (no markers)", path.relative(root, t.file)); continue; }
    fs.writeFileSync(t.file, out);
    console.log("wrote", path.relative(root, t.file));
  }
}
