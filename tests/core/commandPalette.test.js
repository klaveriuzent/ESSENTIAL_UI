import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  ariaKeyShortcut,
  groupCommands,
  hotkeyAction,
  isTypingTarget,
  matchHotkey,
  mergeResults,
  nextEnabled,
  parseHotkey,
  pushRecent,
  rankCommands,
  readRecent,
  shortcutKeys,
  subsequence,
  writeRecent,
} from '@klaveriuzent/essential-ui-core/CommandPalette/command.js';

const items = [
  { key: 'a', label: 'Purchase Request baru', keywords: ['pr'], group: 'Buat' },
  { key: 'b', label: 'Daftar Purchase Order', keywords: ['po'], group: 'Halaman' },
  { key: 'c', label: 'Dashboard', description: 'Ringkasan pembelian', group: 'Halaman' },
  { key: 'd', label: 'Pengaturan', disabled: true },
];

describe('rankCommands', () => {
  it('empty query keeps the given order', () => {
    assert.deepEqual(
      rankCommands(items, '').map((m) => m.item.key),
      ['a', 'b', 'c', 'd']
    );
  });

  it('start of label > start of a word > keyword > description > letters in order', () => {
    assert.deepEqual(
      rankCommands(items, 'purchase').map((m) => m.item.key),
      ['a', 'b']
    );
    assert.equal(rankCommands(items, 'purchase')[1].score, 80);
    assert.deepEqual(rankCommands(items, 'po').map((m) => m.item.key), ['b']);
    assert.equal(rankCommands(items, 'pembelian')[0].item.key, 'c');
    assert.equal(rankCommands(items, 'dsbd')[0].item.key, 'c');
    assert.deepEqual(rankCommands(items, 'zzz'), []);
  });

  it('several words must all match; ranges point into the label', () => {
    assert.deepEqual(rankCommands(items, 'order daftar').map((m) => m.item.key), ['b']);
    assert.deepEqual(rankCommands(items, 'dash')[0].range, [0, 4]);
    assert.equal(rankCommands(items, '', 2).length, 2);
  });

  it('accents are ignored', () => {
    assert.equal(rankCommands([{ key: 'x', label: 'Café' }], 'cafe').length, 1);
  });
});

describe('helpers', () => {
  it('groups keep the order they first appear in', () => {
    const groups = groupCommands(rankCommands(items, ''));
    assert.deepEqual(groups.map((g) => g.group), ['Buat', 'Halaman', '']);
    assert.equal(groups[1].matches.length, 2);
  });

  it('nextEnabled skips disabled entries and wraps', () => {
    const list = [{}, { disabled: true }, {}];
    assert.equal(nextEnabled(list, 0, 1), 2);
    assert.equal(nextEnabled(list, 2, 1), 0);
    assert.equal(nextEnabled(list, 0, -1), 2);
    assert.equal(nextEnabled([{ disabled: true }], 0, 1), -1);
  });

  it('subsequence', () => {
    assert.equal(subsequence('purchase', 'pcs'), true);
    assert.equal(subsequence('purchase', 'zp'), false);
  });

  it('hotkeys: mod is Ctrl, or Cmd on a Mac', () => {
    const k = parseHotkey('Mod+K');
    const ev = (o) => ({ key: 'k', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...o });
    assert.equal(matchHotkey(ev({ ctrlKey: true }), k), true);
    assert.equal(matchHotkey(ev({ metaKey: true }), k), false);
    assert.equal(matchHotkey(ev({ metaKey: true }), k, true), true);
    assert.equal(matchHotkey(ev({ ctrlKey: true, shiftKey: true }), k), false);
    assert.equal(matchHotkey(ev({ key: '/' }), parseHotkey('/')), true);
    assert.equal(parseHotkey(''), null);
  });

  it('shortcut keys for display', () => {
    assert.deepEqual(shortcutKeys('mod+shift+n'), ['Ctrl', 'Shift', 'N']);
    assert.deepEqual(shortcutKeys('mod+k', true), ['⌘', 'K']);
  });
});

describe('hotkey guards', () => {
  const ev = (o) => ({ key: 'k', code: 'KeyK', ctrlKey: false, metaKey: false, shiftKey: false, altKey: false, ...o });
  const modK = parseHotkey('mod+k');
  const slash = parseHotkey('/');

  it('a non-Latin layout falls back to the physical key; a Latin layout keeps its own letters', () => {
    assert.equal(matchHotkey(ev({ key: 'л', ctrlKey: true }), modK), true);
    // Dvorak: the physical K key types "t", so Ctrl + that key is Ctrl+T, not Ctrl+K
    assert.equal(matchHotkey(ev({ key: 't', ctrlKey: true }), modK), false);
    assert.equal(matchHotkey(ev({ key: 'л', code: 'KeyL', ctrlKey: true }), modK), false);
  });

  it('skips handled events, IME typing and plain keys typed into text fields; a held key only blocks', () => {
    assert.equal(hotkeyAction(ev({ ctrlKey: true }), modK), 'toggle');
    assert.equal(hotkeyAction(ev({ ctrlKey: true, defaultPrevented: true }), modK), 'skip');
    assert.equal(hotkeyAction(ev({ ctrlKey: true, isComposing: true }), modK), 'skip');
    assert.equal(hotkeyAction(ev({ ctrlKey: true, repeat: true }), modK), 'block');
    assert.equal(hotkeyAction(ev({ ctrlKey: true, target: { tagName: 'INPUT', type: 'text' } }), modK), 'toggle');
    assert.equal(hotkeyAction(ev({ key: '/', code: 'Slash', target: { tagName: 'INPUT', type: 'text' } }), slash), 'skip');
    assert.equal(hotkeyAction(ev({ key: '/', code: 'Slash', target: { tagName: 'DIV', isContentEditable: true } }), slash), 'skip');
    assert.equal(hotkeyAction(ev({ key: '/', code: 'Slash', target: { tagName: 'BUTTON' } }), slash), 'toggle');
    assert.equal(hotkeyAction(ev({ key: 'x' }), slash), 'skip');
  });

  it('isTypingTarget', () => {
    assert.equal(isTypingTarget({ tagName: 'TEXTAREA' }), true);
    assert.equal(isTypingTarget({ tagName: 'INPUT', type: 'search' }), true);
    assert.equal(isTypingTarget({ tagName: 'INPUT', type: 'checkbox' }), false);
    assert.equal(isTypingTarget(null), false);
  });

  it('aria-keyshortcuts names', () => {
    assert.equal(ariaKeyShortcut('mod+k'), 'Control+K');
    assert.equal(ariaKeyShortcut('mod+shift+p', true), 'Meta+Shift+P');
  });
});

describe('recent and merging', () => {
  it('pushRecent puts the key first without repeats', () => {
    assert.deepEqual(pushRecent(['a', 'b', 'c'], 'b', 3), ['b', 'a', 'c']);
    assert.deepEqual(pushRecent(undefined, 'a'), ['a']);
    assert.deepEqual(pushRecent(['a', 'b', 'c'], 'd', 3), ['d', 'a', 'b']);
  });

  it('readRecent / writeRecent survive a missing or broken storage', () => {
    assert.deepEqual(readRecent(undefined), []);
    const had = globalThis.localStorage;
    const store = new Map();
    globalThis.localStorage = { getItem: (k) => store.get(k) ?? null, setItem: (k, v) => store.set(k, v) };
    try {
      writeRecent('r', ['a', 'b']);
      assert.deepEqual(readRecent('r'), ['a', 'b']);
      store.set('r', '{broken');
      assert.deepEqual(readRecent('r'), []);
      store.set('r', '[1,"x"]');
      assert.deepEqual(readRecent('r'), ['x']);
      globalThis.localStorage = {
        getItem: () => {
          throw new Error('blocked');
        },
        setItem: () => {
          throw new Error('full');
        },
      };
      assert.deepEqual(readRecent('r'), []);
      writeRecent('r', ['a']);
    } finally {
      globalThis.localStorage = had;
    }
  });

  it('mergeResults keeps room for server results and drops repeated keys', () => {
    const own = rankCommands(Array.from({ length: 10 }, (_, i) => ({ key: `o${i}`, label: `Own ${i}` })), '');
    const extra = rankCommands([{ key: 's1', label: 'S1' }, { key: 's1', label: 'again' }, { key: 'o0', label: 'dup' }, { key: 's2', label: 'S2' }], '');
    const merged = mergeResults(own, extra, 6);
    assert.deepEqual(merged.map((m) => m.item.key), ['o0', 'o1', 'o2', 'o3', 's1', 's2']);
    // no server results: own fills the limit
    assert.equal(mergeResults(own, [], 6).length, 6);
    // few own: server results fill the rest
    assert.deepEqual(mergeResults(own.slice(0, 1), extra, 6).map((m) => m.item.key), ['o0', 's1', 's2']);
  });
});
