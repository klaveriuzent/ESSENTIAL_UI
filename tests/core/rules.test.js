import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { formShouldRecheck, formShouldValidate, isEmpty, runRules } from '@klaveriuzent/essential-ui-core/Form/rules.js';

describe('isEmpty', () => {
  it('treats undefined, null, empty string and empty array as empty', () => {
    for (const v of [undefined, null, '', []]) assert.equal(isEmpty(v), true);
  });
  it('keeps 0, false and spaces as filled', () => {
    for (const v of [0, false, ' ', ['a']]) assert.equal(isEmpty(v), false);
  });
});

describe('runRules', () => {
  it('required uses the label in the message', async () => {
    assert.deepEqual(await runRules([{ required: true }], '', 'Vendor', {}), ['Vendor is required']);
  });

  it('falls back to "This field" when the label is not text', async () => {
    assert.deepEqual(await runRules([{ required: true }], undefined, undefined, {}), ['This field is required']);
  });

  it('required + whitespace rejects blank text', async () => {
    assert.equal((await runRules([{ required: true, whitespace: true }], '   ', 'Name', {})).length, 1);
    assert.equal((await runRules([{ required: true }], '   ', 'Name', {})).length, 0);
  });

  it('custom message wins', async () => {
    assert.deepEqual(await runRules([{ required: true, message: 'Pick a vendor' }], null, 'Vendor', {}), ['Pick a vendor']);
  });

  it('type checks skip empty values (only required catches those)', async () => {
    assert.deepEqual(await runRules([{ type: 'email' }], '', 'Email', {}), []);
  });

  it('email / url / number types', async () => {
    assert.deepEqual(await runRules([{ type: 'email' }], 'budi@', 'Email', {}), ['Email must be an email address, e.g. name@company.com']);
    assert.deepEqual(await runRules([{ type: 'email' }], 'budi@contoh.test', 'Email', {}), []);
    assert.deepEqual(await runRules([{ type: 'url' }], 'ftp://x', 'Site', {}), ['Site must be a web address starting with https://, e.g. https://example.com']);
    assert.deepEqual(await runRules([{ type: 'number' }], 'dua belas', 'Qty', {}), ['Qty must be a number, e.g. 1500']);
    assert.deepEqual(await runRules([{ type: 'number' }], Number.NaN, 'Qty', {}), ['Qty must be a number, e.g. 1500']);
  });

  it('spaces around an email or web address are fine; a number typed as text counts as a number', async () => {
    assert.deepEqual(await runRules([{ type: 'email' }], '  budi@contoh.test ', 'Email', {}), []);
    assert.deepEqual(await runRules([{ type: 'url' }], ' https://contoh.test ', 'Site', {}), []);
    assert.deepEqual(await runRules([{ type: 'number' }], '12', 'Qty', {}), []);
    assert.deepEqual(await runRules([{ type: 'number', max: 10 }], '12', 'Qty', {}), ['Qty cannot be more than 10']);
    assert.deepEqual(await runRules([{ type: 'number', min: 5 }], ' 7 ', 'Qty', {}), []);
  });

  it('a pattern with the g flag gives the same answer every time', async () => {
    const rule = { pattern: /^PO-\d+$/g };
    for (let i = 0; i < 3; i++) assert.deepEqual(await runRules([rule], 'PO-12', 'No', {}), []);
  });

  it('min / max / len count characters for text and the value for numbers', async () => {
    assert.deepEqual(await runRules([{ min: 3 }], 'ab', 'Code', {}), ['Code must be at least 3 characters']);
    assert.deepEqual(await runRules([{ max: 2 }], 'abc', 'Code', {}), ['Code cannot be longer than 2 characters']);
    assert.deepEqual(await runRules([{ max: 2 }], 3, 'Qty', {}), ['Qty cannot be more than 2']);
    assert.deepEqual(await runRules([{ len: 4 }], 'abc', 'PIN', {}), ['PIN must be exactly 4 characters']);
    assert.deepEqual(await runRules([{ min: 1 }], 0, 'Qty', {}), ['Qty must be at least 1']);
  });

  it('pattern', async () => {
    assert.equal((await runRules([{ pattern: /^PO-\d+$/ }], 'PR-1', 'No', {})).length, 1);
    assert.equal((await runRules([{ pattern: /^PO-\d+$/ }], 'PO-12', 'No', {})).length, 0);
  });

  it('validator runs even for empty values and reports the thrown message', async () => {
    const rule = {
      validator: async (_, v) => {
        if (!v) throw new Error('Needed for capex');
      },
    };
    assert.deepEqual(await runRules([rule], '', 'Budget', {}), ['Needed for capex']);
  });

  it('rule functions can read other fields (confirm password)', async () => {
    const confirm = ({ getFieldValue }) => ({
      validator: (_, v) => (v === getFieldValue('password') ? Promise.resolve() : Promise.reject(new Error('Passwords differ'))),
    });
    assert.deepEqual(await runRules([confirm], 'abc', 'Confirm', { password: 'abd' }), ['Passwords differ']);
    assert.deepEqual(await runRules([confirm], 'abc', 'Confirm', { password: 'abc' }), []);
  });

  it('collects one error per failing rule', async () => {
    const errors = await runRules([{ min: 5 }, { pattern: /^\d+$/ }], 'ab', 'Code', {});
    assert.equal(errors.length, 2);
  });
});

describe('formShouldValidate', () => {
  it('by default: blur once changed, change only while an error shows', () => {
    assert.equal(formShouldValidate(undefined, 'blur', { touched: false, hasErrors: false }), false);
    assert.equal(formShouldValidate(undefined, 'blur', { touched: true, hasErrors: false }), true);
    assert.equal(formShouldValidate(undefined, 'change', { touched: true, hasErrors: false }), false);
    assert.equal(formShouldValidate(undefined, 'change', { touched: true, hasErrors: true }), true);
  });

  it('explicit triggers, with or without the "on" prefix; false / submit only on submit', () => {
    assert.equal(formShouldValidate('onChange', 'change', { touched: true, hasErrors: false }), true);
    assert.equal(formShouldValidate('change', 'blur', { touched: true, hasErrors: false }), false);
    assert.equal(formShouldValidate(['onBlur'], 'blur', { touched: false, hasErrors: false }), true);
    assert.equal(formShouldValidate('blur', 'change', { touched: true, hasErrors: true }), true);
    assert.equal(formShouldValidate(false, 'change', { touched: true, hasErrors: true }), false);
    assert.equal(formShouldValidate('submit', 'blur', { touched: true, hasErrors: false }), false);
  });
});

describe('formShouldRecheck', () => {
  const state = { sourceTouched: true, touched: false, hasErrors: false, value: '10:00' };
  it('a shown error at once, otherwise on leaving the other field', () => {
    assert.equal(formShouldRecheck(undefined, 'change', state), false);
    assert.equal(formShouldRecheck(undefined, 'change', { ...state, hasErrors: true }), true);
    assert.equal(formShouldRecheck(undefined, 'blur', state), true);
    assert.equal(formShouldRecheck('onChange', 'change', state), true);
    assert.equal(formShouldRecheck(false, 'blur', { ...state, touched: true }), false);
  });

  it('leaves an empty untouched field alone, and does nothing when the other field was not changed', () => {
    assert.equal(formShouldRecheck('onBlur', 'blur', { ...state, value: '' }), false);
    assert.equal(formShouldRecheck('onChange', 'change', { ...state, value: undefined }), false);
    assert.equal(formShouldRecheck(undefined, 'blur', { ...state, value: '', touched: true }), true);
    assert.equal(formShouldRecheck(undefined, 'blur', { ...state, sourceTouched: false }), false);
  });
});
