// Prints the CHANGELOG.md section of one version, for the GitHub Release page.
//   node scripts/release-notes.mjs 0.2.0 > notes.md
// The Release workflow runs it for the pushed tag; it fails when the version has no section, so a
// release never goes out without its notes.
import { readFileSync } from 'node:fs';
import process from 'node:process';
import { fileURLToPath } from 'node:url';

/** The body of `## [version]` in a Keep a Changelog text, without its heading; null when missing. */
export function sectionOf(changelog, version) {
  const lines = changelog.replace(/\r\n/g, '\n').split('\n');
  const escaped = version.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const start = lines.findIndex((l) => new RegExp(`^## \\[${escaped}\\]`).test(l));
  if (start < 0) return null;
  // the next version, or the rule before the note on older history at the end of the file
  let end = lines.findIndex((l, i) => i > start && /^(## \[|---$)/.test(l));
  if (end < 0) end = lines.length;
  // link references at the bottom ([0.2.0]: https://...) are not part of the section
  const body = lines.slice(start + 1, end).filter((l) => !/^\[[^\]]+\]:\s/.test(l));
  return body.join('\n').trim();
}

/** GitHub refuses a release text over 125,000 characters; this leaves room for the link below it. */
export const MAX_NOTES = 120_000;

/**
 * The notes as they fit on the Release page: unchanged when short enough. Too long: the "Upgrading" section (or,
 * without one, the first sections that fit) and how many items the others hold.
 */
export function fitNotes(notes, max = MAX_NOTES) {
  if (notes.length <= max) return notes;
  const sections = notes.split(/^(?=### )/m).map((s) => s.trim()).filter(Boolean);
  const upgrading = sections.filter((s) => /^### Upgrading\b/.test(s));
  const kept = [];
  let size = 1000; // for the closing sentence
  for (const s of upgrading.length ? upgrading : sections) {
    if (size + s.length + 2 > max) break;
    kept.push(s);
    size += s.length + 2;
  }
  const rest = sections
    .filter((s) => !kept.includes(s))
    .map((s) => `${/^### (.+)$/m.exec(s)?.[1] ?? 'Other'} (${s.match(/^- /gm)?.length ?? 0})`);
  return [...kept, `The full list is too long for this page. In CHANGELOG.md: ${rest.join(', ')}.`].join('\n\n');
}

if (process.argv[1] && fileURLToPath(import.meta.url) === process.argv[1]) {
  const version = (process.argv[2] ?? '').replace(/^v/, '');
  if (!version) {
    console.error('usage: node scripts/release-notes.mjs <version>');
    process.exit(2);
  }
  const text = readFileSync(new URL('../CHANGELOG.md', import.meta.url), 'utf8');
  const notes = sectionOf(text, version);
  if (!notes) {
    console.error(`CHANGELOG.md has no section for ${version}`);
    process.exit(1);
  }
  const repo = process.env.GITHUB_REPOSITORY;
  const link = repo ? `\n\n---\nFull history: [CHANGELOG.md](https://github.com/${repo}/blob/v${version}/CHANGELOG.md)` : '';
  process.stdout.write(`${fitNotes(notes)}${link}\n`);
}
