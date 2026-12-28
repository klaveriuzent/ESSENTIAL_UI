import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { appHeaderActionLabel } from '@klaveriuzent/essential-ui-core/recipes/app-header.js';

describe('appHeaderActionLabel', () => {
  it('adds the shown count or the new text to the name', () => {
    assert.equal(appHeaderActionLabel('Notifikasi', { count: 3 }, 'ada yang baru'), 'Notifikasi, 3');
    assert.equal(appHeaderActionLabel('Notifikasi', { count: 120 }, 'baru'), 'Notifikasi, 99+');
    assert.equal(appHeaderActionLabel('Notifikasi', { count: 12, overflowCount: 9 }, 'baru'), 'Notifikasi, 9+');
    assert.equal(appHeaderActionLabel('Chat', { dot: true }, 'ada yang baru'), 'Chat, ada yang baru');
    assert.equal(appHeaderActionLabel('Pesan', { count: 'Baru' }, 'x'), 'Pesan, Baru');
  });

  it('leaves the name alone when nothing shows or the count is not text', () => {
    assert.equal(appHeaderActionLabel('Pesan', undefined, 'baru'), 'Pesan');
    assert.equal(appHeaderActionLabel('Pesan', { count: 0 }, 'baru'), 'Pesan');
    assert.equal(appHeaderActionLabel('Pesan', { count: 0, showZero: true }, 'baru'), 'Pesan, 0');
    assert.equal(appHeaderActionLabel('Pesan', { dot: true, count: 0 }, 'baru'), 'Pesan');
    assert.equal(appHeaderActionLabel('Pesan', { count: { type: 'span' } }, 'baru'), 'Pesan');
    assert.equal(appHeaderActionLabel('Pesan', null, 'baru'), 'Pesan');
  });

  it('works without a title', () => {
    assert.equal(appHeaderActionLabel(undefined, undefined, 'baru'), undefined);
    assert.equal(appHeaderActionLabel(undefined, { count: 2 }, 'baru'), '2');
    assert.equal(appHeaderActionLabel('', { dot: true }, ''), undefined);
  });
});
