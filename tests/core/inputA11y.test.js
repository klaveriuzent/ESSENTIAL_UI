// Input helpers (count, announcements, describedby, status icon) and the field look per variant / status.
import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { charCount, countNearLimit, describedBy, showStatusIcon } from '@klaveriuzent/essential-ui-core/Input/count.js';
import { fieldBox } from '@klaveriuzent/essential-ui-core/recipes/field.js';
import { INPUT_PARTS, inputStatusIcon, textareaLook } from '@klaveriuzent/essential-ui-core/recipes/input.js';
import { THEME_VARS, themeVars } from '@klaveriuzent/essential-ui-core/theme.js';
import { enUS } from '@klaveriuzent/essential-ui-core/locale/en_US.js';
import { idID } from '@klaveriuzent/essential-ui-core/locale/id_ID.js';

const has = (cls, c) => cls.split(/\s+/).includes(c);

describe('charCount', () => {
  it('counts what people see as one character when there is no limit', () => {
    assert.equal(charCount('abc'), 3);
    assert.equal(charCount('😀'), 1);
    assert.equal(charCount('👍🏽 ok'), 4);
    assert.equal(charCount('e\u0301'), 1);
  });
  it('counts like the native maxlength when there is a limit', () => {
    assert.equal(charCount('😀', 10), 2);
    assert.equal(charCount('abc', 10), 3);
  });
  it('takes empty values', () => {
    assert.equal(charCount(''), 0);
    assert.equal(charCount(null), 0);
    assert.equal(charCount(undefined, 5), 0);
  });
});

describe('countNearLimit', () => {
  it('is true in the last 10 % of the limit, at least the last 5', () => {
    assert.equal(countNearLimit(34, 40), false);
    assert.equal(countNearLimit(35, 40), true);
    assert.equal(countNearLimit(40, 40), true);
    assert.equal(countNearLimit(179, 200), false);
    assert.equal(countNearLimit(180, 200), true);
  });
  it('is false without a limit', () => {
    assert.equal(countNearLimit(100), false);
    assert.equal(countNearLimit(100, 0), false);
    assert.equal(countNearLimit(100, null), false);
  });
});

describe('describedBy / showStatusIcon', () => {
  it('joins ids and drops empty ones', () => {
    assert.equal(describedBy('help', false, 'c'), 'help c');
    assert.equal(describedBy(undefined, null, ''), undefined);
  });
  it('shows the icon only for a status that nothing else tells', () => {
    assert.equal(showStatusIcon('error', false), true);
    assert.equal(showStatusIcon('warning', false), true);
    assert.equal(showStatusIcon('error', true), false);
    assert.equal(showStatusIcon('', false), false);
    assert.equal(showStatusIcon(undefined, false), false);
  });
});

describe('fieldBox contrast and focus', () => {
  it('uses the field line token (3:1) for outlined, filled and underlined', () => {
    assert.ok(has(fieldBox({}), 'border-line-field'));
    assert.ok(has(fieldBox({}), 'dark:border-line-field-dark'));
    assert.ok(has(fieldBox({ variant: 'filled' }), 'border-b-line-field'));
    assert.ok(has(fieldBox({ variant: 'underlined' }), 'border-b-line-field'));
  });
  it('borderless shows a solid focus ring', () => {
    const cls = fieldBox({ variant: 'borderless' });
    assert.ok(has(cls, 'focus-within:ring-2'));
    assert.ok(has(cls, 'focus-within:ring-primary'));
  });
  it('a status line is dark enough and focus still changes it', () => {
    for (const variant of ['outlined', 'filled', 'borderless']) {
      assert.ok(fieldBox({ variant, status: 'error' }).includes('focus-within:ring-danger'), variant);
      const warn = fieldBox({ variant, status: 'warning' });
      assert.ok(warn.includes('amber-700'), variant);
      assert.ok(warn.includes('focus-within:ring-amber-700'), variant);
    }
    assert.ok(fieldBox({ variant: 'underlined', status: 'error' }).includes('focus-within:shadow-['));
    assert.ok(!has(fieldBox({ status: 'warning' }), 'border-warning'), 'the pale yellow is not the light-mode line');
    assert.ok(has(fieldBox({ status: 'warning' }), 'dark:border-warning'));
  });
  it('disabled stays unchanged', () => {
    assert.ok(has(fieldBox({ disabled: true }), 'border-line'));
    assert.ok(!fieldBox({ disabled: true, variant: 'borderless' }).includes('ring'));
  });
});

describe('input parts', () => {
  it('icon buttons get a 24 px click area', () => {
    for (const k of ['clear', 'toggle', 'searchIcon']) assert.ok(has(INPUT_PARTS[k], 'p-1') && has(INPUT_PARTS[k], '-m-1'), k);
  });
  it('status icon colors and the textarea room for it', () => {
    assert.ok(inputStatusIcon('warning').includes('text-amber-700'));
    assert.ok(inputStatusIcon('error').includes('text-danger'));
    assert.ok(inputStatusIcon('error', true).includes('absolute'));
    assert.ok(has(textareaLook({ statusIcon: true }), 'pr-10'));
    assert.ok(!has(textareaLook({ statusIcon: true }), 'px-3'));
    assert.ok(has(textareaLook({}), 'px-3'));
  });
});

describe('theme and texts', () => {
  it('the field line is a theme key', () => {
    assert.equal(THEME_VARS.lineField, '--color-line-field');
    assert.deepEqual(themeVars({ lineField: '#555' }), { '--color-line-field': '#555' });
  });
  it('count, remaining, searching, error, warning in both languages', () => {
    assert.equal(enUS.Input.count(3, 40), '3 of 40 characters');
    assert.equal(enUS.Input.count(1), '1 character');
    assert.equal(enUS.Input.remaining(2), '2 characters left');
    assert.equal(enUS.Input.remaining(0), 'Character limit reached');
    assert.equal(idID.Input.count(3, 40), '3 dari 40 karakter');
    assert.equal(idID.Input.remaining(4), 'Sisa 4 karakter');
    assert.equal(idID.Input.searching, 'Mencari…');
    assert.equal(typeof idID.Input.error, 'string');
  });
});
