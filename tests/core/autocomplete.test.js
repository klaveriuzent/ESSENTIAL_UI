import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { defaultFilter, filterOptions, firstActive, nextEnabled, normalizeOptions, splitMatch, startsWord, suggestionState } from '@klaveriuzent/essential-ui-core/AutoComplete/autoCompleteUtils.js';

describe('autocomplete helpers', () => {
  it('normalizes string and object options', () => {
    assert.deepEqual(normalizeOptions(['A', { value: 'b' }, { value: 'c', label: 'C' }]), [
      { value: 'A', label: 'A' },
      { value: 'b', label: 'b' },
      { value: 'c', label: 'C' },
    ]);
  });

  it('filters by label, ignoring case', () => {
    const opts = normalizeOptions(['PT Alfa Komputer', 'CV Foxtrot', 'PT Charlie Stationery']);
    assert.deepEqual(filterOptions(opts, 'pt', true).map((o) => o.value), ['PT Alfa Komputer', 'PT Charlie Stationery']);
    assert.equal(filterOptions(opts, 'xyz', false).length, 3);
    assert.equal(filterOptions(opts, 'aman', (input, o) => o.value.startsWith('CV')).length, 1);
    assert.equal(defaultFilter('', opts[0]), true);
  });

  it('splits text around every match', () => {
    assert.deepEqual(splitMatch('Baja ringan baja', 'BAJA'), [
      { text: 'Baja', match: true },
      { text: ' ringan ', match: false },
      { text: 'baja', match: true },
    ]);
    assert.deepEqual(splitMatch('abc', ''), [{ text: 'abc', match: false }]);
    assert.deepEqual(splitMatch('abc', 'x'), [{ text: 'abc', match: false }]);
  });

  it('skips disabled options when moving', () => {
    const list = [{}, { disabled: true }, {}];
    assert.equal(nextEnabled(list, 0, 1), 2);
    assert.equal(nextEnabled(list, 2, 1), 0);
    assert.equal(nextEnabled(list, -1, 1), 0);
    assert.equal(nextEnabled([{ disabled: true }], 0, 1), -1);
    assert.equal(nextEnabled([], 0, 1), -1);
  });

  it('finds a word that starts with the typed text', () => {
    assert.equal(startsWord('PT Alfa Komputer', 'alf'), true);
    assert.equal(startsWord('PT Alfa Komputer', 'pt a'), true);
    assert.equal(startsWord('Baja ringan', 'ingan'), false);
    assert.equal(startsWord('MAT-100231', '100'), true);
    assert.equal(startsWord('abc', ''), false);
    assert.equal(startsWord(undefined, 'a'), false);
  });

  it('readies for Enter only an option where the typed text starts a word', () => {
    const opts = normalizeOptions(['Kursi kantor', 'Meja kerja', 'Rak besi']);
    assert.equal(firstActive(opts, 'ker'), 1);
    assert.equal(firstActive(opts, 'ntor'), -1); // free text stays as typed
    assert.equal(firstActive(opts, '  '), -1);
    assert.equal(firstActive([{ value: 'Kursi', disabled: true }, { value: 'Kursi lipat' }], 'kur'), 1);
    assert.equal(firstActive([{ value: 'x', label: 'Lemari arsip' }], 'arsip'), 0);
    assert.equal(firstActive([], 'a'), -1);
  });

  it('names the list state: error, then loading, then results or nothing found', () => {
    assert.equal(suggestionState({ error: true, loading: true, count: 3, typed: 'a' }), 'error');
    assert.equal(suggestionState({ loading: true, count: 3 }), 'loading');
    assert.equal(suggestionState({ count: 2 }), 'count');
    assert.equal(suggestionState({ typed: 'zz' }), 'notFound');
    assert.equal(suggestionState({ typed: ' ' }), '');
    assert.equal(suggestionState({}), '');
  });
});
