// Text-level XAML element lookup for patch scripts: keeps the source byte-for-byte outside the edited element.

// The start tag at the beginning of `xml` (quoted attribute values may contain '>').
export function startTag(xml, index = 0) {
  const tag = /<[A-Za-z][\w.:]*(?:"[^"]*"|'[^']*'|[^"'<>])*>/y;
  tag.lastIndex = index;
  const match = tag.exec(xml);
  if (!match) throw new Error(`no start tag at ${index}`);
  return match[0];
}

// Index just past the element that starts at `index`.
export function elementEnd(xml, index) {
  const open = startTag(xml, index);
  if (open.endsWith('/>')) return index + open.length;
  const type = /^<([\w.:]+)/.exec(open)[1].replace(/\./g, '\\.');
  const re = new RegExp(`<!--[\\s\\S]*?-->|<${type}(?=[\\s/>])(?:"[^"]*"|'[^']*'|[^"'<>])*>|</${type}\\s*>`, 'g');
  re.lastIndex = index;
  let depth = 0;
  for (let match; (match = re.exec(xml));) {
    if (match[0].startsWith('<!--')) continue;
    if (match[0].startsWith('</')) depth--;
    else if (!match[0].endsWith('/>')) depth++;
    if (depth === 0) return re.lastIndex;
  }
  throw new Error(`unclosed <${type}> at ${index}`);
}

// The element carrying Name="name" or x:Name="name": { start, end, text }, or null.
export function findNamed(xml, name) {
  const re = new RegExp(`<[A-Za-z][\\w.:]*(?=\\s)(?:"[^"]*"|'[^']*'|[^"'<>])*?\\s(?:x:)?Name="${name}"`, 'g');
  const match = re.exec(xml);
  if (!match) return null;
  const end = elementEnd(xml, match.index);
  return { start: match.index, end, text: xml.slice(match.index, end) };
}
