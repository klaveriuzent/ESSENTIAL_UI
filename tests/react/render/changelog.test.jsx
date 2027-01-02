// The docs Changelog page: drawn from CHANGELOG.md with the library's components.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import Changelog from '@/docs/guides/Changelog.jsx';
import { parseChangelog } from '@/docs/guides/changelogParse.js';

const pkg = JSON.parse(readFileSync('package.json', 'utf8')); // tests run from the project folder

describe('docs Changelog page', () => {
  it('shows the latest version, one card per version and links to the GitHub release pages', () => {
    const { container } = render(<Changelog />);
    // the package version has its card; it links to a release page only once it is released (has a date)
    expect(screen.getAllByText(`v${pkg.version}`).length).toBeGreaterThan(0);
    expect(container.querySelectorAll('[data-slot="card"]').length).toBeGreaterThan(4); // 4 statistic tiles + versions
    const released = parseChangelog(readFileSync('CHANGELOG.md', 'utf8')).find((r) => r.date);
    const release = container.querySelector(`a[href$="/releases/tag/v${released.version}"]`);
    expect(release).not.toBeNull();
    expect(release.getAttribute('rel')).toContain('noopener');
    if (released.version !== pkg.version) {
      expect(container.querySelector(`a[href$="/releases/tag/v${pkg.version}"]`)).toBeNull();
      expect(screen.getAllByText('Unreleased').length).toBeGreaterThan(0);
    }
  }, 30000); // renders the whole CHANGELOG: slow when every test file runs at once

  it('a long section shows its first changes and a button for the rest, which moves the focus on', async () => {
    const user = userEvent.setup();
    const { container } = render(<Changelog />);
    const [button] = screen.getAllByRole('button', { name: /^Show \d+ more changes$/ });
    const section = button.closest('section');
    const rest = Number(button.textContent.match(/\d+/)[0]);
    const before = section.querySelectorAll('li').length;
    expect(container.querySelectorAll('li').length).toBeLessThan(500);
    await user.click(button);
    expect(section.querySelectorAll('li')).toHaveLength(before + rest);
    expect(document.activeElement).toBe(section.querySelectorAll('li')[before]);
  }, 30000);

  it('known issues: the current list comes first, an older list says which release it belongs to', async () => {
    const user = userEvent.setup();
    render(<Changelog />);
    await user.click(screen.getByRole('radio', { name: 'Known issues' }));
    const old = screen.getByText('Known issues when v0.7.0 was released');
    expect(screen.getByText(/the current list is at the top, under Unreleased/)).toBeTruthy();
    const current = screen.getByText('Unreleased');
    expect(current.compareDocumentPosition(old) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();
  }, 30000);

  it('filters by kind of change and searches; nothing found shows the empty state', async () => {
    const user = userEvent.setup();
    const { container } = render(<Changelog />);
    const before = container.querySelectorAll('li').length;
    await user.click(screen.getByRole('radio', { name: 'Security' }));
    const security = container.querySelectorAll('li').length;
    expect(security).toBeGreaterThan(0);
    expect(security).toBeLessThan(before);
    await user.click(screen.getByRole('radio', { name: 'All' }));
    // pasted in one go: typing it key by key filters the whole changelog once per letter
    await user.click(screen.getByRole('searchbox', { name: 'Search the changelog' }));
    await user.paste('zzzz-no-such-change');
    expect(screen.getByText('No change matches.')).toBeTruthy();
  }, 60000); // renders the whole CHANGELOG several times: slow when every test file runs at once
});
