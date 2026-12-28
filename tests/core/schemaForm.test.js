import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import {
  conditionFields,
  displayText,
  evalCondition,
  fieldRules,
  formatDate,
  isDisabled,
  isRequired,
  isVisible,
  labelText,
  normalizeSchema,
  optionsOf,
  safeFieldProps,
  schemaDefaults,
  spanClass,
  toRegExp,
  validateSchema,
  valueAt,
  visibleFieldNames,
  visibleValues,
} from '@klaveriuzent/essential-ui-core/SchemaForm/schemaForm.js';

describe('evalCondition', () => {
  const values = { type: 'capex', amount: 75000000, tags: ['it', 'urgent'], note: '', urgent: false, date: '2026-03-14', nested: { cc: 'CC-01' } };

  it('falls back for an empty condition and reads booleans', () => {
    assert.equal(evalCondition(undefined, values), true);
    assert.equal(evalCondition(null, values, false), false);
    assert.equal(evalCondition(false, values), false);
  });

  it('eq / ne / in / notIn / includes', () => {
    assert.equal(evalCondition({ field: 'type', eq: 'capex' }, values), true);
    assert.equal(evalCondition({ field: 'type', ne: 'capex' }, values), false);
    assert.equal(evalCondition({ field: 'type', in: ['capex', 'project'] }, values), true);
    assert.equal(evalCondition({ field: 'type', notIn: ['opex'] }, values), true);
    assert.equal(evalCondition({ field: 'tags', in: ['urgent'] }, values), true, 'an array value matches when any item is in the list');
    assert.equal(evalCondition({ field: 'tags', includes: 'it' }, values), true);
  });

  it('compares numbers, numeric strings and ISO dates; several ops must all pass', () => {
    assert.equal(evalCondition({ field: 'amount', gt: 50000000 }, values), true);
    assert.equal(evalCondition({ field: 'amount', gt: 50000000, lte: 70000000 }, values), false);
    assert.equal(evalCondition({ field: 'amount', gte: '75000000' }, values), true);
    assert.equal(evalCondition({ field: 'date', lt: '2026-04-01' }, values), true);
    assert.equal(evalCondition({ field: 'missing', gt: 0 }, values), false, 'an empty value is never greater');
  });

  it('empty / filled / truthy and the bare field check', () => {
    assert.equal(evalCondition({ field: 'note', empty: true }, values), true);
    assert.equal(evalCondition({ field: 'type', filled: true }, values), true);
    assert.equal(evalCondition({ field: 'urgent', truthy: false }, values), true);
    assert.equal(evalCondition({ field: 'urgent' }, values), false);
    assert.equal(evalCondition({ field: 'type' }, values), true);
  });

  it('all / any / not / arrays and nested paths', () => {
    const big = { field: 'amount', gt: 50000000 };
    const opex = { field: 'type', eq: 'opex' };
    assert.equal(evalCondition({ all: [big, opex] }, values), false);
    assert.equal(evalCondition({ any: [big, opex] }, values), true);
    assert.equal(evalCondition({ not: opex }, values), true);
    assert.equal(evalCondition([big, { not: opex }], values), true);
    assert.equal(evalCondition({ field: 'nested.cc', eq: 'CC-01' }, values), true);
    assert.equal(valueAt({ 'a.b': 1, a: { b: 2 } }, 'a.b'), 1, 'a flat key wins');
  });

  it('lists the fields a condition reads', () => {
    assert.deepEqual(conditionFields({ any: [{ field: 'a', eq: 1 }, { not: { field: 'b' } }] }), ['a', 'b']);
  });
});

describe('normalizeSchema', () => {
  const schema = {
    columns: 3,
    fields: [{ name: 'title' }],
    sections: [{ title: 'Detail', columns: 2, fields: [{ name: 'amount', type: 'currency', span: 5 }, { name: 'note', span: 'full' }] }],
  };

  it('puts top-level fields in a first section and fills type, label, key and span', () => {
    const n = normalizeSchema(schema);
    assert.equal(n.layout, 'vertical');
    assert.equal(n.columns, 3);
    assert.equal(n.sections.length, 2);
    assert.deepEqual(n.sections[0].fields[0], { name: 'title', type: 'text', key: 'title', label: 'title', span: 1 });
    assert.equal(n.sections[1].columns, 2);
    assert.equal(n.sections[1].fields[0].span, 2, 'span is capped at the section columns');
    assert.equal(n.sections[1].fields[1].span, 2, "'full' takes the whole row");
  });

  it('copes with a broken schema', () => {
    assert.deepEqual(normalizeSchema(null), { layout: 'vertical', columns: 1, sections: [] });
    assert.equal(normalizeSchema({ columns: 9 }).columns, 4);
  });

  it('span classes are literal Tailwind classes', () => {
    assert.equal(spanClass(1, 3), '');
    assert.equal(spanClass(2, 3), 'sm:col-span-2');
    assert.equal(spanClass(3, 3), 'col-span-full');
    assert.equal(spanClass(3, 4), 'sm:col-span-2 lg:col-span-3');
  });
});

describe('defaults, visibility and values', () => {
  const schema = {
    fields: [
      { name: 'type', defaultValue: 'opex' },
      { name: 'amount', type: 'currency' },
      { name: 'reason', visibleWhen: { field: 'type', eq: 'capex' } },
      { name: 'approver', disabledWhen: { field: 'amount', lt: 1000 } },
    ],
    sections: [{ title: 'Asset', visibleWhen: { field: 'type', eq: 'capex' }, fields: [{ name: 'assetClass', defaultValue: 'IT' }] }],
  };

  it('collects defaultValue', () => {
    assert.deepEqual(schemaDefaults(schema), { type: 'opex', assetClass: 'IT' });
  });

  it('hides fields and sections by condition', () => {
    assert.deepEqual(visibleFieldNames(schema, { type: 'opex' }), ['type', 'amount', 'approver']);
    assert.deepEqual(visibleFieldNames(schema, { type: 'capex' }), ['type', 'amount', 'reason', 'approver', 'assetClass']);
    assert.equal(isVisible({ hiddenWhen: { field: 'x' } }, { x: true }), false);
    assert.equal(isDisabled(normalizeSchema(schema).sections[0].fields[3], { amount: 500 }), true);
    assert.equal(isDisabled({ disabled: true }, {}), true);
  });

  it('drops values of hidden fields but keeps keys the schema does not know', () => {
    assert.deepEqual(visibleValues(schema, { type: 'opex', reason: 'old', assetClass: 'IT', docId: 7 }), { type: 'opex', docId: 7 });
  });
});

describe('fieldRules', () => {
  it('adds required, requiredWhen and email rules; turns pattern strings into RegExp', () => {
    assert.deepEqual(fieldRules({ name: 'a', required: true }), [{ required: true }]);
    assert.deepEqual(fieldRules({ name: 'a', required: true, requiredMessage: 'Isi dulu' }), [{ required: true, message: 'Isi dulu' }]);
    assert.deepEqual(fieldRules({ name: 'e', type: 'email' }), [{ type: 'email' }]);
    const [rule] = fieldRules({ name: 'no', rules: [{ pattern: '^PR-\\d+$', message: 'bad' }] });
    assert.ok(rule.pattern instanceof RegExp);
    assert.equal(rule.pattern.test('PR-12'), true);
    const when = { name: 'reason', requiredWhen: { field: 'amount', gt: 100 } };
    assert.deepEqual(fieldRules(when, { amount: 200 }), [{ required: true }]);
    assert.deepEqual(fieldRules(when, { amount: 50 }), []);
    assert.deepEqual(fieldRules({ ...when, rules: [{ required: true }, { min: 3 }] }, { amount: 50 }), [{ min: 3 }], 'a required rule only counts while requiredWhen holds');
  });

  it('reads /flags/ regexes and ignores broken ones', () => {
    assert.equal(toRegExp('/^pr/i').test('PR-1'), true);
    assert.equal(toRegExp('(['), undefined);
    assert.deepEqual(fieldRules({ name: 'x', rules: [{ pattern: '([', message: 'm' }] }), [{ message: 'm' }]);
  });
});

describe('options and read-only text', () => {
  const vendors = [{ label: 'PT Alfa Komputer', value: 'V1' }, { label: 'CV Foxtrot Safety', value: 'V2' }];

  it('options come from the field or from the options map; strings become options', () => {
    assert.deepEqual(optionsOf({ options: ['A', 'B'] }), [{ label: 'A', value: 'A' }, { label: 'B', value: 'B' }]);
    assert.equal(optionsOf({ optionsKey: 'vendors' }, { vendors })[1].label, 'CV Foxtrot Safety');
    assert.equal(optionsOf({ optionsKey: 'none' }, {}), undefined);
  });

  it('shows labels, numbers, money, dates and booleans', () => {
    assert.equal(displayText({ type: 'select' }, 'V2', { options: vendors }), 'CV Foxtrot Safety');
    assert.equal(displayText({ type: 'multiselect' }, ['V1', 'V9'], { options: vendors }), 'PT Alfa Komputer, V9');
    assert.equal(displayText({ type: 'currency' }, 12500000, { numberLocale: 'id-ID' }), 'Rp 12.500.000');
    assert.equal(displayText({ type: 'number' }, 1234.5, { numberLocale: 'en-US' }), '1,234.5');
    assert.equal(displayText({ type: 'date' }, '2026-03-14', { lang: 'en-US' }), 'Mar 14, 2026');
    assert.equal(displayText({ type: 'daterange' }, ['2026-03-14', '2026-03-20'], { lang: 'en-US' }), 'Mar 14, 2026 – Mar 20, 2026');
    assert.equal(displayText({ type: 'switch' }, false, { yes: 'Ya', no: 'Tidak' }), 'Tidak');
    assert.equal(displayText({ type: 'checkbox' }, true), 'Yes');
    assert.equal(displayText({ type: 'text' }, ''), '');
    assert.equal(displayText({ type: 'tags' }, ['a', 'b']), 'a, b');
    assert.equal(displayText({ type: 'upload' }, [{ name: 'quote.pdf' }, { name: 'spec.xlsx' }]), 'quote.pdf, spec.xlsx');
    assert.equal(displayText({ type: 'rate', props: { count: 5 } }, 4), '4 / 5');
  });

  it('walks cascader paths and tree nodes', () => {
    const tree = [{ value: 'ops', label: 'Operasional', children: [{ value: 'wh', label: 'Gudang' }] }];
    assert.equal(displayText({ type: 'cascader' }, ['ops', 'wh'], { options: tree }), 'Operasional / Gudang');
    assert.equal(displayText({ type: 'treeselect' }, 'wh', { options: [{ key: 'ops', title: 'Operasional', children: [{ key: 'wh', title: 'Gudang' }] }] }), 'Gudang');
  });

  it('formatDate leaves other text alone', () => {
    assert.equal(formatDate('next week'), 'next week');
  });
});

describe('validateSchema', () => {
  it('reports missing / duplicate names, unknown types, unknown condition fields and missing option lists', () => {
    const problems = validateSchema(
      {
        fields: [{ name: 'a' }, { label: 'no name' }, { name: 'a', type: 'weird' }],
        sections: [{ visibleWhen: { field: 'ghost' }, fields: [{ name: 'b', visibleWhen: { field: 'nope', eq: 1 }, optionsKey: 'vendors', type: 'select' }] }],
      },
      { types: ['text', 'select'], options: {} }
    );
    assert.deepEqual(
      problems.map((p) => [p.code, p.path]),
      [
        ['missingName', 'fields[1]'],
        ['duplicateName', 'fields[2]'],
        ['unknownType', 'fields[2]'],
        ['unknownField', 'sections[0]'],
        ['missingOptions', 'sections[0].fields[0]'],
        ['unknownField', 'sections[0].fields[0]'],
      ]
    );
    assert.deepEqual(validateSchema([]), [{ code: 'notObject', path: '' }]);
    assert.deepEqual(validateSchema({ fields: [{ name: 'x' }] }), []);
  });
});

describe('checkbox rules', () => {
  it('a required single checkbox must be checked', async () => {
    const [rule] = fieldRules({ name: 'agree', label: 'Agree', type: 'checkbox', required: true });
    assert.equal(rule.required, true, 'keeps the * mark');
    await assert.rejects(rule.validator(rule, false), /Agree must be checked/);
    await rule.validator(rule, true);
    const [custom] = fieldRules({ name: 'a', type: 'checkbox', required: true, requiredMessage: 'Centang' });
    await assert.rejects(custom.validator(custom, false), /Centang/);
    assert.equal(rule.message, 'Agree must be checked', 'an untouched box gets the same text');
  });

  it('a label that is not text uses labelText or the name, never "[object Object]"', async () => {
    const [byName] = fieldRules({ name: 'agree', label: { type: 'b' }, type: 'checkbox', required: true });
    await assert.rejects(byName.validator(byName, false), /^Error: agree must be checked$/);
    const [byText] = fieldRules({ name: 'agree', label: { type: 'b' }, labelText: 'Terms', type: 'checkbox', required: true }, {}, (l) => `${l} wajib dicentang`);
    assert.equal(byText.message, 'Terms wajib dicentang');
  });
});

describe('labelText / isRequired', () => {
  it('labelText: labelText, a text or number label, else the name', () => {
    assert.equal(labelText({ name: 'a', label: 'Amount' }), 'Amount');
    assert.equal(labelText({ name: 'a', label: 12 }), '12');
    assert.equal(labelText({ name: 'a', label: { type: 'b' } }), 'a');
    assert.equal(labelText({ name: 'a', label: { type: 'b' }, labelText: 'Amount' }), 'Amount');
    assert.equal(labelText({}), '');
    assert.equal(labelText(null), '');
  });

  it('isRequired follows required, requiredWhen and required rules', () => {
    assert.equal(isRequired({ name: 'a', required: true }), true);
    assert.equal(isRequired({ name: 'a' }), false);
    assert.equal(isRequired({ name: 'a', rules: [{ required: true }] }), true);
    const when = { name: 'b', requiredWhen: { field: 'urgent', truthy: true } };
    assert.equal(isRequired(when, { urgent: true }), true);
    assert.equal(isRequired(when, { urgent: false }), false);
    assert.equal(isRequired({ ...when, rules: [{ required: true }] }, { urgent: false }), false, 'requiredWhen wins over a required rule');
    assert.equal(isRequired(null), false);
  });
});

describe('schema trust boundaries', () => {
  it('valueAt reads own keys only, never the prototype chain', () => {
    const values = { a: { b: 1 }, 'x.y': 2, list: [10, 20] };
    assert.equal(valueAt(values, 'a.b'), 1);
    assert.equal(valueAt(values, 'x.y'), 2);
    assert.equal(valueAt(values, 'list.1'), 20);
    assert.equal(valueAt(values, '__proto__'), undefined);
    assert.equal(valueAt(values, 'constructor'), undefined);
    assert.equal(valueAt(values, 'a.constructor'), undefined);
    assert.equal(valueAt(values, 'a.__proto__.toString'), undefined);
    assert.equal(valueAt(values, 'constructor.prototype'), undefined);
    assert.equal(valueAt(values, 'toString'), undefined);
    assert.equal(evalCondition({ field: 'constructor', truthy: true }, values), false);
  });

  it('schemaDefaults and optionsOf skip prototype keys', () => {
    const defaults = schemaDefaults({ fields: [{ name: '__proto__', defaultValue: { polluted: true } }, { name: 'ok', defaultValue: 1 }] });
    assert.deepEqual(Object.keys(defaults), ['ok']);
    assert.equal(/** @type {any} */ (defaults).polluted, undefined);
    assert.equal(optionsOf({ optionsKey: 'constructor' }, {}), undefined);
    assert.equal(optionsOf({ optionsKey: '__proto__' }, {}), undefined);
    assert.deepEqual(optionsOf({ optionsKey: 'cc' }, { cc: ['A'] }), [{ label: 'A', value: 'A' }]);
  });

  it('safeFieldProps drops upload targets, credentials and event handlers', () => {
    const props = { multiple: true, accept: '.pdf', action: 'https://elsewhere.example/upload', headers: { Authorization: 'x' }, withCredentials: true, customRequest: () => {}, data: { a: 1 }, onChange: () => {}, onClick: () => {}, dangerouslySetInnerHTML: { __html: '<b>' }, one: 1 };
    assert.deepEqual(safeFieldProps(props), { multiple: true, accept: '.pdf', one: 1 });
    assert.deepEqual(safeFieldProps(undefined), {});
    assert.deepEqual(safeFieldProps({ showSearch: true }), { showSearch: true });
  });
});
