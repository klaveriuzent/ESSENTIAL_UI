/*
 * CHANGELOG.md (Keep a Changelog format) as data, for the docs Changelog page and the MCP server.
 * Plain module, no JSX: node tests import it too.
 *
 *   parseChangelog(text) -> [{ version: '0.3.0', date: '2026-12-07', sections: [{ type: 'Added', items: ['...'], note: '' }] }]
 *
 * "Unreleased" comes first when it has items. A list item may run over several indented lines; they are
 * joined with spaces. Text between a section's heading and its first item is the section's `note`.
 * Link reference lines at the bottom ([0.3.0]: https://...) are left out.
 */

/** @typedef {{ type: string, items: string[], note: string }} ChangelogSection */
/** @typedef {{ version: string, date: string | null, sections: ChangelogSection[] }} ChangelogRelease */

/**
 * @param {string} text
 * @returns {ChangelogRelease[]}
 */
export function parseChangelog(text) {
  /** @type {ChangelogRelease[]} */
  const releases = [];
  /** @type {ChangelogRelease | null} */
  let release = null;
  /** @type {ChangelogSection | null} */
  let section = null;
  /** index of the item that indented lines continue, or -1 */
  let open = -1;
  for (const raw of String(text).replace(/\r\n/g, '\n').split('\n')) {
    const line = raw.trimEnd();
    const head = /^## \[([^\]]+)\](?:\s*-\s*(\d{4}-\d{2}-\d{2}))?/.exec(line);
    if (head) {
      release = { version: head[1], date: head[2] ?? null, sections: [] };
      releases.push(release);
      section = null;
      open = -1;
      continue;
    }
    if (!release) continue;
    const sub = /^### (.+)$/.exec(line);
    if (sub) {
      section = { type: sub[1].trim(), items: [], note: '' };
      release.sections.push(section);
      open = -1;
      continue;
    }
    if (/^\[[^\]]+\]:\s/.test(line)) continue;
    const item = /^- (.*)$/.exec(line);
    if (item && section) {
      section.items.push(item[1].trim());
      open = section.items.length - 1;
      continue;
    }
    if (/^\s+\S/.test(line) && section && open >= 0) {
      section.items[open] += ` ${line.trim()}`;
      continue;
    }
    if (!line.trim()) open = -1;
    else if (section && section.items.length === 0) section.note = `${section.note} ${line.trim()}`.trim();
  }
  return releases.filter((r) => r.sections.some((s) => s.items.length > 0));
}

/**
 * Inline markdown of one item as tokens: text, `code`, **bold** and [label](url).
 * @param {string} text
 * @returns {({ kind: 'text' | 'code' | 'bold', text: string } | { kind: 'link', text: string, href: string })[]}
 */
export function inlineTokens(text) {
  const out = [];
  const re = /`([^`]+)`|\*\*([^*]+)\*\*|\[([^\]]+)\]\(([^)\s]+)\)/g;
  let last = 0;
  for (const m of String(text).matchAll(re)) {
    if (m.index > last) out.push({ kind: 'text', text: text.slice(last, m.index) });
    if (m[1] !== undefined) out.push({ kind: 'code', text: m[1] });
    else if (m[2] !== undefined) out.push({ kind: 'bold', text: m[2] });
    else out.push({ kind: 'link', text: m[3], href: m[4] });
    last = m.index + m[0].length;
  }
  if (last < text.length) out.push({ kind: 'text', text: text.slice(last) });
  return out;
}
