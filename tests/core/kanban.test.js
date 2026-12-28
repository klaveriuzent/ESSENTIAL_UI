import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { cardKeyAction, coverBackground, cssUrl, itemsOf, moveItem, moveVerdict, nextColumnIndex, positionOf, wipLevel } from '@klaveriuzent/essential-ui-core/KanbanBoard/kanban.js';

const items = [
  { key: 'a', column: 'todo' },
  { key: 'b', column: 'todo' },
  { key: 'c', column: 'done' },
  { key: 'd', column: 'todo' },
];
const keys = (list, col) => itemsOf(list, col).map((it) => it.key);

describe('moveItem', () => {
  it('moves to another column at an index', () => {
    const next = moveItem(items, 'b', 'done', 0);
    assert.deepEqual(keys(next, 'done'), ['b', 'c']);
    assert.deepEqual(keys(next, 'todo'), ['a', 'd']);
  });
  it('appends when the index is past the end', () => {
    assert.deepEqual(keys(moveItem(items, 'a', 'done', 9), 'done'), ['c', 'a']);
  });
  it('reorders inside a column', () => {
    assert.deepEqual(keys(moveItem(items, 'd', 'todo', 0), 'todo'), ['d', 'a', 'b']);
    assert.deepEqual(keys(moveItem(items, 'a', 'todo', 2), 'todo'), ['b', 'd', 'a']);
  });
  it('moves into an empty column', () => {
    assert.deepEqual(keys(moveItem(items, 'a', 'review', 0), 'review'), ['a']);
  });
  it('does not change the input and ignores unknown keys', () => {
    moveItem(items, 'a', 'done', 0);
    assert.equal(items[0].column, 'todo');
    assert.equal(moveItem(items, 'zz', 'done', 0), items);
  });
  it('honors rowKey and field', () => {
    const list = [{ id: 1, status: 'x' }, { id: 2, status: 'y' }];
    const next = moveItem(list, 1, 'y', 1, { rowKey: 'id', field: 'status' });
    assert.deepEqual(next.map((it) => [it.id, it.status]), [[2, 'y'], [1, 'y']]);
  });
});

describe('positionOf', () => {
  it('gives the column and the index inside it', () => {
    assert.deepEqual(positionOf(items, 'd'), { column: 'todo', index: 2 });
    assert.equal(positionOf(items, 'zz'), null);
  });
});


describe('swimlanes', () => {
  const laned = [
    { key: 'a', column: 'todo', lane: 'high' },
    { key: 'b', column: 'todo', lane: 'low' },
    { key: 'c', column: 'done', lane: 'high' },
  ];
  const lk = (list, col, lane) => itemsOf(list, col, 'column', { laneField: 'lane', lane }).map((it) => it.key);
  it('reads one cell', () => {
    assert.deepEqual(lk(laned, 'todo', 'high'), ['a']);
    assert.deepEqual(lk(laned, 'todo', 'low'), ['b']);
  });
  it('moves to another column and lane', () => {
    const next = moveItem(laned, 'b', 'done', 0, { laneField: 'lane', toLane: 'high' });
    assert.deepEqual(lk(next, 'done', 'high'), ['b', 'c']);
    assert.deepEqual(lk(next, 'todo', 'low'), []);
  });
  it('keeps the lane when none is given', () => {
    const next = moveItem(laned, 'a', 'done', 9, { laneField: 'lane' });
    assert.deepEqual(lk(next, 'done', 'high'), ['c', 'a']);
  });
  it('gives the position inside the cell', () => {
    assert.deepEqual(positionOf(laned, 'c', { laneField: 'lane' }), { column: 'done', lane: 'high', index: 0 });
  });
});

describe('wipLevel', () => {
  it('rates the use of a limit', () => {
    assert.equal(wipLevel(3, 0), null);
    assert.equal(wipLevel(2, 5).tone, 'ok');
    assert.equal(wipLevel(4, 5).tone, 'near');
    assert.equal(wipLevel(6, 5).tone, 'over');
  });
});

describe('cardKeyAction', () => {
  it('opens on Enter when the board has onItemClick, picks up on Space', () => {
    assert.equal(cardKeyAction('Enter', { clickable: true }), 'open');
    assert.equal(cardKeyAction(' ', { clickable: true }), 'pick');
  });
  it('picks up on Enter too without onItemClick', () => {
    assert.equal(cardKeyAction('Enter'), 'pick');
    assert.equal(cardKeyAction(' '), 'pick');
  });
  it('drops on Space / Enter and cancels on Escape while held', () => {
    assert.equal(cardKeyAction(' ', { held: true, clickable: true }), 'drop');
    assert.equal(cardKeyAction('Enter', { held: true, clickable: true }), 'drop');
    assert.equal(cardKeyAction('Escape', { held: true }), 'cancel');
  });
  it('ignores other keys', () => {
    assert.equal(cardKeyAction('Escape'), null);
    assert.equal(cardKeyAction('a', { held: true }), null);
  });
});

describe('card cover', () => {
  it('cssUrl percent-encodes what could end the url()', () => {
    assert.equal(cssUrl('https://cdn.example/a.png'), 'url("https://cdn.example/a.png")');
    assert.equal(cssUrl('/a") , url("https://evil.example/x'), 'url("/a%22%29%20,%20url%28%22https://evil.example/x")');
    assert.equal(cssUrl('/a\\b\nc\'d'), 'url("/a%5Cb%0Ac%27d")');
  });

  it('coverBackground keeps image URLs inside one url() and maps colors', () => {
    const map = (c) => (c === 'primary' ? 'var(--color-primary)' : c);
    assert.equal(coverBackground('/img/cover.jpg'), 'center / cover url("/img/cover.jpg")');
    const evil = coverBackground('https://x.example/a.png"), url("https://tracker.example/p');
    assert.equal((evil.match(/url\(/g) ?? []).length, 1);
    assert.ok(!evil.includes('")'.repeat(2)));
    assert.equal(coverBackground('primary', map), 'var(--color-primary)');
    assert.equal(coverBackground('#ffcc00'), '#ffcc00');
    assert.equal(coverBackground('linear-gradient(90deg, red, blue)'), 'linear-gradient(90deg, red, blue)');
  });

  it('coverBackground refuses colors that could load an image or add properties', () => {
    assert.equal(coverBackground('red url(https://tracker.example/p)'), undefined);
    assert.equal(coverBackground('image-set("x.png" 1x)'), undefined);
    assert.equal(coverBackground('red; position: fixed'), undefined);
    assert.equal(coverBackground('\\75rl(x)'), undefined);
    assert.equal(coverBackground(''), undefined);
    assert.equal(coverBackground(null), undefined);
  });
});

describe('moveVerdict', () => {
  it('refuses on false or a reason text, allows anything else', () => {
    assert.deepEqual(moveVerdict(false), { ok: false });
    assert.deepEqual(moveVerdict('Needs approval first'), { ok: false, reason: 'Needs approval first' });
    assert.deepEqual(moveVerdict(true), { ok: true });
    assert.deepEqual(moveVerdict(undefined), { ok: true });
    assert.deepEqual(moveVerdict('  '), { ok: true });
  });
});

describe('nextColumnIndex', () => {
  it('steps to the next column', () => {
    assert.deepEqual(nextColumnIndex(4, 1, 1), { index: 2, refused: -1 });
    assert.deepEqual(nextColumnIndex(4, 1, -1), { index: 0, refused: -1 });
  });
  it('passes over refused and skipped columns', () => {
    assert.deepEqual(nextColumnIndex(4, 0, 1, { allowed: (i) => i !== 1 }), { index: 2, refused: 1 });
    assert.deepEqual(nextColumnIndex(4, 0, 1, { skip: (i) => i === 1 }), { index: 2, refused: -1 });
  });
  it('gives -1 at the edge or when every column refuses', () => {
    assert.deepEqual(nextColumnIndex(4, 3, 1), { index: -1, refused: -1 });
    assert.deepEqual(nextColumnIndex(4, 2, 1, { allowed: () => false }), { index: -1, refused: 3 });
  });
});
