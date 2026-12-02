// Shared theme-branded plugin integration engine for all Playnite Desktop themes.
// Implements docs/themes/plugin-integration.md cleanly in each theme's own palette, typography, and corner radius.
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { inferGameActivityThemeOptions } from '../overview-generator.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = resolve(__dirname, '..', '..');

const STEAM_PLUGIN_ID = 'cb91dfc9-b977-43bf-8e70-55f46e410fab';
const STEAM_SCREENSHOTS_PLUGIN_ID = 'SteamScreenshots_8e77fe31-5e62-41e2-8fa2-64844cfd5b6b';
const EXTRA_METADATA_PLUGIN_ID = 'ExtraMetadataLoader_705fdbca-e1fc-4004-b839-1d040b8b4429';
const ACHIEVEMENT_PLUGIN_IDS = [
  'cb91dfc9-b977-43bf-8e70-55f46e410fab', // Steam
  'aebe8b7c-6dc3-4a66-af31-e7375c6b5e9e', // GOG
  '00000002-dbd1-46c6-b5d0-b1ba559d10e4', // Epic
  '72c24dd5-d70a-438b-8a42-98424b88afb8', // Xbox
  'e4ac81cb-1b1a-4ec9-8639-9a9633989a71', // PlayStation
  'e3c26a3d-d695-4cb7-a769-5ff7612c7edd', // Battle.net
  '85dd7072-2f20-4e76-a007-41035e390724', // EA app / Origin
  'c2f038e5-8b92-4877-91f1-da9094155fc5', // Ubisoft Connect
  '77346dd6-b0cc-4f7d-80f0-c1d138ccae58', // Meta Quest / Oculus
];
const ACHIEVEMENT_SOURCES = ['Steam', 'GOG', 'Epic', 'Xbox', 'PlayStation', 'Battle.net', 'EA app', 'Origin', 'Ubisoft Connect', 'Uplay'];
export const DUPLICATE_HIDER_ICONS = [
  ['DuplicateHider_Default_Icon', 'default.png'],
  ['DuplicateHider_Steam_Icon', 'steam.png'],
  ['DuplicateHider_GOG_Icon', 'gog.png'],
  ['DuplicateHider_Epic_Icon', 'epic.png'],
  ['DuplicateHider_Xbox_Icon', 'xbox.png'],
  ['DuplicateHider_PlayStation_Icon', 'playstation.png'],
  ['DuplicateHider_Ubisoft Connect_Icon', 'ubisoft.png'],
  ['DuplicateHider_EA app_Icon', 'ea.png'],
  ['DuplicateHider_Battle.net_Icon', 'battlenet.png'],
  ['DuplicateHider_itch.io_Icon', 'itch.png'],
  ['DuplicateHider_Amazon Games_Icon', 'amazon.png'],
  ['DuplicateHider_Nintendo_Icon', 'nintendo.png'],
];

function indent(text, n) {
  const pad = ' '.repeat(n);
  return text.split('\n').map(l => (l ? pad + l : l)).join('\n');
}

// Balanced XML/XAML element scanner (ignores comments and PIs).
export function parseXamlTree(source) {
  const root = { children: [] };
  const stack = [root];
  const tags = /<!--[\s\S]*?-->|<\?[\s\S]*?\?>|<(?:[^>"']|"[^"]*"|'[^']*')*>/g;
  for (const m of source.matchAll(tags)) {
    const tok = m[0];
    if (tok.startsWith('<!') || tok.startsWith('<?')) continue;
    if (tok.startsWith('</')) {
      const node = stack.pop();
      if (!node || node.tag !== tok.slice(2, -1).trim()) {
        throw new Error(`Unexpected closing tag ${tok} (expected </${node?.tag || '?'}>)`);
      }
      node.closeStart = m.index;
      node.end = m.index + tok.length;
    } else {
      const tag = /^<([^\s/>]+)/.exec(tok)[1];
      const node = {
        tag,
        start: m.index,
        openEnd: m.index + tok.length,
        closeStart: m.index + tok.length,
        end: m.index + tok.length,
        selfClosing: tok.endsWith('/>'),
        attrs: Object.fromEntries([...tok.matchAll(/([^\s=<>]+)\s*=\s*(["'])([\s\S]*?)\2/g)].map(a => [a[1], a[3]])),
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

function nodeName(node) {
  return node?.attrs?.['x:Name'] || node?.attrs?.Name || '';
}

function findByName(nodes, target) {
  return nodes.find(n => nodeName(n) === target) || null;
}

function hasDescendant(node, pred) {
  for (const c of node.children) {
    if (pred(c) || hasDescendant(c, pred)) return true;
  }
  return false;
}

function ensureSysNamespace(xaml) {
  if (xaml.includes('xmlns:sys=')) return xaml;
  return xaml.replace(
    /(<ResourceDictionary\b[^>]*?)(>)/,
    '$1\n                    xmlns:sys="clr-namespace:System;assembly=mscorlib"$2'
  );
}

const COLOR_FAMILY_MASTERS = [
  'WindowBackgourndBrush',
  'ShellBackgroundBrush',
  'TopPanelBackgroundBrush',
  'ContentBackgroundBrush',
  'GameOverviewBackgroundBrush',
  'ExpanderBackgroundBrush',
  'ParchmentBrush',
  'ButtonBackgroundBrush',
  'PrimaryButtonBackgroundBrush',
  'InputBackgroundBrush',
  'PopupBackgroundBrush',
  'SelectedBrush',
  'GlyphBrush',
];

/** Infer each theme's native brushes, typography, radius, icon keys, and light/dark polarity so plugins match the theme's brand and pass Test-ThemeColorCoverage. */
export function inferThemePluginPalette(themeSrcDir, overviewHint = '') {
  const readIf = (p) => (p && existsSync(p) ? readFileSync(p, 'utf8') : '');
  const constants = readIf(themeSrcDir ? join(themeSrcDir, 'Constants.template.xaml') : '') + '\n' +
    readIf(themeSrcDir ? join(themeSrcDir, 'Constants.xaml') : '');
  const common = readIf(themeSrcDir ? join(themeSrcDir, 'Common.xaml') : '');
  const media = readIf(themeSrcDir ? join(themeSrcDir, 'Media.xaml') : '');
  const customTm = readIf(themeSrcDir ? join(themeSrcDir, 'thememodifier.yaml') : '');
  const defs = constants + '\n' + common;
  const hasKey = (k) => defs.includes(`x:Key="${k}"`);
  const hasMediaKey = (k) => media.includes(`x:Key="${k}"`);

  let isLight = false;
  if (themeSrcDir) {
    const infoDir = join(dirname(themeSrcDir), 'info');
    if (existsSync(infoDir)) {
      for (const f of readdirSync(infoDir)) {
        if (f.startsWith('danitesler_') && f.endsWith('.yaml')) {
          const y = readFileSync(join(infoDir, f), 'utf8');
          if (/Tags:\s*\[[^\]]*\bLight\b/.test(y)) isLight = true;
        }
      }
    }
  }

  // Allowed opaque surface brushes: ONLY pickers listed in custom thememodifier.yaml (if present),
  // otherwise Color Family masters defined in this theme — guaranteeing 100% Test-ThemeColorCoverage compliance.
  let allowedSurfacePickers;
  if (customTm) {
    allowedSurfacePickers = new Set(
      [...customTm.matchAll(/^\s*-\s*"?([A-Za-z0-9_]+Brush)"?\s*:/gm)].map(m => m[1])
    );
  } else {
    allowedSurfacePickers = new Set(COLOR_FAMILY_MASTERS.filter(hasKey));
  }
  const pickSurface = (candidates, fallback = 'WindowBackgourndBrush') => {
    for (const c of candidates) {
      if (allowedSurfacePickers.has(c) && hasKey(c)) return c;
    }
    return fallback;
  };

  const cardBg = pickSurface(['ExpanderBackgroundBrush', 'ParchmentBrush', 'ShellBackgroundBrush', 'PopupBackgroundBrush', 'WindowBackgourndBrush']);
  const cardBorder = hasKey('SlotBorderBrush') ? 'SlotBorderBrush' : 'WindowPanelSeparatorBrush';
  const pillBg = pickSurface(['ButtonBackgroundBrush', 'ShellBackgroundBrush', 'ExpanderBackgroundBrush', 'PopupBackgroundBrush', 'WindowBackgourndBrush']);
  const activeBg = pickSurface(['SelectedBrush', 'GlyphBrush', 'PrimaryButtonBackgroundBrush', 'ButtonBackgroundBrush', 'ShellBackgroundBrush']);
  const pillHoverBg = activeBg;
  const pillBorder = 'NormalBorderBrush';
  const tabWellBg = pickSurface(['ExpanderBackgroundBrush', 'ShellBackgroundBrush', 'PopupBackgroundBrush', 'WindowBackgourndBrush']);

  // Resolve actual rendered hex colors (including tokens.css + alpha compositing over WindowBackgourndBrush)
  // so activeFg ALWAYS achieves strong contrast against activeBg across both dark and light themes (e.g. Silver98 navy -> white, Blacklist amber -> dark ink).
  const cssRaw = readIf(themeSrcDir ? join(themeSrcDir, 'tokens.css') : '');
  const cssTokens = {};
  for (const m of cssRaw.matchAll(/--([a-zA-Z0-9_-]+)\s*:\s*([^;]+);/g)) {
    cssTokens[m[1]] = m[2].trim();
  }
  const resolveTokenExpr = (v) =>
    v ? v.replace(/\{\{([^}|]+)(?:\|[^}]*)?\}\}/g, (_, k) => cssTokens[k] || '') : '';
  const parseRgba = (str) => {
    if (!str) return null;
    const s = str.trim();
    if (s.startsWith('#')) {
      const h = s.slice(1);
      if (h.length === 6) return [parseInt(h.slice(0, 2), 16), parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), 1];
      if (h.length === 8) return [parseInt(h.slice(2, 4), 16), parseInt(h.slice(4, 6), 16), parseInt(h.slice(6, 8), 16), parseInt(h.slice(0, 2), 16) / 255];
      return null;
    }
    const rgbm = /^rgba?\(\s*(\d+)\s*,\s*(\d+)\s*,\s*(\d+)(?:\s*,\s*([0-9.]+))?\s*\)$/i.exec(s);
    if (rgbm) return [+rgbm[1], +rgbm[2], +rgbm[3], rgbm[4] !== undefined ? +rgbm[4] : 1];
    return null;
  };
  const compositeOver = (fg, bg) => {
    if (!fg) return null;
    if (fg[3] >= 0.99 || !bg) return [fg[0], fg[1], fg[2], 1];
    const a = fg[3];
    return [fg[0] * a + bg[0] * (1 - a), fg[1] * a + bg[1] * (1 - a), fg[2] * a + bg[2] * (1 - a), 1];
  };
  const relLum = (c) => {
    if (!c) return null;
    const [r, g, b] = [c[0], c[1], c[2]].map(v => {
      const u = v / 255;
      return u <= 0.03928 ? u / 12.92 : Math.pow((u + 0.055) / 1.055, 2.4);
    });
    return 0.2126 * r + 0.7152 * g + 0.0722 * b;
  };
  const contrastRatio = (c1, c2) => {
    const l1 = relLum(c1), l2 = relLum(c2);
    if (l1 === null || l2 === null) return 0;
    return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
  };
  const resolveBrushRgba = (key) => {
    const m = new RegExp(`x:Key="${key}"[^>]*Color="([^"]+)"`).exec(defs);
    if (!m) return null;
    let raw = resolveTokenExpr(m[1]);
    const dyn = /\{DynamicResource\s+([^}]+)\}/.exec(raw);
    if (dyn) {
      const cm = new RegExp(`x:Key="${dyn[1]}"[^>]*>([^<]+)<`).exec(defs);
      if (cm) raw = resolveTokenExpr(cm[1]);
    }
    return parseRgba(raw);
  };

  const baseSurfaceRgba = resolveBrushRgba('WindowBackgourndBrush') || (isLight ? [245, 245, 245, 1] : [18, 18, 22, 1]);
  const activeBgRgba = compositeOver(resolveBrushRgba(activeBg), baseSurfaceRgba);
  const fgCandidates = ['SelectedForegroundBrush', 'PrimaryButtonForegroundBrush', 'TextBrush', 'TextBrushDark', 'WindowTitleForegroundBrush', 'ButtonForegroundBrush', 'HeadingForegroundBrush'].filter(hasKey);
  let activeFg = hasKey('PrimaryButtonForegroundBrush') ? 'PrimaryButtonForegroundBrush' : 'TextBrush';
  if (activeBgRgba && fgCandidates.length) {
    let bestKey = activeFg;
    let bestRatio = -1;
    // Prefer SelectedForegroundBrush, then PrimaryButtonForegroundBrush when contrast >= 4.5:1; otherwise pick highest contrast.
    let pickedPreferred = false;
    for (const pref of ['SelectedForegroundBrush', 'PrimaryButtonForegroundBrush']) {
      if (!fgCandidates.includes(pref)) continue;
      const r = contrastRatio(activeBgRgba, compositeOver(resolveBrushRgba(pref), activeBgRgba));
      if (r >= 4.5) {
        bestKey = pref;
        bestRatio = r;
        pickedPreferred = true;
        break;
      }
    }
    if (!pickedPreferred) {
      for (const cand of fgCandidates) {
        const r = contrastRatio(activeBgRgba, compositeOver(resolveBrushRgba(cand), activeBgRgba));
        if (r > bestRatio) {
          bestRatio = r;
          bestKey = cand;
        }
      }
    }
    activeFg = bestKey;
  }

  // Monochrome DuplicateHider launcher PNGs are white on dark themes and dark-ink on light themes:
  // ensure DuplicateHider_IconContentControlStyle hover/current plate never paints dark-on-dark or white-on-white
  // AND stays 100% Test-ThemeColorCoverage compliant (only translucent overlays or allowed Color Family masters).
  const isAllowedPlateBrush = (k) => {
    if (!hasKey(k)) return false;
    if (allowedSurfacePickers.has(k)) return true;
    const rgba = resolveBrushRgba(k);
    return Boolean(rgba && rgba[3] < 0.99);
  };
  const iconInkRgba = isLight ? [17, 17, 17, 1] : [255, 255, 255, 1];
  const activeBgIconContrast = activeBgRgba ? contrastRatio(activeBgRgba, iconInkRgba) : 4.5;
  const iconPlateHoverBg = activeBgIconContrast >= 3.0
    ? activeBg
    : (isAllowedPlateBrush('ButtonHoverBackgroundBrush')
      ? 'ButtonHoverBackgroundBrush'
      : (isAllowedPlateBrush('HoverBrush') ? 'HoverBrush' : pillBg));

  const accentBrush = hasKey('ValueAccentBrush') ? 'ValueAccentBrush' : 'GlyphBrush';
  const progressFg = hasKey('ProgressBarForegroundBrush') ? 'ProgressBarForegroundBrush' : 'GlyphBrush';
  const headingFont = hasKey('HeadingFontFamily') ? 'HeadingFontFamily' : 'FontFamily';
  const headingFg = hasKey('HeadingForegroundBrush') ? 'HeadingForegroundBrush' : 'TextBrush';
  const scrimBg = pickSurface(['PopupBackgroundBrush', 'ShellBackgroundBrush', 'WindowBackgourndBrush']);
  const backToGameFg = hasKey('PrimaryButtonForegroundBrush') ? 'PrimaryButtonForegroundBrush' : 'TextBrush';
  const completeBorder = 'MixedRatingBrush';
  const hasHeadingStyle = common.includes('x:Key="HeadingTextBlock"') || overviewHint.includes('x:Key="HeadingTextBlock"');

  return {
    isLight,
    cardBg,
    cardBorder,
    pillBg,
    pillHoverBg,
    pillBorder,
    tabWellBg,
    activeBg,
    activeFg,
    iconPlateHoverBg,
    accentBrush,
    progressFg,
    headingFont,
    headingFg,
    scrimBg,
    backToGameFg,
    completeBorder,
    hasHeadingStyle,
    hasIconAdd: hasMediaKey('IconAdd'),
    hasIconRemove: hasMediaKey('IconRemove'),
    hasIconEdit: hasMediaKey('IconEdit'),
    themeSrcDir,
  };
}

/**
 * Add a HeaderOnly Tag Style.Trigger template to a theme's DefaultControls/TabControl.xaml so the game
 * overview mounts the theme's real full-width TabControl/TabItem strip with:
 *   1. ContentPanel collapsed (no empty content frame below the strip),
 *   2. HeaderBorder stretched full width (Margin="0"), and
 *   3. HeaderPanel (<TabPanel IsItemsHost="True" />) wrapped in a down-only <Viewbox x:Name="HeaderSingleRowBox">
 *      so tabs ALWAYS stay on a single horizontal row (never splitting into 2 rows on narrow viewports or wide
 *      theme tab fonts like Overpass/Cordon/CallingCard) while leaving non-HeaderOnly dialogs untouched.
 */
export function patchTabControlHeaderOnly(xaml) {
  let clean = xaml;

  // Idempotency: strip any prior Tag="HeaderOnly" trigger from either ControlTemplate.Triggers or Style.Triggers.
  const stripHeaderOnlyTriggers = (src) => {
    const { nodes } = parseXamlTree(src);
    const tcStyle = nodes.find(n =>
      n.tag === 'Style' && (n.attrs?.TargetType === '{x:Type TabControl}' || n.attrs?.TargetType === 'TabControl')
    );
    if (!tcStyle) return src;
    const oldTriggers = nodes.filter(n =>
      n.start > tcStyle.start && n.end < tcStyle.end &&
      n.tag === 'Trigger' && n.attrs?.Property === 'Tag' && n.attrs?.Value === 'HeaderOnly'
    );
    if (!oldTriggers.length) return src;
    let out = src;
    for (const tr of oldTriggers.sort((a, b) => b.start - a.start)) {
      let s = tr.start;
      let e = tr.end;
      while (s > 0 && (out[s - 1] === ' ' || out[s - 1] === '\t')) s--;
      if (out[e] === '\r' && out[e + 1] === '\n') e += 2;
      else if (out[e] === '\n') e += 1;
      out = out.slice(0, s) + out.slice(e);
    }
    // Remove now-empty <ControlTemplate.Triggers> or <Style.Triggers> wrappers
    out = out.replace(/[ \t]*<(ControlTemplate|Style)\.Triggers>\s*<\/\1\.Triggers>\r?\n?/g, '');
    return out;
  };
  clean = stripHeaderOnlyTriggers(clean);

  const { nodes } = parseXamlTree(clean);
  const tcStyle = nodes.find(n =>
    n.tag === 'Style' && (n.attrs?.TargetType === '{x:Type TabControl}' || n.attrs?.TargetType === 'TabControl')
  );
  if (!tcStyle) return clean;
  const tpl = nodes.find(n =>
    n.start > tcStyle.start && n.end < tcStyle.end &&
    n.tag === 'ControlTemplate' && (n.attrs?.TargetType === '{x:Type TabControl}' || n.attrs?.TargetType === 'TabControl')
  );
  if (!tpl) return clean;

  const rootPanel = tpl.children.find(c => !c.tag.includes('.'));
  if (!rootPanel) return clean;
  const cp = nodes.find(n => n.start > rootPanel.start && n.end < rootPanel.end && nodeName(n) === 'PART_SelectedContentHost');
  const tabPanel = nodes.find(n => n.start > rootPanel.start && n.end < rootPanel.end && n.tag === 'TabPanel' && n.attrs?.IsItemsHost === 'True');
  if (!cp || !tabPanel) return clean;

  let contentChild = cp;
  while (contentChild.parent && contentChild.parent !== rootPanel) {
    contentChild = contentChild.parent;
  }
  const headerBorder = nodes.find(n => n.start > rootPanel.start && n.end < rootPanel.end && nodeName(n) === 'HeaderBorder');

  const upsertTagAttr = (openTag, attrName, attrValue) => {
    const re = new RegExp(`(\\s${attrName.replace('.', '\\.')})="[^"]*"`);
    if (re.test(openTag)) return openTag.replace(re, `$1="${attrValue}"`);
    return openTag.replace(/(\s*\/?>)$/, ` ${attrName}="${attrValue}"$1`);
  };
  const removeTagAttr = (tagStr, attrName) =>
    tagStr.replace(new RegExp(`\\s+${attrName.replace('.', '\\.')}="[^"]*"`, 'g'), '');

  const base = rootPanel.start;
  const rootEdits = [];

  // 1. Collapse content container inside the HeaderOnly template
  const ccOpen = clean.slice(contentChild.start, contentChild.openEnd);
  rootEdits.push({
    start: contentChild.start - base,
    end: contentChild.openEnd - base,
    text: upsertTagAttr(ccOpen, 'Visibility', 'Collapsed'),
  });

  // 2. Stretch HeaderBorder to full width and shift HeaderBorder + any Row-0 HeaderRule sibling together so underlines stay pixel-aligned with original tabs
  const headerRule = rootPanel.children.find(c => !c.tag.includes('.') && nodeName(c) === 'HeaderRule');
  const parseMargin4 = (m) => {
    if (!m) return [0, 0, 0, 0];
    const parts = m.split(',').map(x => parseFloat(x.trim()) || 0);
    if (parts.length === 1) return [parts[0], parts[0], parts[0], parts[0]];
    if (parts.length === 2) return [parts[0], parts[1], parts[0], parts[1]];
    if (parts.length === 4) return parts;
    return [0, 0, 0, 0];
  };
  const fmtMargin4 = ([l, t, r, b]) => (l === 0 && t === 0 && r === 0 && b === 0 ? '0' : `${l},${t},${r},${b}`);

  if (headerBorder) {
    let hbOpen = clean.slice(headerBorder.start, headerBorder.openEnd);
    hbOpen = upsertTagAttr(hbOpen, 'HorizontalAlignment', 'Stretch');
    if (headerRule) {
      const hbM = parseMargin4(headerBorder.attrs?.Margin);
      const hrM = parseMargin4(headerRule.attrs?.Margin);
      const shift = Math.min(hbM[3], hrM[3]);
      hbOpen = upsertTagAttr(hbOpen, 'Margin', fmtMargin4([0, 0, 0, Math.max(0, hbM[3] - shift)]));
      let hrOpen = clean.slice(headerRule.start, headerRule.openEnd);
      hrOpen = upsertTagAttr(hrOpen, 'Margin', fmtMargin4([hrM[0], hrM[1], hrM[2], Math.max(0, hrM[3] - shift)]));
      rootEdits.push({
        start: headerRule.start - base,
        end: headerRule.openEnd - base,
        text: hrOpen,
      });
    } else {
      hbOpen = upsertTagAttr(hbOpen, 'Margin', '0');
    }
    rootEdits.push({
      start: headerBorder.start - base,
      end: headerBorder.openEnd - base,
      text: hbOpen,
    });
  }

  // 3. Wrap <TabPanel IsItemsHost="True" /> in a down-only Viewbox so tabs never wrap onto 2 rows
  const tpRaw = clean.slice(tabPanel.start, tabPanel.end);
  const placementAttrNames = ['Grid.Row', 'Grid.Column', 'Grid.RowSpan', 'Grid.ColumnSpan', 'DockPanel.Dock', 'Panel.ZIndex', 'Margin'];
  const movedAttrs = [];
  let innerTp = tpRaw;
  for (const attr of placementAttrNames) {
    if (tabPanel.attrs?.[attr] !== undefined) {
      movedAttrs.push(`${attr}="${tabPanel.attrs[attr]}"`);
      innerTp = removeTagAttr(innerTp, attr);
    }
  }
  const tpBg = tabPanel.attrs?.Background;
  const hasNonTransparentBg = Boolean(tpBg && tpBg !== 'Transparent');
  if (hasNonTransparentBg) {
    innerTp = removeTagAttr(innerTp, 'Background');
  }
  const placementStr = movedAttrs.length ? ' ' + movedAttrs.join(' ') : '';
  const wrappedTp = hasNonTransparentBg
    ? `<Border${placementStr} Background="${tpBg}" HorizontalAlignment="Stretch"><Viewbox x:Name="HeaderSingleRowBox" Stretch="Uniform" StretchDirection="DownOnly" HorizontalAlignment="Left">${innerTp}</Viewbox></Border>`
    : `<Viewbox x:Name="HeaderSingleRowBox"${placementStr} Stretch="Uniform" StretchDirection="DownOnly" HorizontalAlignment="Left">${innerTp}</Viewbox>`;

  rootEdits.push({
    start: tabPanel.start - base,
    end: tabPanel.end - base,
    text: wrappedTp,
  });

  let headerOnlyRoot = clean.slice(rootPanel.start, rootPanel.end);
  rootEdits.sort((a, b) => b.start - a.start);
  for (const e of rootEdits) {
    headerOnlyRoot = headerOnlyRoot.slice(0, e.start) + e.text + headerOnlyRoot.slice(e.end);
  }

  const headerOnlyTrigger = [
    `            <Trigger Property="Tag" Value="HeaderOnly">`,
    `                <Setter Property="Template">`,
    `                    <Setter.Value>`,
    `                        <ControlTemplate TargetType="{x:Type TabControl}">`,
    headerOnlyRoot,
    `                        </ControlTemplate>`,
    `                    </Setter.Value>`,
    `                </Setter>`,
    `            </Trigger>`,
  ].join('\n');

  const styleTriggers = tcStyle.children.find(c => c.tag === 'Style.Triggers');
  if (styleTriggers) {
    return clean.slice(0, styleTriggers.closeStart) + headerOnlyTrigger + '\n        ' + clean.slice(styleTriggers.closeStart);
  }
  return clean.slice(0, tcStyle.closeStart) + `        <Style.Triggers>\n${headerOnlyTrigger}\n        </Style.Triggers>\n    ` + clean.slice(tcStyle.closeStart);
}

/** Generate the theme-branded plugin styles, rarity medals, skeletons, and DuplicateHider styles for Common.xaml. */
export function buildPluginCommonBlock(p) {
  return `<!-- PLUGIN-INTEGRATION:START -->
    <!-- Shared plugin integration styles aligned to this theme's palette, typography, and corner radius (docs/themes/plugin-integration.md). -->
    <Style x:Key="LocalPluginSectionCardStyle" TargetType="Border">
        <Setter Property="Background" Value="{DynamicResource ${p.cardBg}}" />
        <Setter Property="BorderBrush" Value="{DynamicResource ${p.cardBorder}}" />
        <Setter Property="BorderThickness" Value="1" />
        <Setter Property="CornerRadius" Value="{DynamicResource ControlCornerRadius}" />
        <Setter Property="Padding" Value="14,10" />
        <Setter Property="Margin" Value="0,0,0,10" />
        <Setter Property="SnapsToDevicePixels" Value="True" />
    </Style>

    <Style x:Key="LocalPluginSectionHeaderStyle" TargetType="TextBlock" BasedOn="{StaticResource BaseTextBlockStyle}">
        <Setter Property="FontFamily" Value="{DynamicResource ${p.headingFont}}" />
        <Setter Property="FontSize" Value="13" />
        <Setter Property="FontWeight" Value="SemiBold" />
        <Setter Property="Foreground" Value="{DynamicResource ${p.headingFg}}" />
        <Setter Property="Margin" Value="0,0,0,8" />
    </Style>

    <Style x:Key="LocalPluginPillStyle" TargetType="Border">
        <Setter Property="Background" Value="{DynamicResource ${p.pillBg}}" />
        <Setter Property="BorderBrush" Value="{DynamicResource ${p.pillBorder}}" />
        <Setter Property="BorderThickness" Value="1" />
        <Setter Property="CornerRadius" Value="{DynamicResource ControlCornerRadius}" />
        <Setter Property="Padding" Value="8,4" />
        <Setter Property="SnapsToDevicePixels" Value="True" />
    </Style>

    <!-- Game page segmented tab button styled in the theme's own surface, hover, selection, and corner radius. -->
    <Style x:Key="LocalSegmentedTabButtonStyle" TargetType="RadioButton" BasedOn="{StaticResource BaseStyle}">
        <Setter Property="Cursor" Value="Hand" />
        <Setter Property="Focusable" Value="False" />
        <Setter Property="MinHeight" Value="28" />
        <Setter Property="Margin" Value="1" />
        <Setter Property="Foreground" Value="{DynamicResource TextBrushDarker}" />
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="RadioButton">
                    <Grid x:Name="TabGrid" Background="Transparent" MinHeight="28" SnapsToDevicePixels="True">
                        <Border x:Name="HoverFace" Opacity="0" IsHitTestVisible="False" Background="{DynamicResource ${p.activeBg}}" CornerRadius="{DynamicResource ControlCornerRadius}" />
                        <Border x:Name="SelectedPlate" Visibility="Collapsed" Opacity="0" IsHitTestVisible="False"
                                Background="{DynamicResource ${p.activeBg}}" BorderBrush="{DynamicResource ${p.pillBorder}}" BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" />
                        <TextBlock x:Name="TextContent" Padding="14,2,14,2" HorizontalAlignment="Center" VerticalAlignment="Center"
                                   Style="{DynamicResource BaseTextBlockStyle}" FontSize="13" Foreground="{TemplateBinding Foreground}">
                            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center" Margin="2,0" />
                        </TextBlock>
                    </Grid>
                    <ControlTemplate.Triggers>
                        <Trigger Property="IsMouseOver" Value="True">
                            <Setter Property="Foreground" Value="{DynamicResource TextBrush}" TargetName="TextContent" />
                            <Trigger.EnterActions>
                                <BeginStoryboard x:Name="SegHoverIn">
                                    <Storyboard>
                                        <DoubleAnimation Storyboard.TargetName="HoverFace" Storyboard.TargetProperty="Opacity" To="0.28" Duration="0:0:0.11" />
                                    </Storyboard>
                                </BeginStoryboard>
                            </Trigger.EnterActions>
                            <Trigger.ExitActions>
                                <BeginStoryboard x:Name="SegHoverOut">
                                    <Storyboard>
                                        <DoubleAnimation FillBehavior="Stop" Storyboard.TargetName="HoverFace" Storyboard.TargetProperty="Opacity" To="0" Duration="0:0:0.18" />
                                    </Storyboard>
                                </BeginStoryboard>
                            </Trigger.ExitActions>
                        </Trigger>
                        <Trigger Property="IsChecked" Value="True">
                            <Setter Property="Visibility" Value="Visible" TargetName="SelectedPlate" />
                            <Setter Property="Visibility" Value="Hidden" TargetName="HoverFace" />
                            <Setter Property="Foreground" Value="{DynamicResource ${p.activeFg}}" TargetName="TextContent" />
                            <Setter Property="FontWeight" Value="SemiBold" TargetName="TextContent" />
                            <Trigger.EnterActions>
                                <BeginStoryboard x:Name="SegSelectIn">
                                    <Storyboard>
                                        <DoubleAnimation Storyboard.TargetName="SelectedPlate" Storyboard.TargetProperty="Opacity" To="1" Duration="0:0:0.16" />
                                    </Storyboard>
                                </BeginStoryboard>
                            </Trigger.EnterActions>
                            <Trigger.ExitActions>
                                <RemoveStoryboard BeginStoryboardName="SegSelectIn" />
                            </Trigger.ExitActions>
                        </Trigger>
                    </ControlTemplate.Triggers>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>

    <!-- Compact media/filter subtab button (supports disabled state + active-pane Tag highlight for Media subtabs) -->
    <Style x:Key="LocalMediaSubtabButtonStyle" TargetType="RadioButton" BasedOn="{StaticResource BaseStyle}">
        <Setter Property="Cursor" Value="Hand" />
        <Setter Property="Focusable" Value="False" />
        <Setter Property="MinHeight" Value="24" />
        <Setter Property="Margin" Value="1" />
        <Setter Property="Foreground" Value="{DynamicResource TextBrushDarker}" />
        <Setter Property="ToolTipService.ShowOnDisabled" Value="True" />
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="RadioButton">
                    <Grid x:Name="SubtabGrid" Background="Transparent" MinHeight="24" SnapsToDevicePixels="True">
                        <Border x:Name="HoverFace" Opacity="0" IsHitTestVisible="False" Background="{DynamicResource ${p.activeBg}}" CornerRadius="{DynamicResource ControlCornerRadius}" />
                        <Border x:Name="SelectedPlate" Visibility="Collapsed" Opacity="0" IsHitTestVisible="False"
                                Background="{DynamicResource ${p.activeBg}}" BorderBrush="{DynamicResource ${p.pillBorder}}" BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" />
                        <TextBlock x:Name="TextContent" Padding="10,2,10,2" HorizontalAlignment="Center" VerticalAlignment="Center"
                                   Style="{DynamicResource BaseTextBlockStyle}" FontSize="12" Foreground="{TemplateBinding Foreground}">
                            <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center" Margin="1,0" />
                        </TextBlock>
                    </Grid>
                    <ControlTemplate.Triggers>
                        <Trigger Property="IsMouseOver" Value="True">
                            <Setter Property="Foreground" Value="{DynamicResource TextBrush}" TargetName="TextContent" />
                            <Trigger.EnterActions>
                                <BeginStoryboard x:Name="SubHoverIn">
                                    <Storyboard>
                                        <DoubleAnimation Storyboard.TargetName="HoverFace" Storyboard.TargetProperty="Opacity" To="0.28" Duration="0:0:0.11" />
                                    </Storyboard>
                                </BeginStoryboard>
                            </Trigger.EnterActions>
                            <Trigger.ExitActions>
                                <BeginStoryboard x:Name="SubHoverOut">
                                    <Storyboard>
                                        <DoubleAnimation FillBehavior="Stop" Storyboard.TargetName="HoverFace" Storyboard.TargetProperty="Opacity" To="0" Duration="0:0:0.18" />
                                    </Storyboard>
                                </BeginStoryboard>
                            </Trigger.ExitActions>
                        </Trigger>
                        <MultiTrigger>
                            <MultiTrigger.Conditions>
                                <Condition Property="IsChecked" Value="True" />
                                <Condition Property="Tag" Value="{x:Null}" />
                            </MultiTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" TargetName="SelectedPlate" />
                            <Setter Property="Visibility" Value="Hidden" TargetName="HoverFace" />
                            <Setter Property="Foreground" Value="{DynamicResource ${p.activeFg}}" TargetName="TextContent" />
                            <Setter Property="FontWeight" Value="SemiBold" TargetName="TextContent" />
                            <MultiTrigger.EnterActions>
                                <BeginStoryboard x:Name="SubSelectIn">
                                    <Storyboard>
                                        <DoubleAnimation Storyboard.TargetName="SelectedPlate" Storyboard.TargetProperty="Opacity" To="1" Duration="0:0:0.16" />
                                    </Storyboard>
                                </BeginStoryboard>
                            </MultiTrigger.EnterActions>
                            <MultiTrigger.ExitActions>
                                <RemoveStoryboard BeginStoryboardName="SubSelectIn" />
                            </MultiTrigger.ExitActions>
                        </MultiTrigger>
                        <Trigger Property="Tag" Value="{x:Static Visibility.Visible}">
                            <Setter Property="Visibility" Value="Visible" TargetName="SelectedPlate" />
                            <Setter Property="Opacity" Value="1" TargetName="SelectedPlate" />
                            <Setter Property="Visibility" Value="Hidden" TargetName="HoverFace" />
                            <Setter Property="Foreground" Value="{DynamicResource ${p.activeFg}}" TargetName="TextContent" />
                            <Setter Property="FontWeight" Value="SemiBold" TargetName="TextContent" />
                        </Trigger>
                        <Trigger Property="IsEnabled" Value="False">
                            <Setter Property="Visibility" Value="Collapsed" TargetName="SelectedPlate" />
                            <Setter Property="Visibility" Value="Collapsed" TargetName="HoverFace" />
                            <Setter Property="Opacity" Value="0.35" TargetName="TextContent" />
                            <Setter Property="FontWeight" Value="Normal" TargetName="TextContent" />
                            <Setter Property="Foreground" Value="{DynamicResource TextBrushDarker}" TargetName="TextContent" />
                        </Trigger>
                    </ControlTemplate.Triggers>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
        <Style.Triggers>
            <Trigger Property="IsEnabled" Value="False">
                <Setter Property="Cursor" Value="Arrow" />
            </Trigger>
        </Style.Triggers>
    </Style>

    <!-- PlayniteAchievements rarity medals (distinct geometric silhouettes: Bronze -> Silver -> Gold -> Platinum). -->
    <ControlTemplate x:Key="LocalMedalBronzeTemplate" TargetType="Control">
        <Viewbox Width="14" Height="14" Stretch="Uniform" IsHitTestVisible="False">
            <Canvas Width="24" Height="24">
                <Path Data="M 12,2.2 L 21.8,20.6 L 2.2,20.6 Z" Stroke="#B3FFEBDC" StrokeThickness="1.3" StrokeLineJoin="Round">
                    <Path.Fill>
                        <LinearGradientBrush StartPoint="0,0" EndPoint="1,1">
                            <GradientStop Offset="0.00" Color="#5A3320" />
                            <GradientStop Offset="0.35" Color="#B56A37" />
                            <GradientStop Offset="0.58" Color="#F2C08C" />
                            <GradientStop Offset="1.00" Color="#7A442A" />
                        </LinearGradientBrush>
                    </Path.Fill>
                </Path>
            </Canvas>
        </Viewbox>
    </ControlTemplate>
    <ControlTemplate x:Key="LocalMedalSilverTemplate" TargetType="Control">
        <Viewbox Width="14" Height="14" Stretch="Uniform" IsHitTestVisible="False">
            <Canvas Width="24" Height="24">
                <Path Data="M 12,1.8 L 22.2,12 L 12,22.2 L 1.8,12 Z" Stroke="#B3FFFFFF" StrokeThickness="1.3" StrokeLineJoin="Round">
                    <Path.Fill>
                        <LinearGradientBrush StartPoint="0,0" EndPoint="1,1">
                            <GradientStop Offset="0.00" Color="#3B4452" />
                            <GradientStop Offset="0.35" Color="#A6B1BF" />
                            <GradientStop Offset="0.58" Color="#F7F9FF" />
                            <GradientStop Offset="1.00" Color="#5E6B7A" />
                        </LinearGradientBrush>
                    </Path.Fill>
                </Path>
            </Canvas>
        </Viewbox>
    </ControlTemplate>
    <ControlTemplate x:Key="LocalMedalGoldTemplate" TargetType="Control">
        <Viewbox Width="14" Height="14" Stretch="Uniform" IsHitTestVisible="False">
            <Canvas Width="24" Height="24">
                <Path Data="M 12,2.2 L 21,8.2 L 17.6,19.8 L 6.4,19.8 L 3,8.2 Z" Stroke="#B3FFFAD2" StrokeThickness="1.3" StrokeLineJoin="Round">
                    <Path.Fill>
                        <LinearGradientBrush StartPoint="0,0" EndPoint="1,1">
                            <GradientStop Offset="0.00" Color="#593F0A" />
                            <GradientStop Offset="0.35" Color="#CF9B1F" />
                            <GradientStop Offset="0.58" Color="#FFF2A8" />
                            <GradientStop Offset="1.00" Color="#8A600B" />
                        </LinearGradientBrush>
                    </Path.Fill>
                </Path>
            </Canvas>
        </Viewbox>
    </ControlTemplate>
    <ControlTemplate x:Key="LocalMedalPlatinumTemplate" TargetType="Control">
        <Viewbox Width="14" Height="14" Stretch="Uniform" IsHitTestVisible="False">
            <Canvas Width="24" Height="24">
                <Path Data="M 12,1.8 L 20.6,6.9 L 20.6,17.1 L 12,22.2 L 3.4,17.1 L 3.4,6.9 Z" Stroke="#B3EBFAFF" StrokeThickness="1.3" StrokeLineJoin="Round">
                    <Path.Fill>
                        <LinearGradientBrush StartPoint="0,0" EndPoint="1,1">
                            <GradientStop Offset="0.00" Color="#293B4D" />
                            <GradientStop Offset="0.35" Color="#86C8FF" />
                            <GradientStop Offset="0.58" Color="#FFFFFF" />
                            <GradientStop Offset="1.00" Color="#5E7A94" />
                        </LinearGradientBrush>
                    </Path.Fill>
                </Path>
            </Canvas>
        </Viewbox>
    </ControlTemplate>

    <Style x:Key="LocalRarityBadgeToggleStyle" TargetType="ToggleButton" BasedOn="{StaticResource BaseStyle}">
        <Setter Property="Cursor" Value="Hand" />
        <Setter Property="Focusable" Value="False" />
        <Setter Property="Margin" Value="0,0,6,4" />
        <Setter Property="Padding" Value="8,4" />
        <Setter Property="Background" Value="{DynamicResource ${p.pillBg}}" />
        <Setter Property="BorderBrush" Value="{DynamicResource ${p.pillBorder}}" />
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="ToggleButton">
                    <Border x:Name="Chip" Background="{TemplateBinding Background}" BorderBrush="{TemplateBinding BorderBrush}"
                            BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" Padding="{TemplateBinding Padding}" SnapsToDevicePixels="True">
                        <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center" />
                    </Border>
                    <ControlTemplate.Triggers>
                        <Trigger Property="IsMouseOver" Value="True">
                            <Setter TargetName="Chip" Property="Background" Value="{DynamicResource ${p.pillHoverBg}}" />
                            <Setter Property="Foreground" Value="{DynamicResource ${p.activeFg}}" />
                        </Trigger>
                        <Trigger Property="IsChecked" Value="True">
                            <Setter TargetName="Chip" Property="Background" Value="{DynamicResource ${p.activeBg}}" />
                            <Setter TargetName="Chip" Property="BorderBrush" Value="{DynamicResource GlyphBrush}" />
                            <Setter Property="Foreground" Value="{DynamicResource ${p.activeFg}}" />
                        </Trigger>
                    </ControlTemplate.Triggers>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>

    <!-- Pulsing skeleton placeholders for async plugin panels (stop animation immediately when hidden). -->
    <ControlTemplate x:Key="LocalAchievementsSkeletonTemplate" TargetType="{x:Type Control}">
        <StackPanel x:Name="SkeletonRoot" IsHitTestVisible="False" SnapsToDevicePixels="True">
            <DockPanel Margin="0,0,0,8">
                <Border DockPanel.Dock="Right" Width="46" Height="10" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.16" />
                <Border HorizontalAlignment="Left" Width="32" Height="10" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.22" />
            </DockPanel>
            <Border Height="6" CornerRadius="3" Background="{TemplateBinding Foreground}" Opacity="0.14" Margin="0,0,0,12" />
            <StackPanel Orientation="Horizontal" Margin="0,0,0,12">
                <Border Width="58" Height="22" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.12" Margin="0,0,6,0" />
                <Border Width="58" Height="22" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.12" Margin="0,0,6,0" />
                <Border Width="58" Height="22" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.12" Margin="0,0,6,0" />
                <Border Width="58" Height="22" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.12" />
            </StackPanel>
            <DockPanel Margin="0,6">
                <Border DockPanel.Dock="Left" Width="32" Height="32" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.14" Margin="0,0,10,0" />
                <Border DockPanel.Dock="Right" Width="34" Height="9" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.12" VerticalAlignment="Center" />
                <StackPanel VerticalAlignment="Center">
                    <Border HorizontalAlignment="Left" Width="150" Height="10" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.18" Margin="0,0,0,5" />
                    <Border HorizontalAlignment="Left" Width="230" Height="8" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.10" />
                </StackPanel>
            </DockPanel>
            <DockPanel Margin="0,6">
                <Border DockPanel.Dock="Left" Width="32" Height="32" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.14" Margin="0,0,10,0" />
                <Border DockPanel.Dock="Right" Width="34" Height="9" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.12" VerticalAlignment="Center" />
                <StackPanel VerticalAlignment="Center">
                    <Border HorizontalAlignment="Left" Width="180" Height="10" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.18" Margin="0,0,0,5" />
                    <Border HorizontalAlignment="Left" Width="200" Height="8" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.10" />
                </StackPanel>
            </DockPanel>
            <DockPanel Margin="0,6">
                <Border DockPanel.Dock="Left" Width="32" Height="32" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.14" Margin="0,0,10,0" />
                <Border DockPanel.Dock="Right" Width="34" Height="9" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.12" VerticalAlignment="Center" />
                <StackPanel VerticalAlignment="Center">
                    <Border HorizontalAlignment="Left" Width="135" Height="10" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.18" Margin="0,0,0,5" />
                    <Border HorizontalAlignment="Left" Width="260" Height="8" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.10" />
                </StackPanel>
            </DockPanel>
        </StackPanel>
        <ControlTemplate.Triggers>
            <Trigger Property="IsVisible" Value="True">
                <Trigger.EnterActions>
                    <BeginStoryboard x:Name="AchSkeletonPulse">
                        <Storyboard RepeatBehavior="Forever" AutoReverse="True">
                            <DoubleAnimation Storyboard.TargetName="SkeletonRoot" Storyboard.TargetProperty="Opacity"
                                             From="1" To="0.45" Duration="0:0:0.85">
                                <DoubleAnimation.EasingFunction><SineEase EasingMode="EaseInOut" /></DoubleAnimation.EasingFunction>
                            </DoubleAnimation>
                        </Storyboard>
                    </BeginStoryboard>
                </Trigger.EnterActions>
                <Trigger.ExitActions>
                    <RemoveStoryboard BeginStoryboardName="AchSkeletonPulse" />
                </Trigger.ExitActions>
            </Trigger>
        </ControlTemplate.Triggers>
    </ControlTemplate>

    <ControlTemplate x:Key="LocalNewsSkeletonTemplate" TargetType="{x:Type Control}">
        <StackPanel x:Name="SkeletonRoot" IsHitTestVisible="False" SnapsToDevicePixels="True">
            <StackPanel Margin="0,0,0,16">
                <Border HorizontalAlignment="Left" Width="78" Height="9" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.14" Margin="0,0,0,7" />
                <Border HorizontalAlignment="Left" Width="240" Height="12" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.20" Margin="0,0,0,7" />
                <Border Height="9" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.11" Margin="0,0,0,5" />
                <Border HorizontalAlignment="Left" Width="310" Height="9" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.10" />
            </StackPanel>
            <StackPanel Margin="0,0,0,16">
                <Border HorizontalAlignment="Left" Width="72" Height="9" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.14" Margin="0,0,0,7" />
                <Border HorizontalAlignment="Left" Width="210" Height="12" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.20" Margin="0,0,0,7" />
                <Border Height="9" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.11" Margin="0,0,0,5" />
                <Border HorizontalAlignment="Left" Width="270" Height="9" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.10" />
            </StackPanel>
            <StackPanel>
                <Border HorizontalAlignment="Left" Width="84" Height="9" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.14" Margin="0,0,0,7" />
                <Border HorizontalAlignment="Left" Width="190" Height="12" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.20" Margin="0,0,0,7" />
                <Border Height="9" CornerRadius="4" Background="{TemplateBinding Foreground}" Opacity="0.11" />
            </StackPanel>
        </StackPanel>
        <ControlTemplate.Triggers>
            <Trigger Property="IsVisible" Value="True">
                <Trigger.EnterActions>
                    <BeginStoryboard x:Name="NewsSkeletonPulse">
                        <Storyboard RepeatBehavior="Forever" AutoReverse="True">
                            <DoubleAnimation Storyboard.TargetName="SkeletonRoot" Storyboard.TargetProperty="Opacity"
                                             From="1" To="0.45" Duration="0:0:0.85">
                                <DoubleAnimation.EasingFunction><SineEase EasingMode="EaseInOut" /></DoubleAnimation.EasingFunction>
                            </DoubleAnimation>
                        </Storyboard>
                    </BeginStoryboard>
                </Trigger.EnterActions>
                <Trigger.ExitActions>
                    <RemoveStoryboard BeginStoryboardName="NewsSkeletonPulse" />
                </Trigger.ExitActions>
            </Trigger>
        </ControlTemplate.Triggers>
    </ControlTemplate>

    <!-- BackToGame pill button: high-contrast RunningIndicatorBrush pill shown only while a game is running. -->
    <Style x:Key="LocalBackToGameButtonStyle" TargetType="Button" BasedOn="{StaticResource BaseStyle}">
        <Setter Property="Height" Value="32" />
        <Setter Property="Padding" Value="12,0" />
        <Setter Property="Cursor" Value="Hand" />
        <Setter Property="Focusable" Value="False" />
        <Setter Property="Background" Value="{DynamicResource RunningIndicatorBrush}" />
        <Setter Property="Foreground" Value="{DynamicResource ${p.backToGameFg}}" />
        <Setter Property="FontWeight" Value="SemiBold" />
        <Setter Property="FontSize" Value="13" />
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="Button">
                    <Grid x:Name="Root" Background="Transparent" SnapsToDevicePixels="True">
                        <Border x:Name="Plate" Background="{TemplateBinding Background}" BorderBrush="{DynamicResource ${p.pillBorder}}"
                                BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" IsHitTestVisible="False" />
                        <Border x:Name="HoverWash" Background="{DynamicResource ${p.activeBg}}" CornerRadius="{DynamicResource ControlCornerRadius}"
                                Opacity="0" IsHitTestVisible="False" />
                        <StackPanel Orientation="Horizontal" VerticalAlignment="Center" HorizontalAlignment="Center" Margin="{TemplateBinding Padding}" IsHitTestVisible="False">
                            <Ellipse Width="7" Height="7" Fill="{TemplateBinding Foreground}" Margin="0,0,7,0" VerticalAlignment="Center" />
                            <ContentPresenter VerticalAlignment="Center" TextElement.Foreground="{TemplateBinding Foreground}" />
                        </StackPanel>
                    </Grid>
                    <ControlTemplate.Triggers>
                        <Trigger Property="IsMouseOver" Value="True">
                            <Setter TargetName="HoverWash" Property="Opacity" Value="0.35" />
                        </Trigger>
                        <Trigger Property="IsPressed" Value="True">
                            <Setter TargetName="Root" Property="Opacity" Value="0.82" />
                        </Trigger>
                    </ControlTemplate.Triggers>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>

    <!-- DuplicateHider: crisp monochrome icons with dimmed uninstalled copies and selection frame. -->
    <Style x:Key="DuplicateHider_IconStackPanelStyle" TargetType="StackPanel">
        <Setter Property="Orientation" Value="Horizontal" />
        <Setter Property="VerticalAlignment" Value="Center" />
    </Style>

    <Style x:Key="DuplicateHider_IconContentControlStyle" TargetType="ContentControl">
        <Setter Property="Width" Value="20" />
        <Setter Property="Height" Value="20" />
        <Setter Property="Margin" Value="1,0" />
        <Setter Property="Cursor" Value="Hand" />
        <Setter Property="Opacity" Value="0.88" />
        <Setter Property="ToolTip" Value="{Binding SourceName}" />
        <Setter Property="ToolTipService.Placement" Value="Top" />
        <Setter Property="ToolTipService.VerticalOffset" Value="-4" />
        <Setter Property="ToolTipService.InitialShowDelay" Value="150" />
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="ContentControl">
                    <Border x:Name="IconPlate" Background="Transparent" BorderBrush="Transparent" BorderThickness="1"
                            CornerRadius="{DynamicResource ControlCornerRadius}" Padding="2" SnapsToDevicePixels="True">
                        <ContentPresenter HorizontalAlignment="Center" VerticalAlignment="Center" />
                    </Border>
                    <ControlTemplate.Triggers>
                        <Trigger Property="IsMouseOver" Value="True">
                            <Setter TargetName="IconPlate" Property="Background" Value="{DynamicResource ${p.iconPlateHoverBg}}" />
                            <Setter TargetName="IconPlate" Property="BorderBrush" Value="{DynamicResource ${p.pillBorder}}" />
                        </Trigger>
                        <DataTrigger Binding="{Binding IsCurrent}" Value="True">
                            <Setter TargetName="IconPlate" Property="Background" Value="{DynamicResource ${p.iconPlateHoverBg}}" />
                            <Setter TargetName="IconPlate" Property="BorderBrush" Value="{DynamicResource GlyphBrush}" />
                        </DataTrigger>
                    </ControlTemplate.Triggers>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
        <Style.Triggers>
            <DataTrigger Binding="{Binding Game.IsInstalled}" Value="False">
                <Setter Property="Opacity" Value="0.45" />
            </DataTrigger>
            <DataTrigger Binding="{Binding IsCurrent}" Value="True">
                <Setter Property="Opacity" Value="1" />
            </DataTrigger>
            <Trigger Property="IsMouseOver" Value="True">
                <Setter Property="Opacity" Value="1" />
            </Trigger>
        </Style.Triggers>
    </Style>

    <!-- DuplicateHider_ContentControl inline store switcher pills (applied via Tag on DuplicateHider_ContentControl). -->
    <Style x:Key="LocalDuplicateHiderSwitcherStyle" TargetType="ContentControl">
        <Setter Property="Focusable" Value="False" />
        <Setter Property="Visibility" Value="Collapsed" />
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="ContentControl">
                    <Border Background="{DynamicResource ${p.pillBg}}" BorderBrush="{DynamicResource ${p.pillBorder}}"
                            BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" Padding="3" Height="36"
                            VerticalAlignment="Center" SnapsToDevicePixels="True">
                        <ItemsControl ItemsSource="{Binding Games}">
                            <ItemsControl.ItemsPanel>
                                <ItemsPanelTemplate>
                                    <StackPanel Orientation="Horizontal" VerticalAlignment="Center" />
                                </ItemsPanelTemplate>
                            </ItemsControl.ItemsPanel>
                            <ItemsControl.ItemTemplate>
                                <DataTemplate>
                                    <Button Command="{Binding SelectCommand}" ToolTip="{Binding DisplayString}" Cursor="Hand" Focusable="False" Height="28" Margin="1,0">
                                        <Button.Template>
                                            <ControlTemplate TargetType="Button">
                                                <Border x:Name="Pill" Background="Transparent" BorderBrush="Transparent" BorderThickness="1"
                                                        CornerRadius="{DynamicResource ControlCornerRadius}" Padding="7,0" SnapsToDevicePixels="True">
                                                    <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                                                        <Image Source="{Binding Icon}" Width="15" Height="15" Stretch="Uniform"
                                                               RenderOptions.BitmapScalingMode="Fant" VerticalAlignment="Center" />
                                                        <TextBlock x:Name="PillText" Text="{Binding SourceName}" Margin="5,0,0,0" FontSize="12"
                                                                   Foreground="{DynamicResource TextBrush}" VerticalAlignment="Center" />
                                                    </StackPanel>
                                                </Border>
                                                <ControlTemplate.Triggers>
                                                    <Trigger Property="IsMouseOver" Value="True">
                                                        <Setter TargetName="Pill" Property="Background" Value="{DynamicResource ${p.activeBg}}" />
                                                        <Setter TargetName="PillText" Property="Foreground" Value="{DynamicResource ${p.activeFg}}" />
                                                    </Trigger>
                                                    <DataTrigger Binding="{Binding IsCurrent}" Value="True">
                                                        <Setter TargetName="Pill" Property="Background" Value="{DynamicResource ${p.activeBg}}" />
                                                        <Setter TargetName="Pill" Property="BorderBrush" Value="{DynamicResource GlyphBrush}" />
                                                        <Setter TargetName="PillText" Property="Foreground" Value="{DynamicResource ${p.activeFg}}" />
                                                    </DataTrigger>
                                                    <DataTrigger Binding="{Binding Game.IsInstalled}" Value="False">
                                                        <Setter TargetName="Pill" Property="Opacity" Value="0.55" />
                                                    </DataTrigger>
                                                </ControlTemplate.Triggers>
                                            </ControlTemplate>
                                        </Button.Template>
                                    </Button>
                                </DataTemplate>
                            </ItemsControl.ItemTemplate>
                        </ItemsControl>
                    </Border>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
        <Style.Triggers>
            <DataTrigger Binding="{Binding MoreThanOneCopy}" Value="True">
                <Setter Property="Visibility" Value="Visible" />
            </DataTrigger>
            <DataTrigger Binding="{Binding Games.Count, Converter={StaticResource MathConverter}, ConverterParameter='x &gt; 0'}" Value="True">
                <Setter Property="Visibility" Value="Visible" />
            </DataTrigger>
        </Style.Triggers>
    </Style>
    <!-- PLUGIN-INTEGRATION:END -->`;
}

/** Generate Media.xaml DuplicateHider icon definitions. */
export function buildDuplicateHiderMediaBlock() {
  const lines = [
    '<!-- DUPLICATE-HIDER-ICONS:START -->',
    '    <sys:Int32 x:Key="DuplicateHider_MaxNumberOfIcons">5</sys:Int32>',
    ...DUPLICATE_HIDER_ICONS.map(([key, file]) =>
      `    <BitmapImage x:Key="${key}" UriSource="{ThemeFile 'Images/Icons/${file}'}" />`
    ),
    '    <!-- DUPLICATE-HIDER-ICONS:END -->',
  ];
  return lines.join('\n');
}

/** Copy the theme-appropriate (white for dark themes, dark-ink for light themes) DuplicateHider PNG set. */
export function copyDuplicateHiderIcons(themeSrcDir, isLight) {
  const variant = isLight ? 'dark' : 'white';
  const srcIcons = join(REPO_ROOT, 'scripts/data/duplicate-hider-icons', variant);
  const dstIcons = join(themeSrcDir, 'Images/Icons');
  mkdirSync(dstIcons, { recursive: true });
  for (const [, png] of DUPLICATE_HIDER_ICONS) {
    copyFileSync(join(srcIcons, png), join(dstIcons, png));
  }
}

/** Idempotently update Views/TopPanel.xaml with BackToGameTopButton and UniPlaySong single-pill consolidation. */
export function patchTopPanelPlugins(source) {
  let out = ensureSysNamespace(source);

  // 1. Insert BackToGameTopButton + UniPlaySongStateBridge immediately before PART_ElemMainMenu (or PART_TextMainSearch),
  //    guaranteed outside TopPanelMainAndPluginHost for TopPanelLayoutRegressionTests.
  if (!out.includes('x:Name="BackToGameTopButton"') && !out.includes('Name="BackToGameTopButton"')) {
    const anchor = out.includes('PART_ElemMainMenu')
      ? /(<[^\s>]+\b[^>]*(?:x:Name|Name)="PART_ElemMainMenu")/
      : /(<[^\s>]+\b[^>]*(?:x:Name|Name)="PART_TextMainSearch")/;
    const snippet = `<!-- BackToGame: high-contrast pill shown only while a launched game is active (zero chrome at idle). -->
                            <Button x:Name="BackToGameTopButton" DockPanel.Dock="Right" VerticalAlignment="Center" Margin="6,0,0,0"
                                    Style="{DynamicResource LocalBackToGameButtonStyle}"
                                    Content="{DynamicResource LOCBackToGame}"
                                    Command="{PluginSettings Plugin=BackToGame, Path=ActivateGame}"
                                    Visibility="{PluginSettings Plugin=BackToGame, Path=IsRunning, FallbackValue=Collapsed, Converter={StaticResource BooleanToVisibilityConverter}}"
                                    WindowChrome.IsHitTestVisibleInChrome="True" />
                            <!-- Hidden state bridge outside TopPanelMainAndPluginHost so TopPanelLayoutRegressionTests stays pure WPF. -->
                            <TextBlock x:Name="UniPlaySongStateBridge" Visibility="Collapsed" IsHitTestVisible="False"
                                       IsEnabled="{PluginStatus Plugin=UniPlaySong.a1b2c3d4-e5f6-7890-abcd-ef1234567890, Status=Installed}"
                                       Text="{PluginSettings Plugin=UniPlaySong, Path=NowPlayingTitle, FallbackValue=''}" />
                            `;
    out = out.replace(anchor, snippet + '$1');
  }

  // 2. Expand self-closing PART_PanelMainPluginItems with UniPlaySong single-pill triggers + empty-plate collapse.
  if (!out.includes('Content.Visibility, RelativeSource={RelativeSource Self}')) {
    const selfClosingRe = /<StackPanel\b([^>]*\b(?:x:Name|Name)="PART_PanelMainPluginItems"[^>]*?)\s*\/>/;
    if (!selfClosingRe.test(out)) {
      throw new Error('TopPanel.xaml: could not find self-closing PART_PanelMainPluginItems StackPanel');
    }
    const inner = `<StackPanel$1>
                                        <StackPanel.Resources>
                                            <Style TargetType="{x:Type TopPanelItem}" BasedOn="{StaticResource {x:Type TopPanelItem}}">
                                                <Style.Triggers>
                                                    <DataTrigger Binding="{Binding Content.Visibility, RelativeSource={RelativeSource Self}}" Value="Collapsed">
                                                        <Setter Property="Width" Value="0" />
                                                        <Setter Property="MinWidth" Value="0" />
                                                        <Setter Property="MaxWidth" Value="0" />
                                                        <Setter Property="Margin" Value="0" />
                                                        <Setter Property="Padding" Value="0" />
                                                        <Setter Property="Opacity" Value="0" />
                                                        <Setter Property="IsHitTestVisible" Value="False" />
                                                    </DataTrigger>
                                                    <MultiDataTrigger>
                                                        <MultiDataTrigger.Conditions>
                                                            <Condition Binding="{Binding IsEnabled, ElementName=UniPlaySongStateBridge}" Value="True" />
                                                            <Condition Binding="{Binding Content.Text, RelativeSource={RelativeSource Self}}" Value="&#xECA5;" />
                                                        </MultiDataTrigger.Conditions>
                                                        <Setter Property="Width" Value="0" />
                                                        <Setter Property="MinWidth" Value="0" />
                                                        <Setter Property="MaxWidth" Value="0" />
                                                        <Setter Property="Margin" Value="0" />
                                                        <Setter Property="Padding" Value="0" />
                                                        <Setter Property="Opacity" Value="0" />
                                                        <Setter Property="IsHitTestVisible" Value="False" />
                                                    </MultiDataTrigger>
                                                    <MultiDataTrigger>
                                                        <MultiDataTrigger.Conditions>
                                                            <Condition Binding="{Binding IsEnabled, ElementName=UniPlaySongStateBridge}" Value="True" />
                                                            <Condition Binding="{Binding Content.Text, RelativeSource={RelativeSource Self}}" Value="&#xECA6;" />
                                                        </MultiDataTrigger.Conditions>
                                                        <Setter Property="Width" Value="0" />
                                                        <Setter Property="MinWidth" Value="0" />
                                                        <Setter Property="MaxWidth" Value="0" />
                                                        <Setter Property="Margin" Value="0" />
                                                        <Setter Property="Padding" Value="0" />
                                                        <Setter Property="Opacity" Value="0" />
                                                        <Setter Property="IsHitTestVisible" Value="False" />
                                                    </MultiDataTrigger>
                                                    <MultiDataTrigger>
                                                        <MultiDataTrigger.Conditions>
                                                            <Condition Binding="{Binding IsEnabled, ElementName=UniPlaySongStateBridge}" Value="True" />
                                                            <Condition Binding="{Binding Content.Text, RelativeSource={RelativeSource Self}}" Value="&#xECA6;" />
                                                            <Condition Binding="{Binding Text, ElementName=UniPlaySongStateBridge}" Value="" />
                                                        </MultiDataTrigger.Conditions>
                                                        <Setter Property="Width" Value="Auto" />
                                                        <Setter Property="MinWidth" Value="32" />
                                                        <Setter Property="MaxWidth" Value="9999" />
                                                        <Setter Property="Margin" Value="6,0,0,0" />
                                                        <Setter Property="Padding" Value="8,0" />
                                                        <Setter Property="Opacity" Value="1" />
                                                        <Setter Property="IsHitTestVisible" Value="True" />
                                                    </MultiDataTrigger>
                                                    <MultiDataTrigger>
                                                        <MultiDataTrigger.Conditions>
                                                            <Condition Binding="{Binding IsEnabled, ElementName=UniPlaySongStateBridge}" Value="True" />
                                                            <Condition Binding="{Binding Content.Text, RelativeSource={RelativeSource Self}}" Value="&#xEC6E;" />
                                                        </MultiDataTrigger.Conditions>
                                                        <Setter Property="Width" Value="0" />
                                                        <Setter Property="MinWidth" Value="0" />
                                                        <Setter Property="MaxWidth" Value="0" />
                                                        <Setter Property="Margin" Value="0" />
                                                        <Setter Property="Padding" Value="0" />
                                                        <Setter Property="Opacity" Value="0" />
                                                        <Setter Property="IsHitTestVisible" Value="False" />
                                                    </MultiDataTrigger>
                                                    <MultiDataTrigger>
                                                        <MultiDataTrigger.Conditions>
                                                            <Condition Binding="{Binding IsEnabled, ElementName=UniPlaySongStateBridge}" Value="True" />
                                                            <Condition Binding="{Binding Content.Text, RelativeSource={RelativeSource Self}}" Value="&#xEF9E;" />
                                                        </MultiDataTrigger.Conditions>
                                                        <Setter Property="Width" Value="0" />
                                                        <Setter Property="MinWidth" Value="0" />
                                                        <Setter Property="MaxWidth" Value="0" />
                                                        <Setter Property="Margin" Value="0" />
                                                        <Setter Property="Padding" Value="0" />
                                                        <Setter Property="Opacity" Value="0" />
                                                        <Setter Property="IsHitTestVisible" Value="False" />
                                                    </MultiDataTrigger>
                                                    <MultiDataTrigger>
                                                        <MultiDataTrigger.Conditions>
                                                            <Condition Binding="{Binding IsEnabled, ElementName=UniPlaySongStateBridge}" Value="True" />
                                                            <Condition Binding="{Binding Content.Height, RelativeSource={RelativeSource Self}}" Value="20" />
                                                            <Condition Binding="{Binding Content.(Panel.IsItemsHost), RelativeSource={RelativeSource Self}}" Value="False" />
                                                        </MultiDataTrigger.Conditions>
                                                        <Setter Property="Width" Value="0" />
                                                        <Setter Property="MinWidth" Value="0" />
                                                        <Setter Property="MaxWidth" Value="0" />
                                                        <Setter Property="Margin" Value="0" />
                                                        <Setter Property="Padding" Value="0" />
                                                        <Setter Property="Opacity" Value="0" />
                                                        <Setter Property="IsHitTestVisible" Value="False" />
                                                    </MultiDataTrigger>
                                                    <MultiDataTrigger>
                                                        <MultiDataTrigger.Conditions>
                                                            <Condition Binding="{Binding IsEnabled, ElementName=UniPlaySongStateBridge}" Value="True" />
                                                            <Condition Binding="{Binding Content.Height, RelativeSource={RelativeSource Self}}" Value="4" />
                                                            <Condition Binding="{Binding Content.Width, RelativeSource={RelativeSource Self}}" Value="50" />
                                                            <Condition Binding="{Binding Content.(Panel.IsItemsHost), RelativeSource={RelativeSource Self}}" Value="False" />
                                                        </MultiDataTrigger.Conditions>
                                                        <Setter Property="Width" Value="0" />
                                                        <Setter Property="MinWidth" Value="0" />
                                                        <Setter Property="MaxWidth" Value="0" />
                                                        <Setter Property="Margin" Value="0" />
                                                        <Setter Property="Padding" Value="0" />
                                                        <Setter Property="Opacity" Value="0" />
                                                        <Setter Property="IsHitTestVisible" Value="False" />
                                                    </MultiDataTrigger>
                                                </Style.Triggers>
                                            </Style>
                                        </StackPanel.Resources>
                                    </StackPanel>`;
    out = out.replace(selfClosingRe, inner);
  }
  return out;
}

function buildSteamDbOverlayMarkup(urlName, btnName, p, cornerRadius = '{DynamicResource ControlCornerRadius}') {
  return `<TextBlock x:Name="${urlName}" Visibility="Collapsed"
                   Text="{Binding Game.GameId, StringFormat='https://steamdb.info/app/{0}/graphs/', FallbackValue=''}" />
        <Button x:Name="${btnName}" Cursor="Hand" Focusable="False"
                ToolTip="Current Steam players (click to open SteamDB)"
                Command="{x:Static GlobalCommands.NavigateUrlCommand}"
                CommandParameter="{Binding Text, ElementName=${urlName}}">
            <Button.Style>
                <Style TargetType="Button">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Setter Property="Template">
                        <Setter.Value>
                            <ControlTemplate TargetType="Button">
                                <Border x:Name="HitPlate" Background="#01000000" CornerRadius="${cornerRadius}" SnapsToDevicePixels="True" />
                                <ControlTemplate.Triggers>
                                    <Trigger Property="IsMouseOver" Value="True">
                                        <Setter TargetName="HitPlate" Property="Background" Value="{DynamicResource ${p.pillHoverBg}}" />
                                        <Setter TargetName="HitPlate" Property="Opacity" Value="0.28" />
                                    </Trigger>
                                    <Trigger Property="IsPressed" Value="True">
                                        <Setter TargetName="HitPlate" Property="Background" Value="{DynamicResource ${p.pillHoverBg}}" />
                                        <Setter TargetName="HitPlate" Property="Opacity" Value="0.45" />
                                    </Trigger>
                                </ControlTemplate.Triggers>
                            </ControlTemplate>
                        </Setter.Value>
                    </Setter>
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Game.PluginId, FallbackValue={x:Null}}" Value="${STEAM_PLUGIN_ID}" />
                                <Condition Binding="{Binding ActualWidth, ElementName=NewsViewer_PlayersInGameViewerControl, Converter={StaticResource MathConverter}, ConverterParameter='x &gt; 0'}" Value="True" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Button.Style>
        </Button>`;
}

function buildPlayersInGamePill(prefix, p) {
  return `<Grid x:Name="${prefix}PlayersInGamePillHost" HorizontalAlignment="Left" Margin="0,0,0,8">
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <DataTrigger Binding="{PluginStatus Plugin=NewsViewer_15e03ffe-90f6-4e8e-bd4d-94514777481d, Status=Installed}" Value="True">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <ContentControl x:Name="NewsViewer_PlayersInGameViewerControl" HorizontalAlignment="Left" Focusable="False">
        <ContentControl.Resources>
            <Style TargetType="Button">
                <Setter Property="Cursor" Value="Hand" />
                <Setter Property="Focusable" Value="False" />
                <Setter Property="ToolTip" Value="Current Steam players (click to open SteamDB)" />
                <Setter Property="Foreground" Value="{DynamicResource TextBrush}" />
                <Setter Property="FontSize" Value="12" />
                <Setter Property="FontWeight" Value="SemiBold" />
                <Setter Property="Template">
                    <Setter.Value>
                        <ControlTemplate TargetType="Button">
                            <Border x:Name="Pill" Background="{DynamicResource ${p.pillBg}}" BorderBrush="{DynamicResource ${p.pillBorder}}"
                                    BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" Padding="9,3" SnapsToDevicePixels="True">
                                <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                                    <Ellipse Width="7" Height="7" Fill="{DynamicResource PositiveRatingBrush}" Margin="0,0,6,0" VerticalAlignment="Center" />
                                    <ContentPresenter VerticalAlignment="Center" TextElement.Foreground="{TemplateBinding Foreground}" />
                                    <TextBlock x:Name="PlayingSuffix" Text=" playing" FontSize="11.5" FontWeight="Normal" Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center" />
                                </StackPanel>
                            </Border>
                            <ControlTemplate.Triggers>
                                <Trigger Property="IsMouseOver" Value="True">
                                    <Setter TargetName="Pill" Property="Background" Value="{DynamicResource ${p.pillHoverBg}}" />
                                    <Setter Property="Foreground" Value="{DynamicResource ${p.activeFg}}" />
                                    <Setter TargetName="PlayingSuffix" Property="Foreground" Value="{DynamicResource ${p.activeFg}}" />
                                </Trigger>
                            </ControlTemplate.Triggers>
                        </ControlTemplate>
                    </Setter.Value>
                </Setter>
            </Style>
        </ContentControl.Resources>
    </ContentControl>
    ${buildSteamDbOverlayMarkup(`${prefix}SteamDbUrl`, `${prefix}SteamDbOverlayButton`, p)}
    <Border x:Name="${prefix}PlayersLoadingPill" Background="{DynamicResource ${p.pillBg}}" BorderBrush="{DynamicResource ${p.pillBorder}}"
            BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" Padding="9,3" SnapsToDevicePixels="True" IsHitTestVisible="False">
        <Border.Style>
            <Style TargetType="Border">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding ActualWidth, ElementName=NewsViewer_PlayersInGameViewerControl}" Value="0" />
                            <Condition Binding="{Binding Game.PluginId, FallbackValue={x:Null}}" Value="${STEAM_PLUGIN_ID}" />
                        </MultiDataTrigger.Conditions>
                        <MultiDataTrigger.EnterActions>
                            <BeginStoryboard x:Name="${prefix}PlayersLoadingTimer">
                                <Storyboard><ObjectAnimationUsingKeyFrames Storyboard.TargetProperty="Visibility" Duration="0:0:4"><DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static Visibility.Visible}" /><DiscreteObjectKeyFrame KeyTime="0:0:4" Value="{x:Static Visibility.Collapsed}" /></ObjectAnimationUsingKeyFrames></Storyboard>
                            </BeginStoryboard>
                        </MultiDataTrigger.EnterActions>
                        <MultiDataTrigger.ExitActions><RemoveStoryboard BeginStoryboardName="${prefix}PlayersLoadingTimer" /></MultiDataTrigger.ExitActions>
                    </MultiDataTrigger>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding ActualWidth, ElementName=NewsViewer_PlayersInGameViewerControl}" Value="0" />
                            <Condition Binding="{Binding Game.Source.Name, FallbackValue={x:Null}}" Value="Steam" />
                        </MultiDataTrigger.Conditions>
                        <MultiDataTrigger.EnterActions>
                            <BeginStoryboard x:Name="${prefix}PlayersLoadingSrcTimer">
                                <Storyboard><ObjectAnimationUsingKeyFrames Storyboard.TargetProperty="Visibility" Duration="0:0:4"><DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static Visibility.Visible}" /><DiscreteObjectKeyFrame KeyTime="0:0:4" Value="{x:Static Visibility.Collapsed}" /></ObjectAnimationUsingKeyFrames></Storyboard>
                            </BeginStoryboard>
                        </MultiDataTrigger.EnterActions>
                        <MultiDataTrigger.ExitActions><RemoveStoryboard BeginStoryboardName="${prefix}PlayersLoadingSrcTimer" /></MultiDataTrigger.ExitActions>
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Border.Style>
        <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
            <Ellipse Width="7" Height="7" Fill="{DynamicResource TextBrushDarker}" Opacity="0.65" Margin="0,0,6,0" VerticalAlignment="Center" />
            <TextBlock Text="Loading..." FontSize="11.5" Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center" />
        </StackPanel>
    </Border>
    <Border x:Name="${prefix}PlayersNoDataPill" Background="{DynamicResource ${p.pillBg}}" BorderBrush="{DynamicResource ${p.pillBorder}}"
            BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" Padding="9,3" Opacity="0.55" SnapsToDevicePixels="True" IsHitTestVisible="False">
        <Border.Style>
            <Style TargetType="Border">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding ActualWidth, ElementName=NewsViewer_PlayersInGameViewerControl}" Value="0" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}PlayersLoadingPill}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Border.Style>
        <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
            <Ellipse Width="7" Height="7" Fill="{DynamicResource TextBrushDarker}" Opacity="0.45" Margin="0,0,6,0" VerticalAlignment="Center" />
            <TextBlock Text="No data" FontSize="11.5" Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center" />
        </StackPanel>
    </Border>
</Grid>`;
}

/** Find the complete decorative title unit around PART_TextDisplayName (including shadows, outlines, underlines, highlighters, suffixes) without swallowing icons or buttons. */
function findTitleUnit(source, titleNode) {
  let unit = titleNode;
  while (unit.parent) {
    const parent = unit.parent;
    if (!['Grid', 'StackPanel', 'WrapPanel', 'Border'].includes(parent.tag)) break;
    const raw = source.slice(parent.start, parent.end);
    if (
      hasDescendant(parent, n =>
        ['PART_ImageIcon', 'PART_ButtonPlayAction', 'InlineSidePanelCloseButton', 'PART_ImageCover', 'PART_ElemDescription'].includes(nodeName(n)) ||
        /MainColumn$|OverviewBody$|HeaderBlock$/i.test(nodeName(n))
      ) ||
      raw.includes('SlantPlateTemplate')
    ) {
      break;
    }
    unit = parent;
  }
  return unit;
}

/** Wrap the complete titleUnit in a zero-height-overhead logo-swap Grid preserving exact original layout & shadow alignment. */
function wrapTitleUnitWithLogo(source, titleUnit, prefix = 'Details') {
  const logoMaxH = prefix === 'Details' ? 136 : 96;
  let inner = source.slice(titleUnit.start, titleUnit.end);
  const outerAttrs = [];
  for (const attr of ['Grid.Column', 'Grid.Row', 'Grid.ColumnSpan', 'Grid.RowSpan', 'DockPanel.Dock']) {
    if (titleUnit.attrs[attr] !== undefined) {
      outerAttrs.push(`${attr}="${titleUnit.attrs[attr]}"`);
      const openEndRel = titleUnit.openEnd - titleUnit.start;
      const openTag = inner.slice(0, openEndRel).replace(new RegExp(`\\s+${attr.replace('.', '\\.')}="[^"]*"`), '');
      inner = openTag + inner.slice(openEndRel);
    }
  }
  const va = titleUnit.attrs.VerticalAlignment || 'Center';
  outerAttrs.push(`VerticalAlignment="${va}"`);
  if (titleUnit.attrs.HorizontalAlignment) {
    outerAttrs.push(`HorizontalAlignment="${titleUnit.attrs.HorizontalAlignment}"`);
  }
  const wrapped = `<Grid ${outerAttrs.join(' ')}>
    <Grid HorizontalAlignment="Left">
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=EnableLogos, FallbackValue=False}" Value="True" />
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=IsLogoAvailable, FallbackValue=False}" Value="True" />
                            <Condition Binding="{Binding HasContent, ElementName=ExtraMetadataLoader_LogoLoaderControl}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
        <ContentControl x:Name="ExtraMetadataLoader_LogoLoaderControl" MaxHeight="${logoMaxH}" HorizontalAlignment="Left" VerticalAlignment="Center" />
    </Grid>
    <Grid>
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Visibility" Value="Visible" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=EnableLogos, FallbackValue=False}" Value="True" />
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=IsLogoAvailable, FallbackValue=False}" Value="True" />
                            <Condition Binding="{Binding HasContent, ElementName=ExtraMetadataLoader_LogoLoaderControl}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
        ${inner}
    </Grid>
</Grid>`;
  return source.slice(0, titleUnit.start) + wrapped + source.slice(titleUnit.end);
}

/**
 * Find the hero header row enclosing PART_ImageIcon + PART_TextDisplayName (and any same-row action buttons
 * or decorative title plate like SlantPlateTemplate / TitleBand) without climbing into a vertical StackPanel or body container.
 */
function findHeroHeaderUnit(nodes, prefix) {
  const title = findByName(nodes, 'PART_TextDisplayName');
  if (!title) return null;
  const icon = findByName(nodes, 'PART_ImageIcon');
  const ancestors = (n) => { const a = []; for (let c = n; c; c = c.parent) a.push(c); return a; };
  const tAnc = ancestors(title);
  const iAnc = icon ? ancestors(icon) : [];
  let unit = (icon && tAnc.find(a => iAnc.includes(a))) || title.parent;

  const isBodyContainer = (n) =>
    hasDescendant(n, c => {
      const nm = nodeName(c);
      return nm === `${prefix}OverviewBody` || nm === `${prefix}MainColumn` || nm === `${prefix}TabStrip` || nm.endsWith('BannerSpacer');
    });

  while (unit.parent && unit.parent.tag && !unit.parent.tag.includes('.')) {
    const parent = unit.parent;
    if (parent.tag === 'ControlTemplate' || parent.tag === 'ScrollViewer') break;
    if (parent.tag === 'StackPanel' && parent.attrs?.Orientation !== 'Horizontal') break;
    if (isBodyContainer(parent)) break;
    unit = parent;
  }
  return unit;
}

/**
 * Restore original PART_TextDisplayName + decorative title-layer alignment (wrapping the whole titleUnit with LogoLoaderControl)
 * and place NewsViewer_PlayersInGameViewerControl cleanly on top of the game icon + title row inside {prefix}HeroHeaderStack.
 */
function fixTitleLayoutAndRelocatePlayersPill(source, prefix, p) {
  if (source.includes('<!-- BAYLIGHT-SIDEBAR-MANAGED -->')) return source;

  let out = source;
  // 1. Unwrap old <StackPanel VerticalAlignment="Center"> that stacked Logo + PART_TextDisplayName + NewsViewer pill together.
  const { nodes: n1 } = parseXamlTree(out);
  const oldLogo = findByName(n1, 'ExtraMetadataLoader_LogoLoaderControl');
  const oldNv = findByName(n1, 'NewsViewer_PlayersInGameViewerControl');
  const oldTitle = findByName(n1, 'PART_TextDisplayName');
  if (oldLogo && oldNv && oldTitle && !out.includes(`x:Name="${prefix}PlayersInGamePillHost"`)) {
    let common = oldTitle.parent;
    while (common && !(oldLogo.start > common.start && oldLogo.end < common.end && oldNv.start > common.start && oldNv.end < common.end)) {
      common = common.parent;
    }
    if (common && common.tag === 'StackPanel') {
      let rawTitle = out.slice(oldTitle.start, oldTitle.end);
      const restoreAttrs = [];
      for (const attr of ['Grid.Column', 'Grid.Row', 'Grid.ColumnSpan', 'Grid.RowSpan', 'DockPanel.Dock', 'Margin']) {
        if (common.attrs[attr] !== undefined && oldTitle.attrs[attr] === undefined) {
          restoreAttrs.push(`${attr}="${common.attrs[attr]}"`);
        }
      }
      if (restoreAttrs.length > 0) {
        const tagEnd = oldTitle.tag.length + 1;
        rawTitle = rawTitle.slice(0, tagEnd) + ' ' + restoreAttrs.join(' ') + rawTitle.slice(tagEnd);
      }
      out = out.slice(0, common.start) + rawTitle + out.slice(common.end);
    }
  }

  // 2. Wrap the complete titleUnit (PART_TextDisplayName + any shadow/outline/underline/highlighter/suffix siblings) cleanly for Logo swap.
  if (!out.includes('x:Name="ExtraMetadataLoader_LogoLoaderControl"')) {
    const { nodes: n2 } = parseXamlTree(out);
    const titleNode = findByName(n2, 'PART_TextDisplayName');
    if (titleNode) {
      const titleUnit = findTitleUnit(out, titleNode);
      out = wrapTitleUnitWithLogo(out, titleUnit, prefix);
    }
  }

  // 3. Place (or refresh) PlayersInGamePillHost directly on top of the game icon + title row inside {prefix}HeroHeaderStack.
  if (out.includes(`x:Name="${prefix}HeroHeaderStack"`)) {
    const { nodes: nExist } = parseXamlTree(out);
    const curPill = findByName(nExist, `${prefix}PlayersInGamePillHost`);
    if (curPill) {
      return out.slice(0, curPill.start) + indent(buildPlayersInGamePill(prefix, p), 4).trimStart() + out.slice(curPill.end);
    }
    return out;
  }

  // Remove any previous PlayersInGamePillHost (e.g. previously placed above {prefix}TabStrip) before inserting above hero header.
  const { nodes: n3 } = parseXamlTree(out);
  const existingPill = findByName(n3, `${prefix}PlayersInGamePillHost`);
  if (existingPill) {
    let s = existingPill.start;
    let e = existingPill.end;
    while (s > 0 && (out[s - 1] === ' ' || out[s - 1] === '\t')) s--;
    if (out[e] === '\r' && out[e + 1] === '\n') e += 2;
    else if (out[e] === '\n') e += 1;
    out = out.slice(0, s) + out.slice(e);
  }

  const { nodes: n4 } = parseXamlTree(out);
  const heroUnit = findHeroHeaderUnit(n4, prefix);
  if (heroUnit) {
    const moveAttrs = ['Margin', 'MaxWidth', 'Grid.Row', 'Grid.Column', 'Grid.RowSpan', 'Grid.ColumnSpan', 'DockPanel.Dock', 'Panel.ZIndex', 'HorizontalAlignment', 'VerticalAlignment'];
    const outerAttrs = [];
    let openTag = out.slice(heroUnit.start, heroUnit.openEnd);
    for (const attr of moveAttrs) {
      if (heroUnit.attrs?.[attr] !== undefined) {
        outerAttrs.push(`${attr}="${heroUnit.attrs[attr]}"`);
        openTag = openTag.replace(new RegExp(`\\s+${attr.replace('.', '\\.')}="[^"]*"`, 'g'), '');
      }
    }
    const innerUnit = openTag + out.slice(heroUnit.openEnd, heroUnit.end);
    const outerAttrStr = outerAttrs.length ? ' ' + outerAttrs.join(' ') : '';
    const wrapped = `<StackPanel x:Name="${prefix}HeroHeaderStack"${outerAttrStr}>\n${indent(buildPlayersInGamePill(prefix, p), 4)}\n${innerUnit}\n</StackPanel>`;
    out = out.slice(0, heroUnit.start) + wrapped + out.slice(heroUnit.end);
  }
  return out;
}

/** Idempotently inject SteamDbOverlayButton right after NewsViewer_PlayersInGameViewerControl (Finding F21: NewsViewer cache-hit clears steamId). */
function upsertSteamDbPlayersOverlay(source, prefix, p) {
  const btnName = `${prefix}SteamDbOverlayButton`;
  if (source.includes(`x:Name="${btnName}"`)) return source;
  const { nodes } = parseXamlTree(source);
  const nv = findByName(nodes, 'NewsViewer_PlayersInGameViewerControl');
  if (!nv) return source;
  const overlay = buildSteamDbOverlayMarkup(`${prefix}SteamDbUrl`, btnName, p);
  return source.slice(0, nv.end) + '\n        ' + overlay + source.slice(nv.end);
}

/** Idempotently update DerivedStyles/GridViewItemTemplate.xaml with hover-only NewsViewer player count + hover-only DuplicateHider launcher icons. */
export function patchGridViewItemTemplatePlugins(source, p) {
  let out = ensureSysNamespace(source);

  const dhTileBlock = `
                                    <!-- DuplicateHider launcher icons, bottom-left on hover, gated by ShowDuplicateHiderIcons.
                                         SourceSelector exits immediately while Collapsed (IsVisible == false), so grid scrolling stays zero-cost. -->
                                    <Grid x:Name="GridTileDuplicateHider" Visibility="Collapsed" HorizontalAlignment="Left" VerticalAlignment="Bottom" Margin="6" Panel.ZIndex="4">
                                        <Grid Tag="{DynamicResource ShowDuplicateHiderIcons}">
                                            <Grid.Style>
                                                <Style TargetType="Grid">
                                                    <Setter Property="Visibility" Value="Collapsed" />
                                                    <Style.Triggers>
                                                        <MultiDataTrigger>
                                                            <MultiDataTrigger.Conditions>
                                                                <Condition Binding="{PluginStatus Plugin=felixkmh_DuplicateHider_Plugin, Status=Installed}" Value="True" />
                                                                <Condition Binding="{Binding Tag, RelativeSource={RelativeSource Self}}">
                                                                    <Condition.Value>
                                                                        <sys:Boolean>True</sys:Boolean>
                                                                    </Condition.Value>
                                                                </Condition>
                                                            </MultiDataTrigger.Conditions>
                                                            <Setter Property="Visibility" Value="Visible" />
                                                        </MultiDataTrigger>
                                                    </Style.Triggers>
                                                </Style>
                                            </Grid.Style>
                                            <Border Background="{DynamicResource ${p.scrimBg}}" BorderBrush="{DynamicResource ${p.pillBorder}}"
                                                    BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" IsHitTestVisible="False" SnapsToDevicePixels="True">
                                                <Border.Style>
                                                    <Style TargetType="Border">
                                                        <Setter Property="Visibility" Value="Collapsed" />
                                                        <Style.Triggers>
                                                            <DataTrigger Binding="{Binding ActualWidth, ElementName=DuplicateHider_SourceSelector, Converter={StaticResource MathConverter}, ConverterParameter='x &gt; 0'}" Value="True">
                                                                <Setter Property="Visibility" Value="Visible" />
                                                            </DataTrigger>
                                                        </Style.Triggers>
                                                    </Style>
                                                </Border.Style>
                                            </Border>
                                            <ContentControl x:Name="DuplicateHider_SourceSelector" Margin="4,2" Focusable="False" VerticalAlignment="Center" />
                                        </Grid>
                                    </Grid>`;

  const ensureGridTileHoverDuplicateHider = (src) => {
    let cur = src;
    if (cur.includes('x:Name="GridTileDuplicateHider"')) {
      const { nodes: nDh } = parseXamlTree(cur);
      const oldDh = findByName(nDh, 'GridTileDuplicateHider');
      if (oldDh) {
        cur = cur.slice(0, oldDh.start) + dhTileBlock.trimStart() + cur.slice(oldDh.end);
      }
      return cur;
    }
    const { nodes: nDh } = parseXamlTree(cur);
    const itemStyle = nDh.find(n => n.tag === 'Style' && n.attrs['x:Key'] === 'GridViewItemTemplate');
    const ct = itemStyle && nDh.find(n => n.tag === 'ControlTemplate' && n.start > itemStyle.start && n.end < itemStyle.end &&
      (n.attrs.TargetType === '{x:Type GameListItem}' || n.attrs.TargetType === 'GameListItem'));
    const badges = ct && nDh.find(n => n.start > ct.start && n.end < ct.end && nodeName(n) === 'GridTileBadges');
    const triggers = ct && ct.children.find(c => c.tag === 'ControlTemplate.Triggers');
    if (!badges || !triggers) return cur;
    const hoverTrig = triggers.children.find(c => c.tag === 'Trigger' && c.attrs.Property === 'IsMouseOver' && c.attrs.Value === 'True');
    const edits = [{ pos: badges.end, text: dhTileBlock }];
    if (hoverTrig) {
      edits.push({
        pos: hoverTrig.openEnd,
        text: '\n                            <Setter Property="Visibility" Value="Visible" TargetName="GridTileDuplicateHider" />',
      });
    } else {
      edits.push({
        pos: triggers.closeStart,
        text: `\n                        <Trigger Property="IsMouseOver" Value="True">\n                            <Setter Property="Visibility" Value="Visible" TargetName="GridTileDuplicateHider" />\n                        </Trigger>\n`,
      });
    }
    edits.sort((a, b) => b.pos - a.pos);
    for (const e of edits) cur = cur.slice(0, e.pos) + e.text + cur.slice(e.pos);
    return cur;
  };

  if (out.includes('x:Name="NewsViewer_PlayersInGameViewerControl"')) {
    if (!out.includes('x:Name="GridTileSteamDbOverlayButton"')) {
      const { nodes } = parseXamlTree(out);
      const nv = findByName(nodes, 'NewsViewer_PlayersInGameViewerControl');
      if (nv) {
        const overlay = buildSteamDbOverlayMarkup('GridTileSteamDbUrl', 'GridTileSteamDbOverlayButton', p);
        out = out.slice(0, nv.end) + '\n                                        ' + overlay + out.slice(nv.end);
      }
    }
    // Refresh Grid tile NewsViewer hover foreground so Silver98/high-contrast themes never render dark text on dark activeBg
    out = out.replace(
      /<TextBlock Text=" playing" FontSize="11" FontWeight="Normal" Foreground="\{DynamicResource TextBrushDarker\}" VerticalAlignment="Center" \/>/,
      '<TextBlock x:Name="PlayingSuffix" Text=" playing" FontSize="11" FontWeight="Normal" Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center" />'
    );
    out = out.replace(
      /<Setter TargetName="Pill" Property="Background" Value="\{DynamicResource [^"]+\}" \/>(\s*<\/Trigger>)/,
      `<Setter TargetName="Pill" Property="Background" Value="{DynamicResource ${p.pillHoverBg}}" />\n                                                                        <Setter Property="Foreground" Value="{DynamicResource ${p.activeFg}}" />\n                                                                        <Setter TargetName="PlayingSuffix" Property="Foreground" Value="{DynamicResource ${p.activeFg}}" />$1`
    );
    out = ensureGridTileHoverDuplicateHider(out);
    return out;
  }

  const { nodes } = parseXamlTree(out);
  const itemStyle = nodes.find(n => n.tag === 'Style' && n.attrs['x:Key'] === 'GridViewItemTemplate');
  if (!itemStyle) throw new Error('GridViewItemTemplate.xaml: missing GridViewItemTemplate Style');
  const ct = nodes.find(n => n.tag === 'ControlTemplate' && n.start > itemStyle.start && n.end < itemStyle.end &&
    (n.attrs.TargetType === '{x:Type GameListItem}' || n.attrs.TargetType === 'GameListItem'));
  if (!ct) throw new Error('GridViewItemTemplate.xaml: missing GameListItem ControlTemplate');

  const coverImg = nodes.find(n => n.start > ct.start && n.end < ct.end && nodeName(n) === 'PART_ImageCover');
  if (!coverImg) throw new Error('GridViewItemTemplate.xaml: missing PART_ImageCover');
  const coverParent = coverImg.parent;

  const badgeBlock = `
                                    <!-- Live Steam player count (NewsViewer), top-left on hover, gated by ShowGridPlayerCount. -->
                                    <Grid x:Name="GridTileBadges" Visibility="Collapsed" HorizontalAlignment="Left" VerticalAlignment="Top" Margin="6" Panel.ZIndex="4">
                                        <ContentControl x:Name="NewsViewer_PlayersInGameViewerControl" Focusable="False"
                                                        Tag="{DynamicResource ShowGridPlayerCount}">
                                            <ContentControl.Style>
                                                <Style TargetType="ContentControl">
                                                    <Setter Property="Visibility" Value="Visible" />
                                                    <Style.Triggers>
                                                        <DataTrigger Binding="{PluginStatus Plugin=NewsViewer_15e03ffe-90f6-4e8e-bd4d-94514777481d, Status=Installed}" Value="False">
                                                            <Setter Property="Visibility" Value="Collapsed" />
                                                        </DataTrigger>
                                                        <DataTrigger Binding="{Binding Tag, RelativeSource={RelativeSource Self}}">
                                                            <DataTrigger.Value>
                                                                <sys:Boolean>False</sys:Boolean>
                                                            </DataTrigger.Value>
                                                            <Setter Property="Visibility" Value="Collapsed" />
                                                        </DataTrigger>
                                                    </Style.Triggers>
                                                </Style>
                                            </ContentControl.Style>
                                            <ContentControl.Resources>
                                                <Style TargetType="Button">
                                                    <Setter Property="Cursor" Value="Hand" />
                                                    <Setter Property="Focusable" Value="False" />
                                                    <Setter Property="ToolTip" Value="Current Steam players (click to open SteamDB)" />
                                                    <Setter Property="Foreground" Value="{DynamicResource TextBrush}" />
                                                    <Setter Property="FontSize" Value="12" />
                                                    <Setter Property="FontWeight" Value="SemiBold" />
                                                    <Setter Property="Template">
                                                        <Setter.Value>
                                                            <ControlTemplate TargetType="Button">
                                                                <Border x:Name="Pill" Background="{DynamicResource ${p.scrimBg}}" BorderBrush="{DynamicResource ${p.pillBorder}}"
                                                                        BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" Padding="8,3" SnapsToDevicePixels="True">
                                                                    <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                                                                        <Ellipse Width="7" Height="7" Fill="{DynamicResource PositiveRatingBrush}" Margin="0,0,6,0" VerticalAlignment="Center" />
                                                                        <ContentPresenter VerticalAlignment="Center" TextElement.Foreground="{TemplateBinding Foreground}" />
                                                                        <TextBlock x:Name="PlayingSuffix" Text=" playing" FontSize="11" FontWeight="Normal" Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center" />
                                                                    </StackPanel>
                                                                </Border>
                                                                <ControlTemplate.Triggers>
                                                                    <Trigger Property="IsMouseOver" Value="True">
                                                                        <Setter TargetName="Pill" Property="Background" Value="{DynamicResource ${p.pillHoverBg}}" />
                                                                        <Setter Property="Foreground" Value="{DynamicResource ${p.activeFg}}" />
                                                                        <Setter TargetName="PlayingSuffix" Property="Foreground" Value="{DynamicResource ${p.activeFg}}" />
                                                                    </Trigger>
                                                                </ControlTemplate.Triggers>
                                                            </ControlTemplate>
                                                        </Setter.Value>
                                                    </Setter>
                                                </Style>
                                            </ContentControl.Resources>
                                        </ContentControl>
                                        ${buildSteamDbOverlayMarkup('GridTileSteamDbUrl', 'GridTileSteamDbOverlayButton', p)}
                                    </Grid>${dhTileBlock}`;

  // Find direct <ControlTemplate.Triggers> of GridViewItemTemplate's ControlTemplate.
  const triggers = ct.children.find(c => c.tag === 'ControlTemplate.Triggers');
  if (!triggers) throw new Error('GridViewItemTemplate.xaml: missing ControlTemplate.Triggers');
  const hoverTrig = triggers.children.find(c => c.tag === 'Trigger' && c.attrs.Property === 'IsMouseOver' && c.attrs.Value === 'True');

  // Apply edits from end to start so offsets stay valid.
  const edits = [];
  if (hoverTrig) {
    edits.push({
      pos: hoverTrig.openEnd,
      text: '\n                            <Setter Property="Visibility" Value="Visible" TargetName="GridTileBadges" />\n                            <Setter Property="Visibility" Value="Visible" TargetName="GridTileDuplicateHider" />',
    });
  } else {
    edits.push({
      pos: triggers.closeStart,
      text: `\n                        <Trigger Property="IsMouseOver" Value="True">\n                            <Setter Property="Visibility" Value="Visible" TargetName="GridTileBadges" />\n                            <Setter Property="Visibility" Value="Visible" TargetName="GridTileDuplicateHider" />\n                        </Trigger>\n`,
    });
  }
  // Insert GridTileBadges + GridTileDuplicateHider as the last children of coverParent (inside the rounded/clipped cover grid, above cover art & shades).
  edits.push({ pos: coverParent.closeStart, text: badgeBlock + '\n' });
  edits.sort((a, b) => b.pos - a.pos);
  for (const e of edits) {
    out = out.slice(0, e.pos) + e.text + out.slice(e.pos);
  }
  return out;
}

/**
 * Idempotently create or update DerivedStyles/DetailsViewItemTemplate.xaml with a right-docked, hover-only
 * DuplicateHider_SourceSelector gated by ShowDuplicateHiderIcons. Because SourceSelector exits immediately
 * while Collapsed (IsVisible == false), scrolling the Details list stays zero-cost.
 */
export function patchDetailsViewItemTemplatePlugins(source) {
  const rowDhHost = `                            <Grid x:Name="DetailsRowDuplicateHider" DockPanel.Dock="Right" Visibility="Collapsed" VerticalAlignment="Center" Margin="6,0,4,0">
                                <ContentControl x:Name="DuplicateHider_SourceSelector" Focusable="False" VerticalAlignment="Center"
                                                Tag="{DynamicResource ShowDuplicateHiderIcons}">
                                    <ContentControl.Style>
                                        <Style TargetType="ContentControl">
                                            <Setter Property="Visibility" Value="Collapsed" />
                                            <Style.Triggers>
                                                <MultiDataTrigger>
                                                    <MultiDataTrigger.Conditions>
                                                        <Condition Binding="{PluginStatus Plugin=felixkmh_DuplicateHider_Plugin, Status=Installed}" Value="True" />
                                                        <Condition Binding="{Binding Tag, RelativeSource={RelativeSource Self}}">
                                                            <Condition.Value>
                                                                <sys:Boolean>True</sys:Boolean>
                                                            </Condition.Value>
                                                        </Condition>
                                                    </MultiDataTrigger.Conditions>
                                                    <Setter Property="Visibility" Value="Visible" />
                                                </MultiDataTrigger>
                                            </Style.Triggers>
                                        </Style>
                                    </ContentControl.Style>
                                </ContentControl>
                            </Grid>`;

  if (!source) {
    return `<!--
    Overlay on Playnite Default/DerivedStyles/DetailsViewItemTemplate.xaml: standard game row with hover-only
    DuplicateHider_SourceSelector on the right (gated by ThemeModifier's ShowDuplicateHiderIcons).
    SourceSelector skips all work while Collapsed (IsVisible == false), keeping list scrolling zero-cost.
-->
<ResourceDictionary xmlns="http://schemas.microsoft.com/winfx/2006/xaml/presentation"
                    xmlns:x="http://schemas.microsoft.com/winfx/2006/xaml"
                    xmlns:sys="clr-namespace:System;assembly=mscorlib"
                    xmlns:mc="http://schemas.openxmlformats.org/markup-compatibility/2006"
                    xmlns:d="http://schemas.microsoft.com/expression/blend/2008"
                    mc:Ignorable="d">

    <Style x:Key="DetailsViewItemTemplate" TargetType="{x:Type GameListItem}">
        <Setter Property="Template">
            <Setter.Value>
                <ControlTemplate TargetType="{x:Type GameListItem}">
                    <Border Name="PART_PanelHost" Padding="10,3,0,3" Background="Transparent"
                            d:DataContext="{x:Static DesignMainViewModel.DesignSelectedGameIntance}">
                        <DockPanel LastChildFill="True">
                            <Image Name="PART_ImageIcon"
                                   Height="{Settings DetailsViewListIconSize}"
                                   RenderOptions.BitmapScalingMode="Fant"
                                   DockPanel.Dock="Left" Margin="0,0,8,0" />
${rowDhHost}
                            <TextBlock Text="{Binding DisplayName}" TextTrimming="CharacterEllipsis"
                                       VerticalAlignment="Center" />
                        </DockPanel>
                    </Border>
                    <ControlTemplate.Triggers>
                        <Trigger Property="IsMouseOver" Value="True">
                            <Setter Property="Visibility" Value="Visible" TargetName="DetailsRowDuplicateHider" />
                        </Trigger>
                    </ControlTemplate.Triggers>
                </ControlTemplate>
            </Setter.Value>
        </Setter>
    </Style>
</ResourceDictionary>
`;
  }

  let out = ensureSysNamespace(source);
  if (out.includes('x:Name="DetailsRowDuplicateHider"')) return out;

  const { nodes } = parseXamlTree(out);
  const ct = nodes.find(n => n.tag === 'ControlTemplate');
  const icon = ct && nodes.find(n => n.start > ct.start && n.end < ct.end && nodeName(n) === 'PART_ImageIcon');
  if (!ct || !icon || icon.parent?.tag !== 'DockPanel') return out;
  const dock = icon.parent;
  const textChild = dock.children.find(c => c.tag === 'TextBlock');
  const triggers = ct.children.find(c => c.tag === 'ControlTemplate.Triggers');

  const edits = [];
  // Ensure LastChildFill="True" on DockPanel and remove DockPanel.Dock="Left" from TextBlock so long names ellipsize before the right-docked hover icon.
  if (!dock.attrs.LastChildFill) {
    edits.push({ pos: dock.start + '<DockPanel'.length, text: ' LastChildFill="True"' });
  }
  if (textChild && textChild.attrs['DockPanel.Dock']) {
    const tbOpen = out.slice(textChild.start, textChild.openEnd);
    const cleaned = tbOpen.replace(/\s+DockPanel\.Dock="[^"]*"/, '');
    edits.push({ pos: textChild.start, end: textChild.openEnd, text: cleaned });
  }
  // Insert DetailsRowDuplicateHider right after PART_ImageIcon (before the LastChildFill TextBlock)
  edits.push({ pos: icon.end, text: '\n' + rowDhHost });

  if (triggers) {
    const hoverTrig = triggers.children.find(c => c.tag === 'Trigger' && c.attrs.Property === 'IsMouseOver' && c.attrs.Value === 'True');
    if (hoverTrig) {
      edits.push({ pos: hoverTrig.openEnd, text: '\n                            <Setter Property="Visibility" Value="Visible" TargetName="DetailsRowDuplicateHider" />' });
    } else {
      edits.push({
        pos: triggers.closeStart,
        text: `                        <Trigger Property="IsMouseOver" Value="True">\n                            <Setter Property="Visibility" Value="Visible" TargetName="DetailsRowDuplicateHider" />\n                        </Trigger>\n                    `,
      });
    }
  } else {
    edits.push({
      pos: ct.closeStart,
      text: `                    <ControlTemplate.Triggers>\n                        <Trigger Property="IsMouseOver" Value="True">\n                            <Setter Property="Visibility" Value="Visible" TargetName="DetailsRowDuplicateHider" />\n                        </Trigger>\n                    </ControlTemplate.Triggers>\n                `,
    });
  }

  edits.sort((a, b) => b.pos - a.pos);
  for (const e of edits) {
    out = out.slice(0, e.pos) + e.text + out.slice(e.end ?? e.pos);
  }
  return out;
}

function resourceOrLiteral(value) {
  return /^\d+(\.\d+)?$/.test(String(value)) ? String(value) : `{DynamicResource ${value}}`;
}

function attrOrResource(value) {
  if (!value) return '';
  return String(value).startsWith('{') ? String(value) : resourceOrLiteral(value);
}

function brushResource(value) {
  if (!value) return '';
  return String(value).startsWith('{') ? String(value) : `{DynamicResource ${value}}`;
}

/** Upgrade PART_CustomGameActivityButton to the 28x28 expand-arrows icon button matching metadata foregrounds. */
export function upgradeGameActivityButton(source, p, gaOpts = null) {
  const expandFg = gaOpts?.labelForeground ? brushResource(gaOpts.labelForeground) : '{DynamicResource TextBrushDarker}';
  const expandHoverFg = `{DynamicResource ${p.activeFg}}`;
  const replacement = `<Button x:Name="PART_CustomGameActivityButton" DockPanel.Dock="Right" Width="28" Height="28" MinWidth="28" MinHeight="28" Padding="0" Focusable="False" Cursor="Hand" VerticalAlignment="Center" Margin="8,-5,0,-5" Foreground="${expandFg}" ToolTip="Open full GameActivity stats">
                <Button.Template>
                    <ControlTemplate TargetType="Button">
                        <Border x:Name="Plate" Width="28" Height="28" CornerRadius="{DynamicResource ControlCornerRadius}" Background="Transparent" SnapsToDevicePixels="True">
                            <TextBlock x:Name="Glyph" Text="&#xE740;" FontFamily="Segoe MDL2 Assets" FontSize="13" Foreground="{TemplateBinding Foreground}" HorizontalAlignment="Center" VerticalAlignment="Center" />
                        </Border>
                        <ControlTemplate.Triggers>
                            <Trigger Property="IsMouseOver" Value="True">
                                <Setter TargetName="Plate" Property="Background" Value="{DynamicResource ${p.activeBg}}" />
                                <Setter TargetName="Glyph" Property="Foreground" Value="${expandHoverFg}" />
                            </Trigger>
                            <Trigger Property="IsPressed" Value="True">
                                <Setter TargetName="Plate" Property="Background" Value="{DynamicResource ${p.pillBg}}" />
                            </Trigger>
                        </ControlTemplate.Triggers>
                    </ControlTemplate>
                </Button.Template>
            </Button>`;
  const selfClosingRe = /<Button\b[^>]*x:Name="PART_CustomGameActivityButton"[^>]*\/>/;
  if (selfClosingRe.test(source)) {
    return source.replace(selfClosingRe, replacement);
  }
  // Refresh hover foreground on already-upgraded buttons so activeBg/activeFg contrast always holds (e.g. Silver98).
  if (!source.includes('<!-- BAYLIGHT-SIDEBAR-MANAGED -->')) {
    const { nodes } = parseXamlTree(source);
    const btn = findByName(nodes, 'PART_CustomGameActivityButton');
    if (btn && !btn.selfClosing) {
      const current = source.slice(btn.start, btn.end);
      if (current.includes('&#xE740;') && !current.includes(`Value="${expandHoverFg}"`)) {
        return source.slice(0, btn.start) + replacement + source.slice(btn.end);
      }
    }
  }
  return source;
}

// ---- Overview XAML fragment builders (all themed via palette `p` and GameActivity metadata options `gaOpts`) ----

function buildSidebarPluginCards(p, gaOpts, prefix = 'Details') {
  const bgAttr = gaOpts.backgroundBrush ? ` Background="${brushResource(gaOpts.backgroundBrush)}"` : '';
  const brAttr = gaOpts.borderBrush && gaOpts.borderThickness && gaOpts.borderThickness !== '0'
    ? ` BorderBrush="${brushResource(gaOpts.borderBrush)}" BorderThickness="${gaOpts.borderThickness}"`
    : '';
  const crAttr = gaOpts.cornerRadius ? ` CornerRadius="${gaOpts.cornerRadius}"` : '';
  const contentMarginAttr = gaOpts.padding && gaOpts.padding !== '0' ? ` Margin="${gaOpts.padding}"` : '';
  const sectionMargin = gaOpts.margin || '0,0,0,12';

  const hdrFamily = gaOpts.headerFontFamily ? ` FontFamily="${attrOrResource(gaOpts.headerFontFamily)}"` : '';
  const hdrSize = gaOpts.headerFontSize ? ` FontSize="${attrOrResource(gaOpts.headerFontSize)}"` : '';
  const hdrWeight = gaOpts.headerFontWeight || 'Bold';
  const hdrFg = gaOpts.headerForeground ? ` Foreground="${brushResource(gaOpts.headerForeground)}"` : '';

  const lblAttrs = [
    gaOpts.labelStyle ? `Style="${gaOpts.labelStyle}"` : '',
    gaOpts.labelFontFamily ? `FontFamily="${attrOrResource(gaOpts.labelFontFamily)}"` : '',
    gaOpts.labelFontSize ? `FontSize="${attrOrResource(gaOpts.labelFontSize)}"` : '',
    gaOpts.labelFontWeight && gaOpts.labelFontWeight !== 'Normal' ? `FontWeight="${gaOpts.labelFontWeight}"` : '',
    gaOpts.labelForeground ? `Foreground="${brushResource(gaOpts.labelForeground)}"` : '',
  ].filter(Boolean).join(' ');
  const lblAttrStr = lblAttrs ? ' ' + lblAttrs : '';

  const valAttrs = [
    gaOpts.valueStyle ? `Style="${gaOpts.valueStyle}"` : '',
    gaOpts.valueFontFamily ? `FontFamily="${attrOrResource(gaOpts.valueFontFamily)}"` : '',
    gaOpts.valueFontSize ? `FontSize="${attrOrResource(gaOpts.valueFontSize)}"` : '',
    gaOpts.valueFontWeight && gaOpts.valueFontWeight !== 'Normal' ? `FontWeight="${gaOpts.valueFontWeight}"` : '',
    gaOpts.valueForeground ? `Foreground="${brushResource(gaOpts.valueForeground)}"` : '',
  ].filter(Boolean).join(' ');
  const valAttrStr = valAttrs ? ' ' + valAttrs : '';

  const valFg = gaOpts.valueForeground ? brushResource(gaOpts.valueForeground) : '{DynamicResource TextBrush}';
  const lblFg = gaOpts.labelForeground ? brushResource(gaOpts.labelForeground) : '{DynamicResource TextBrushDarker}';
  const valFontFamilyAttr = gaOpts.valueFontFamily ? ` FontFamily="${attrOrResource(gaOpts.valueFontFamily)}"` : '';
  const lblFontFamilyAttr = gaOpts.labelFontFamily ? ` FontFamily="${attrOrResource(gaOpts.labelFontFamily)}"` : '';
  const captionSizeAttr = gaOpts.labelFontSize ? ` FontSize="${attrOrResource(gaOpts.labelFontSize)}"` : ' FontSize="12"';
  const iconRimBrush = gaOpts.dividerBrush && !gaOpts.dividerXaml ? brushResource(gaOpts.dividerBrush) : `{DynamicResource ${p.pillBorder}}`;

  const bottomRule = !gaOpts.bottomDivider
    ? ''
    : gaOpts.dividerXaml
      ? `\n        <Border${gaOpts.dividerThickness && gaOpts.dividerThickness !== '0' ? ` BorderThickness="${gaOpts.dividerThickness}"` : ''}${gaOpts.dividerBrush ? ` BorderBrush="${brushResource(gaOpts.dividerBrush)}"` : ''} Margin="0,12,0,0" IsHitTestVisible="False">\n${indent(gaOpts.dividerXaml, 12)}\n        </Border>`
      : gaOpts.dividerBrush
        ? `\n        <Border BorderBrush="${brushResource(gaOpts.dividerBrush)}" BorderThickness="${gaOpts.dividerThickness || '0,1,0,0'}" Margin="0,12,0,0" IsHitTestVisible="False" />`
        : '';

  const colDefs = `<Grid.ColumnDefinitions>
                <ColumnDefinition Width="${gaOpts.col0Width || '2*'}" />
                <ColumnDefinition Width="${gaOpts.colGap || '12'}" />
                <ColumnDefinition Width="${gaOpts.col2Width || '3*'}" />
            </Grid.ColumnDefinitions>`;
  const valAlignAttrs = gaOpts.valueAlign === 'Right'
    ? ' HorizontalAlignment="Right" TextAlignment="Right"'
    : ' HorizontalAlignment="Left" TextAlignment="Left"';
  const rowGap = gaOpts.rowSpacing || '6';

  const wrapInlineSection = (panelName, triggersXml, innerBody) => `<Border x:Name="${panelName}" Margin="${sectionMargin}"${bgAttr}${brAttr}${crAttr}>
    <Border.Style>
        <Style TargetType="Border">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
${indent(triggersXml, 16)}
            </Style.Triggers>
        </Style>
    </Border.Style>
    <StackPanel>
        <StackPanel${contentMarginAttr}>
${indent(innerBody, 12)}
        </StackPanel>${bottomRule}
    </StackPanel>
</Border>`;

  const achievementsCard = wrapInlineSection(
    `${prefix}AchievementsPanel`,
    `<DataTrigger Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.HasAchievements, FallbackValue=False}" Value="True">
    <Setter Property="Visibility" Value="Visible" />
</DataTrigger>`,
    `<DockPanel LastChildFill="True" Margin="0,0,0,8">
    <ContentControl x:Name="PlayniteAchievements_AchievementButton" DockPanel.Dock="Right" Focusable="False" VerticalAlignment="Center"
                    Margin="8,-5,0,-5" ToolTip="Open all achievements">
        <ContentControl.Resources>
            <Style TargetType="Button">
                <Setter Property="Width" Value="28" />
                <Setter Property="Height" Value="28" />
                <Setter Property="MinWidth" Value="28" />
                <Setter Property="MinHeight" Value="28" />
                <Setter Property="Padding" Value="0" />
                <Setter Property="Focusable" Value="False" />
                <Setter Property="Cursor" Value="Hand" />
                <Setter Property="Foreground" Value="${lblFg}" />
                <Setter Property="Template">
                    <Setter.Value>
                        <ControlTemplate TargetType="Button">
                            <Border x:Name="Plate" Width="28" Height="28" CornerRadius="{DynamicResource ControlCornerRadius}" Background="Transparent" SnapsToDevicePixels="True">
                                <TextBlock x:Name="Glyph" Text="&#xE740;" FontFamily="Segoe MDL2 Assets" FontSize="13" Foreground="{TemplateBinding Foreground}"
                                           HorizontalAlignment="Center" VerticalAlignment="Center" />
                            </Border>
                            <ControlTemplate.Triggers>
                                <Trigger Property="IsMouseOver" Value="True">
                                    <Setter TargetName="Plate" Property="Background" Value="{DynamicResource ${p.activeBg}}" />
                                    <Setter TargetName="Glyph" Property="Foreground" Value="{DynamicResource ${p.activeFg}}" />
                                </Trigger>
                                <Trigger Property="IsPressed" Value="True">
                                    <Setter TargetName="Plate" Property="Background" Value="{DynamicResource ${p.pillBg}}" />
                                </Trigger>
                            </ControlTemplate.Triggers>
                        </ControlTemplate>
                    </Setter.Value>
                </Setter>
            </Style>
        </ContentControl.Resources>
    </ContentControl>
    <TextBlock Text="Achievements"${hdrFamily}${hdrSize} FontWeight="${hdrWeight}"${hdrFg} VerticalAlignment="Center" TextTrimming="CharacterEllipsis" />
</DockPanel>
<DockPanel Margin="0,0,0,6">
    <StackPanel DockPanel.Dock="Right" Orientation="Horizontal" VerticalAlignment="Center">
        <TextBlock${valFontFamilyAttr}${captionSizeAttr} FontWeight="SemiBold" Foreground="${valFg}" VerticalAlignment="Center"
                   Text="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.UnlockedCount, FallbackValue=0}" />
        <TextBlock${lblFontFamilyAttr}${captionSizeAttr} Foreground="${lblFg}" Text=" / " VerticalAlignment="Center" />
        <TextBlock${lblFontFamilyAttr}${captionSizeAttr} Foreground="${lblFg}" VerticalAlignment="Center"
                   Text="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementCount, FallbackValue=0}" />
    </StackPanel>
    <TextBlock${valFontFamilyAttr}${captionSizeAttr} FontWeight="SemiBold" Foreground="${valFg}" VerticalAlignment="Center"
               Text="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.ProgressPercentage, StringFormat='{}{0:0}%', FallbackValue=''}" />
</DockPanel>
<ProgressBar Height="6" Minimum="0"
             Maximum="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementCount, FallbackValue=100}"
             Value="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.UnlockedCount, FallbackValue=0}">
    <ProgressBar.Style>
        <Style TargetType="ProgressBar" BasedOn="{StaticResource {x:Type ProgressBar}}">
            <Style.Triggers>
                <DataTrigger Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.IsCompleted, FallbackValue=False}" Value="True">
                    <Setter Property="Foreground" Value="{DynamicResource ${p.completeBorder}}" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </ProgressBar.Style>
</ProgressBar>
<FrameworkElement x:Name="RecentAchCount" Visibility="Collapsed" Width="0" Height="0"
                  Tag="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.UnlockedCount, FallbackValue=0}" />
<DockPanel x:Name="RecentAchHost" Margin="0,10,0,0" Height="40" LastChildFill="True" ClipToBounds="True">
    <DockPanel.Style>
        <Style TargetType="DockPanel">
            <Setter Property="Visibility" Value="Visible" />
            <Style.Triggers>
                <DataTrigger Binding="{Binding Tag, ElementName=RecentAchCount}" Value="0">
                    <Setter Property="Visibility" Value="Collapsed" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </DockPanel.Style>
    <ListBox x:Name="RecentAchList" Background="Transparent" BorderThickness="0" Padding="0" AlternationCount="100000"
             Focusable="False" ScrollViewer.HorizontalScrollBarVisibility="Hidden" ScrollViewer.VerticalScrollBarVisibility="Disabled"
             ScrollViewer.CanContentScroll="True" VirtualizingPanel.IsVirtualizing="True"
             VirtualizingPanel.VirtualizationMode="Recycling" VirtualizingPanel.CacheLength="0,0"
             ItemsSource="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementsNewestFirst}">
        <ListBox.Style>
            <Style TargetType="ListBox">
                <Setter Property="Visibility" Value="Visible" />
                <Setter Property="Template">
                    <Setter.Value>
                        <ControlTemplate TargetType="ListBox">
                            <ScrollViewer Focusable="False" Padding="0" HorizontalScrollBarVisibility="Hidden" VerticalScrollBarVisibility="Disabled">
                                <ItemsPresenter />
                            </ScrollViewer>
                        </ControlTemplate>
                    </Setter.Value>
                </Setter>
                <Style.Triggers>
                    <DataTrigger Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.UnlockedCount, FallbackValue=0}" Value="0">
                        <Setter Property="Visibility" Value="Collapsed" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </ListBox.Style>
        <ListBox.ItemsPanel>
            <ItemsPanelTemplate>
                <VirtualizingStackPanel Orientation="Horizontal" />
            </ItemsPanelTemplate>
        </ListBox.ItemsPanel>
        <ListBox.ItemContainerStyle>
            <Style TargetType="ListBoxItem">
                <Setter Property="Padding" Value="0" />
                <Setter Property="Margin" Value="0" />
                <Setter Property="Focusable" Value="False" />
                <Setter Property="Visibility" Value="Visible" />
                <Setter Property="Template">
                    <Setter.Value>
                        <ControlTemplate TargetType="ListBoxItem">
                            <ContentPresenter />
                        </ControlTemplate>
                    </Setter.Value>
                </Setter>
                <Style.Triggers>
                    <DataTrigger Value="True">
                        <DataTrigger.Binding>
                            <MultiBinding Converter="{StaticResource MathConverter}" ConverterParameter="x >= (((y - (y % 45)) / 45) &lt; (z > 25 ? 25 : z) ? ((y - (y % 45)) / 45) : (z > 25 ? 25 : z))">
                                <Binding Path="(ItemsControl.AlternationIndex)" RelativeSource="{RelativeSource Self}" />
                                <Binding Path="ActualWidth" ElementName="RecentAchHost" />
                                <Binding Path="Tag" ElementName="RecentAchCount" />
                            </MultiBinding>
                        </DataTrigger.Binding>
                        <Setter Property="Visibility" Value="Hidden" />
                        <Setter Property="IsHitTestVisible" Value="False" />
                    </DataTrigger>
                    <DataTrigger Binding="{Binding Unlocked}" Value="False">
                        <Setter Property="Visibility" Value="Hidden" />
                        <Setter Property="IsHitTestVisible" Value="False" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </ListBox.ItemContainerStyle>
        <ListBox.ItemTemplate>
            <DataTemplate>
                <Border Width="38" Height="38" Margin="0,0,7,0" CornerRadius="{DynamicResource ControlCornerRadius}" ClipToBounds="True"
                        Background="Transparent" BorderBrush="${iconRimBrush}" BorderThickness="1"
                        ToolTipService.InitialShowDelay="40" ToolTipService.BetweenShowDelay="2000">
                    <Border.ToolTip>
                        <StackPanel MaxWidth="240">
                            <TextBlock Text="{Binding DisplayName}" FontSize="12" FontWeight="SemiBold" Foreground="{DynamicResource TextBrush}" TextWrapping="Wrap" />
                            <TextBlock Text="{Binding Description}" FontSize="11" Foreground="{DynamicResource TextBrushDarker}" TextWrapping="Wrap" Margin="0,2,0,0" />
                            <StackPanel Orientation="Horizontal" Margin="0,4,0,0">
                                <TextBlock Text="{Binding DateUnlocked, StringFormat='{}{0:dd MMM yyyy}', FallbackValue=''}" FontSize="10.5" Foreground="{DynamicResource TextBrushDarker}" Margin="0,0,8,0" />
                                <TextBlock Text="{Binding RarityText, FallbackValue=''}" FontSize="10.5" FontWeight="SemiBold" Foreground="{DynamicResource ${p.accentBrush}}" />
                            </StackPanel>
                        </StackPanel>
                    </Border.ToolTip>
                    <Grid>
                        <Rectangle Fill="${valFg}" Opacity="0.08" IsHitTestVisible="False" />
                        <Image Stretch="UniformToFill" RenderOptions.BitmapScalingMode="Fant">
                            <Image.Style>
                                <Style TargetType="Image">
                                    <Setter Property="Source" Value="{x:Null}" />
                                    <Style.Triggers>
                                        <DataTrigger Binding="{Binding Unlocked}" Value="True">
                                            <Setter Property="Source" Value="{Binding UnlockedIconPath, IsAsync=True}" />
                                        </DataTrigger>
                                    </Style.Triggers>
                                </Style>
                            </Image.Style>
                        </Image>
                    </Grid>
                </Border>
            </DataTemplate>
        </ListBox.ItemTemplate>
    </ListBox>
</DockPanel>`
  );

  const hltbRow = (label, numPath, fmtPath, marginBottom) => `<Grid${marginBottom ? ` Margin="0,0,0,${marginBottom}"` : ''}>
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Visible" />
            <Style.Triggers>
                <DataTrigger Binding="{PluginSettings Plugin=HowLongToBeat, Path=${numPath}, FallbackValue=0}" Value="0">
                    <Setter Property="Visibility" Value="Collapsed" />
                </DataTrigger>
                <DataTrigger Binding="{PluginSettings Plugin=HowLongToBeat, Path=${fmtPath}, FallbackValue={x:Null}}" Value="{x:Null}">
                    <Setter Property="Visibility" Value="Collapsed" />
                </DataTrigger>
                <DataTrigger Binding="{PluginSettings Plugin=HowLongToBeat, Path=${fmtPath}, FallbackValue={x:Null}}" Value="">
                    <Setter Property="Visibility" Value="Collapsed" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    ${colDefs}
    <TextBlock Text="${label}"${lblAttrStr} TextWrapping="Wrap" VerticalAlignment="Center" />
    <TextBlock Grid.Column="2"${valAttrStr} VerticalAlignment="Center"${valAlignAttrs} TextWrapping="Wrap"
               Text="{PluginSettings Plugin=HowLongToBeat, Path=${fmtPath}, FallbackValue=''}" />
</Grid>`;

  const hltbCard = wrapInlineSection(
    `${prefix}HowLongToBeatPanel`,
    `<DataTrigger Binding="{PluginSettings Plugin=HowLongToBeat, Path=HasData, FallbackValue=False}" Value="True">
    <Setter Property="Visibility" Value="Visible" />
</DataTrigger>`,
    `<DockPanel LastChildFill="True" Margin="0,0,0,8">
    <ContentControl x:Name="HowLongToBeat_PluginButton" DockPanel.Dock="Right" VerticalAlignment="Center" />
    <TextBlock Text="How Long to Beat"${hdrFamily}${hdrSize} FontWeight="${hdrWeight}"${hdrFg} VerticalAlignment="Center" TextTrimming="CharacterEllipsis" />
</DockPanel>
${hltbRow('Main Story', 'MainStory', 'MainStoryFormat', rowGap)}
${hltbRow('Main + Extra', 'MainExtra', 'MainExtraFormat', rowGap)}
${hltbRow('Completionist', 'Completionist', 'CompletionistFormat', '')}`
  );

  const dlcSpecsCard = wrapInlineSection(
    `${prefix}DlcSpecsPanel`,
    `<MultiDataTrigger>
    <MultiDataTrigger.Conditions>
        <Condition Binding="{PluginSettings Plugin=CheckDlc, Path=HasData, FallbackValue=False}" Value="True" />
        <Condition Binding="{PluginSettings Plugin=CheckDlc, Path=EnableIntegrationButton, FallbackValue=False}" Value="True" />
    </MultiDataTrigger.Conditions>
    <Setter Property="Visibility" Value="Visible" />
</MultiDataTrigger>
<DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=HasData, FallbackValue=False}" Value="True">
    <Setter Property="Visibility" Value="Visible" />
</DataTrigger>`,
    `<DockPanel Margin="0,0,0,6">
    <DockPanel.Style>
        <Style TargetType="DockPanel">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{PluginSettings Plugin=CheckDlc, Path=HasData, FallbackValue=False}" Value="True" />
                        <Condition Binding="{PluginSettings Plugin=CheckDlc, Path=EnableIntegrationButton, FallbackValue=False}" Value="True" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
            </Style.Triggers>
        </Style>
    </DockPanel.Style>
    <ContentControl x:Name="CheckDlc_PluginButton" DockPanel.Dock="Right" VerticalAlignment="Center" />
    <TextBlock Text="DLC"${lblAttrStr} VerticalAlignment="Center" />
</DockPanel>
<DockPanel>
    <DockPanel.Style>
        <Style TargetType="DockPanel">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=HasData, FallbackValue=False}" Value="True">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </DockPanel.Style>
    <StackPanel Orientation="Horizontal" DockPanel.Dock="Right" VerticalAlignment="Center">
        <Border CornerRadius="{DynamicResource ControlCornerRadius}" Padding="8,3" Margin="0,0,6,0" Background="{DynamicResource ${p.pillBg}}"
                BorderBrush="{DynamicResource ${p.pillBorder}}" BorderThickness="1">
            <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
                <Ellipse Width="7" Height="7" Margin="0,0,6,0" VerticalAlignment="Center">
                    <Ellipse.Style>
                        <Style TargetType="Ellipse">
                            <Setter Property="Fill" Value="{DynamicResource NegativeRatingBrush}" />
                            <Style.Triggers>
                                <DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=IsMinimumOK, FallbackValue=False}" Value="True">
                                    <Setter Property="Fill" Value="{DynamicResource MixedRatingBrush}" />
                                </DataTrigger>
                                <DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=IsRecommendedOK, FallbackValue=False}" Value="True">
                                    <Setter Property="Fill" Value="{DynamicResource PositiveRatingBrush}" />
                                </DataTrigger>
                            </Style.Triggers>
                        </Style>
                    </Ellipse.Style>
                </Ellipse>
                <TextBlock FontSize="12" FontWeight="SemiBold" VerticalAlignment="Center">
                    <TextBlock.Style>
                        <Style TargetType="TextBlock" BasedOn="{StaticResource BaseTextBlockStyle}">
                            <Setter Property="Text" Value="Below Minimum" />
                            <Setter Property="Foreground" Value="{DynamicResource NegativeRatingBrush}" />
                            <Style.Triggers>
                                <DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=IsMinimumOK, FallbackValue=False}" Value="True">
                                    <Setter Property="Text" Value="Meets Minimum" />
                                    <Setter Property="Foreground" Value="{DynamicResource MixedRatingBrush}" />
                                </DataTrigger>
                                <DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=IsRecommendedOK, FallbackValue=False}" Value="True">
                                    <Setter Property="Text" Value="Meets Recommended" />
                                    <Setter Property="Foreground" Value="{DynamicResource PositiveRatingBrush}" />
                                </DataTrigger>
                            </Style.Triggers>
                        </Style>
                    </TextBlock.Style>
                </TextBlock>
            </StackPanel>
        </Border>
        <ContentControl x:Name="SystemChecker_PluginButton" VerticalAlignment="Center" />
    </StackPanel>
    <TextBlock Text="Compatibility"${lblAttrStr} VerticalAlignment="Center" />
</DockPanel>`
  );

  const localizationsCard = wrapInlineSection(
    `${prefix}LocalizationsPanel`,
    `<DataTrigger Binding="{PluginSettings Plugin=CheckLocalizations, Path=HasData, FallbackValue=False}" Value="True">
    <Setter Property="Visibility" Value="Visible" />
</DataTrigger>`,
    `<DockPanel LastChildFill="True" Margin="0,0,0,6">
    <ContentControl x:Name="CheckLocalizations_PluginButton" DockPanel.Dock="Right" VerticalAlignment="Center" />
    <TextBlock Text="Languages"${hdrFamily}${hdrSize} FontWeight="${hdrWeight}"${hdrFg} VerticalAlignment="Center" TextTrimming="CharacterEllipsis" />
</DockPanel>
<ScrollViewer MaxHeight="74" HorizontalScrollBarVisibility="Disabled" VerticalScrollBarVisibility="Auto">
    <ContentControl x:Name="CheckLocalizations_PluginFlags" />
</ScrollViewer>
<Expander Header="All Languages" Margin="0,6,0,0" IsExpanded="False">
    <Expander.Style>
        <Style TargetType="Expander" BasedOn="{StaticResource {x:Type Expander}}">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{PluginSettings Plugin=CheckLocalizations, Path=EnableIntegrationListLanguages, FallbackValue=False}" Value="True" />
                        <Condition Binding="{Binding HasContent, ElementName=CheckLocalizations_PluginListLanguages}" Value="True" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
            </Style.Triggers>
        </Style>
    </Expander.Style>
    <ContentControl x:Name="CheckLocalizations_PluginListLanguages" MaxHeight="200" Margin="0,6,0,0" />
</Expander>`
  );

  return {
    achievementsBlock: `<!-- SIDEBAR-ACHIEVEMENTS:START -->\n${achievementsCard}\n<!-- SIDEBAR-ACHIEVEMENTS:END -->`,
    afterGameActivityBlock: `<!-- SIDEBAR-PLUGINS:START -->\n${hltbCard}\n${dlcSpecsCard}\n${localizationsCard}\n<!-- SIDEBAR-PLUGINS:END -->`,
  };
}

function upsertSidebarPluginCards(source, prefix, p, gaOpts) {
  if (source.includes('<!-- BAYLIGHT-SIDEBAR-MANAGED -->')) return source;
  const { achievementsBlock, afterGameActivityBlock } = buildSidebarPluginCards(p, gaOpts, prefix);
  let out = source;

  // 1. Upsert post-GameActivity sidebar plugin cards (HowLongToBeat, DLC & Specs, Localizations).
  const startMarker = '<!-- SIDEBAR-PLUGINS:START -->';
  const endMarker = '<!-- SIDEBAR-PLUGINS:END -->';
  if (out.includes(startMarker) && out.includes(endMarker)) {
    const sIdx = out.indexOf(startMarker);
    const eIdx = out.indexOf(endMarker) + endMarker.length;
    out = out.slice(0, sIdx) + afterGameActivityBlock + out.slice(eIdx);
  } else {
    const { nodes } = parseXamlTree(out);
    const gaBtn = findByName(nodes, 'PART_CustomGameActivityButton');
    let gaCard = gaBtn;
    while (gaCard && gaCard.attrs?.Tag !== '{DynamicResource ShowGameActivity}') {
      gaCard = gaCard.parent;
    }
    if (!gaCard) return out;

    // Replace legacy unmarked Turn-1 sidebar plugin cards right after gaCard (up to <Border ClipToBounds="True">).
    if (out.includes('x:Name="PlayniteAchievements_AchievementButton"') && gaCard.parent) {
      const siblings = gaCard.parent.children;
      const gaIdx = siblings.indexOf(gaCard);
      if (gaIdx >= 0) {
        let endSiblingIdx = gaIdx;
        for (let i = gaIdx + 1; i < siblings.length; i++) {
          const sib = siblings[i];
          if (hasDescendant(sib, n => nodeName(n) === `${prefix}MetadataGroups`)) break;
          if (
            hasDescendant(sib, n =>
              ['PlayniteAchievements_AchievementButton', 'HowLongToBeat_PluginButton', 'CheckDlc_PluginButton', 'SystemChecker_PluginButton', 'CheckLocalizations_PluginButton'].includes(nodeName(n))
            )
          ) {
            endSiblingIdx = i;
          } else {
            break;
          }
        }
        if (endSiblingIdx > gaIdx) {
          const replaceStart = siblings[gaIdx + 1].start;
          const replaceEnd = siblings[endSiblingIdx].end;
          out = out.slice(0, replaceStart) + afterGameActivityBlock + out.slice(replaceEnd);
        } else {
          out = out.slice(0, gaCard.end) + '\n' + afterGameActivityBlock + out.slice(gaCard.end);
        }
      }
    } else {
      out = out.slice(0, gaCard.end) + '\n' + afterGameActivityBlock + out.slice(gaCard.end);
    }
  }

  // 2. Upsert Achievements directly ABOVE GameActivity (top of metadata sidebar list in every theme).
  const achStartMarker = '<!-- SIDEBAR-ACHIEVEMENTS:START -->';
  const achEndMarker = '<!-- SIDEBAR-ACHIEVEMENTS:END -->';
  if (out.includes(achStartMarker) && out.includes(achEndMarker)) {
    const aStart = out.indexOf(achStartMarker);
    const aEnd = out.indexOf(achEndMarker) + achEndMarker.length;
    out = out.slice(0, aStart) + achievementsBlock + out.slice(aEnd);
  } else {
    const { nodes } = parseXamlTree(out);
    const gaBtn = findByName(nodes, 'PART_CustomGameActivityButton');
    let gaCard = gaBtn;
    while (gaCard && gaCard.attrs?.Tag !== '{DynamicResource ShowGameActivity}') {
      gaCard = gaCard.parent;
    }
    if (gaCard) {
      out = out.slice(0, gaCard.start) + achievementsBlock + '\n' + out.slice(gaCard.start);
    }
  }

  return out;
}

const STEAM_STAGE_HEIGHT_EXPR = "{Binding ActualWidth, RelativeSource={RelativeSource AncestorType=StackPanel}, Converter={StaticResource MathConverter}, ConverterParameter='(x * 9 / 16 > 480) ? 599 : (x * 9 / 16 + 119)'}";
const STEAM_STAGE_SELF_HEIGHT_EXPR = "{Binding ActualWidth, RelativeSource={RelativeSource Self}, Converter={StaticResource MathConverter}, ConverterParameter='(x * 9 / 16 > 480) ? 599 : (x * 9 / 16 + 119)'}";
const STEAM_HERO_SELF_HEIGHT_EXPR = "{Binding ActualWidth, RelativeSource={RelativeSource Self}, Converter={StaticResource MathConverter}, ConverterParameter='(x * 9 / 16 > 480) ? 480 : (x * 9 / 16)'}";

/** Normalize SteamScreenshotsSkeletonTemplate so every theme's loading skeleton fills the full 16:9 stage (up to 480 + 8 + 111 = 599px) without cutoff or layout jumps. */
export function normalizeSteamSkeletonTemplate(xaml) {
  const keyIdx = xaml.indexOf('x:Key="SteamScreenshotsSkeletonTemplate"');
  if (keyIdx < 0) return xaml;
  const openStart = xaml.lastIndexOf('<ControlTemplate', keyIdx);
  const closeEnd = xaml.indexOf('</ControlTemplate>', keyIdx);
  if (openStart < 0 || closeEnd < 0) return xaml;
  const tplEnd = closeEnd + '</ControlTemplate>'.length;
  let tpl = xaml.slice(openStart, tplEnd);

  // Already normalized -> idempotent.
  if (
    tpl.includes('(x * 9 / 16 > 480) ? 599') ||
    tpl.includes('(x * 9 / 16 > 480) ? 480') ||
    (tpl.includes('MaxHeight="480"') && tpl.includes('MaxHeight="111"'))
  ) {
    return xaml;
  }

  // Case A: Viewbox 1600x900 + Viewbox 1600x173 -> cap hero at 480 and thumbs at 111 (480 + 8 + 111 = 599).
  if (tpl.includes('Height="900"') && tpl.includes('Height="173"')) {
    if (!tpl.includes('MaxHeight="480"')) {
      tpl = tpl.replace(/(<Viewbox\b[^>]*?)(>\s*<[A-Za-z]+\b[^>]*Height="900")/, '$1 MaxHeight="480"$2');
    }
    if (!tpl.includes('MaxHeight="111"')) {
      tpl = tpl.replace(/(<Viewbox\b[^>]*?)(>\s*<[A-Za-z]+\b[^>]*Height="173")/, '$1 MaxHeight="111"$2');
    }
  }
  // Case B: Uncapped x * 9 / 16 MathConverter -> cap hero at 480 and thumbnails at MaxHeight="111".
  else if (tpl.includes("ConverterParameter='x * 9 / 16'")) {
    let first = true;
    tpl = tpl.replace(/<Border\b([^>]*?)ConverterParameter='x \* 9 \/ 16'([^>]*?)(\/?>)/g, (m, a, b, end) => {
      if (first) {
        first = false;
        return `<Border${a}ConverterParameter='(x * 9 / 16 > 480) ? 480 : (x * 9 / 16)'${b}${end}`;
      }
      if (m.includes('MaxHeight=')) return m;
      return `<Border${a}ConverterParameter='x * 9 / 16'${b} MaxHeight="111"${end}`;
    });
  }
  // Case C: Overpass Grid with RowDefinition Height="170" + Height="46".
  else if (tpl.includes('x:Name="SkelRoot"') && tpl.includes('<RowDefinition Height="170"')) {
    tpl = tpl.replace(/(<Grid\s+x:Name="SkelRoot"[^>]*?)(>)/, `$1 Height="${STEAM_STAGE_SELF_HEIGHT_EXPR}"$2`);
    tpl = tpl.replace('<RowDefinition Height="170" />', '<RowDefinition Height="*" />');
    tpl = tpl.replace('<RowDefinition Height="46" />', '<RowDefinition Height="111" />');
  }
  // Case D: Crossbar / Enginecrash Grid with Height="168" and thumbnail row Height="34".
  else if (tpl.includes('Height="168"') && tpl.includes('<RowDefinition Height="34"')) {
    tpl = tpl.replace('Height="168"', `Height="${STEAM_STAGE_SELF_HEIGHT_EXPR}"`);
    tpl = tpl.replace('<RowDefinition Height="34" />', '<RowDefinition Height="111" />');
  }
  // Case E: Dewfield / Foldcraft bare 3-column UniformGrid Height="110" -> add full 16:9 hero box above 111px thumbs.
  else if (/<UniformGrid\b[^>]*Height="110"/.test(tpl) && !tpl.includes('<StackPanel')) {
    const ugRe = /(<UniformGrid\b[^>]*?Height=")110("[^>]*>[\s\S]*?<\/UniformGrid>)/;
    tpl = tpl.replace(ugRe, `<StackPanel IsHitTestVisible="False">
            <Border Height="${STEAM_HERO_SELF_HEIGHT_EXPR}" Margin="0,0,0,8"
                    Background="{DynamicResource ExpanderBackgroundBrush}" BorderBrush="{DynamicResource NormalBorderBrush}"
                    BorderThickness="1.5" CornerRadius="{DynamicResource ControlCornerRadius}" Opacity="0.55" />
            $1111$2
        </StackPanel>`);
  }
  // Case F: Fixed-height hero Border/Grid (160..240) inside StackPanel/Grid + UniformGrid thumbnails (40..69).
  else {
    tpl = tpl.replace(
      /(<(?:Border|Grid)\b[^>]*?\b)Height="(?:16[0-9]|17[0-9]|18[0-9]|19[0-9]|2[0-4][0-9])"/,
      `$1Height="${STEAM_HERO_SELF_HEIGHT_EXPR}"`
    );
    tpl = tpl.replace(/<UniformGrid\b[\s\S]*?<\/UniformGrid>/g, (ug) =>
      ug.replace(/\bHeight="(?:3[0-9]|4[0-9]|5[0-9]|6[0-9])"/g, 'Height="111"')
    );
  }

  return xaml.slice(0, openStart) + tpl + xaml.slice(tplEnd);
}

const STEAM_VIEW_CONTROL_RESOURCES = `    <ContentControl.Resources>
        <Style TargetType="Viewbox">
            <Setter Property="MaxHeight" Value="480" />
        </Style>
        <!-- Remove theme Button hover/pressed background chrome on the main Steam screenshot image (which wraps a Viewbox), while keeping normal theme Button hover on prev/next arrows. -->
        <Style TargetType="Button" BasedOn="{StaticResource {x:Type Button}}">
            <Style.Triggers>
                <DataTrigger Binding="{Binding Content.Stretch, RelativeSource={RelativeSource Self}, FallbackValue={x:Null}}" Value="Uniform">
                    <Setter Property="Background" Value="Transparent" />
                    <Setter Property="BorderThickness" Value="0" />
                    <Setter Property="Padding" Value="0" />
                    <Setter Property="Template">
                        <Setter.Value>
                            <ControlTemplate TargetType="Button">
                                <Border Background="Transparent" SnapsToDevicePixels="True">
                                    <ContentPresenter HorizontalAlignment="{TemplateBinding HorizontalContentAlignment}"
                                                      VerticalAlignment="{TemplateBinding VerticalContentAlignment}" />
                                </Border>
                            </ControlTemplate>
                        </Setter.Value>
                    </Setter>
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </ContentControl.Resources>`;

function addSteamImageCap(steamScopeXml) {
  let out = steamScopeXml;
  // 1. Cap Steam's main screenshot Viewbox at 480px and suppress Button hover background on the main screenshot image.
  if (!out.includes('Binding Content.Stretch, RelativeSource={RelativeSource Self}')) {
    const existingResRe = /<ContentControl\.Resources>\s*<Style TargetType="Viewbox">\s*<Setter Property="MaxHeight" Value="480" \/>\s*<\/Style>\s*<\/ContentControl\.Resources>/;
    if (existingResRe.test(out)) {
      out = out.replace(existingResRe, STEAM_VIEW_CONTROL_RESOURCES.trimStart());
    } else if (!out.includes('Setter Property="MaxHeight" Value="480"')) {
      const selfClosing = /<ContentControl\b([^>]*\b(?:x:Name|Name)="SteamScreenshots_SteamScreenshotsViewControl"[^>]*?)\s*\/>/;
      if (selfClosing.test(out)) {
        out = out.replace(selfClosing, `<ContentControl$1>\n${STEAM_VIEW_CONTROL_RESOURCES}\n</ContentControl>`);
      } else {
        const idx = out.indexOf('SteamScreenshots_SteamScreenshotsViewControl');
        if (idx >= 0) {
          const closeIdx = out.indexOf('</ContentControl>', idx);
          if (closeIdx >= 0) {
            out = out.slice(0, closeIdx) + `\n${STEAM_VIEW_CONTROL_RESOURCES}\n` + out.slice(closeIdx);
          }
        }
      }
    }
  }
  // 2. Upgrade any fixed short Notify-mode skeleton Border (e.g. Height="150" / Height="128") to full responsive 16:9 stage height, and zero its Margin.
  out = out.replace(
    /(<Border\b[^>]*NotifyOnTargetUpdated=True[^>]*?\b)Height="\d+"/,
    `$1Height="${STEAM_STAGE_HEIGHT_EXPR}"`
  );
  out = out.replace(
    /(<Border\b[^>]*NotifyOnTargetUpdated=True[^>]*?\b)Margin="[^"]+"/,
    '$1Margin="0"'
  );
  // 3. Zero Margin on SteamScreenshots_SteamScreenshotsViewControl so Steam and Trailer share identical top/bottom bounds inside MediaCarousel.
  out = out.replace(
    /(<ContentControl\b[^>]*SteamScreenshots_SteamScreenshotsViewControl[^>]*?)\s+Margin="[^"]+"/,
    '$1 Margin="0"'
  );
  // 4. Unwrap legacy <GroupBox Header="...SteamScreenshots..."> into a plain <Grid> (preserving ColdSeat's visibility triggers without duplicate header chrome).
  if (out.includes('<GroupBox')) {
    out = out
      .replace(/<GroupBox\.Style>/g, '<Grid.Style>')
      .replace(/<\/GroupBox\.Style>/g, '</Grid.Style>')
      .replace(/<GroupBox(?=[\s>])[^>]*>/g, '<Grid>')
      .replace(/<\/GroupBox>/g, '</Grid>')
      .replace(/<Style\s+TargetType="GroupBox"(?:\s+BasedOn="[^"]*")?\s*>/g, '<Style TargetType="Grid">');
  }
  // 5. Remove duplicate legacy "Screenshots" headings/dividers and extra wrapper margins/padding inside SteamScreenshotsGameScope
  //    so Steam and Trailer align pixel-for-pixel under MediaHeader with zero vertical jump.
  const { nodes } = parseXamlTree(out);
  const ccNode = findByName(nodes, 'SteamScreenshots_SteamScreenshotsViewControl');
  if (ccNode) {
    const edits = [];
    let cur = ccNode;
    while (cur.parent && nodeName(cur) !== 'SteamScreenshotsGameScope') {
      const parent = cur.parent;
      // Remove any sibling before `cur` inside a StackPanel/Grid that renders a duplicate Screenshots heading/divider,
      // and any Steam-only decorative frame overlay sibling (e.g. InkFrameTemplate) that Trailer doesn't share.
      if (parent.tag === 'StackPanel' || parent.tag === 'Grid') {
        for (const sib of parent.children) {
          if (sib === cur || sib.tag.includes('.')) continue;
          const rawSib = out.slice(sib.start, sib.end);
          if (sib.end <= cur.start) {
            const isDividerLine = sib.tag === 'Separator' ||
              ((sib.tag === 'Rectangle' || sib.tag === 'Border') && /\bHeight="[12]"/.test(rawSib) && !rawSib.includes('NotifyOnTargetUpdated'));
            if (isDividerLine || /LOC_SteamScreenshots|LOCScreenshotsLabel|GlowFrameTemplate|DividerTemplate/i.test(rawSib)) {
              edits.push({ start: sib.start, end: sib.end, text: '' });
            }
          } else if (/InkFrameTemplate/i.test(rawSib)) {
            edits.push({ start: sib.start, end: sib.end, text: '' });
          }
        }
      }
      // Strip outer wrapper Margins and card Padding/Border/Background on ancestors strictly inside SteamScreenshotsGameScope.
      if (nodeName(parent) !== 'SteamScreenshotsGameScope' && (parent.tag === 'StackPanel' || parent.tag === 'Border' || parent.tag === 'Grid')) {
        const openTag = out.slice(parent.start, parent.openEnd);
        let cleaned = openTag;
        if (/\bMargin="(?!0")[^"]+"/.test(cleaned)) {
          cleaned = cleaned.replace(/\bMargin="[^"]+"/, 'Margin="0"');
        }
        if (parent.tag === 'Border' && !openTag.includes('NotifyOnTargetUpdated')) {
          cleaned = cleaned
            .replace(/\s+Padding="[^"]+"/, '')
            .replace(/\s+Background="[^"]+"/, '')
            .replace(/\s+BorderBrush="[^"]+"/, '')
            .replace(/\s+BorderThickness="[^"]+"/, '')
            .replace(/\s+CornerRadius="[^"]+"/, '');
        }
        if (cleaned !== openTag) {
          edits.push({ start: parent.start, end: parent.openEnd, text: cleaned });
        }
      }
      cur = parent;
    }
    // Apply non-overlapping edits right-to-left.
    edits.sort((a, b) => b.start - a.start);
    let lastStart = Infinity;
    for (const e of edits) {
      if (e.end <= lastStart) {
        out = out.slice(0, e.start) + e.text + out.slice(e.end);
        lastStart = e.start;
      }
    }
  }
  return out;
}

function buildMediaCarousel(prefix, steamScopeXml, p) {
  const mGrp = `Theme${prefix}MediaCarousel`;
  const headingStyle = p.hasHeadingStyle
    ? 'Style="{DynamicResource HeadingTextBlock}"'
    : 'Style="{DynamicResource LocalPluginSectionHeaderStyle}" FontSize="15"';

  const mediaSubtab = (radioName, hostName, label, availTip, disabledTip, paneName, isDefault = false) => {
    if (radioName === 'SrcSteam') {
      return `<Grid x:Name="${prefix}${hostName}" ToolTipService.ShowOnDisabled="True">
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Setter Property="IsEnabled" Value="False" />
            <Setter Property="ToolTip" Value="${disabledTip}" />
            <Style.Triggers>
                <DataTrigger Binding="{PluginStatus Plugin=${STEAM_SCREENSHOTS_PLUGIN_ID}, Status=Installed}" Value="True">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
                <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Visible">
                    <Setter Property="Visibility" Value="Visible" />
                    <Setter Property="IsEnabled" Value="True" />
                    <Setter Property="ToolTip" Value="${availTip}" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <RadioButton x:Name="${prefix}${radioName}" GroupName="${mGrp}"${isDefault ? ' IsChecked="True"' : ''} Content="${label}" Tag="{Binding Visibility, ElementName=${prefix}${paneName}}" Style="{DynamicResource LocalMediaSubtabButtonStyle}" />
</Grid>`;
    }
    if (radioName === 'SrcTrailer') {
      return `<Grid x:Name="${prefix}${hostName}" ToolTipService.ShowOnDisabled="True">
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Setter Property="IsEnabled" Value="False" />
            <Setter Property="ToolTip" Value="${disabledTip}" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{PluginStatus Plugin=${EXTRA_METADATA_PLUGIN_ID}, Status=Installed}" Value="True" />
                        <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=EnableVideoPlayer, FallbackValue=False}" Value="True" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
                <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}HasTrailerMedia}" Value="Visible">
                    <Setter Property="Visibility" Value="Visible" />
                    <Setter Property="IsEnabled" Value="True" />
                    <Setter Property="ToolTip" Value="${availTip}" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <RadioButton x:Name="${prefix}${radioName}" GroupName="${mGrp}" Content="${label}" Tag="{Binding Visibility, ElementName=${prefix}${paneName}}" Style="{DynamicResource LocalMediaSubtabButtonStyle}" />
</Grid>`;
    }
    const hasName = radioName === 'SrcStore' ? `${prefix}HasStoreMedia` : `${prefix}HasCapturesMedia`;
    return `<Grid x:Name="${prefix}${hostName}" ToolTip="${availTip}">
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <DataTrigger Binding="{Binding Visibility, ElementName=${hasName}}" Value="Visible">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <RadioButton x:Name="${prefix}${radioName}" GroupName="${mGrp}" Content="${label}" Tag="{Binding Visibility, ElementName=${prefix}${paneName}}" Style="{DynamicResource LocalMediaSubtabButtonStyle}" />
</Grid>`;
  };

  const cappedSteam = addSteamImageCap(steamScopeXml);

  return `<StackPanel x:Name="${prefix}MediaCarousel">
    <StackPanel.Style>
        <Style TargetType="StackPanel">
            <Setter Property="Visibility" Value="Visible" />
            <Setter Property="Margin" Value="0,0,0,20" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Collapsed" />
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}HasTrailerMedia}" Value="Collapsed" />
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}HasStoreMedia}" Value="Collapsed" />
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}HasCapturesMedia}" Value="Collapsed" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Margin" Value="0" />
                </MultiDataTrigger>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneSteam}" Value="Collapsed" />
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneTrailer}" Value="Collapsed" />
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneStore}" Value="Collapsed" />
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneCaptures}" Value="Collapsed" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Collapsed" />
                </MultiDataTrigger>
            </Style.Triggers>
        </Style>
    </StackPanel.Style>
    <FrameworkElement x:Name="${prefix}HasSteamMedia" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=SteamScreenshotsGameScope}" Value="Visible" />
                            <Condition Binding="{PluginStatus Plugin=${STEAM_SCREENSHOTS_PLUGIN_ID}, Status=Installed}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}TrailerCheckPending" Tag="{Binding Game.Id, NotifyOnTargetUpdated=True}" Width="0" Height="0" Visibility="Collapsed">
        <FrameworkElement.Triggers>
            <EventTrigger RoutedEvent="Binding.TargetUpdated">
                <BeginStoryboard>
                    <Storyboard>
                        <ObjectAnimationUsingKeyFrames Storyboard.TargetProperty="Visibility" Duration="0:0:0.65">
                            <DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static Visibility.Visible}" />
                            <DiscreteObjectKeyFrame KeyTime="0:0:0.65" Value="{x:Static Visibility.Collapsed}" />
                        </ObjectAnimationUsingKeyFrames>
                    </Storyboard>
                </BeginStoryboard>
            </EventTrigger>
        </FrameworkElement.Triggers>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}TrailerHoldActive" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TrailerCheckPending}" Value="Visible" />
                            <Condition Binding="{Binding IsChecked, ElementName=${prefix}SrcTrailer}" Value="True" />
                            <Condition Binding="{PluginStatus Plugin=${EXTRA_METADATA_PLUGIN_ID}, Status=Installed}" Value="True" />
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=EnableVideoPlayer, FallbackValue=False}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}HasTrailerMedia" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=IsAnyVideoAvailable, FallbackValue=False}" Value="True" />
                            <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=EnableVideoPlayer, FallbackValue=False}" Value="True" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                    <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}TrailerHoldActive}" Value="Visible">
                        <Setter Property="Visibility" Value="Visible" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}HasStoreMedia" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{PluginSettings Plugin=ScreenshotUtilities, Path=IsViewerControlVisible, FallbackValue=False}" Value="True" />
                            <Condition Binding="{Binding HasContent, ElementName=ScreenshotUtilities_ScreenshotViewerControl}" Value="True" />
                            <Condition Binding="{Binding Visibility, ElementName=ScreenshotUtilities_ScreenshotViewerControl}" Value="Visible" />
                            <Condition Binding="{Binding Content.Visibility, ElementName=ScreenshotUtilities_ScreenshotViewerControl}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}HasCapturesMedia" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <DataTrigger Binding="{PluginSettings Plugin=ScreenshotsVisualizer, Path=HasData, FallbackValue=False}" Value="True">
                        <Setter Property="Visibility" Value="Visible" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>
    <DockPanel x:Name="${prefix}MediaHeader" Margin="0,0,0,10" MinHeight="42" LastChildFill="True">
        <DockPanel.Style>
            <Style TargetType="DockPanel">
                <Setter Property="Visibility" Value="Visible" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}HasTrailerMedia}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}HasStoreMedia}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}HasCapturesMedia}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcTrailerHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcStoreHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcCapturesHost}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcSteamHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcStoreHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcCapturesHost}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcSteamHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcTrailerHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcCapturesHost}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcSteamHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcTrailerHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}SrcStoreHost}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </DockPanel.Style>
        <Border x:Name="${prefix}MediaSubtabs" DockPanel.Dock="Right" HorizontalAlignment="Right" VerticalAlignment="Center" Margin="12,0,0,0" Padding="2"
                Background="{DynamicResource ${p.tabWellBg}}" BorderBrush="{DynamicResource ${p.pillBorder}}"
                BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" SnapsToDevicePixels="True">
            <WrapPanel Orientation="Horizontal">
${indent(mediaSubtab('SrcSteam', 'SrcSteamHost', 'Steam', 'Steam Screenshots', 'No Steam screenshots available', 'MediaPaneSteam', true), 16)}
${indent(mediaSubtab('SrcTrailer', 'SrcTrailerHost', 'Trailer', 'Trailer', 'No trailer available', 'MediaPaneTrailer', false), 16)}
${indent(mediaSubtab('SrcStore', 'SrcStoreHost', 'Store', 'Store Screenshots', 'No store screenshots available', 'MediaPaneStore', false), 16)}
${indent(mediaSubtab('SrcCaptures', 'SrcCapturesHost', 'Captures', 'My Captures', 'No captures available', 'MediaPaneCaptures', false), 16)}
            </WrapPanel>
        </Border>
        <TextBlock Text="Media" ${headingStyle} Margin="0" VerticalAlignment="Center" />
    </DockPanel>
    <Grid MaxHeight="640" ClipToBounds="True">
        <Grid x:Name="${prefix}MediaPaneSteam">
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Setter Property="MinHeight" Value="0" />
                    <Style.Triggers>
                        <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Visible">
                            <Setter Property="MinHeight" Value="{Binding ActualWidth, RelativeSource={RelativeSource AncestorType=StackPanel}, Converter={StaticResource MathConverter}, ConverterParameter='(x * 9 / 16 > 480) ? 599 : (x * 9 / 16 + 119)'}" />
                        </DataTrigger>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Visible" />
                                <Condition Binding="{Binding IsChecked, ElementName=${prefix}SrcSteam}" Value="True" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Visible" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneTrailer}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneStore}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneCaptures}" Value="Collapsed" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
${indent(cappedSteam, 12)}
        </Grid>
        <Grid x:Name="${prefix}MediaPaneTrailer" MaxHeight="640">
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasTrailerMedia}" Value="Visible" />
                                <Condition Binding="{Binding IsChecked, ElementName=${prefix}SrcTrailer}" Value="True" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasTrailerMedia}" Value="Visible" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneStore}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneCaptures}" Value="Collapsed" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <StackPanel>
                <Border CornerRadius="{DynamicResource ControlCornerRadius}" ClipToBounds="True" Background="{DynamicResource ${p.cardBg}}">
                    <Grid Height="{Binding ActualWidth, RelativeSource={RelativeSource Self}, Converter={StaticResource MathConverter}, ConverterParameter='(x * 9 / 16 > 480) ? 537 : (x * 9 / 16 + 57)'}">
                        <ContentControl x:Name="ExtraMetadataLoader_VideoLoaderControl" HorizontalAlignment="Stretch" VerticalAlignment="Stretch">
                            <ContentControl.Resources>
                                <Style TargetType="Button">
                                    <Setter Property="LayoutTransform"><Setter.Value><ScaleTransform ScaleX="0.001" ScaleY="0.001" /></Setter.Value></Setter>
                                    <Setter Property="IsHitTestVisible" Value="False" />
                                    <Setter Property="Focusable" Value="False" />
                                    <Setter Property="Opacity" Value="0" />
                                </Style>
                                <Style TargetType="DockPanel">
                                    <Setter Property="LayoutTransform"><Setter.Value><ScaleTransform ScaleX="0.001" ScaleY="0.001" /></Setter.Value></Setter>
                                    <Setter Property="IsHitTestVisible" Value="False" />
                                    <Setter Property="Opacity" Value="0" />
                                </Style>
                                <Style TargetType="Grid">
                                    <Style.Triggers>
                                        <Trigger Property="MinWidth" Value="300">
                                            <Setter Property="HorizontalAlignment" Value="Left" />
                                            <Setter Property="Width" Value="600" />
                                            <Setter Property="LayoutTransform"><Setter.Value><ScaleTransform ScaleX="6" ScaleY="1" /></Setter.Value></Setter>
                                        </Trigger>
                                        <Trigger Property="Name" Value="SliderGrid">
                                            <Setter Property="HorizontalAlignment" Value="Left" />
                                            <Setter Property="LayoutTransform"><Setter.Value><ScaleTransform ScaleX="0.16666666666666666" ScaleY="1" /></Setter.Value></Setter>
                                            <Setter Property="Width" Value="{Binding ActualWidth, RelativeSource={RelativeSource AncestorType=UserControl}, Converter={StaticResource MathConverter}, ConverterParameter='x - 40'}" />
                                        </Trigger>
                                    </Style.Triggers>
                                </Style>
                                <Style TargetType="TextBlock">
                                    <Setter Property="RenderTransform"><Setter.Value><TranslateTransform X="-27" /></Setter.Value></Setter>
                                </Style>
                                <Style TargetType="ProgressBar">
                                    <Setter Property="Opacity" Value="0" />
                                    <Setter Property="IsHitTestVisible" Value="False" />
                                </Style>
                                <Style TargetType="Slider">
                                    <Setter Property="ToolTip" Value="Seek" />
                                    <Setter Property="Focusable" Value="False" />
                                    <Setter Property="Template">
                                        <Setter.Value>
                                            <ControlTemplate TargetType="Slider">
                                                <Grid Height="24" Background="Transparent">
                                                    <Track x:Name="PART_Track" Height="16">
                                                        <Track.DecreaseRepeatButton>
                                                            <RepeatButton Command="{x:Static Slider.DecreaseLarge}" Focusable="False">
                                                                <RepeatButton.Template>
                                                                    <ControlTemplate TargetType="RepeatButton">
                                                                        <Grid Background="Transparent"><Border Height="6" CornerRadius="3" Background="{DynamicResource ${p.progressFg}}" /></Grid>
                                                                    </ControlTemplate>
                                                                </RepeatButton.Template>
                                                            </RepeatButton>
                                                        </Track.DecreaseRepeatButton>
                                                        <Track.IncreaseRepeatButton>
                                                            <RepeatButton Command="{x:Static Slider.IncreaseLarge}" Focusable="False">
                                                                <RepeatButton.Template>
                                                                    <ControlTemplate TargetType="RepeatButton">
                                                                        <Grid Background="Transparent"><Border Height="6" CornerRadius="3" Background="{DynamicResource ProgressBarTrackBrush}" /></Grid>
                                                                    </ControlTemplate>
                                                                </RepeatButton.Template>
                                                            </RepeatButton>
                                                        </Track.IncreaseRepeatButton>
                                                        <Track.Thumb>
                                                            <Thumb Width="16" Height="16" Focusable="False">
                                                                <Thumb.Template>
                                                                    <ControlTemplate TargetType="Thumb">
                                                                        <Ellipse Fill="{DynamicResource TextBrush}" Stroke="{DynamicResource ${p.pillBorder}}" StrokeThickness="1" />
                                                                    </ControlTemplate>
                                                                </Thumb.Template>
                                                            </Thumb>
                                                        </Track.Thumb>
                                                    </Track>
                                                </Grid>
                                            </ControlTemplate>
                                        </Setter.Value>
                                    </Setter>
                                </Style>
                            </ContentControl.Resources>
                        </ContentControl>
                    </Grid>
                </Border>
                <Border x:Name="${prefix}TrailerControls" Margin="0,8,0,0" Padding="8,6" CornerRadius="{DynamicResource ControlCornerRadius}"
                        DataContext="{Binding Content, ElementName=ExtraMetadataLoader_VideoLoaderControl}"
                        Background="{DynamicResource ${p.tabWellBg}}" BorderBrush="{DynamicResource ${p.pillBorder}}" BorderThickness="1">
                    <Border.Resources>
                        <Style x:Key="LocalPlayerKeyStyle" TargetType="Button" BasedOn="{StaticResource {x:Type Button}}">
                            <Setter Property="Width" Value="40" />
                            <Setter Property="Height" Value="40" />
                            <Setter Property="MinWidth" Value="40" />
                            <Setter Property="MinHeight" Value="40" />
                            <Setter Property="Padding" Value="0" />
                            <Setter Property="Margin" Value="0,0,8,0" />
                            <Setter Property="FontFamily" Value="{StaticResource FontIcoFont}" />
                            <Setter Property="FontSize" Value="20" />
                            <Setter Property="HorizontalContentAlignment" Value="Center" />
                            <Setter Property="VerticalContentAlignment" Value="Center" />
                            <Setter Property="ToolTipService.InitialShowDelay" Value="250" />
                        </Style>
                    </Border.Resources>
                    <Grid>
                        <Grid.ColumnDefinitions>
                            <ColumnDefinition Width="Auto" />
                            <ColumnDefinition Width="*" />
                            <ColumnDefinition Width="Auto" />
                        </Grid.ColumnDefinitions>
                        <StackPanel Grid.Column="0" Orientation="Horizontal" VerticalAlignment="Center">
                            <Button>
                                <Button.Style>
                                    <Style TargetType="Button" BasedOn="{StaticResource LocalPlayerKeyStyle}">
                                        <Setter Property="Content" Value="&#xECA7;" />
                                        <Setter Property="ToolTip" Value="Play" />
                                        <Setter Property="Command" Value="{Binding VideoPlayCommand}" />
                                        <Style.Triggers>
                                            <DataTrigger Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=IsVideoPlaying, FallbackValue=False}" Value="True">
                                                <Setter Property="Content" Value="&#xECA5;" />
                                                <Setter Property="ToolTip" Value="Pause" />
                                                <Setter Property="Command" Value="{Binding VideoPauseCommand}" />
                                            </DataTrigger>
                                        </Style.Triggers>
                                    </Style>
                                </Button.Style>
                            </Button>
                            <Button Command="{Binding VideoMuteCommand}">
                                <Button.Style>
                                    <Style TargetType="Button" BasedOn="{StaticResource LocalPlayerKeyStyle}">
                                        <Setter Property="Content" Value="&#xECB8;" />
                                        <Setter Property="ToolTip" Value="Mute" />
                                        <Style.Triggers>
                                            <DataTrigger Binding="{Binding IsPlayerMuted}" Value="True">
                                                <Setter Property="Content" Value="&#xECB7;" />
                                                <Setter Property="ToolTip" Value="Unmute" />
                                            </DataTrigger>
                                        </Style.Triggers>
                                    </Style>
                                </Button.Style>
                            </Button>
                            <Button Command="{Binding SwitchAutoPlayStatusCommand}">
                                <Button.Style>
                                    <Style TargetType="Button" BasedOn="{StaticResource LocalPlayerKeyStyle}">
                                        <Setter Property="Content" Value="&#xF011;" />
                                        <Setter Property="ToolTip" Value="Autoplay is off (click to turn on)" />
                                        <Style.Triggers>
                                            <DataTrigger Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=AutoPlayVideos, FallbackValue=False}" Value="True">
                                                <Setter Property="Content" Value="&#xF012;" />
                                                <Setter Property="ToolTip" Value="Autoplay is on (click to turn off)" />
                                            </DataTrigger>
                                        </Style.Triggers>
                                    </Style>
                                </Button.Style>
                            </Button>
                        </StackPanel>
                        <StackPanel Grid.Column="2" Orientation="Horizontal" VerticalAlignment="Center">
                            <Button Style="{StaticResource LocalPlayerKeyStyle}" Content="&#xEB2C;" ToolTip="Switch video source" Command="{Binding SwitchVideoSourceCommand}" />
                            <TextBlock Text="&#xEC94;" FontFamily="{StaticResource FontIcoFont}" FontSize="20" VerticalAlignment="Center" Margin="4,0,8,0"
                                       Foreground="{DynamicResource TextBrushDarker}" ToolTip="Volume" />
                            <Slider Width="110" Minimum="0" Maximum="1" TickFrequency="0.025" IsSnapToTickEnabled="True" IsMoveToPointEnabled="True"
                                    VerticalAlignment="Center" Margin="0,0,16,0" ToolTip="Volume"
                                    Value="{Binding VideoPlayerVolumeLinear, Mode=TwoWay}" />
                            <Button Style="{StaticResource LocalPlayerKeyStyle}" Margin="0" FontFamily="Segoe MDL2 Assets" FontSize="16" Content="&#xE740;"
                                    ToolTip="Fullscreen" Command="{Binding EnterFullscreenCommand}" />
                        </StackPanel>
                    </Grid>
                </Border>
            </StackPanel>
        </Grid>
        <Grid x:Name="${prefix}MediaPaneStore" MaxHeight="480">
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasStoreMedia}" Value="Visible" />
                                <Condition Binding="{Binding IsChecked, ElementName=${prefix}SrcStore}" Value="True" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasStoreMedia}" Value="Visible" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasTrailerMedia}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}MediaPaneCaptures}" Value="Collapsed" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border CornerRadius="{DynamicResource ControlCornerRadius}" ClipToBounds="True" Background="{DynamicResource ${p.cardBg}}" Padding="8">
                <ContentControl x:Name="ScreenshotUtilities_ScreenshotViewerControl" MaxHeight="464" />
            </Border>
        </Grid>
        <Grid x:Name="${prefix}MediaPaneCaptures" MaxHeight="480">
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasCapturesMedia}" Value="Visible" />
                                <Condition Binding="{Binding IsChecked, ElementName=${prefix}SrcCaptures}" Value="True" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasCapturesMedia}" Value="Visible" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasSteamMedia}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasTrailerMedia}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasStoreMedia}" Value="Collapsed" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border CornerRadius="{DynamicResource ControlCornerRadius}" ClipToBounds="True" Background="{DynamicResource ${p.cardBg}}" Padding="8">
                <ContentControl x:Name="ScreenshotsVisualizer_PluginListScreenshots" MaxHeight="464" />
            </Border>
        </Grid>
    </Grid>
</StackPanel>`;
}

function buildThemeTabStripMarkup(prefix) {
  const achTabTriggers = [
    ...ACHIEVEMENT_PLUGIN_IDS.map(id => `<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{PluginStatus Plugin=PlayniteAchievements, Status=Installed}" Value="True" /><Condition Binding="{Binding Game.PluginId, FallbackValue={x:Null}}" Value="${id}" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>`),
    ...ACHIEVEMENT_SOURCES.map(src => `<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{PluginStatus Plugin=PlayniteAchievements, Status=Installed}" Value="True" /><Condition Binding="{Binding Game.Source.Name, FallbackValue={x:Null}}" Value="${src}" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>`),
    `<DataTrigger Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.HasAchievements, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger>`,
    ...ACHIEVEMENT_PLUGIN_IDS.map(id => `<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{PluginStatus Plugin=PlayniteAchievements, Status=Installed}" Value="False" /><Condition Binding="{PluginStatus Plugin=playnite-successstory-plugin, Status=Installed}" Value="True" /><Condition Binding="{Binding Game.PluginId, FallbackValue={x:Null}}" Value="${id}" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>`),
    `<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{PluginStatus Plugin=PlayniteAchievements, Status=Installed}" Value="False" /><Condition Binding="{PluginSettings Plugin=SuccessStory, Path=HasData, FallbackValue=False}" Value="True" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>`,
  ].join('\n');

  const newsTabTriggers = `<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{PluginStatus Plugin=NewsViewer_15e03ffe-90f6-4e8e-bd4d-94514777481d, Status=Installed}" Value="True" /><Condition Binding="{Binding Game.PluginId, FallbackValue={x:Null}}" Value="${STEAM_PLUGIN_ID}" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>
<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{PluginStatus Plugin=NewsViewer_15e03ffe-90f6-4e8e-bd4d-94514777481d, Status=Installed}" Value="True" /><Condition Binding="{Binding Game.Source.Name, FallbackValue={x:Null}}" Value="Steam" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>
<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{PluginStatus Plugin=Review_Viewer_ca24e37a-76d9-49bf-89ab-d3cba4a54bd1, Status=Installed}" Value="True" /><Condition Binding="{Binding Game.PluginId, FallbackValue={x:Null}}" Value="${STEAM_PLUGIN_ID}" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>
<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{PluginStatus Plugin=Review_Viewer_ca24e37a-76d9-49bf-89ab-d3cba4a54bd1, Status=Installed}" Value="True" /><Condition Binding="{Binding Game.Source.Name, FallbackValue={x:Null}}" Value="Steam" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>
<DataTrigger Binding="{PluginSettings Plugin=ReviewViewer, Path=IsControlVisible, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger>
<DataTrigger Binding="{PluginSettings Plugin=NewsViewer, Path=ReviewsAvailable, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger>`;

  return `    <FrameworkElement x:Name="${prefix}TabAchievementsHost" Width="0" Height="0">
        <FrameworkElement.Style><Style TargetType="FrameworkElement"><Setter Property="Visibility" Value="Collapsed" /><Style.Triggers>
${indent(achTabTriggers, 12)}
        </Style.Triggers></Style></FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}TabNewsReviewsHost" Width="0" Height="0">
        <FrameworkElement.Style><Style TargetType="FrameworkElement"><Setter Property="Visibility" Value="Collapsed" /><Style.Triggers>
${indent(newsTabTriggers, 12)}
        </Style.Triggers></Style></FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}TabDlcSpecsHost" Width="0" Height="0">
        <FrameworkElement.Style><Style TargetType="FrameworkElement"><Setter Property="Visibility" Value="Collapsed" /><Style.Triggers>
            <DataTrigger Binding="{PluginSettings Plugin=CheckDlc, Path=HasData, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger>
            <DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=HasData, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger>
        </Style.Triggers></Style></FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}TabNotesHost" Width="0" Height="0">
        <FrameworkElement.Style><Style TargetType="FrameworkElement"><Setter Property="Visibility" Value="Collapsed" /><Style.Triggers>
            <DataTrigger Binding="{PluginStatus Plugin=PlayNotes_4208657d-4f78-42d2-968f-39f24de275e1, Status=Installed}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger>
        </Style.Triggers></Style></FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}TabRelatedHost" Width="0" Height="0">
        <FrameworkElement.Style><Style TargetType="FrameworkElement"><Setter Property="Visibility" Value="Collapsed" /><Style.Triggers>
            <DataTrigger Binding="{PluginStatus Plugin=GameRelations_a4c15d63-9ab4-4d96-9a0c-8f9b35d43a1f, Status=Installed}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger>
        </Style.Triggers></Style></FrameworkElement.Style>
    </FrameworkElement>
    <Grid x:Name="${prefix}TabStrip" HorizontalAlignment="Stretch" Margin="0,0,0,16" SnapsToDevicePixels="True">
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Visibility" Value="Visible" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabAchievementsHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabNewsReviewsHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabDlcSpecsHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabNotesHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabRelatedHost}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
        <TabControl x:Name="${prefix}TabControl" Tag="HeaderOnly" HorizontalAlignment="Stretch"
                    Background="Transparent" BorderThickness="0" Padding="0" SelectedIndex="0">
            <TabItem x:Name="${prefix}TabOverview" Header="Info" IsSelected="True" />
            <TabItem x:Name="${prefix}TabAchievements" Header="Achievements" Visibility="{Binding Visibility, ElementName=${prefix}TabAchievementsHost}" />
            <TabItem x:Name="${prefix}TabNewsReviews" Header="News" Visibility="{Binding Visibility, ElementName=${prefix}TabNewsReviewsHost}" />
            <TabItem x:Name="${prefix}TabDlcSpecs" Header="DLC &amp; Specs" Visibility="{Binding Visibility, ElementName=${prefix}TabDlcSpecsHost}" />
            <TabItem x:Name="${prefix}TabNotes" Header="Notes" Visibility="{Binding Visibility, ElementName=${prefix}TabNotesHost}" />
            <TabItem x:Name="${prefix}TabRelated" Header="Related" Visibility="{Binding Visibility, ElementName=${prefix}TabRelatedHost}" />
        </TabControl>
    </Grid>`;
}

/** Upgrade legacy RadioButton TabStrip on already-migrated overviews to the full-width standard theme TabControl/TabItem strip and normalize tab headers (Overview -> Info, News & Reviews -> News). */
function upgradeTabStripToThemeTabControl(source, prefix) {
  if (source.includes(`x:Name="${prefix}TabControl"`)) {
    return source
      .replace(new RegExp(`(<TabItem\\b[^>]*x:Name="${prefix}TabOverview"[^>]*Header=")Overview(")`), '$1Info$2')
      .replace(new RegExp(`(<TabItem\\b[^>]*x:Name="${prefix}TabNewsReviews"[^>]*Header=")News &amp; Reviews(")`), '$1News$2');
  }
  const { nodes } = parseXamlTree(source);
  const strip = findByName(nodes, `${prefix}TabStrip`);
  if (!strip) return source;
  let out = source.slice(0, strip.start) + buildThemeTabStripMarkup(prefix) + source.slice(strip.end);
  out = out.replace(
    new RegExp(`IsChecked,\\s*ElementName=${prefix}Tab(Overview|Achievements|NewsReviews|DlcSpecs|Notes|Related)\\b`, 'g'),
    `IsSelected, ElementName=${prefix}Tab$1`
  );
  return out;
}

function buildTabStripAndSecondaryPanels(prefix, overviewInnerXml, p) {
  const grp = `Theme${prefix}Tabs`;
  const statusGrp = `Theme${prefix}AchStatusFilter`;
  const headingStyle = p.hasHeadingStyle
    ? 'Style="{DynamicResource HeadingTextBlock}"'
    : 'Style="{DynamicResource LocalPluginSectionHeaderStyle}" FontSize="15"';

  const scrollEdgeHideTrigger = (scrollName, isLeft) => isLeft
    ? `<DataTrigger Binding="{Binding HorizontalOffset, ElementName=${scrollName}, Converter={StaticResource MathConverter}, ConverterParameter='x &lt;= 1'}" Value="True">
                    <Setter Property="Visibility" Value="Collapsed" />
                </DataTrigger>`
    : `<DataTrigger Value="True">
                    <DataTrigger.Binding>
                        <MultiBinding Converter="{StaticResource MathConverter}" ConverterParameter="x &gt;= y - 1">
                            <Binding Path="HorizontalOffset" ElementName="${scrollName}" />
                            <Binding Path="ScrollableWidth" ElementName="${scrollName}" />
                        </MultiBinding>
                    </DataTrigger.Binding>
                    <Setter Property="Visibility" Value="Collapsed" />
                </DataTrigger>`;

  const gameRelationsControl = (key, name, label) => {
    const scrollName = `${prefix}RelScroll_${key}`;
    const arrowBtn = (col, margin, glyph, tip, cmd, isLeft) => `<Button Grid.Column="${col}" Margin="${margin}" VerticalAlignment="Center" Width="28" MinWidth="28" Height="110" MinHeight="110" Padding="0" Focusable="False"
        FontFamily="Segoe MDL2 Assets" FontSize="12" Content="${glyph}" ToolTip="${tip}"
        Command="{x:Static ScrollBar.${cmd}}" CommandTarget="{Binding ElementName=${scrollName}}">
    <Button.Style>
        <Style TargetType="Button" BasedOn="{StaticResource {x:Type Button}}">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                    <Setter Property="Visibility" Value="Visible" />
                </DataTrigger>
                ${scrollEdgeHideTrigger(scrollName, isLeft)}
            </Style.Triggers>
        </Style>
    </Button.Style>
</Button>`;
    return `<StackPanel VerticalAlignment="Top">
    <StackPanel.Style>
        <Style TargetType="StackPanel">
            <Setter Property="Visibility" Value="Collapsed" />
            <Setter Property="Margin" Value="0,0,14,0" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{Binding HasContent, ElementName=${name}}" Value="True" />
                        <Condition Binding="{Binding Content.Visibility, ElementName=${name}}" Value="Visible" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
                <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                    <Setter Property="Margin" Value="0,0,0,18" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </StackPanel.Style>
    <TextBlock Text="${label}" FontWeight="SemiBold" Foreground="{DynamicResource TextBrushDarker}" Margin="0,0,0,6">
        <TextBlock.Style>
            <Style TargetType="TextBlock">
                <Setter Property="FontSize" Value="12" />
                <Style.Triggers>
                    <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                        <Setter Property="FontSize" Value="14" />
                        <Setter Property="Foreground" Value="{DynamicResource TextBrush}" />
                        <Setter Property="Margin" Value="0,0,0,8" />
                    </DataTrigger>
                </Style.Triggers>
            </Style>
        </TextBlock.Style>
    </TextBlock>
    <Grid>
        <Grid.ColumnDefinitions>
            <ColumnDefinition Width="Auto" />
            <ColumnDefinition Width="*" />
            <ColumnDefinition Width="Auto" />
        </Grid.ColumnDefinitions>
${indent(arrowBtn(0, '0,0,8,0', '&#xE76B;', 'Previous', 'PageLeftCommand', true), 8)}
        <ScrollViewer x:Name="${scrollName}" Grid.Column="1" VerticalScrollBarVisibility="Disabled" Focusable="False">
            <ScrollViewer.Style>
                <Style TargetType="ScrollViewer">
                    <Setter Property="HorizontalScrollBarVisibility" Value="Disabled" />
                    <Style.Triggers>
                        <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                            <Setter Property="HorizontalScrollBarVisibility" Value="Hidden" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </ScrollViewer.Style>
            <ContentControl x:Name="${name}" VerticalAlignment="Top" />
        </ScrollViewer>
${indent(arrowBtn(2, '8,0,0,0', '&#xE76C;', 'Next', 'PageRightCommand', false), 8)}
    </Grid>
</StackPanel>`;
  };

  const outerScroll = `${prefix}RelatedScroll`;
  const gameRelationsShelf = `<Grid>
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Setter Property="Margin" Value="0,20,0,0" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}HasAnyRelated}" Value="Visible" />
                        <Condition Binding="{Binding Visibility, ElementName=${prefix}PanelOverview}" Value="Visible" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
                <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                    <Setter Property="Visibility" Value="Visible" />
                    <Setter Property="Margin" Value="0" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <StackPanel>
        <Grid>
            <Grid.Style>
                <Style TargetType="Grid">
                    <Style.Triggers>
                        <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                            <Setter Property="Visibility" Value="Collapsed" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <TextBlock Text="Related in Your Library" ${headingStyle} Margin="0,0,0,8" />
        </Grid>
        <Grid>
            <Grid.ColumnDefinitions>
                <ColumnDefinition Width="Auto" />
                <ColumnDefinition Width="*" />
                <ColumnDefinition Width="Auto" />
            </Grid.ColumnDefinitions>
            <Button Grid.Column="0" Margin="0,0,8,0" VerticalAlignment="Center" Width="28" MinWidth="28" Height="110" MinHeight="110" Padding="0" Focusable="False"
                    FontFamily="Segoe MDL2 Assets" FontSize="12" Content="&#xE76B;" ToolTip="Previous"
                    Command="{x:Static ScrollBar.PageLeftCommand}" CommandTarget="{Binding ElementName=${outerScroll}}">
                <Button.Style>
                    <Style TargetType="Button" BasedOn="{StaticResource {x:Type Button}}">
                        <Style.Triggers>
                            ${scrollEdgeHideTrigger(outerScroll, true)}
                            <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                                <Setter Property="Visibility" Value="Collapsed" />
                            </DataTrigger>
                        </Style.Triggers>
                    </Style>
                </Button.Style>
            </Button>
            <ScrollViewer x:Name="${outerScroll}" Grid.Column="1" VerticalScrollBarVisibility="Disabled" Focusable="False">
                <ScrollViewer.Style>
                    <Style TargetType="ScrollViewer">
                        <Setter Property="HorizontalScrollBarVisibility" Value="Hidden" />
                        <Style.Triggers>
                            <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                                <Setter Property="HorizontalScrollBarVisibility" Value="Disabled" />
                            </DataTrigger>
                        </Style.Triggers>
                    </Style>
                </ScrollViewer.Style>
                <StackPanel>
                    <StackPanel.Style>
                        <Style TargetType="StackPanel">
                            <Setter Property="Orientation" Value="Horizontal" />
                            <Style.Triggers>
                                <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                                    <Setter Property="Orientation" Value="Vertical" />
                                </DataTrigger>
                            </Style.Triggers>
                        </Style>
                    </StackPanel.Style>
${indent(gameRelationsControl('Series', 'GameRelations_SameSeriesControl', 'Same Series'), 20)}
${indent(gameRelationsControl('Similar', 'GameRelations_SimilarGamesControl', 'Similar Games'), 20)}
${indent(gameRelationsControl('Dev', 'GameRelations_SameDeveloperControl', 'Same Developer'), 20)}
${indent(gameRelationsControl('Pub', 'GameRelations_SamePublisherControl', 'Same Publisher'), 20)}
                </StackPanel>
            </ScrollViewer>
            <Button Grid.Column="2" Margin="8,0,0,0" VerticalAlignment="Center" Width="28" MinWidth="28" Height="110" MinHeight="110" Padding="0" Focusable="False"
                    FontFamily="Segoe MDL2 Assets" FontSize="12" Content="&#xE76C;" ToolTip="Next"
                    Command="{x:Static ScrollBar.PageRightCommand}" CommandTarget="{Binding ElementName=${outerScroll}}">
                <Button.Style>
                    <Style TargetType="Button" BasedOn="{StaticResource {x:Type Button}}">
                        <Style.Triggers>
                            ${scrollEdgeHideTrigger(outerScroll, false)}
                            <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible">
                                <Setter Property="Visibility" Value="Collapsed" />
                            </DataTrigger>
                        </Style.Triggers>
                    </Style>
                </Button.Style>
            </Button>
        </Grid>
        <Border x:Name="${prefix}RelatedLoadingSkeleton" Background="{DynamicResource ${p.cardBg}}" BorderBrush="{DynamicResource ${p.cardBorder}}" BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" Padding="14,14" Margin="0,0,0,10" SnapsToDevicePixels="True">
            <Border.Style>
                <Style TargetType="Border">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasAnyRelated}" Value="Collapsed" />
                            </MultiDataTrigger.Conditions>
                            <MultiDataTrigger.EnterActions>
                                <BeginStoryboard x:Name="${prefix}RelatedSkeletonTimer">
                                    <Storyboard>
                                        <ObjectAnimationUsingKeyFrames Storyboard.TargetProperty="Visibility" Duration="0:0:2.5">
                                            <DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static Visibility.Visible}" />
                                            <DiscreteObjectKeyFrame KeyTime="0:0:2.5" Value="{x:Static Visibility.Collapsed}" />
                                        </ObjectAnimationUsingKeyFrames>
                                    </Storyboard>
                                </BeginStoryboard>
                            </MultiDataTrigger.EnterActions>
                            <MultiDataTrigger.ExitActions>
                                <RemoveStoryboard BeginStoryboardName="${prefix}RelatedSkeletonTimer" />
                            </MultiDataTrigger.ExitActions>
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Border.Style>
            <Control Template="{DynamicResource LocalNewsSkeletonTemplate}" Foreground="{DynamicResource TextBrush}" Focusable="False" IsTabStop="False" />
        </Border>
        <Grid>
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Visible" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}HasAnyRelated}" Value="Collapsed" />
                                <Condition Binding="{Binding Visibility, ElementName=${prefix}RelatedLoadingSkeleton}" Value="Collapsed" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}" Padding="18,24">
                <TextBlock Text="No related games in your library." FontSize="13" Foreground="{DynamicResource TextBrushDarker}"
                           HorizontalAlignment="Center" TextAlignment="Center" />
            </Border>
        </Grid>
    </StackPanel>
</Grid>`;

  const achTabTriggers = [
    ...ACHIEVEMENT_PLUGIN_IDS.map(id => `<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{PluginStatus Plugin=PlayniteAchievements, Status=Installed}" Value="True" /><Condition Binding="{Binding Game.PluginId, FallbackValue={x:Null}}" Value="${id}" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>`),
    ...ACHIEVEMENT_SOURCES.map(src => `<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{PluginStatus Plugin=PlayniteAchievements, Status=Installed}" Value="True" /><Condition Binding="{Binding Game.Source.Name, FallbackValue={x:Null}}" Value="${src}" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>`),
    `<DataTrigger Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.HasAchievements, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger>`,
    ...ACHIEVEMENT_PLUGIN_IDS.map(id => `<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{PluginStatus Plugin=PlayniteAchievements, Status=Installed}" Value="False" /><Condition Binding="{PluginStatus Plugin=playnite-successstory-plugin, Status=Installed}" Value="True" /><Condition Binding="{Binding Game.PluginId, FallbackValue={x:Null}}" Value="${id}" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>`),
    `<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{PluginStatus Plugin=PlayniteAchievements, Status=Installed}" Value="False" /><Condition Binding="{PluginSettings Plugin=SuccessStory, Path=HasData, FallbackValue=False}" Value="True" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>`,
  ].join('\n');

  const newsTabTriggers = `<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{PluginStatus Plugin=NewsViewer_15e03ffe-90f6-4e8e-bd4d-94514777481d, Status=Installed}" Value="True" /><Condition Binding="{Binding Game.PluginId, FallbackValue={x:Null}}" Value="${STEAM_PLUGIN_ID}" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>
<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{PluginStatus Plugin=NewsViewer_15e03ffe-90f6-4e8e-bd4d-94514777481d, Status=Installed}" Value="True" /><Condition Binding="{Binding Game.Source.Name, FallbackValue={x:Null}}" Value="Steam" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>
<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{PluginStatus Plugin=Review_Viewer_ca24e37a-76d9-49bf-89ab-d3cba4a54bd1, Status=Installed}" Value="True" /><Condition Binding="{Binding Game.PluginId, FallbackValue={x:Null}}" Value="${STEAM_PLUGIN_ID}" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>
<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{PluginStatus Plugin=Review_Viewer_ca24e37a-76d9-49bf-89ab-d3cba4a54bd1, Status=Installed}" Value="True" /><Condition Binding="{Binding Game.Source.Name, FallbackValue={x:Null}}" Value="Steam" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>
<DataTrigger Binding="{PluginSettings Plugin=ReviewViewer, Path=IsControlVisible, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger>
<DataTrigger Binding="{PluginSettings Plugin=NewsViewer, Path=ReviewsAvailable, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger>`;

  const rarityMedalToggle = (name, templateKey, pathPrefix, tip) => `<ToggleButton x:Name="${prefix}${name}" Style="{DynamicResource LocalRarityBadgeToggleStyle}" ToolTip="${tip}">
    <StackPanel Orientation="Horizontal" VerticalAlignment="Center">
        <Control Template="{DynamicResource ${templateKey}}" Width="14" Height="14" Margin="0,0,6,0" VerticalAlignment="Center" IsHitTestVisible="False" />
        <TextBlock FontSize="12" FontWeight="SemiBold" Foreground="{DynamicResource TextBrush}" VerticalAlignment="Center"
                   Text="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.${pathPrefix}.Unlocked, FallbackValue=0}" />
        <TextBlock Text=" - " FontSize="12" Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center" />
        <TextBlock FontSize="12" Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center"
                   Text="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.${pathPrefix}.Locked, FallbackValue=0}" />
    </StackPanel>
</ToggleButton>`;

  const tiers = [
    { tier: 'Common', btn: `${prefix}AchFilterBronze` },
    { tier: 'Uncommon', btn: `${prefix}AchFilterSilver` },
    { tier: 'Rare', btn: `${prefix}AchFilterGold` },
    { tier: 'UltraRare', btn: `${prefix}AchFilterPlatinum` },
  ];
  const rarityFilterXml = [];
  for (const cur of tiers) {
    for (const oth of tiers) {
      if (oth.btn === cur.btn) continue;
      rarityFilterXml.push(`<MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{Binding (AutomationProperties.HelpText), RelativeSource={RelativeSource Self}}" Value="${cur.tier}" /><Condition Binding="{Binding IsChecked, ElementName=${cur.btn}}" Value="False" /><Condition Binding="{Binding IsChecked, ElementName=${oth.btn}}" Value="True" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Collapsed" /></MultiDataTrigger>`);
    }
  }

  return `<StackPanel>
    <FrameworkElement x:Name="${prefix}TabAchievementsHost" Width="0" Height="0">
        <FrameworkElement.Style><Style TargetType="FrameworkElement"><Setter Property="Visibility" Value="Collapsed" /><Style.Triggers>
${indent(achTabTriggers, 12)}
        </Style.Triggers></Style></FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}TabNewsReviewsHost" Width="0" Height="0">
        <FrameworkElement.Style><Style TargetType="FrameworkElement"><Setter Property="Visibility" Value="Collapsed" /><Style.Triggers>
${indent(newsTabTriggers, 12)}
        </Style.Triggers></Style></FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}TabDlcSpecsHost" Width="0" Height="0">
        <FrameworkElement.Style><Style TargetType="FrameworkElement"><Setter Property="Visibility" Value="Collapsed" /><Style.Triggers>
            <DataTrigger Binding="{PluginSettings Plugin=CheckDlc, Path=HasData, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger>
            <DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=HasData, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger>
        </Style.Triggers></Style></FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}TabNotesHost" Width="0" Height="0">
        <FrameworkElement.Style><Style TargetType="FrameworkElement"><Setter Property="Visibility" Value="Collapsed" /><Style.Triggers>
            <DataTrigger Binding="{PluginStatus Plugin=PlayNotes_4208657d-4f78-42d2-968f-39f24de275e1, Status=Installed}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger>
        </Style.Triggers></Style></FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}TabRelatedHost" Width="0" Height="0">
        <FrameworkElement.Style><Style TargetType="FrameworkElement"><Setter Property="Visibility" Value="Collapsed" /><Style.Triggers>
            <DataTrigger Binding="{PluginStatus Plugin=GameRelations_a4c15d63-9ab4-4d96-9a0c-8f9b35d43a1f, Status=Installed}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger>
        </Style.Triggers></Style></FrameworkElement.Style>
    </FrameworkElement>
    <Grid x:Name="${prefix}TabStrip" HorizontalAlignment="Stretch" Margin="0,0,0,16" SnapsToDevicePixels="True">
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Visibility" Value="Visible" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabAchievementsHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabNewsReviewsHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabDlcSpecsHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabNotesHost}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabRelatedHost}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
        <TabControl x:Name="${prefix}TabControl" Tag="HeaderOnly" HorizontalAlignment="Stretch"
                    Background="Transparent" BorderThickness="0" Padding="0" SelectedIndex="0">
            <TabItem x:Name="${prefix}TabOverview" Header="Info" IsSelected="True" />
            <TabItem x:Name="${prefix}TabAchievements" Header="Achievements" Visibility="{Binding Visibility, ElementName=${prefix}TabAchievementsHost}" />
            <TabItem x:Name="${prefix}TabNewsReviews" Header="News" Visibility="{Binding Visibility, ElementName=${prefix}TabNewsReviewsHost}" />
            <TabItem x:Name="${prefix}TabDlcSpecs" Header="DLC &amp; Specs" Visibility="{Binding Visibility, ElementName=${prefix}TabDlcSpecsHost}" />
            <TabItem x:Name="${prefix}TabNotes" Header="Notes" Visibility="{Binding Visibility, ElementName=${prefix}TabNotesHost}" />
            <TabItem x:Name="${prefix}TabRelated" Header="Related" Visibility="{Binding Visibility, ElementName=${prefix}TabRelatedHost}" />
        </TabControl>
    </Grid>
    <FrameworkElement x:Name="${prefix}HasAnyRelated" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{Binding HasContent, ElementName=GameRelations_SameSeriesControl}" Value="True" /><Condition Binding="{Binding Content.Visibility, ElementName=GameRelations_SameSeriesControl}" Value="Visible" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>
                    <MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{Binding HasContent, ElementName=GameRelations_SimilarGamesControl}" Value="True" /><Condition Binding="{Binding Content.Visibility, ElementName=GameRelations_SimilarGamesControl}" Value="Visible" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>
                    <MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{Binding HasContent, ElementName=GameRelations_SameDeveloperControl}" Value="True" /><Condition Binding="{Binding Content.Visibility, ElementName=GameRelations_SameDeveloperControl}" Value="Visible" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>
                    <MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{Binding HasContent, ElementName=GameRelations_SamePublisherControl}" Value="True" /><Condition Binding="{Binding Content.Visibility, ElementName=GameRelations_SamePublisherControl}" Value="Visible" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Visible" /></MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>
    <FrameworkElement x:Name="${prefix}PanelRelatedActive" Width="0" Height="0">
        <FrameworkElement.Style>
            <Style TargetType="FrameworkElement">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabRelated}" Value="True" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabRelatedHost}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </FrameworkElement.Style>
    </FrameworkElement>

    <StackPanel x:Name="${prefix}PanelOverview">
        <StackPanel.Style>
            <Style TargetType="StackPanel">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <DataTrigger Binding="{Binding IsSelected, ElementName=${prefix}TabOverview}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}PanelAchievements}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}PanelNewsReviews}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}PanelDlcSpecs}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}PanelNotes}" Value="Collapsed" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}PanelRelatedActive}" Value="Collapsed" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </StackPanel.Style>
${indent(overviewInnerXml, 8)}
    </StackPanel>

${indent(gameRelationsShelf, 4)}

    <StackPanel x:Name="${prefix}PanelAchievements">
        <StackPanel.Style>
            <Style TargetType="StackPanel">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabAchievements}" Value="True" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabAchievementsHost}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </StackPanel.Style>
        <Grid>
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <DataTrigger Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.HasAchievements, FallbackValue=False}" Value="True">
                            <Setter Property="Visibility" Value="Visible" />
                        </DataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}" Padding="14,12">
                <StackPanel>
                    <StackPanel Margin="0,0,0,8">
                        <DockPanel Margin="0,0,0,10" LastChildFill="True">
                            <ComboBox x:Name="${prefix}AchSort" DockPanel.Dock="Right" Width="170" Margin="10,0,0,0" VerticalAlignment="Center" SelectedIndex="0" ToolTip="Sort achievements">
                                <ComboBoxItem Content="Newest first" />
                                <ComboBoxItem Content="Oldest first" />
                                <ComboBoxItem Content="Rarest first" />
                                <ComboBoxItem Content="Most common first" />
                            </ComboBox>
                            <Border HorizontalAlignment="Left" VerticalAlignment="Center" Padding="2"
                                    Background="{DynamicResource ${p.tabWellBg}}" BorderBrush="{DynamicResource ${p.pillBorder}}"
                                    BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" SnapsToDevicePixels="True">
                                <StackPanel Orientation="Horizontal">
                                    <RadioButton x:Name="${prefix}AchStatusAll" GroupName="${statusGrp}" IsChecked="True" Content="All" Style="{DynamicResource LocalMediaSubtabButtonStyle}" />
                                    <RadioButton x:Name="${prefix}AchStatusUnlocked" GroupName="${statusGrp}" Content="Unlocked" Style="{DynamicResource LocalMediaSubtabButtonStyle}" />
                                    <RadioButton x:Name="${prefix}AchStatusLocked" GroupName="${statusGrp}" Content="Locked" Style="{DynamicResource LocalMediaSubtabButtonStyle}" />
                                </StackPanel>
                            </Border>
                        </DockPanel>
                        <DockPanel Margin="0,0,0,6">
                            <StackPanel DockPanel.Dock="Right" Orientation="Horizontal" VerticalAlignment="Center">
                                <TextBlock FontSize="12.5" FontWeight="SemiBold" Foreground="{DynamicResource TextBrush}"
                                           Text="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.UnlockedCount, FallbackValue=0}" />
                                <TextBlock FontSize="12.5" Foreground="{DynamicResource TextBrushDarker}" Text=" / " />
                                <TextBlock FontSize="12.5" Foreground="{DynamicResource TextBrushDarker}"
                                           Text="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementCount, FallbackValue=0}" />
                            </StackPanel>
                            <TextBlock FontSize="12.5" FontWeight="SemiBold" Foreground="{DynamicResource ${p.accentBrush}}" VerticalAlignment="Center"
                                       Text="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.ProgressPercentage, StringFormat='{}{0:0}%', FallbackValue=''}" />
                        </DockPanel>
                        <ProgressBar Height="6" Minimum="0"
                                     Maximum="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementCount, FallbackValue=100}"
                                     Value="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.UnlockedCount, FallbackValue=0}" />
                        <DockPanel Margin="0,10,0,0" LastChildFill="True">
                            <WrapPanel Orientation="Horizontal" HorizontalAlignment="Left" VerticalAlignment="Center">
${indent(rarityMedalToggle('AchFilterBronze', 'LocalMedalBronzeTemplate', 'Common', 'Bronze (Common): Earned - Left (click to filter)'), 32)}
${indent(rarityMedalToggle('AchFilterSilver', 'LocalMedalSilverTemplate', 'Uncommon', 'Silver (Uncommon): Earned - Left (click to filter)'), 32)}
${indent(rarityMedalToggle('AchFilterGold', 'LocalMedalGoldTemplate', 'Rare', 'Gold (Rare): Earned - Left (click to filter)'), 32)}
${indent(rarityMedalToggle('AchFilterPlatinum', 'LocalMedalPlatinumTemplate', 'UltraRare', 'Platinum (Ultra Rare): Earned - Left (click to filter)'), 32)}
                            </WrapPanel>
                        </DockPanel>
                        <Border Height="1" Background="{DynamicResource WindowPanelSeparatorBrush}" Margin="0,6,0,0" />
                    </StackPanel>
                    <FrameworkElement x:Name="${prefix}AchSrc2" Visibility="Collapsed" Width="0" Height="0" Tag="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementsOldestFirst}" />
                    <FrameworkElement x:Name="${prefix}AchSrc3" Visibility="Collapsed" Width="0" Height="0" Tag="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementsRarityAsc}" />
                    <FrameworkElement x:Name="${prefix}AchSrc4" Visibility="Collapsed" Width="0" Height="0" Tag="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementsRarityDesc}" />
                    <ListBox Background="Transparent" BorderThickness="0" Padding="0" Focusable="False" AlternationCount="100000"
                             Tag="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementsNewestFirst}"
                             VirtualizingPanel.IsVirtualizing="False">
                        <ListBox.Style>
                            <Style TargetType="ListBox">
                                <Setter Property="ItemsSource" Value="{x:Null}" />
                                <Setter Property="Template">
                                    <Setter.Value>
                                        <ControlTemplate TargetType="ListBox"><ItemsPresenter /></ControlTemplate>
                                    </Setter.Value>
                                </Setter>
                                <Style.Triggers>
                                    <DataTrigger Binding="{Binding IsSelected, ElementName=${prefix}TabAchievements}" Value="True">
                                        <Setter Property="ItemsSource" Value="{Binding Tag, RelativeSource={RelativeSource Self}}" />
                                    </DataTrigger>
                                    <MultiDataTrigger>
                                        <MultiDataTrigger.Conditions>
                                            <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabAchievements}" Value="True" />
                                            <Condition Binding="{Binding SelectedIndex, ElementName=${prefix}AchSort}" Value="1" />
                                        </MultiDataTrigger.Conditions>
                                        <Setter Property="ItemsSource" Value="{Binding Tag, ElementName=${prefix}AchSrc2}" />
                                    </MultiDataTrigger>
                                    <MultiDataTrigger>
                                        <MultiDataTrigger.Conditions>
                                            <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabAchievements}" Value="True" />
                                            <Condition Binding="{Binding SelectedIndex, ElementName=${prefix}AchSort}" Value="2" />
                                        </MultiDataTrigger.Conditions>
                                        <Setter Property="ItemsSource" Value="{Binding Tag, ElementName=${prefix}AchSrc3}" />
                                    </MultiDataTrigger>
                                    <MultiDataTrigger>
                                        <MultiDataTrigger.Conditions>
                                            <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabAchievements}" Value="True" />
                                            <Condition Binding="{Binding SelectedIndex, ElementName=${prefix}AchSort}" Value="3" />
                                        </MultiDataTrigger.Conditions>
                                        <Setter Property="ItemsSource" Value="{Binding Tag, ElementName=${prefix}AchSrc4}" />
                                    </MultiDataTrigger>
                                </Style.Triggers>
                            </Style>
                        </ListBox.Style>
                        <ListBox.ItemsPanel><ItemsPanelTemplate><StackPanel /></ItemsPanelTemplate></ListBox.ItemsPanel>
                        <ListBox.ItemContainerStyle>
                            <Style TargetType="ListBoxItem">
                                <Setter Property="Padding" Value="0" />
                                <Setter Property="Margin" Value="0" />
                                <Setter Property="Focusable" Value="False" />
                                <Setter Property="HorizontalContentAlignment" Value="Stretch" />
                                <Setter Property="AutomationProperties.HelpText" Value="{Binding Rarity}" />
                                <Setter Property="Visibility" Value="Visible" />
                                <Setter Property="Template"><Setter.Value><ControlTemplate TargetType="ListBoxItem"><ContentPresenter /></ControlTemplate></Setter.Value></Setter>
                                <Style.Triggers>
                                    <MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{Binding IsChecked, ElementName=${prefix}AchStatusUnlocked}" Value="True" /><Condition Binding="{Binding Unlocked}" Value="False" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Collapsed" /></MultiDataTrigger>
                                    <MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{Binding IsChecked, ElementName=${prefix}AchStatusLocked}" Value="True" /><Condition Binding="{Binding Unlocked}" Value="True" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Collapsed" /></MultiDataTrigger>
                                    <MultiDataTrigger><MultiDataTrigger.Conditions><Condition Binding="{Binding IsChecked, ElementName=${prefix}AchStatusAll}" Value="True" /><Condition Binding="{Binding Path=(ItemsControl.AlternationIndex), RelativeSource={RelativeSource Self}, Converter={StaticResource MathConverter}, ConverterParameter='x >= 25'}" Value="True" /><Condition Binding="{Binding IsChecked, ElementName=${prefix}AchShowAll}" Value="False" /></MultiDataTrigger.Conditions><Setter Property="Visibility" Value="Collapsed" /></MultiDataTrigger>
${indent(rarityFilterXml.join('\n'), 36)}
                                </Style.Triggers>
                            </Style>
                        </ListBox.ItemContainerStyle>
                        <ListBox.ItemTemplate>
                            <DataTemplate>
                                <Border Padding="2,9" BorderBrush="{DynamicResource WindowPanelSeparatorBrush}" BorderThickness="0,0,0,1">
                                    <Grid>
                                        <Grid.ColumnDefinitions>
                                            <ColumnDefinition Width="Auto" />
                                            <ColumnDefinition Width="*" />
                                            <ColumnDefinition Width="Auto" />
                                        </Grid.ColumnDefinitions>
                                        <Border Grid.Column="0" Width="36" Height="36" Margin="0,0,12,0" CornerRadius="{DynamicResource ControlCornerRadius}" ClipToBounds="True"
                                                Background="{DynamicResource ${p.pillBg}}" VerticalAlignment="Center">
                                            <Image Stretch="UniformToFill" RenderOptions.BitmapScalingMode="Fant">
                                                <Image.Style>
                                                    <Style TargetType="Image">
                                                        <Setter Property="Source" Value="{Binding LockedIconPath, IsAsync=True}" />
                                                        <Setter Property="Opacity" Value="0.48" />
                                                        <Style.Triggers>
                                                            <DataTrigger Binding="{Binding LockedIconPath}" Value=""><Setter Property="Source" Value="{Binding UnlockedIconPath, IsAsync=True}" /><Setter Property="Opacity" Value="0.35" /></DataTrigger>
                                                            <DataTrigger Binding="{Binding LockedIconPath}" Value="{x:Null}"><Setter Property="Source" Value="{Binding UnlockedIconPath, IsAsync=True}" /><Setter Property="Opacity" Value="0.35" /></DataTrigger>
                                                            <DataTrigger Binding="{Binding Unlocked}" Value="True"><Setter Property="Source" Value="{Binding UnlockedIconPath, IsAsync=True}" /><Setter Property="Opacity" Value="1" /></DataTrigger>
                                                        </Style.Triggers>
                                                    </Style>
                                                </Image.Style>
                                            </Image>
                                        </Border>
                                        <StackPanel Grid.Column="1" VerticalAlignment="Center" Margin="0,0,12,0">
                                            <TextBlock Text="{Binding DisplayName}" FontSize="15" FontWeight="SemiBold" TextWrapping="Wrap">
                                                <TextBlock.Style>
                                                    <Style TargetType="TextBlock" BasedOn="{StaticResource BaseTextBlockStyle}">
                                                        <Setter Property="Foreground" Value="{DynamicResource TextBrushDarker}" />
                                                        <Style.Triggers>
                                                            <DataTrigger Binding="{Binding Unlocked}" Value="True"><Setter Property="Foreground" Value="{DynamicResource TextBrush}" /></DataTrigger>
                                                        </Style.Triggers>
                                                    </Style>
                                                </TextBlock.Style>
                                            </TextBlock>
                                            <TextBlock Text="{Binding Description}" FontSize="13.5" Foreground="{DynamicResource TextBrushDarker}" Opacity="0.85" TextWrapping="Wrap" Margin="0,2,0,0">
                                                <TextBlock.Style>
                                                    <Style TargetType="TextBlock" BasedOn="{StaticResource BaseTextBlockStyle}">
                                                        <Style.Triggers>
                                                            <DataTrigger Binding="{Binding Description}" Value=""><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                                                            <DataTrigger Binding="{Binding Description}" Value="{x:Null}"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                                                        </Style.Triggers>
                                                    </Style>
                                                </TextBlock.Style>
                                            </TextBlock>
                                        </StackPanel>
                                        <StackPanel Grid.Column="2" Orientation="Horizontal" VerticalAlignment="Center">
                                            <TextBlock Text="{Binding DateUnlocked, StringFormat='{}{0:dd MMM yy}', FallbackValue=''}" FontSize="13" Foreground="{DynamicResource TextBrushDarker}" Margin="0,0,12,0" VerticalAlignment="Center">
                                                <TextBlock.Style>
                                                    <Style TargetType="TextBlock" BasedOn="{StaticResource BaseTextBlockStyle}">
                                                        <Style.Triggers>
                                                            <DataTrigger Binding="{Binding Unlocked}" Value="False"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                                                        </Style.Triggers>
                                                    </Style>
                                                </TextBlock.Style>
                                            </TextBlock>
                                            <TextBlock Text="{Binding RarityText, FallbackValue=''}" FontSize="13" FontWeight="SemiBold" Foreground="{DynamicResource TextBrushDarker}" VerticalAlignment="Center" MinWidth="44" TextAlignment="Right" />
                                        </StackPanel>
                                    </Grid>
                                </Border>
                            </DataTemplate>
                        </ListBox.ItemTemplate>
                    </ListBox>
                    <ToggleButton x:Name="${prefix}AchShowAll" Content="Show all" HorizontalAlignment="Center" MinWidth="180" Height="36" Margin="0,12,0,2"
                                  IsChecked="{Binding Game.Id, Mode=OneWay, Converter={StaticResource ObjectEqualityToBoolConverter}, ConverterParameter=reset}">
                        <ToggleButton.Style>
                            <Style TargetType="ToggleButton" BasedOn="{StaticResource {x:Type ToggleButton}}">
                                <Setter Property="Visibility" Value="Collapsed" />
                                <Style.Triggers>
                                    <MultiDataTrigger>
                                        <MultiDataTrigger.Conditions>
                                            <Condition Binding="{Binding IsChecked, ElementName=${prefix}AchStatusAll}" Value="True" />
                                            <Condition Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.AchievementCount, Converter={StaticResource MathConverter}, ConverterParameter='x > 25', FallbackValue=False}" Value="True" />
                                        </MultiDataTrigger.Conditions>
                                        <Setter Property="Visibility" Value="Visible" />
                                    </MultiDataTrigger>
                                    <Trigger Property="IsChecked" Value="True"><Setter Property="Visibility" Value="Collapsed" /></Trigger>
                                </Style.Triggers>
                            </Style>
                        </ToggleButton.Style>
                    </ToggleButton>
                </StackPanel>
            </Border>
        </Grid>
        <Grid>
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{PluginStatus Plugin=PlayniteAchievements, Status=Installed}" Value="False" />
                                <Condition Binding="{PluginSettings Plugin=SuccessStory, Path=HasData, FallbackValue=False}" Value="True" />
                            </MultiDataTrigger.Conditions>
                            <Setter Property="Visibility" Value="Visible" />
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}" Padding="10,8">
                <ContentControl x:Name="SuccessStory_PluginList" MaxHeight="620" />
            </Border>
        </Grid>
        <Border x:Name="${prefix}AchLoadingSkeleton" Background="{DynamicResource ${p.cardBg}}" BorderBrush="{DynamicResource ${p.cardBorder}}" BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" Padding="14,12" Margin="0,0,0,10" SnapsToDevicePixels="True">
            <Border.Style>
                <Style TargetType="Border">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabAchievements}" Value="True" />
                                <Condition Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.HasAchievements, FallbackValue=False}" Value="False" />
                                <Condition Binding="{PluginSettings Plugin=SuccessStory, Path=HasData, FallbackValue=False}" Value="False" />
                            </MultiDataTrigger.Conditions>
                            <MultiDataTrigger.EnterActions>
                                <BeginStoryboard x:Name="${prefix}AchSkeletonTimer">
                                    <Storyboard>
                                        <ObjectAnimationUsingKeyFrames Storyboard.TargetProperty="Visibility" Duration="0:0:2.5">
                                            <DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static Visibility.Visible}" />
                                            <DiscreteObjectKeyFrame KeyTime="0:0:2.5" Value="{x:Static Visibility.Collapsed}" />
                                        </ObjectAnimationUsingKeyFrames>
                                    </Storyboard>
                                </BeginStoryboard>
                            </MultiDataTrigger.EnterActions>
                            <MultiDataTrigger.ExitActions><RemoveStoryboard BeginStoryboardName="${prefix}AchSkeletonTimer" /></MultiDataTrigger.ExitActions>
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Border.Style>
            <Control Template="{DynamicResource LocalAchievementsSkeletonTemplate}" Foreground="{DynamicResource TextBrush}" Focusable="False" IsTabStop="False" />
        </Border>
        <Grid>
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Visible" />
                    <Style.Triggers>
                        <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}AchLoadingSkeleton}" Value="Visible"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                        <DataTrigger Binding="{PluginSettings Plugin=PlayniteAchievements, Path=ModernTheme.HasAchievements, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                        <DataTrigger Binding="{PluginSettings Plugin=SuccessStory, Path=HasData, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}" Padding="18,24">
                <TextBlock Text="No achievements tracked for this game." FontSize="13" Foreground="{DynamicResource TextBrushDarker}" HorizontalAlignment="Center" TextAlignment="Center" />
            </Border>
        </Grid>
    </StackPanel>

    <StackPanel x:Name="${prefix}PanelNewsReviews">
        <StackPanel.Style>
            <Style TargetType="StackPanel">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabNewsReviews}" Value="True" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabNewsReviewsHost}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </StackPanel.Style>
        <Grid>
            <Grid.Style><Style TargetType="Grid"><Setter Property="Visibility" Value="Collapsed" /><Style.Triggers><DataTrigger Binding="{PluginSettings Plugin=ReviewViewer, Path=IsControlVisible, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger></Style.Triggers></Style></Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}"><ContentControl x:Name="ReviewViewer_ReviewsControl" MaxHeight="480" /></Border>
        </Grid>
        <Grid>
            <Grid.Style><Style TargetType="Grid"><Setter Property="Visibility" Value="Collapsed" /><Style.Triggers><DataTrigger Binding="{PluginSettings Plugin=NewsViewer, Path=ReviewsAvailable, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger></Style.Triggers></Style></Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}">
                <ContentControl x:Name="NewsViewer_NewsViewerControl" VerticalAlignment="Top">
                    <ContentControl.Resources>
                        <Style TargetType="ScrollViewer">
                            <Setter Property="VerticalScrollBarVisibility" Value="Disabled" />
                            <Setter Property="HorizontalScrollBarVisibility" Value="Disabled" />
                            <Setter Property="VerticalAlignment" Value="Top" />
                            <Setter Property="Template">
                                <Setter.Value>
                                    <ControlTemplate TargetType="ScrollViewer"><ContentPresenter Content="{TemplateBinding Content}" VerticalAlignment="Top" /></ControlTemplate>
                                </Setter.Value>
                            </Setter>
                            <Style.Triggers>
                                <EventTrigger RoutedEvent="FrameworkElement.Loaded">
                                    <BeginStoryboard><Storyboard>
                                        <ObjectAnimationUsingKeyFrames Storyboard.TargetProperty="MaxHeight" Duration="0:0:0">
                                            <DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static sys:Double.PositiveInfinity}" />
                                        </ObjectAnimationUsingKeyFrames>
                                    </Storyboard></BeginStoryboard>
                                </EventTrigger>
                            </Style.Triggers>
                        </Style>
                    </ContentControl.Resources>
                </ContentControl>
            </Border>
        </Grid>
        <Border x:Name="${prefix}NewsLoadingSkeleton" Background="{DynamicResource ${p.cardBg}}" BorderBrush="{DynamicResource ${p.cardBorder}}" BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" Padding="14,14" Margin="0,0,0,10" SnapsToDevicePixels="True">
            <Border.Style>
                <Style TargetType="Border">
                    <Setter Property="Visibility" Value="Collapsed" />
                    <Style.Triggers>
                        <MultiDataTrigger>
                            <MultiDataTrigger.Conditions>
                                <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabNewsReviews}" Value="True" />
                                <Condition Binding="{PluginSettings Plugin=ReviewViewer, Path=IsControlVisible, FallbackValue=False}" Value="False" />
                                <Condition Binding="{PluginSettings Plugin=NewsViewer, Path=ReviewsAvailable, FallbackValue=False}" Value="False" />
                            </MultiDataTrigger.Conditions>
                            <MultiDataTrigger.EnterActions>
                                <BeginStoryboard x:Name="${prefix}NewsSkeletonTimer">
                                    <Storyboard>
                                        <ObjectAnimationUsingKeyFrames Storyboard.TargetProperty="Visibility" Duration="0:0:5">
                                            <DiscreteObjectKeyFrame KeyTime="0:0:0" Value="{x:Static Visibility.Visible}" />
                                            <DiscreteObjectKeyFrame KeyTime="0:0:5" Value="{x:Static Visibility.Collapsed}" />
                                        </ObjectAnimationUsingKeyFrames>
                                    </Storyboard>
                                </BeginStoryboard>
                            </MultiDataTrigger.EnterActions>
                            <MultiDataTrigger.ExitActions><RemoveStoryboard BeginStoryboardName="${prefix}NewsSkeletonTimer" /></MultiDataTrigger.ExitActions>
                        </MultiDataTrigger>
                    </Style.Triggers>
                </Style>
            </Border.Style>
            <Control Template="{DynamicResource LocalNewsSkeletonTemplate}" Foreground="{DynamicResource TextBrush}" Focusable="False" IsTabStop="False" />
        </Border>
        <Grid>
            <Grid.Style>
                <Style TargetType="Grid">
                    <Setter Property="Visibility" Value="Visible" />
                    <Style.Triggers>
                        <DataTrigger Binding="{Binding Visibility, ElementName=${prefix}NewsLoadingSkeleton}" Value="Visible"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                        <DataTrigger Binding="{PluginSettings Plugin=ReviewViewer, Path=IsControlVisible, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                        <DataTrigger Binding="{PluginSettings Plugin=NewsViewer, Path=ReviewsAvailable, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                    </Style.Triggers>
                </Style>
            </Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}" Padding="18,24">
                <TextBlock Text="No Steam news or reviews available for this game." FontSize="13" Foreground="{DynamicResource TextBrushDarker}" HorizontalAlignment="Center" TextAlignment="Center" />
            </Border>
        </Grid>
    </StackPanel>

    <StackPanel x:Name="${prefix}PanelDlcSpecs">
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
        <Grid>
            <Grid.Style><Style TargetType="Grid"><Setter Property="Visibility" Value="Collapsed" /><Style.Triggers><DataTrigger Binding="{PluginSettings Plugin=CheckDlc, Path=HasData, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger></Style.Triggers></Style></Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}">
                <StackPanel>
                    <TextBlock Text="Downloadable Content" Style="{DynamicResource LocalPluginSectionHeaderStyle}" />
                    <StackPanel Margin="0,0,0,12">
                        <StackPanel.Style>
                            <Style TargetType="StackPanel">
                                <Style.Triggers>
                                    <DataTrigger Binding="{Binding HasContent, ElementName=CheckDlc_PluginListDlcOwned}" Value="False"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                                    <DataTrigger Binding="{Binding Visibility, ElementName=CheckDlc_PluginListDlcOwned}" Value="Collapsed"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                                    <DataTrigger Binding="{Binding Content.Visibility, ElementName=CheckDlc_PluginListDlcOwned}" Value="Collapsed"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                                </Style.Triggers>
                            </Style>
                        </StackPanel.Style>
                        <TextBlock Text="Owned DLC" FontSize="12" FontWeight="SemiBold" Foreground="{DynamicResource PositiveRatingBrush}" Margin="0,0,0,6" />
                        <ContentControl x:Name="CheckDlc_PluginListDlcOwned" MaxHeight="260" />
                    </StackPanel>
                    <StackPanel>
                        <StackPanel.Style>
                            <Style TargetType="StackPanel">
                                <Style.Triggers>
                                    <DataTrigger Binding="{Binding HasContent, ElementName=CheckDlc_PluginListDlcNotOwned}" Value="False"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                                    <DataTrigger Binding="{Binding Visibility, ElementName=CheckDlc_PluginListDlcNotOwned}" Value="Collapsed"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                                    <DataTrigger Binding="{Binding Content.Visibility, ElementName=CheckDlc_PluginListDlcNotOwned}" Value="Collapsed"><Setter Property="Visibility" Value="Collapsed" /></DataTrigger>
                                </Style.Triggers>
                            </Style>
                        </StackPanel.Style>
                        <TextBlock Text="Not Owned DLC" FontSize="12" FontWeight="SemiBold" Foreground="{DynamicResource MixedRatingBrush}" Margin="0,0,0,6" />
                        <ContentControl x:Name="CheckDlc_PluginListDlcNotOwned" MaxHeight="280" />
                    </StackPanel>
                </StackPanel>
            </Border>
        </Grid>
        <Grid>
            <Grid.Style><Style TargetType="Grid"><Setter Property="Visibility" Value="Collapsed" /><Style.Triggers><DataTrigger Binding="{PluginSettings Plugin=SystemChecker, Path=HasData, FallbackValue=False}" Value="True"><Setter Property="Visibility" Value="Visible" /></DataTrigger></Style.Triggers></Style></Grid.Style>
            <Border Style="{DynamicResource LocalPluginSectionCardStyle}">
                <StackPanel>
                    <DockPanel Margin="0,0,0,10">
                        <Button x:Name="PART_CustomSysCheckerButton" DockPanel.Dock="Right" Content="Full Comparison" Height="28" Padding="12,0" FontSize="12" />
                        <TextBlock Text="System Requirements &amp; Hardware" Style="{DynamicResource LocalPluginSectionHeaderStyle}" Margin="0" VerticalAlignment="Center" />
                    </DockPanel>
                    <Grid>
                        <Grid.ColumnDefinitions><ColumnDefinition Width="120" /><ColumnDefinition Width="*" /></Grid.ColumnDefinitions>
                        <Grid.RowDefinitions><RowDefinition Height="Auto" /><RowDefinition Height="Auto" /><RowDefinition Height="Auto" /><RowDefinition Height="Auto" /><RowDefinition Height="Auto" /></Grid.RowDefinitions>
                        <TextBlock Grid.Row="0" Grid.Column="0" Text="OS" FontSize="13" Foreground="{DynamicResource TextBrushDarker}" Margin="0,0,10,6" />
                        <TextBlock Grid.Row="0" Grid.Column="1" FontSize="13" Foreground="{DynamicResource TextBrush}" TextWrapping="Wrap" Margin="0,0,0,6" Text="{PluginSettings Plugin=SystemChecker, Path=DetectedOs, FallbackValue=''}" />
                        <TextBlock Grid.Row="1" Grid.Column="0" Text="CPU" FontSize="13" Foreground="{DynamicResource TextBrushDarker}" Margin="0,0,10,6" />
                        <TextBlock Grid.Row="1" Grid.Column="1" FontSize="13" Foreground="{DynamicResource TextBrush}" TextWrapping="Wrap" Margin="0,0,0,6" Text="{PluginSettings Plugin=SystemChecker, Path=DetectedCpu, FallbackValue=''}" />
                        <TextBlock Grid.Row="2" Grid.Column="0" Text="GPU" FontSize="13" Foreground="{DynamicResource TextBrushDarker}" Margin="0,0,10,6" />
                        <TextBlock Grid.Row="2" Grid.Column="1" FontSize="13" Foreground="{DynamicResource TextBrush}" TextWrapping="Wrap" Margin="0,0,0,6" Text="{PluginSettings Plugin=SystemChecker, Path=DetectedGpu, FallbackValue=''}" />
                        <TextBlock Grid.Row="3" Grid.Column="0" Text="Memory" FontSize="13" Foreground="{DynamicResource TextBrushDarker}" Margin="0,0,10,6" />
                        <TextBlock Grid.Row="3" Grid.Column="1" FontSize="13" Foreground="{DynamicResource TextBrush}" TextWrapping="Wrap" Margin="0,0,0,6" Text="{PluginSettings Plugin=SystemChecker, Path=DetectedRam, FallbackValue=''}" />
                        <TextBlock Grid.Row="4" Grid.Column="0" Text="Storage Req." FontSize="13" Foreground="{DynamicResource TextBrushDarker}" Margin="0,0,10,0" />
                        <TextBlock Grid.Row="4" Grid.Column="1" FontSize="13" Foreground="{DynamicResource TextBrush}" TextWrapping="Wrap" Text="{PluginSettings Plugin=SystemChecker, Path=RecommendedStorage, FallbackValue=''}" />
                    </Grid>
                </StackPanel>
            </Border>
        </Grid>
    </StackPanel>

    <StackPanel x:Name="${prefix}PanelNotes">
        <StackPanel.Style>
            <Style TargetType="StackPanel">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding IsSelected, ElementName=${prefix}TabNotes}" Value="True" />
                            <Condition Binding="{Binding Visibility, ElementName=${prefix}TabNotesHost}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </StackPanel.Style>
        <Border Style="{DynamicResource LocalPluginSectionCardStyle}" Padding="18,16">
            <StackPanel>
                <ContentControl x:Name="PlayNotes_NotesViewerControl">
                    <ContentControl.Resources>
                        <Style TargetType="Separator"><Setter Property="Visibility" Value="Collapsed" /></Style>
                        <Style TargetType="TabControl" BasedOn="{StaticResource {x:Type TabControl}}">
                            <Style.Triggers>
                                <Trigger Property="Name" Value="">
                                    <Setter Property="Template">
                                        <Setter.Value>
                                            <ControlTemplate TargetType="TabControl">
                                                <Border Background="{DynamicResource ${p.pillBg}}" BorderBrush="{DynamicResource ${p.pillBorder}}"
                                                        BorderThickness="1" CornerRadius="{DynamicResource ControlCornerRadius}" Padding="12,10" SnapsToDevicePixels="True">
                                                    <ContentPresenter ContentSource="SelectedContent" />
                                                </Border>
                                            </ControlTemplate>
                                        </Setter.Value>
                                    </Setter>
                                </Trigger>
                            </Style.Triggers>
                        </Style>
                        <Style TargetType="CheckBox" BasedOn="{StaticResource {x:Type CheckBox}}">
                            <Setter Property="FontSize" Value="12" />
                            <Setter Property="Foreground" Value="{DynamicResource TextBrushDarker}" />
                        </Style>
                        <Style TargetType="Button" BasedOn="{StaticResource {x:Type Button}}">
                            <Setter Property="Height" Value="32" />
                            <Setter Property="MinHeight" Value="32" />
                            <Setter Property="MinWidth" Value="32" />
                            <Setter Property="Margin" Value="0,0,0,2" />
                            <Setter Property="Padding" Value="14,0" />
                            <Setter Property="FontSize" Value="13" />
                            <Style.Triggers>
                                <Trigger Property="Content" Value="&#xE00E;"><Setter Property="Visibility" Value="Collapsed" /></Trigger>
                                <Trigger Property="Content" Value="&#xE00F;"><Setter Property="Visibility" Value="Collapsed" /></Trigger>
                                <Trigger Property="Content" Value="&#xEC7A;">
                                    <Setter Property="ToolTip" Value="Import Steam Guide" />
                                    <Setter Property="FontFamily" Value="{DynamicResource FontFamily}" />
                                    <Setter Property="Padding" Value="10,0" />
                                    <Setter Property="ContentTemplate"><Setter.Value><DataTemplate><TextBlock Text="Import" FontFamily="{DynamicResource FontFamily}" FontSize="13" VerticalAlignment="Center" /></DataTemplate></Setter.Value></Setter>
                                </Trigger>
                                <Trigger Property="Content" Value="&#xE109;">
                                    <Setter Property="Width" Value="32" /><Setter Property="Padding" Value="0" /><Setter Property="ToolTip" Value="Add Note" />
                                    <Setter Property="ContentTemplate"><Setter.Value><DataTemplate>${p.hasIconAdd
                                      ? '<ContentControl Width="15" Height="15" Focusable="False" IsHitTestVisible="False" Content="{DynamicResource IconAdd}" ContentTemplate="{DynamicResource IconTemplate}" Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />'
                                      : '<TextBlock Text="&#xE710;" FontFamily="Segoe MDL2 Assets" FontSize="14" HorizontalAlignment="Center" VerticalAlignment="Center" Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />'}</DataTemplate></Setter.Value></Setter>
                                </Trigger>
                                <Trigger Property="Content" Value="&#xE107;">
                                    <Setter Property="Width" Value="32" /><Setter Property="Padding" Value="0" /><Setter Property="ToolTip" Value="Remove Note" />
                                    <Setter Property="ContentTemplate"><Setter.Value><DataTemplate>${p.hasIconRemove
                                      ? '<ContentControl Width="15" Height="15" Focusable="False" IsHitTestVisible="False" Content="{DynamicResource IconRemove}" ContentTemplate="{DynamicResource IconTemplate}" Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />'
                                      : '<TextBlock Text="&#xE74D;" FontFamily="Segoe MDL2 Assets" FontSize="14" HorizontalAlignment="Center" VerticalAlignment="Center" Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />'}</DataTemplate></Setter.Value></Setter>
                                </Trigger>
                                <Trigger Property="Content" Value="&#xE105;"><Setter Property="Width" Value="32" /><Setter Property="Padding" Value="0" /><Setter Property="FontSize" Value="15" /><Setter Property="ToolTip" Value="Save Notes" /></Trigger>
                                <Trigger Property="Content" Value="&#xE104;">
                                    <Setter Property="Width" Value="32" /><Setter Property="Padding" Value="0" /><Setter Property="ToolTip" Value="Edit Note" />
                                    <Setter Property="ContentTemplate"><Setter.Value><DataTemplate>${p.hasIconEdit
                                      ? '<ContentControl Width="15" Height="15" Focusable="False" IsHitTestVisible="False" Content="{DynamicResource IconEdit}" ContentTemplate="{DynamicResource IconTemplate}" Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />'
                                      : '<TextBlock Text="&#xE70F;" FontFamily="Segoe MDL2 Assets" FontSize="14" HorizontalAlignment="Center" VerticalAlignment="Center" Foreground="{Binding Foreground, RelativeSource={RelativeSource AncestorType=Button}}" />'}</DataTemplate></Setter.Value></Setter>
                                </Trigger>
                                <Trigger Property="Content" Value="&#xE011;"><Setter Property="Height" Value="28" /><Setter Property="MinHeight" Value="28" /><Setter Property="MinWidth" Value="72" /><Setter Property="MaxWidth" Value="120" /><Setter Property="HorizontalAlignment" Value="Center" /><Setter Property="FontSize" Value="11" /><Setter Property="ToolTip" Value="Expand Note" /></Trigger>
                                <Trigger Property="Content" Value="&#xE010;"><Setter Property="Height" Value="28" /><Setter Property="MinHeight" Value="28" /><Setter Property="MinWidth" Value="72" /><Setter Property="MaxWidth" Value="120" /><Setter Property="HorizontalAlignment" Value="Center" /><Setter Property="FontSize" Value="11" /><Setter Property="ToolTip" Value="Collapse Note" /></Trigger>
                            </Style.Triggers>
                        </Style>
                        <Style TargetType="TextBox" BasedOn="{StaticResource {x:Type TextBox}}">
                            <Setter Property="FontSize" Value="13.5" />
                            <Style.Triggers>
                                <Trigger Property="AcceptsReturn" Value="True">
                                    <Setter Property="MinHeight" Value="180" />
                                    <Setter Property="Padding" Value="12,10" />
                                    <Setter Property="VerticalContentAlignment" Value="Top" />
                                    <Setter Property="TextWrapping" Value="Wrap" />
                                </Trigger>
                            </Style.Triggers>
                        </Style>
                    </ContentControl.Resources>
                </ContentControl>
                <TextBlock Text="No notes yet — click + to add a note or Import for a Steam guide." FontSize="12"
                           Foreground="{DynamicResource TextBrushDarker}" Margin="0,12,0,2">
                    <TextBlock.Style>
                        <Style TargetType="TextBlock" BasedOn="{StaticResource BaseTextBlockStyle}">
                            <Setter Property="Visibility" Value="Visible" />
                            <Style.Triggers>
                                <DataTrigger Binding="{PluginSettings Plugin=PlayNotes, Path=IsControlVisible, FallbackValue=False}" Value="True">
                                    <Setter Property="Visibility" Value="Collapsed" />
                                </DataTrigger>
                            </Style.Triggers>
                        </Style>
                    </TextBlock.Style>
                </TextBlock>
            </StackPanel>
        </Border>
    </StackPanel>
</StackPanel>`;
}

function extractLayoutAttrs(attrs) {
  const keys = ['DockPanel.Dock', 'Grid.Column', 'Grid.Row', 'Grid.ColumnSpan', 'Grid.RowSpan', 'Margin', 'HorizontalAlignment', 'VerticalAlignment', 'Panel.ZIndex'];
  const picked = [];
  for (const k of keys) {
    if (attrs[k] !== undefined) picked.push(`${k}="${attrs[k]}"`);
  }
  return picked.length ? ' ' + picked.join(' ') : '';
}

function stripAttrs(openTag, keys) {
  let t = openTag;
  for (const k of keys) {
    const esc = k.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    t = t.replace(new RegExp(`\\s+${esc}\\s*=\\s*(?:"[^"]*"|'[^']*')`, 'g'), '');
  }
  return t;
}

/** Keep hero PART_ImageBackground / BackgroundChanger visible when playing the inline Media trailer (Finding F19). */
function fixHeroBackgroundVideoTriggers(source) {
  let out = source;
  // 1. Never collapse PART_ImageBackground when IsVideoPlaying becomes True (inline Media trailer sets IsVideoPlaying=True).
  out = out.replace(
    /[ \t]*<DataTrigger Binding="\{PluginSettings Plugin=ExtraMetadataLoader, Path=IsVideoPlaying, FallbackValue=False\}" Value="True">\s*<Setter Property="Visibility" Value="Collapsed" \/>\s*<\/DataTrigger>\r?\n?/g,
    ''
  );
  // 2. Never suppress BackgroundChanger_PluginBackgroundImage when the inline Media trailer plays.
  out = out.replace(
    /[ \t]*<Condition Binding="\{PluginSettings Plugin=ExtraMetadataLoader, Path=IsVideoPlaying, FallbackValue=False\}" Value="False" \/>\r?\n?/g,
    ''
  );
  // 3. Only show the hero video scrim when the optional hero alternative video player itself is enabled and playing.
  out = out.replace(
    /<DataTrigger Binding="\{PluginSettings Plugin=ExtraMetadataLoader, Path=IsVideoPlaying, FallbackValue=False\}" Value="True">\s*<Setter Property="Visibility" Value="Visible" \/>\s*<\/DataTrigger>/g,
    `<MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=EnableAlternativeDetailsVideoPlayer, FallbackValue=False}" Value="True" />
                        <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=IsAnyVideoAvailable, FallbackValue=False}" Value="True" />
                        <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=IsVideoPlaying, FallbackValue=False}" Value="True" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>`
  );
  return out;
}

/** Refresh MediaCarousel idempotently on already-migrated themes while preserving each theme's SteamScreenshotsGameScope. */
function upsertMediaCarousel(source, prefix, p) {
  if (source.includes('<!-- BAYLIGHT-SIDEBAR-MANAGED -->')) return source;
  const { nodes } = parseXamlTree(source);
  const carousel = findByName(nodes, `${prefix}MediaCarousel`);
  if (!carousel) return source;
  const steamScope = nodes.find(n => n.start > carousel.start && n.end < carousel.end && nodeName(n) === 'SteamScreenshotsGameScope');
  if (!steamScope) return source;
  const steamRaw = source.slice(steamScope.start, steamScope.end);
  const rebuilt = buildMediaCarousel(prefix, steamRaw, p);
  return source.slice(0, carousel.start) + rebuilt + source.slice(carousel.end);
}

/**
 * Idempotently inject the full plugin integration standard into a game overview XAML
 * (DetailsViewGameOverview.xaml or GridViewGameOverview.xaml), using each theme's own palette.
 */
export function injectPluginIntegrations(source, prefix = 'Details', themeSrcDir = '', gaOptsOverride = null) {
  const p = inferThemePluginPalette(themeSrcDir, source);
  const gaOpts = gaOptsOverride || inferGameActivityThemeOptions(source, themeSrcDir);
  let out = ensureSysNamespace(source);
  out = normalizeSteamSkeletonTemplate(out);
  out = upgradeGameActivityButton(out, p, gaOpts);

  // Already migrated (e.g. Baylight's bespoke generator or re-run): still refresh title layout, TabControl strip, SteamDB click overlay, sidebar sections, MediaCarousel & hero video guard idempotently.
  if (out.includes(`x:Name="${prefix}TabStrip"`) && out.includes(`x:Name="${prefix}MediaCarousel"`)) {
    out = fixHeroBackgroundVideoTriggers(out);
    out = fixTitleLayoutAndRelocatePlayersPill(out, prefix, p);
    out = upsertSteamDbPlayersOverlay(out, prefix, p);
    out = upgradeTabStripToThemeTabControl(out, prefix);
    out = upsertMediaCarousel(out, prefix, p);
    out = upsertSidebarPluginCards(out, prefix, p, gaOpts);
    return out;
  }

  // 1. Hero background: wrap PART_ImageBackground and add BackgroundChanger + ExtraMetadataLoader video + scrim.
  if (!out.includes('x:Name="BackgroundChanger_PluginBackgroundImage"')) {
    const { nodes } = parseXamlTree(out);
    const bgNode = findByName(nodes, 'PART_ImageBackground');
    if (bgNode) {
      const bgRaw = out.slice(bgNode.start, bgNode.end);
      const heroReplacement = `<Grid>
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Visible" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{PluginSettings Plugin=BackgroundChanger, Path=HasDataBackground, FallbackValue=False}" Value="True" />
                        <Condition Binding="{PluginSettings Plugin=BackgroundChanger, Path=EnableBackgroundImage, FallbackValue=False}" Value="True" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Collapsed" />
                </MultiDataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    ${bgRaw}
</Grid>
<Grid>
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{PluginSettings Plugin=BackgroundChanger, Path=HasDataBackground, FallbackValue=False}" Value="True" />
                        <Condition Binding="{PluginSettings Plugin=BackgroundChanger, Path=EnableBackgroundImage, FallbackValue=False}" Value="True" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <ContentControl x:Name="BackgroundChanger_PluginBackgroundImage" HorizontalAlignment="Stretch" VerticalAlignment="Stretch" />
</Grid>
<Grid>
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=EnableAlternativeDetailsVideoPlayer, FallbackValue=False}" Value="True" />
                        <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=IsAnyVideoAvailable, FallbackValue=False}" Value="True" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <ContentControl x:Name="ExtraMetadataLoader_VideoLoaderControlAlternative" HorizontalAlignment="Stretch" VerticalAlignment="Stretch" />
</Grid>
<Rectangle Fill="{DynamicResource ${p.scrimBg}}" Opacity="0.45" IsHitTestVisible="False">
    <Rectangle.Style>
        <Style TargetType="Rectangle">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=EnableAlternativeDetailsVideoPlayer, FallbackValue=False}" Value="True" />
                        <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=IsAnyVideoAvailable, FallbackValue=False}" Value="True" />
                        <Condition Binding="{PluginSettings Plugin=ExtraMetadataLoader, Path=IsVideoPlaying, FallbackValue=False}" Value="True" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
            </Style.Triggers>
        </Style>
    </Rectangle.Style>
    <Rectangle.OpacityMask>
        <LinearGradientBrush StartPoint="0,0" EndPoint="0,1">
            <GradientStop Color="#40000000" Offset="0" />
            <GradientStop Color="#B0000000" Offset="0.65" />
            <GradientStop Color="#FF000000" Offset="1" />
        </LinearGradientBrush>
    </Rectangle.OpacityMask>
</Rectangle>`;
      out = out.slice(0, bgNode.start) + heroReplacement + out.slice(bgNode.end);
    }
  }

  // 2. Title icon: overlay BackgroundChanger_PluginIconImage using PURE WPF ElementName triggers (SidePanelCloseButtonRegressionTests safe).
  if (!out.includes('x:Name="BackgroundChanger_PluginIconImage"')) {
    const { nodes } = parseXamlTree(out);
    const iconNode = findByName(nodes, 'PART_ImageIcon');
    if (iconNode) {
      const outerAttrs = extractLayoutAttrs(iconNode.attrs);
      const rawIcon = out.slice(iconNode.start, iconNode.end);
      const openEndRel = iconNode.openEnd - iconNode.start;
      const cleanedOpen = stripAttrs(rawIcon.slice(0, openEndRel), ['DockPanel.Dock', 'Grid.Column', 'Grid.Row', 'Grid.ColumnSpan', 'Grid.RowSpan', 'Margin']);
      const innerIcon = cleanedOpen + rawIcon.slice(openEndRel);
      const wAttr = iconNode.attrs.Width ? ` Width="${iconNode.attrs.Width}"` : '';
      const hAttr = iconNode.attrs.Height ? ` Height="${iconNode.attrs.Height}"` : '';
      const wrappedIcon = `<Grid${outerAttrs} Visibility="{Binding Visibility, ElementName=PART_ImageIcon}">
    ${innerIcon}
    <Grid${wAttr}${hAttr}>
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding HasContent, ElementName=BackgroundChanger_PluginIconImage}" Value="True" />
                            <Condition Binding="{Binding Visibility, ElementName=BackgroundChanger_PluginIconImage}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
        <ContentControl x:Name="BackgroundChanger_PluginIconImage"${wAttr}${hAttr} />
    </Grid>
</Grid>`;
      out = out.slice(0, iconNode.start) + wrappedIcon + out.slice(iconNode.end);
    }
  }

  // 3. Title: wrap complete titleUnit (PART_TextDisplayName + any shadow/outline/underline/highlighter/suffix siblings) in zero-overhead Logo swap Grid.
  if (!out.includes('x:Name="ExtraMetadataLoader_LogoLoaderControl"')) {
    const { nodes } = parseXamlTree(out);
    const titleNode = findByName(nodes, 'PART_TextDisplayName');
    if (titleNode) {
      const titleUnit = findTitleUnit(out, titleNode);
      out = wrapTitleUnitWithLogo(out, titleUnit, prefix);
    }
  }

  // 4. Action bar: add BackToGame + ShowDuplicateHiderIcons-gated DuplicateHider_ContentControl + compact HLTB bar.
  if (!out.includes('x:Name="DuplicateHider_ContentControl"')) {
    const { nodes } = parseXamlTree(out);
    const playBtn = findByName(nodes, 'PART_ButtonPlayAction');
    if (playBtn) {
      const isPageContainer = (node) => !node || hasDescendant(node, n => {
        const nm = nodeName(n);
        return nm === 'PART_TextDisplayName' || nm === 'InlineSidePanelCloseButton' || nm === `${prefix}MainColumn`;
      });
      // Identify the Play button cell (Grid holding Play + ContextAction + RunningActionIndicator).
      let playCell = playBtn.parent;
      const candidateRow = playCell?.parent;
      const canUseRow = candidateRow &&
        (candidateRow.tag === 'StackPanel' || candidateRow.tag === 'WrapPanel') &&
        !isPageContainer(candidateRow);

      const inlineControls = `
<Button Margin="8,0,0,0" Height="36" Style="{DynamicResource LocalBackToGameButtonStyle}"
        Content="{DynamicResource LOCBackToGame}"
        Command="{PluginSettings Plugin=BackToGame, Path=ActivateGame}"
        Visibility="{PluginSettings Plugin=BackToGame, Path=IsRunning, FallbackValue=Collapsed, Converter={StaticResource BooleanToVisibilityConverter}}" />
<Grid VerticalAlignment="Center" Tag="{DynamicResource ShowDuplicateHiderIcons}">
    <Grid.Style>
        <Style TargetType="Grid">
            <Setter Property="Visibility" Value="Visible" />
            <Style.Triggers>
                <DataTrigger Binding="{Binding Tag, RelativeSource={RelativeSource Self}}">
                    <DataTrigger.Value><sys:Boolean>False</sys:Boolean></DataTrigger.Value>
                    <Setter Property="Visibility" Value="Collapsed" />
                </DataTrigger>
            </Style.Triggers>
        </Style>
    </Grid.Style>
    <ContentControl x:Name="DuplicateHider_ContentControl" Margin="8,0,0,0" VerticalAlignment="Center"
                    Tag="{DynamicResource LocalDuplicateHiderSwitcherStyle}" />
</Grid>`;
      const hltbBar = `<Border Margin="0,6,0,0" Padding="8,4" CornerRadius="{DynamicResource ControlCornerRadius}" Background="{DynamicResource ${p.pillBg}}"
        BorderBrush="{DynamicResource ${p.pillBorder}}" BorderThickness="1">
    <Border.Style>
        <Style TargetType="Border">
            <Setter Property="Visibility" Value="Collapsed" />
            <Style.Triggers>
                <MultiDataTrigger>
                    <MultiDataTrigger.Conditions>
                        <Condition Binding="{PluginSettings Plugin=HowLongToBeat, Path=HasData, FallbackValue=False}" Value="True" />
                        <Condition Binding="{PluginSettings Plugin=HowLongToBeat, Path=EnableIntegrationProgressBar, FallbackValue=False}" Value="True" />
                        <Condition Binding="{Binding HasContent, ElementName=HowLongToBeat_PluginProgressBar}" Value="True" />
                    </MultiDataTrigger.Conditions>
                    <Setter Property="Visibility" Value="Visible" />
                </MultiDataTrigger>
            </Style.Triggers>
        </Style>
    </Border.Style>
    <ContentControl x:Name="HowLongToBeat_PluginProgressBar" MinHeight="18" MaxHeight="26" />
</Border>`;

      if (canUseRow) {
        const rowOuterAttrs = extractLayoutAttrs(candidateRow.attrs);
        const rawRow = out.slice(candidateRow.start, candidateRow.end);
        const openEndRel = candidateRow.openEnd - candidateRow.start;
        const cleanedOpen = stripAttrs(rawRow.slice(0, openEndRel), ['DockPanel.Dock', 'Grid.Column', 'Grid.Row', 'Grid.ColumnSpan', 'Grid.RowSpan', 'Margin']);
        const insertRel = playCell.end - candidateRow.start;
        const modifiedRow = cleanedOpen + rawRow.slice(openEndRel, insertRel) + inlineControls + rawRow.slice(insertRel);
        const wrappedAction = `<StackPanel${rowOuterAttrs}>\n${modifiedRow}\n${hltbBar}\n</StackPanel>`;
        out = out.slice(0, candidateRow.start) + wrappedAction + out.slice(candidateRow.end);
      } else if (playCell) {
        // Fallback for Grid/DockPanel action bars (e.g. ColdSeat): wrap only playCell in place without touching outer page layout.
        const cellOuterAttrs = extractLayoutAttrs(playCell.attrs);
        const rawCell = out.slice(playCell.start, playCell.end);
        const openEndRel = playCell.openEnd - playCell.start;
        const cleanedOpen = stripAttrs(rawCell.slice(0, openEndRel), ['DockPanel.Dock', 'Grid.Column', 'Grid.Row', 'Grid.ColumnSpan', 'Grid.RowSpan', 'Margin']);
        const innerCell = cleanedOpen + rawCell.slice(openEndRel);
        const wrappedCell = `<StackPanel${cellOuterAttrs}>\n<WrapPanel Orientation="Horizontal" VerticalAlignment="Center">\n${innerCell}${inlineControls}\n</WrapPanel>\n${hltbBar}\n</StackPanel>`;
        out = out.slice(0, playCell.start) + wrappedCell + out.slice(playCell.end);
      }
    }
  }

  // 5. Main column: wrap existing main column content (replacing SteamScreenshotsGameScope with unified MediaCarousel) into TabStrip + 6 tabs + Related host.
  if (!out.includes(`x:Name="${prefix}TabStrip"`)) {
    const { nodes } = parseXamlTree(out);
    const mainCol = findByName(nodes, `${prefix}MainColumn`);
    if (mainCol) {
      // Separate property-element children (<StackPanel.Style>, etc.) from visual children.
      const propChildren = mainCol.children.filter(c => c.tag.includes('.'));
      const visChildren = mainCol.children.filter(c => !c.tag.includes('.'));
      const steamScope = nodes.find(n => n.start > mainCol.start && n.end < mainCol.end && nodeName(n) === 'SteamScreenshotsGameScope');

      let overviewInner;
      if (visChildren.length > 0) {
        const innerStart = visChildren[0].start;
        const innerEnd = visChildren.at(-1).end;
        let slice = out.slice(innerStart, innerEnd);
        if (steamScope && steamScope.start >= innerStart && steamScope.end <= innerEnd) {
          const steamRaw = out.slice(steamScope.start, steamScope.end);
          const carousel = buildMediaCarousel(prefix, steamRaw, p);
          slice = slice.slice(0, steamScope.start - innerStart) + carousel + slice.slice(steamScope.end - innerStart);
        }
        overviewInner = slice;
      } else {
        overviewInner = '';
      }

      const tabbed = buildTabStripAndSecondaryPanels(prefix, overviewInner, p);
      const pillHost = buildPlayersInGamePill(prefix, p);
      const propsXml = propChildren.map(c => out.slice(c.start, c.end)).join('\n');
      const mainOpen = out.slice(mainCol.start, mainCol.openEnd);
      const mainClose = `</${mainCol.tag}>`;
      const rebuiltMain = `${mainOpen}\n${propsXml}\n${pillHost}\n${tabbed}\n${mainClose}`;
      out = out.slice(0, mainCol.start) + rebuiltMain + out.slice(mainCol.end);
    }
  }

  // 6. Metadata sidebar: insert/refresh Achievements, HLTB, DLC/Specs, and CheckLocalizations inheriting GameActivity styling.
  out = upsertSidebarPluginCards(out, prefix, p, gaOpts);

  // 7. LibraryManagement feature icon swap inside PART_ElemFeatures (pure WPF ElementName triggers so Ace's DetailsViewLayoutRegressionTests parses cleanly!).
  if (!out.includes('x:Name="LibraryManagement_PluginFeaturesIconList"')) {
    const { nodes } = parseXamlTree(out);
    const featItems = findByName(nodes, 'PART_ItemsFeatures');
    if (featItems) {
      const outerAttrs = extractLayoutAttrs(featItems.attrs);
      const rawFeat = out.slice(featItems.start, featItems.end);
      const openEndRel = featItems.openEnd - featItems.start;
      const cleanedOpen = stripAttrs(rawFeat.slice(0, openEndRel), ['Grid.Column', 'Grid.Row', 'DockPanel.Dock']);
      const innerFeat = cleanedOpen + rawFeat.slice(openEndRel);
      const swapXml = `<Grid${outerAttrs}>
    <Grid>
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Visibility" Value="Visible" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding HasContent, ElementName=LibraryManagement_PluginFeaturesIconList}" Value="True" />
                            <Condition Binding="{Binding Visibility, ElementName=LibraryManagement_PluginFeaturesIconList}" Value="Visible" />
                            <Condition Binding="{Binding Content.Visibility, ElementName=LibraryManagement_PluginFeaturesIconList}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Collapsed" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
        ${innerFeat}
    </Grid>
    <Grid>
        <Grid.Style>
            <Style TargetType="Grid">
                <Setter Property="Visibility" Value="Collapsed" />
                <Style.Triggers>
                    <MultiDataTrigger>
                        <MultiDataTrigger.Conditions>
                            <Condition Binding="{Binding HasContent, ElementName=LibraryManagement_PluginFeaturesIconList}" Value="True" />
                            <Condition Binding="{Binding Visibility, ElementName=LibraryManagement_PluginFeaturesIconList}" Value="Visible" />
                            <Condition Binding="{Binding Content.Visibility, ElementName=LibraryManagement_PluginFeaturesIconList}" Value="Visible" />
                        </MultiDataTrigger.Conditions>
                        <Setter Property="Visibility" Value="Visible" />
                    </MultiDataTrigger>
                </Style.Triggers>
            </Style>
        </Grid.Style>
        <ContentControl x:Name="LibraryManagement_PluginFeaturesIconList" VerticalAlignment="Center" />
    </Grid>
</Grid>`;
      out = out.slice(0, featItems.start) + swapXml + out.slice(featItems.end);
    }
  }

  return out;
}
