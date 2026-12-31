// The API tables of the docs (src/docs/pages.js) and the props types of the React package must stay in step.
// One ts.Program (from packages/react/tsconfig.json, rooted at the components index) gives the type of each table.
//
// Rules:
// - A table maps to an exported type of packages/react/src/components/index.ts: by default `<Name>Props`
//   (dots removed: Form.Item -> FormItemProps), else the table name itself when it is an exported type
//   (TabItem, UploadFile). TYPE_OF overrides that per "<section id>:<table name>"; SKIP lists the tables
//   that document no props type (23 of them: helper functions, hooks, keyboard keys, condition shapes). A
//   table that is in neither and maps to nothing fails the test, so every table is mapped or skipped on purpose.
// - A docs row names its props with " / " between them ("okText / cancelText"). Rows whose name is not a
//   plain list of prop names ("(parts)", "config({ ... })", "rules[].pattern", "...") are not checked.
// - Code -> docs: every prop the library declares itself (in packages/react or packages/core, inherited
//   interfaces included) must have a row. Props that come from React's HTML/DOM attribute types are not
//   required, and neither are the base props every component has: BASE_PROPS below.
//   A table listed in SAME_AS ("Other props same as Input") also counts the rows of that other table.
// - Docs -> code: every prop a row names must exist on the type, HTML/DOM attributes included.
// - ALLOW lists the deliberate exceptions, each with a reason; an entry that is no longer needed fails too.
import assert from 'node:assert/strict';
import { join } from 'node:path';
import { describe, it } from 'node:test';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { pages } from '../../src/docs/pages.js';

const root = fileURLToPath(new URL('../..', import.meta.url));

/** Props every component has; documented once through the shared customization rows, never required per table. */
const BASE_PROPS = new Set(['className', 'style', 'classNames', 'styles', 'children', 'key', 'ref']);

/**
 * "<section id>:<table name>" -> exported type name (or several, for a table that covers several types),
 * where the default rule does not find the right one.
 */
const TYPE_OF = {
  'adminlayout:useAdminLayout()': 'AdminLayoutContextValue',
  'appheader:userMenu.items[]': 'DropdownMenuEntry',
  'dropdown:menu.items[]': 'DropdownMenuEntry',
  'ribbon:Badge.Ribbon': 'RibbonProps',
  'form:Form.DraftStatus': 'FormDraftStatusProps',
  'typography:Typography.Text': 'TextProps',
  'typography:Typography.Paragraph': 'ParagraphProps',
  'typography:Typography.Title': 'TitleProps',
  'typography:Typography.Link': 'LinkProps',
  'form:Rule': 'FormRuleItem',
  'form:FormInstance (Form.useForm)': 'FormInstance',
  'radio:Radio / Radio.Button': ['RadioProps', 'RadioButtonProps'],
  'table:Column': 'TableColumn',
  'table:Pagination': 'TablePaginationConfig',
  'table:Locale': 'TableLocale',
  'editablegrid:Column': 'EditableGridColumn',
  'column:Column': 'ColumnChartProps',
  'tiny:Tiny.Line / Tiny.Area / Tiny.Column': 'TinyChartProps',
  'icon:CheckIcon, SearchIcon, ...': 'IconProps',
  'approvalmatrix:Rule': 'ApprovalMatrixRule',
  'approvalmatrix:Step': 'ApprovalMatrixStep',
  'message:MessageConfig (message.open)': 'MessageConfig',
  'notification:notification.open / success / info / warning / error (config)': 'NotificationConfig',
  'skeleton:Skeleton.Avatar / Button / Input / Image / Node': ['SkeletonAvatarProps', 'SkeletonButtonProps', 'SkeletonInputProps', 'SkeletonImageProps', 'SkeletonNodeProps'],
  'modal:Modal.confirm / info / success / warning / error': 'ModalFuncConfig',
};

/** "<section id>:<table name>" of tables that document no props type: hooks, helper functions, keyboard keys. */
const SKIP = new Set([
  'configprovider:Hooks',
  'grid:Grid.useBreakpoint()',
  'schemaform:Static',
  'schemaform:Condition', // rows are condition shapes ({ field, eq | ne }), not props
  'importwizard:readXlsx / writeXlsx / readCsv / downloadBytes',
  'timepicker:Keyboard',
  'timepicker:parseTime / formatTime / snapTime / isTimeAllowed',
  'filterbar:applyFilters',
  'commandpalette:CommandPalette.shortcutKeys(shortcut)',
  'scurve:sCurveFromTasks(tasks, options)',
  'scurveschedule:scheduleLayout(items, options)',
  'scurveschedule:scheduleForecast(layout) / deviationLevel(deviation, plan, rule?)',
  'scurveschedule:scheduleEarnedValue / scheduleXlsxSheet / updateScheduleItem / …',
  'flowdiagram:validateFlow',
  'scheduler:Keyboard',
  'image:Keyboard',
  'treemap:Keyboard',
  'swipeaction:Accessibility',
  'popconfirm:When to use', // rows are guidance, not props
  'popconfirm:Accessibility',
  'popover:Accessibility',
  'avatar:initialsOf(name)',
  'icon:createIcon(name, shapes)',
  'approvalmatrix:resolveApprovalMatrix(value, doc, options?)',
  'approvalmatrix:Helpers',
  'printlayout:PrintLayout.print(element, options?)',
  'taxsummary:computeTax(input, options)',
  'amountinwords:terbilang(amount, options)',
  'smartfilter:parseQuery(text, fields, options) / mergeFilters(current, next, mode)',
  'message:message.success / info / warning / error / loading',
  'message:message.destroy / message.config',
  'notification:notification.destroy / notification.config',
]);

/**
 * Tables whose docs end with a "..." row saying "Other props same as <table>": the rows of that table (and its
 * "+" allowlist entries) count for them too. The "..." row must name the other table.
 */
const SAME_AS = {
  'input:Input.TextArea': 'input:Input',
  'input:Input.Search': 'input:Input',
  'input:Input.Password': 'input:Input',
  'currencyinput:CurrencyInput': 'input:Input',
  'upload:Upload.Dragger': 'upload:Upload',
  'dropdown:Dropdown.Button': 'dropdown:Dropdown',
  'floatbutton:FloatButton.BackTop': 'floatbutton:FloatButton',
  'reasonmodal:ReasonModal': 'modal:Modal',
  'table:Pagination': 'pagination:Pagination',
};

/**
 * Deliberate differences: "<sign><section id>:<table name>.<prop>" -> reason.
 * "+" = a prop in code with no row; "-" = a row naming no prop in code.
 */
const ALLOW = {
  '+modal:Modal.destroyOnClose': 'old name, mentioned in the destroyOnHidden row',
  '+drawer:Drawer.destroyOnClose': 'old name, mentioned in the destroyOnHidden row',
  '+tabs:Tabs.destroyInactiveTabPane': 'old name, mentioned in the destroyOnHidden row',
  '+dropdown:Dropdown.dropdownRender': 'old name, mentioned in the popupRender row',
  '+space:Space.orientation': 'other name, mentioned in the direction row',
  '+space:Space.separator': 'other name, mentioned in the split row',
  '+alert:Alert.title': 'other name, mentioned in the message row',
  '+notification:notification.open / success / info / warning / error (config).title': 'other name, mentioned in the message row',
  '+notification:notification.open / success / info / warning / error (config).actions': 'other name, mentioned in the btn row',
  '+column:Column.seriesField': 'other name, mentioned in the colorField row',
  '+bar:Bar.seriesField': 'other name, mentioned in the colorField row',
  '+line:Line.seriesField': 'other name, mentioned in the colorField row',
  '+area:Area.seriesField': 'other name, mentioned in the "data / xField / yField / colorField" row',
  '+radar:Radar.seriesField': 'other name, mentioned in the colorField row',
  '+heatmap:Heatmap.colorField': 'other name, mentioned in the valueField row',
};

// ---- the TypeScript side ----

function loadTypes() {
  const configPath = join(root, 'packages/react/tsconfig.json');
  const config = ts.getParsedCommandLineOfConfigFile(configPath, {}, { ...ts.sys, onUnRecoverableConfigFileDiagnostic: () => {} });
  const indexFile = join(root, 'packages/react/src/components/index.ts');
  const program = ts.createProgram({ rootNames: [indexFile], options: config.options });
  const checker = program.getTypeChecker();
  const moduleSymbol = checker.getSymbolAtLocation(program.getSourceFile(indexFile));
  const types = new Map();
  for (const exported of checker.getExportsOfModule(moduleSymbol)) {
    const symbol = exported.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(exported) : exported;
    if (symbol.flags & (ts.SymbolFlags.Interface | ts.SymbolFlags.TypeAlias)) types.set(exported.name, checker.getDeclaredTypeOfSymbol(symbol));
  }
  const isOwn = (decl) => {
    const file = decl.getSourceFile();
    return !program.isSourceFileDefaultLibrary(file) && !/[\\/]node_modules[\\/]/.test(file.fileName);
  };
  /** { all, own }: every prop name, and the ones the library declares itself. Unions give the props of all members. */
  const propsOf = (type) => {
    const all = new Set();
    const own = new Set();
    for (const part of type.isUnion() ? type.types : [type]) {
      if (!(part.flags & ts.TypeFlags.Object) && !part.isIntersection()) continue;
      for (const prop of checker.getPropertiesOfType(part)) {
        all.add(prop.name);
        if ((prop.declarations ?? []).some(isOwn)) own.add(prop.name);
      }
    }
    return { all, own };
  };
  return { types, propsOf };
}

// ---- the docs side ----

const tr = (text, lang) => (typeof text === 'string' ? text : text?.[lang] ?? '');

const PROP_NAME = /^[A-Za-z_$][\w$]*$|^(aria|data)-[a-z][\w-]*$/;

/** The prop names of a row, or null when the row is not a plain list of props. */
function rowProps(name) {
  const parts = name.split(' / ').map((s) => s.trim());
  return parts.every((p) => PROP_NAME.test(p)) ? parts : null;
}

function docTables() {
  const tables = [];
  for (const page of pages) {
    for (const section of page.sections ?? [page]) {
      for (const table of section.api ?? []) tables.push({ key: `${section.id}:${table.name}`, name: table.name, rows: table.props });
    }
  }
  return tables;
}

/** The exported type names of a table, or null. */
function typeNamesOf(key, name, types) {
  if (key in TYPE_OF) return [TYPE_OF[key]].flat();
  const props = `${name.replace(/\./g, '')}Props`;
  if (types.has(props)) return [props];
  if (types.has(name)) return [name];
  return null;
}

describe('docs API tables and React props', () => {
  const { types, propsOf } = loadTypes();
  const tables = docTables();

  it('every table maps to an exported type or is skipped on purpose', () => {
    const unmapped = tables.filter((t) => !SKIP.has(t.key) && !typeNamesOf(t.key, t.name, types)).map((t) => t.key);
    const wrong = Object.entries(TYPE_OF).flatMap(([key, names]) => [names].flat().filter((n) => !types.has(n)).map((n) => `${key} -> ${n}`));
    const stale = [...SKIP, ...Object.keys(TYPE_OF), ...Object.keys(SAME_AS), ...Object.values(SAME_AS)].filter((key) => !tables.some((t) => t.key === key));
    assert.deepEqual({ unmapped, wrong, stale }, { unmapped: [], wrong: [], stale: [] });
  });

  it('every prop is documented, and every documented prop exists', () => {
    const problems = [];
    const used = new Set();
    for (const table of tables) {
      if (SKIP.has(table.key)) continue;
      const typeNames = typeNamesOf(table.key, table.name, types);
      if (!typeNames?.every((n) => types.has(n))) continue; // reported by the test above
      const all = new Set();
      const own = new Set();
      for (const n of typeNames) {
        const props = propsOf(types.get(n));
        props.all.forEach((p) => all.add(p));
        props.own.forEach((p) => own.add(p));
      }
      const typeName = typeNames.join(' | ');
      const documented = new Set(table.rows.flatMap((row) => rowProps(row[0]) ?? []));
      const covered = new Set(documented);
      const base = SAME_AS[table.key] && tables.find((t) => t.key === SAME_AS[table.key]);
      if (base) {
        if (!table.rows.some((row) => row[0] === '...' && tr(row[1], 'en').includes(base.name))) problems.push(`${table.key}: needs a "..." row saying the other props are the same as ${base.name}`);
        base.rows.forEach((row) => rowProps(row[0])?.forEach((p) => covered.add(p)));
        for (const id of Object.keys(ALLOW)) if (id.startsWith(`+${base.key}.`)) covered.add(id.slice(base.key.length + 2));
      }
      const report = (sign, prop, text) => {
        const id = `${sign}${table.key}.${prop}`;
        if (id in ALLOW) used.add(id);
        else problems.push(`${table.key} (${typeName}): ${text} ${prop}`);
      };
      for (const prop of [...own].sort()) if (!BASE_PROPS.has(prop) && !covered.has(prop)) report('+', prop, 'no docs row for');
      for (const prop of [...documented].sort()) if (!all.has(prop)) report('-', prop, 'docs row names no prop');
    }
    const unused = Object.keys(ALLOW).filter((id) => !used.has(id)).map((id) => `allowlist entry no longer needed: ${id}`);
    const failures = [...problems, ...unused];
    assert.equal(failures.length, 0, `\n${failures.join('\n')}`);
  });
});
