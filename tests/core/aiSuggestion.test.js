import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { acceptsOnShortcut, acceptsOnTab, completionOf, confidenceLevel, percent, remaining } from '@klaveriuzent/essential-ui-core/AISuggestion/aiSuggestionUtils.js';

const tab = (extra = {}) => ({ key: 'Tab', shiftKey: false, ctrlKey: false, altKey: false, metaKey: false, ...extra });

describe('AI suggestion helpers', () => {
  it('formats confidence', () => {
    assert.equal(percent(0.924), '92%');
    assert.equal(percent(undefined), null);
  });

  it('puts confidence in words', () => {
    assert.equal(confidenceLevel(0.92), 'high');
    assert.equal(confidenceLevel(0.8), 'high');
    assert.equal(confidenceLevel(0.66), 'medium');
    assert.equal(confidenceLevel(0.3), 'low');
    assert.equal(confidenceLevel(undefined), null);
    assert.equal(confidenceLevel('x'), null);
  });

  it('takes the suggestion on plain Tab only after the user typed its start', () => {
    assert.equal(acceptsOnTab(tab(), '', 'PT Alfa'), false); // Tab in an empty field only moves on
    assert.equal(acceptsOnTab(tab(), '  ', 'PT Alfa'), false);
    assert.equal(acceptsOnTab(tab({ isComposing: true }), 'pt', 'PT Alfa'), false);
    assert.equal(acceptsOnTab(tab(), 'pt al', 'PT Alfa'), true);
    assert.equal(acceptsOnTab(tab(), 'CV Foxtrot', 'PT Alfa'), false);
    assert.equal(acceptsOnTab(tab(), 'PT Alfa', 'PT Alfa'), false);
    assert.equal(acceptsOnTab(tab({ shiftKey: true }), '', 'PT Alfa'), false);
    assert.equal(acceptsOnTab({ key: 'Enter' }, '', 'PT Alfa'), false);
  });

  it('takes the suggestion on Alt+Enter at any time', () => {
    assert.equal(acceptsOnShortcut({ key: 'Enter', altKey: true }), true);
    assert.equal(acceptsOnShortcut({ key: 'Enter' }), false);
    assert.equal(acceptsOnShortcut({ key: 'Enter', altKey: true, ctrlKey: true }), false);
    assert.equal(acceptsOnShortcut({ key: 'Enter', altKey: true, isComposing: true }), false);
  });

  it('completes the typed start', () => {
    assert.equal(completionOf('PT Al', 'PT Alfa'), 'fa');
    assert.equal(completionOf('', 'PT Alfa'), '');
    assert.equal(completionOf('CV', 'PT Alfa'), '');
  });

  it('lists the undecided items', () => {
    const items = [{ key: 'a' }, { key: 'b' }, { key: 'c' }];
    assert.deepEqual(remaining(items, { b: 'accepted' }).map((i) => i.key), ['a', 'c']);
  });
});
