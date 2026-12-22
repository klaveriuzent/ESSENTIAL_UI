# Changelog

All notable changes to ESSENTIAL UI are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/) (see [RELEASING.md](RELEASING.md)).

## [Unreleased]

### Added
- Animated light / dark switch: the new look spreads in a circle from the button that was pressed (View
  Transitions API), in 700 ms by default. Browsers without view transitions, and the system "reduce motion"
  setting, switch at once.
  - Core: `setDarkMode(dark, { from })` (the `dark` class and color scheme on `<html>`) and
    `transitionTheme(update, { from, duration, easing })` for an app's own change of theme; the CSS is in
    `theme.css` and only applies while a switch runs, so an app's own view transitions are left alone.
  - React: exported from the package; AppHeader's light / dark button uses it, `themeTransition={false}`
    turns it off.
  - Web Components and Vue: `setDarkMode` and `transitionTheme` exported (also
    `@klaveriuzent/essential-ui-wc/theme-transition.js`).
  - Blazor: `IEuiDarkMode` (`SetAsync(dark, from)`, `IsDarkAsync()`), registered by `AddEssentialUI()`.
  - Docs site: the light / dark button uses it, and the demo iframes change in the same step.

- Steps: moving between steps is animated, in every look (bar, numbered, dots) and in both directions,
  one step after another: moving on, the current step's bar / connector line fills up first, then the next
  step; moving back, the current step empties first, then the one before. Colors fade with it. 400 ms per
  step, a long jump shares 1.6 s. Core: `stepMoveTiming(from, to, i)`, `stepMoveVars(timing)` and
  `STEP_FADE`; `<eui-steps>` (also Vue and Blazor) plays the same animation. Not with "reduce motion".
- Tabs, pills and segmented types: the active background now slides to the chosen tab, as the line type's
  ink bar already did (React and `<eui-tabs>`, so also Vue and Blazor). It is the `indicator` part;
  `indicator={false}` turns it off and the active tab gets its own background again. Core: `tabsThumbClass`,
  `tabsMode(...).thumb` and `tabsTabClass({ thumbReady })`.
- Switch, `variant="segmented"`: the primary fill slides to the other side when the state changes
  (React and `<eui-switch>`, so also Vue and Blazor). It is the `thumb` part; core:
  `SWITCH_SEGMENTED_THUMB` and `switchOptionClass({ thumbReady })`. The docs site's ID / EN switch slides
  the same way.
- Radio.Group with `optionType="button"`: the chosen segment's background (raised white, or primary with
  `buttonStyle="solid"`) slides to the newly chosen option (React and `<eui-radio-group>`, so also Vue and
  Blazor). It is the group's new `thumb` part; core: `radioThumbClass` and `radioButtonClass({ thumbReady })`.
  The docs site's demo controls (e.g. small / middle / large) slide with it.
  In both, the chosen side takes its background over once the slide has ended, so its text keeps a real
  background (screen contrast checks, no CSS transitions).
- CodeBlock with several languages: the line under the open tab slides to the picked tab (React and
  `<eui-code-block>`, so also Vue and Blazor). It is the new `indicator` part; core: `codeBlockIndicatorClass`,
  `CODE_BLOCK_INK_INSET` and `codeBlockTabClass({ inkReady })`.
- Progress with `steps`: the blocks fill one after another (and empty from the last one), 150 ms each, at
  most 600 ms in all. The inner percentage that sits just after a short fill now moves with the bar.
- Timeline: dot colors fade when an event's color changes, in turn (finishing steps play down the list,
  undoing them back up; 300 ms each, at most 1.2 s). In the steps variant the line after a finished step
  fills like the Steps connector. Not with "reduce motion".

### Changed
- Web Components bundle size budget raised from 130 to 135 kB (gzip) for the switch above.
- Steps: a connector line is now a gray track with a primary `::after` fill (that is what animates). A
  `classNames.connector` background color now colors the track only; color the fill with `after:bg-…`.
- Development tools updated: vite 8.4.5, @vitejs/plugin-react 6.3.1, vue 3.5.48 (tests and docs),
  oxlint 1.99.0, @types/react 19.3.4, @testing-library/user-event 14.6.15, lucide-react 1.95.0 (icon test
  reference only). TypeScript stays at 5.9.
- Built-in icons follow the shapes of v1.95.0 of the icon set they come from (was v1.84.0): 29 icons are
  drawn a little differently, most only with shorter paths; Link, Unlink, Send and Star change the most.
  BadgeCheck, BookOpen, Boxes, CalendarClock, CalendarOff, CalendarPlus, CircleHelp, ClipboardPaste, Cloud,
  CloudUpload, Database, DollarSign, EyeOff, Hand, Headset, IdCard, Inbox, Leaf, Link, Plane, Redo2, Route,
  Send, Ship, Star, ThumbsUp, Undo2, Unlink, Wheat. THIRD_PARTY_NOTICES names the new version.
- Steps (React): with `onChange`, the current step stays a button (not clickable, out of the Tab order)
  instead of turning into a `div`, so its transitions run and focus stays on the clicked step.
- Tabs, pills and segmented types: the active tab no longer carries its background itself once the sliding
  background is there; a `classNames.indicator` / `styles.indicator` now also styles that background.
- Timeline, steps variant: the line is now a gray track with an `::after` fill in the step's color (that is
  what animates); a `classNames.tail` background colors the track only, color the fill with `after:bg-…`.

### Fixed
- FloatButton: a badge count was partly covered by the next button of a group (e.g. the shape="square"
  strip); it now sits above its neighbours. Checked across every docs example with a badge (62): no count is
  covered any more.
- DocumentViewer: switching to a picture showed it for a moment at its full size with scrollbars, and the zoom
  at 100%, before it jumped to the fitted size; the picture now waits, invisible and without taking room,
  until its size is known, and the zoom shows once it is. Each file's zoom / rotation now reset as the file
  opens, so a picture that loads from the browser cache right away is no longer left hidden.
- Docs: the DocumentViewer example next to an approval form gives the viewer more room (the form panel
  starts at 32%, between 26% and 45%).
- Select, TreeSelect and Cascader with `showSearch`: the chosen value and the placeholder sat 2 px above
  the middle of the field (they lie over the search input but had a shorter line height); they are centered
  now, also in `<eui-select>`.
- ConfigProvider with a theme color: in dark mode, theme-colored text set through `--fg-primary` /
  `--fg-secondary` / `--fg-success` / `--fg-danger` (e.g. SlaBadge, colored icons and values) now uses the
  lighter shade, as without a theme color; it stayed the base color and was hard to read on dark
  backgrounds. theme.css sets `--eui-dark` (0 in light mode, 1 in dark mode) and `themeVars()` picks the
  shade with it.
- Tests: the Changelog page search test and the DiffViewer size-limit test no longer time out now and
  then when every test file runs at once (the search text is pasted in one go, and both get 20 s).

## [0.7.0] - 2026-12-18

### Added
- React only for now (Web Components, Vue and Blazor later):
  - Divider: a line between content, with an optional title (`orientation` / `titlePlacement`,
    `orientationMargin`), `type="vertical"` between inline items, `variant` (`solid`, `dashed`, `dotted`),
    `plain`, `size`.
  - Typography (`Typography.Text`, `.Paragraph`, `.Title`, `.Link`): text with `type` (secondary, success,
    warning, danger), `strong`, `italic`, `underline`, `delete`, `mark`, `code`, `keyboard`, `disabled`;
    `copyable` (copy button with its own text, icons, tooltips), `ellipsis` (rows, `expandable` /
    `collapsible`, `suffix`, a tooltip with the whole text), `level` 1–5 for Title.
  - Segmented: a row of options with a sliding marker (`options` as text or `{ label, value, icon, disabled }`,
    `block`, `vertical`, `size`, `shape`); native radios inside, so arrow keys and forms work.
  - Flex: a flex box with `vertical`, `wrap`, `justify`, `align`, `gap` (`small`, `middle`, `large` or px),
    `flex`, `component`.
  - List (`List.Item`, `List.Item.Meta`): `dataSource` + `renderItem`, `header`, `footer`, `bordered`,
    `split`, `size`, `itemLayout="vertical"`, `grid` (columns per screen width), `loading`, `pagination`
    (also server paging with `total`), `loadMore`, `locale.emptyText`.
  - Affix: keeps its content in view while the page (or `target`) scrolls, `offsetTop` / `offsetBottom`,
    `onChange`.
  - SelectionBar: the selected count and bulk actions (`actions` with `confirm`, `danger`, Promise =
    spinner), "Select all N", "Clear" (also Esc); `placement` `top` (above the list) or `bottom` (floating).
    Table shows it by itself with `rowSelection.actions` (gets the keys and rows), `barPlacement`,
    `selectAll`, `barExtra`.
  - CommandPalette: a command search opened with Ctrl+K / Cmd+K (`hotkey`), `items` in groups with icons,
    descriptions, keywords and shortcuts, `search` for results from the server (debounced, stale answers
    dropped), full keyboard use; `CommandPalette.shortcutKeys()`.
  - Form `draft`: keeps unsent values in the browser (localStorage, or your own `storage`) while the user types,
    offers them back next time ("Continue draft" / "Discard", or `restore: 'auto'`), clears after submit or reset;
    `exclude`, `maxAgeDays`, `debounce`, `onRestore` / `onDiscard` / `onSave`. `Form.DraftStatus` shows
    "Saving…" / "Draft saved".
  - DocumentViewer: previews attachments inside the page (PDF in the browser's own viewer, pictures with zoom
    and rotate, text files), a tab strip for several files, download, open in a new tab, full screen, `extra`.
    `javascript:` URLs are never loaded; `data:` URLs only for pictures and PDFs.
  - Charts: Scatter (with `sizeField` bubbles, `colorField` series, `labelField`, `quadrant` lines), Treemap
    (grouped `{ name, children }` data, squarified tiles) and Sankey (`sourceField` / `targetField` /
    `weightField`, `nodeAlign`; cycles are left out). Hover or arrow keys for the values; a hidden data table
    for screen readers.
  - SCurve: running plan against running actual over time, as a share of the total (`unit="percent"`) or as
    amounts; `cumulative`, `total`, a today line, a summary ("Behind by 4.4%", `tolerance`), `locale`
    (id_ID: Rencana, Realisasi, Hari ini, Terlambat, Lebih cepat, Sesuai rencana).
    `sCurveFromTasks(tasks, { step, today, label })` makes its rows from Gantt tasks (with an optional
    `weight`); `sCurvePoints` and `sCurveStatus` give the numbers without the chart.
  - SCurveSchedule: a project time schedule with the S-curve drawn over its table. Nested work items
    (`children`, numbered I / A / 1 / a), weight from `weight`, `value` (value / total value) or an item's own
    `plan` cells; `step` week or month; `holidays` columns with an upright label and no plan; `actual` per
    period with the cumulative and deviation rows; a `today` line; the left columns and the header stay in
    place while scrolling; groups open and close (click the name, or one icon button for all;
    `expandedRowKeys`, `defaultExpandedRowKeys`, `onExpandedRowsChange`) and a closed group shows the sum of its
    items per period; prints in full; `exportable` downloads the numbers as .xlsx. `scheduleLayout`
    gives the numbers without the table.
    Progress reports per item (`ScheduleItem.progress`, % done per period) fill a Progress column and
    orange actual cells under the planned ones, and give the project actual. `deviationAlert` colors the
    deviation Watch / Critical (default: the critical-contract rule). `forecast` draws the pace so far on to
    the expected finish (earned schedule) and names the date. `baseline` shows an earlier plan as a faint
    curve and row; `milestones` mark payment stages on the curve scale and key days; `actualCost` /
    `budget` add the earned value line (SPI, CPI, estimate at completion). Hovering a period shows its
    numbers; a total weight other than 100% is flagged. An item's own `plan` with a weight is a ratio
    scaled to that weight. Core: `scheduleForecast`, `scheduleEarnedValue`, `deviationLevel`,
    `criticalContractLevel`, `baselineCumulative`, `milestoneReach`.
    The Excel download is a report sheet: title and subtitle (`exportable: { fileName, title, subtitle }`),
    the colors of the table, totals and running totals as formulas, the summary under the table, frozen
    header and left columns, A3 landscape (`scheduleXlsxSheet`). `fit` scales the whole schedule down to
    its container instead of scrolling (e.g. on an A3 sheet in PrintLayout).
    `editable` edits the schedule in place: click an item's cell (or its Progress cell, also from the
    keyboard) for a dialog with its weight, start and end period, and its progress at the end of a period;
    drag the blue cells to move the work, or their ends to change the dates. `onItemsChange` gets the new
    items. Core: `updateScheduleItem`, `setProgressAt`, `shiftScheduleDate`.
  - `writeXlsx` cell styles: a cell can be `{ value, formula, style }` with bold / italic, color, fill, size,
    alignment, wrap, indent, rotation, border and number format; a sheet can have `freeze`, `merges`,
    `rowHeights` and `page` (paper, orientation, fit to width). Plain values work as before.
  - PrintLayout: `size="A3"`. The sheet always shows the light theme (`eui-light`), also when the page is
    dark; put the `eui-light` class on any element to keep it light.
  - AppHeader `subHeader`: a second row under the header for anything (a Breadcrumb, the page title, tabs),
    sticky with it; new parts `bar` and `sub`. Without it the header is unchanged.
- Button `hold` (React, Web Components, Vue, Blazor): press and hold before the click goes through, for
  actions that are hard to undo. `hold={1000}` (ms), `true`, or settings: `duration`, `direction` (`right`,
  `left`, `up`, `down`, `center`), `color`, `release` (`reset`, `pause`, `drain`), `holdingText` (with
  `{percent}` / `{seconds}`, or a function in React), `vibrate`, `onStart`, `onCancel(percent)`,
  `onProgress(percent)`. Works with the pointer and by holding Enter / Space; new part `hold`. Web
  Components: `hold` attribute (number or JSON) and `hold-start`, `hold-cancel`, `hold-progress` events;
  Blazor: `Hold` (`ButtonHold`, or a number) and `OnHoldStart`, `OnHoldCancel`, `OnHoldProgress`.
- Compare `handle` (React, Web Components): shows the round handle with arrows again (see Changed).
- SwipeAction (React): the ref has `swipeOut(side)`, which flies the content out to that side and runs its
  outer action as a long swipe does, e.g. for Approve / Reject buttons outside the row.
- Core: `Button/hold.js` (`holdSettings`, `createHold`, `holdFillStyle`, `holdText`), `compareMotion` in
  `recipes/compare.js`.
- Core: `recipes/divider.js`, `recipes/typography.js`, `recipes/segmented.js`, `recipes/flex.js`,
  `recipes/list.js`, `Affix/affix.js`, `recipes/selection-bar.js`, `CommandPalette/command.js`,
  `recipes/command-palette.js`, `Form/draft.js`, `DocumentViewer/viewer.js`, `recipes/document-viewer.js`,
  `Chart/chartShapes.js` (`squarify`, `treemapLayout`, `sankeyLayout`, `bubbleRadius`, ...), `Chart/sCurve.js`, `Chart/sCurveSchedule.js`, `recipes/s-curve-schedule.js`. Locale texts for
  the new components in id_ID and en_US.
- `npm run size -- --components`: the gzip cost of each React component on its own, largest first (`--json`
  to save it).
- CI: the accessibility check also runs every demo in the dark theme.
- Docs: an "On this page" outline beside the content on wide screens (built with Anchor): each component on
  the page, its examples and its API, with the part being read marked while scrolling.
- SCurveSchedule: the Excel export now includes a native Excel S-curve chart (plan and actual weight per
  period as columns, cumulative plan, actual and original plan as lines on a 0–100 % axis). It reads the
  sheet's own rows, so it redraws when numbers are edited; the actual line stops at the last reported period.
  `exportable={{ chart: false }}` leaves it out. New locale key `chartTitle`.
- Core: `xlsxChart()` and `XlsxSheet.charts` for native column and line charts in `writeXlsx`;
  `scheduleXlsxSheet` option `chart`.
- Blazor: fields work with `EditForm`: `@bind-Value` validates the field on change and shows
  `status="error"` while it has validation messages (Input family, Select incl. `@bind-Values`, DatePicker,
  RangePicker).
- Blazor: `IEuiDialogs` service (registered by `AddEssentialUI()`) with `ConfirmAsync`, `InfoAsync`,
  `SuccessAsync`, `WarningAsync`, `ErrorAsync` and `ShowAsync`, returning the answer as `Task<bool>`.
- Blazor: `EuiTable` `CacheData` reuses the rows' and columns' JSON while the same `DataSource` and
  `Columns` objects are passed (large lists, parents that re-render often); `Refresh()` writes them again.
- Web Components, Vue and Blazor: Checkbox (+ CheckboxGroup), Radio (+ Radio button, RadioGroup), Switch,
  InputNumber, Tooltip, Spin, Empty and Pagination:
  - Web Components: `<eui-checkbox>`, `<eui-checkbox-group>`, `<eui-radio>`, `<eui-radio-button>`,
    `<eui-radio-group>`, `<eui-switch>`, `<eui-input-number>` (native form fields, keyboard, cancelable
    `change`), `<eui-tooltip>` (hover / focus / click, placement with flip, delays, controlled `open`,
    `aria-describedby`, Esc), `<eui-spin>` (size, tip, delay, nested mask, fullscreen), `<eui-empty>` (image
    presets, description, footer slot), `<eui-pagination>` (size changer, quick jumper, simple mode,
    cancelable `change`).
  - Vue: the same as components, with `v-model:checked` (checkbox, radio, switch), `v-model` (groups,
    InputNumber as a number or null), `v-model:open` (Tooltip), `v-model:current` / `v-model:pageSize`.
  - Blazor: `EuiCheckbox`, `EuiCheckboxGroup`, `EuiRadio`, `EuiRadioButton`, `EuiRadioGroup`, `EuiSwitch`,
    `EuiInputNumber` (`decimal?`) with `@bind-Checked` / `@bind-Value` and EditForm validation; `EuiTooltip`
    (`@bind-Open`), `EuiSpin`, `EuiEmpty`, `EuiPagination` (`@bind-Current`, `@bind-PageSize`).
- Message for Web Components, Vue and Blazor: `message.success / info / warning / error / loading` with a
  stacking container, returning a close handle you can also await; Blazor `IEuiMessages` service.
- Web Components Table: cell content via `slot="cell-{rowKey}-{columnKey}"`; expandable rows (`expandable`,
  `expandedRowRender` or `slot="expanded-{rowKey}"`, `expand` event); summary rows (`summary`,
  `slot="summary"`); resizable columns (`resizable`, `column.resizable` / `minWidth`, `column-resize`
  event, keyboard accessible); `exportFile('csv' | 'xlsx', filename, options)`. Vue: named slots for cells
  and expanded rows.
- Blazor `EuiTable`: `TableColumn<TItem>.CellTemplate`, `ExpandedRowTemplate`, `ExpandRowByClick`,
  `DefaultExpandedRowKeys`, `Summary` / `SummaryContent`, `Resizable`, `TableColumn.Resizable` / `MinWidth`.
- Blazor: `EuiSelectOf<TOption, TValue>`, a select with typed values (int, long, Guid, enums, string, ...;
  trim / AOT safe) with `@bind-Value` / `@bind-Values` and EditForm validation.
- Core: each component's English texts can be imported alone from `locale/en_US/<Component>.js` (`enUS` is
  unchanged; `npm run gen:locale` writes both). Shared recipes for Checkbox, Radio, Switch, InputNumber,
  Spin, Empty, Tooltip and Message (React uses them too; same classes).
- Web Components: `loadIcons()` loads the full icon set ahead of time.
- LoadingBar `percent`: real progress (0-100) when it is known, e.g. files loaded out of all. The bar follows
  it at one steady pace (no rush at the start, no jump at the end), creeps slowly while it waits, fills the
  rest within half a second when done, and reports `aria-valuenow`. Core `approach()` / `finishMs()`.
- SCurveSchedule zoom: `zoom` / `defaultZoom` / `onZoomChange` / `zoomable` / `zoomLevels` (default 50–200 %)
  scale the period columns. Toolbar buttons (−, the % to reset, +, fit to width), Ctrl/⌘ + `+` / `-` / `0`,
  and Ctrl/⌘ + wheel zooming around the pointer. The curve, today line, milestones, tooltip and cell
  dragging stay aligned at every level; narrow columns shorten their dates and month names (numbers stay
  in the cell's title and for screen readers). Zoom is not used with `fit`, when printing, or in the Excel
  export. Core `Chart/scheduleZoom.js`.
- SCurveSchedule `legend`: in the toolbar (default), above or below the table, or a box over the curve in a
  chosen corner (`{ position: 'overlay', corner }`), or hidden; clicking an entry hides / shows its curve
  (`aria-pressed`; `interactive: false` for plain text).
- SCurveSchedule `summary`: the progress summary above or below the table, with chosen pieces (`items`:
  progress, level, finish, earnedValue), or drawn by the app with `render(info, node)`. New parts
  `summary`, `legend`, `legend-item`; new types `ScheduleCurve`, `ScheduleLegendOptions`,
  `ScheduleSummaryItem`, `ScheduleSummaryInfo`, `ScheduleSummaryOptions`. New demo "Legend and summary".
- Docs: a progress bar along the top of the window while a page's examples load (real progress: examples
  loaded out of all). If they fail, a message with "Try again" and "Reload the page" replaces the
  placeholders; after a new deploy the open tab reloads once by itself to get the new files.
- Web Components, Vue and Blazor: Form, Popover, Popconfirm, Dropdown, Notification, Steps and Breadcrumb:
  - Web Components: `<eui-form>` / `<eui-form-item>` (layouts, label columns or width, required marks,
    rules validated on change or blur, `finish` / `finish-failed` / `values-change`, form methods such as
    `validate`, `resetFields`, `setFieldsValue`, `scrollToField`; size / disabled / variant handed to the
    fields inside); `<eui-popover>` (title / content slots, hover / focus / click / contextMenu triggers,
    placement with flip, arrow, controlled `open`) and `<eui-popconfirm>` (icon, description, okType /
    okButtonProps, `showCancel`, cancelable `confirm` and async `onConfirm` with a loading OK button,
    `cancel`, focus on OK, Esc cancels); `<eui-dropdown>` / `<eui-dropdown-button>` (icons, dividers,
    groups, submenus, hover / click / contextMenu triggers, selectable and multiple, full menu keyboard with
    typeahead); `notification.open / success / info / warning / error / destroy / config` (placements,
    actions, update by key, pause on hover or focus, optional progress bar; `message` and `notification`
    share one toast engine); `<eui-steps>` (bar / numbered / dots, clickable with keyboard, `percent`) and
    `<eui-breadcrumb>` (cancelable `navigate` for routers, item menus via `<eui-dropdown>`).
  - Vue: `EuiForm` (v-model of the values; methods on a template ref) / `EuiFormItem`, `EuiPopover`,
    `EuiPopconfirm` (`@confirm` may return a promise), `EuiDropdown` / `EuiDropdownButton`
    (`v-model:open`, `v-model:selectedKeys`), `EuiSteps` (`v-model:current`), `EuiBreadcrumb`, and the
    `notification` export.
  - Blazor: `EuiForm` (layout inside your EditForm, or renders it from `Model` / `EditContext`) and
    `EuiFormItem` (`For` shows that field's messages and the `[Required]` mark); `EuiPopover`,
    `EuiPopconfirm` (`Func<Task> OnConfirm` with loading); `EuiDropdown` / `EuiDropdownButton`
    (`DropdownItem` menus, `OnSelect` with key path, `@bind-Open`, `@bind-SelectedKeys`); `IEuiNotifications`
    (button and card callbacks, update in place); `EuiSteps` (`@bind-Current`); `EuiBreadcrumb`
    (`OnNavigate`, `OnMenuSelect`).
  - Core: recipes for form, popover, dropdown, notification, steps and breadcrumb; React uses them too (same
    classes; notification cards also get `motion-reduce:transition-none`).
- Web Components Table `virtual`: only the rows in view are drawn (tens of thousands of rows), with
  `{ rowHeight, overscan }`, `scroll.y` 480 by default, `aria-rowcount` / `aria-rowindex`; the focused row
  stays drawn while scrolled out.
- Blazor `EuiTable`: `OnExpand`, `@bind-ExpandedRowKeys`, `OnColumnResize`, `@bind-ColumnWidths` and
  `ExportAsync` (CSV / Excel).
- Web Components `<eui-input-number>`: `formatter` / `parser` properties and `format="thousands"` with
  `group-separator` / `decimal-separator`; a formatted field posts the plain number. Blazor `Format`,
  `GroupSeparator`, `DecimalSeparator`.
- Web Components `<eui-switch>`: `slot="checked"` / `slot="unchecked"` content (Blazor `CheckedContent` /
  `UncheckedContent`). `<eui-checkbox-group status="error">` marks every checkbox invalid (Blazor `Status`,
  shows EditForm errors).
- Web Components `<eui-pagination show-total="{from}-{to} of {total}">`; the nav and page field names are
  localized (new Pagination locale keys `ariaLabel` / `pageLabel`). Blazor `ShowTotal` / `ShowTotalTemplate`.
- SCurveSchedule `hiddenCurves` / `defaultHiddenCurves` / `onHiddenCurvesChange`: which curves are hidden,
  controlled from outside; the legend follows them.

### Changed

- Compare: by default only the divider line shows; the round handle with arrows no longer covers the
  content. The line itself is dragged (a clear strip along it) and takes the keyboard focus; `handle` brings
  the round handle back. When the position jumps (buttons, a controlled `value`, arrow keys) the divider
  glides to it; while dragging or with `trigger="hover"` it stays under the pointer.
- SwipeAction: tapping the outer action of a side with `fullSwipe` flies the content out first, as a long
  swipe does, then runs it.
- Modal: the enter animation also rises a little, and open / close take 250 ms (was 200 ms).
- Modal.confirm / info / success / warning / error (React and Web Components): Esc only closes the dialog,
  as Cancel does (`onCancel` runs). It no longer runs `onOk` when there is no Cancel button, and it waits
  while `onOk` is pending.
- Vue: `v-model` on EuiInput, InputPassword, InputSearch and Textarea is fully controlled: text the app
  rejects or changes is put back.
- Vue: every component takes its events from its element, so wrappers and elements can't drift apart.
- Web Components: element props are resolved once per change instead of on every read (faster pointer, click
  and table handlers).
- Web Components: the bundle carries only the English texts of the elements it contains, not the whole
  English pack (about −5.7 kB gzip), and only the icons the elements draw; `icon="name"` with any other
  name loads the full icon set on demand (`dist/essential-ui-wc-icons.js`, next to the bundle; also copied
  to the Blazor static assets), about −11 kB gzip. Until it has loaded, an unknown name shows an empty
  icon; Alert and Tag no longer fall back to the X icon for a name that doesn't exist.
- Blazor `EuiModal` / `EuiDrawer`: a one-way `Open` (no `OpenChanged`) acts only when its value changes;
  re-renders with the same value no longer reopen a modal the user closed (set false, then true).
- Vue: docs recommend `v-model:open` for Modal and Drawer; a dev-only warning when one bound with a
  one-way `:open` closes itself.
- CI: the Web Components bundle budget is 130 kB gzip (was 104) for the fixes and the new elements in this
  release (the dist bundle carries every element: 129.7 kB with Form, Popover, Popconfirm, Dropdown,
  Notification, Steps, Breadcrumb and table virtual scroll).
- Signature: undo takes back only the strokes of the current session, and its button is hidden while there
  is nothing to undo.
- SCurveSchedule: the tooltip leaves out hidden curves. In a box too narrow for the timeline, the left
  columns scroll with it instead of covering every period.

### Fixed

- Button: an icon after the text in the label (e.g. `Sort <ChevronDownIcon />`) dropped to a second
  line; it now sits on the same line, centered, with the button's gap.
- BottomSheet, Drawer and Modal: the enter animation now plays every time they open (it was skipped, e.g.
  on a second opening or in browsers without `@starting-style`); BottomSheet rises from the bottom, Drawer
  slides in from its side. Web Components Drawer and Modal too.
- SwipeAction: a rounded row (e.g. a card) keeps its corners while swiped; the action behind it reaches under
  the content, so its rounded corners show no gap.
- Splitter: panels now shrink and grow with their container. Before, they kept the sizes measured first, so a
  Splitter that got narrower ran past its edge.
- Barcode: the error text for a value that can't be encoded was hard to read in the dark theme (contrast
  3.4:1); it now uses the lighter danger color there.
- Docs, dark theme: the "custom look" demos of AdminLayout, AISuggestion, ApprovalFlow, ApprovalInbox,
  Input, Pagination, QRCode and SlaBadge had text too faint to read (their own `text-primary`,
  `bg-primary text-white` or light page background had no dark variant). The dark-theme accessibility check
  in CI, added on 2026-12-11, failed on these from the start; all demos now pass in both themes.
- CI: the size budgets for Button (6 → 8 kB gzip) and Table (52 → 54 kB) are raised on purpose for Button
  `hold`, which had made the build job fail since 2026-12-17.
- Fixed from the 2026-12-18 audit:
  - Table: sorting orders Date values by time; NaN and invalid Dates sort last like empty cells, also in
    descending order.
  - Table CSV export: dates are written as local `YYYY-MM-DD` (plus `HH:mm[:ss]` when not midnight) instead
    of UTC, an invalid Date becomes an empty cell instead of stopping the export, and values containing the
    chosen separator (e.g. tab) are quoted.
  - Table: ending a column resize by lost pointer capture or by unmounting restores the cursor and removes
    the drag listeners.
  - ImportWizard: UTF-8 and UTF-16 (LE / BE) files with a byte order mark are read correctly.
  - LineItems: amounts round the same way as `roundAmount` (half away from zero, without float noise), so
    LineItems and TaxSummary agree (1.005 → 1.01, -2.5 → -3).
  - `writeXlsx`: empty, reserved ("History") and duplicate sheet names are fixed up; NaN, Infinity and
    invalid dates are written as empty cells; text that looks like `_xHHHH_` survives a round trip; text
    over 32,767 characters is cut. `readXlsx` reads ISO date cells and empty text cells (null).
  - SCurveSchedule Excel export: totals use range sums, so schedules with thousands of items stay under
    Excel's 8,192-character formula limit.
  - DatePicker: `parseISO` / `toISO` handle years below 100 (0050 no longer becomes 1950).
  - `formatCountdown`: `SSS` shows the milliseconds zero-padded to 3 digits (5500 → "500").
  - Button hold: the percent reaches 100 only when the hold completes; the fill style clamps progress.
  - Modal, Drawer, BottomSheet: changing `keyboard`, `mask` or `dismissible` while open no longer steals
    focus from inputs, briefly releases the scroll lock, or makes Esc close the dialog instead of a popup
    opened inside it.
  - Modal.confirm and friends: OK pressed again while `onOk` is pending no longer runs it a second time.
  - DocumentViewer: `data:` URLs hidden by tabs or control characters are blocked, and text files are shown
    in a sandboxed frame.
  - CommandPalette: an inline `search` function runs even while the parent re-renders, and results of an
    older query can't be picked while a newer one is loading.
  - Form `draft`: the last changes are saved when the form unmounts or the page is hidden, a pending save
    stays under its own key when `key` changes, and `restore: 'auto'` calls `onRestore` once in StrictMode.
  - SwipeAction: a long swipe no longer runs its action after the row is unmounted, and a fast swipe
    settles where the finger was released.
  - Select: clearing a single select stores the same empty value it reports to onChange.
  - Compare: with `trigger="hover"`, dragging the handle calls onChange once per move instead of twice.
  - Segmented: the thumb follows option label changes even when the number of options stays the same.
  - Splitter: a collapsed panel stays collapsed when other panels are added or removed.
  - Affix: changing `target` moves the scroll listeners to the new scroll area.
  - Vue: `EuiButton` emits `hold-start`, `hold-cancel` and `hold-progress`.
  - Vue SSR: plain-data object props (items, options, dataSource, …) are written as JSON attributes, so
    Tabs, Select, Table and Anchor are no longer empty in server-rendered HTML.
  - Web Components: `show()` on a modal or drawer rendered with `open="false"` opens it.
  - Blazor: `EuiModal` / `EuiDrawer` follow the element when it closes itself and raise `OpenChanged`, so
    setting `Open` to true again reopens them.
  - DocumentViewer: a `blob:` / `data:` PDF is read before it is shown unsandboxed; a file named or typed
    PDF that is really a page is not shown and gets no "open in new tab" link. Remote PDFs depend on the
    server's Content-Type (documented).
  - Splitter: the first pointer move counts even when it arrives in the same batch as the press.
  - Docs: the example placeholders could stay forever when loading failed (e.g. an open tab asking for files
    removed by a new deploy); a failed load was also kept in the cache, so going back did not help.
- Fixed from the second bug hunt (2026-12-18), each with a test that failed before:
  - KanbanBoard: due dates are compared with the local day, so cards no longer miss "overdue" early in the
    morning east of UTC; a press cancelled by the browser (touch scroll) or cut off by unmount no longer
    opens the card on the next tap.
  - PullToRefresh: a failed `onRefresh` no longer shows the done state or leaves an unhandled rejection; the
    done timer is cleared on unmount.
  - EditableGrid: pasting `-Rp2.500,00`, `(Rp2.500)` or `−2.500` gives a negative number; the Enter / Tab /
    Esc that confirms an input-method word no longer ends the cell edit.
  - Scheduler: slot times stay on wall-clock time on daylight saving days.
  - PrintLayout: printing keeps what is drawn on canvases (e.g. Signature).
  - Signature: undo no longer clears a signature that came from outside, and brings back a saved signature
    drawn over.
  - LineItems: summary percentages use the locale decimal separator (12,5%).
  - CurrencyInput: pasting "Rp 1.250.000,50" into a field without decimals gives 1250000 (was 125000050).
  - TagInput, AutoComplete, Select (search), Input / Input.Search: the Enter that confirms an input-method
    word (Japanese, Chinese, …) no longer adds a tag, picks a suggestion or option, or fires onPressEnter /
    onSearch. The same for Web Components `<eui-input>` and `<eui-select>`.
  - Input: the clear button puts focus back in the field.
  - ColorPicker: the HEX field keeps what you type; "abc" is no longer expanded to "aabbcc" mid-typing.
  - Upload: dropping several files without `multiple` adds only one, like the file dialog.
  - Cascader: with a custom `showSearch.filter` / `limit`, the first highlighted result matches the list, so
    Enter picks it.
  - DatePicker: screen readers announce the day highlighted with the arrow keys (`aria-activedescendant`).
  - SCurveSchedule: the curve no longer drifts off the columns after a zoom change when the system asks for
    reduced motion; the overlay legend leaves no scrollbar gap at its corners when printed.
  - Web Components: `<eui-date-picker>` and `<eui-range-picker>` go back to their starting value on a form
    reset, in both the field and the posted value; `<eui-checkable-tag>` follows the `checked` attribute
    again after a click (Blazor `Checked`); `<eui-config-provider>` keeps the app's own inline style and
    properties set before the element was defined.
  - Web Components: renaming the `slot` attribute of content already slotted moves it to its new slot.
- Fixed from the visual check of every demo (375 / 1280 px, light / dark; new `npm run qa:visual`, which
  looks for console errors, failed requests, overflow, cut-off labels and overlapping controls):
  - InputOTP: the boxes get narrower instead of overflowing when the row is wider than its container (e.g.
    8 boxes on a phone).
  - Input and InputNumber (also Web Components): with addons, the field gets narrower on small screens, so
    the addons stay in view.
  - FlowDiagram: in a narrow editor, the issues badge moves below the toolbar instead of covering its
    buttons.
  - Charts: a chart no longer keeps its container wide after the window gets narrower.
  - Docs: overflowing or overlapping demos at 375 px (Carousel, Cascader, DatePicker, Input, InputNumber,
    InputOTP, Upload, LineItems, DocumentViewer, Tooltip placement grid).
- Fixed from the known-issues round (2026-12-18), each with a test that failed before:
  - Web Components: `<eui-modal>` and `<eui-drawer>` with `keyboard="false"` no longer swallow the Esc key
    (the page's own Esc handlers get it, the dialog stays open); switching `keyboard` while open takes effect
    at once. Core `openOverlay` `keyboard` also accepts a function, read on every key press.
  - Web Components: when the active tab of `<eui-tabs>` leaves `items`, it falls back to `default-active-key`
    if that tab exists, else to the first enabled tab.
  - Web Components: `<eui-table virtual>` keeps the visible rows in place when rows above them turn out
    taller or shorter than estimated.
  - Blazor `EuiTable`: every resized column is reported, also one with no `Key` and no `DataIndex`
    (`col-{index}`), and `@bind-ColumnWidths` keeps its width; the table renders without `IJSRuntime`
    registered (e.g. an app's own test renderer); only `ExportAsync` needs it and gives a clear error
    without it. New `Virtual`, `VirtualRowHeight`, `VirtualOverscan`.
  - Signature: when `value` changes quickly, an older image that finishes loading late is no longer drawn
    over the newer one (or over an empty pad after clearing).
  - EditableGrid: if the parent removes the row being edited, the edit is dropped silently instead of
    crashing on Enter, blur or a click; when rows above it are removed, the edit stays on the same row.
  - Carousel: removing slides no longer leaves the track on an empty spot; it rests on the last slide.
  - SCurveSchedule: with `maxHeight`, printing shows the whole table (the limit goes through the CSS
    variable `--schedule-max-h` instead of an inline style).
  - Tree: a branch opened because it leads to a search match can be collapsed (and reopened) while the
    search is active; a new search opens it again.
  - DatePicker.RangePicker: screen readers hear the day the arrow keys move to (`aria-controls`,
    `aria-activedescendant`), as in DatePicker.
  - DatePicker and RangePicker: repeating weekday names (e.g. `S M T W T F S`) no longer cause duplicate-key
    warnings.
  - Rate (core `stepValue`): a fractional value such as 3.7 steps from the star it shows (whole or half)
    instead of to 4.7.
  - Transfer (docs): ticks stay when the search changes, and the move button moves every ticked item,
    including ones the search hides; this is now written down. TreeSelect: Backspace inside the open tree
    was checked and does not remove a tag (regression test added).
  - Table `virtual` (React): rows above the view measured taller or shorter than guessed no longer make
    the visible rows jump; the scroll position moves with them, as in `<eui-table virtual>`.
  - Tabs (React): a tab sets `aria-controls` only when its panel is in the page, so screen readers are no
    longer pointed at a pane that was never opened or was destroyed.
  - Docs: the Progress and Radio demos give every progress bar and radio group a name (`aria-label`).

### Known issues

Still open in this release (from the audits of 2026-12-18).

- Web Components, Vue, Blazor: 35 of the React components exist there; the other 79 (Menu / layout, Upload,
  TimePicker, the business components, ...) are React only.
- Web Components Table: no arrow-key row navigation; with `virtual`, pagination still applies (use
  `pagination: false`). Blazor `EuiTable` works out which rows are on the browser's page only from `change`
  events.
- New Web Components elements vs React: Tooltip doesn't pass `id` / `aria-*` to the bubble, Blazor takes one
  `Trigger` (also Dropdown and Popover); Blazor Pagination has no `ItemRender` (the element builds its
  buttons in the browser on every page change, and Blazor Server can't answer from .NET in time); Message `icon` takes a node
  only (no icon name) and Blazor `MessageOptions` has no `OnClick`; RadioGroup has no `status`.
- Form (Web Components, Vue, Blazor): no FormDraft, no `dependencies` / `shouldUpdate`; `valuePropName` is
  detected, not set; native inputs don't follow the form's `disabled`; the method is `scrollToField()`
  (`scrollToFirstError` is the prop). Blazor `EuiForm` does not add `DataAnnotationsValidator` itself.
- Dropdown / Popover / Breadcrumb (Web Components): labels and titles are text, or DOM nodes set from
  JavaScript (no `popupRender`); no per-item `onClick` (use `select`); a hover-trigger dropdown opens from
  the keyboard with ArrowDown / Enter / Space, not on focus (as in React). Blazor: a notification action's
  `@onclick` can't be cancelled (use `CloseOnClick = false`).
- The new Form, Popover, Popconfirm, Dropdown, Notification, Steps and Breadcrumb elements are tested in
  happy-dom only; not yet checked by eye in a real browser.
- Apps that bundle the Web Components themselves still get the whole icon set (only the dist file loads it
  on demand).
- Vue: one-way `:open="true"` can't reopen a modal the user closed (Vue sees no change); use `v-model:open`.
- SCurveSchedule: zoom scales the period columns only (row height and font stay, on purpose).
- Accessibility warnings (`npm run a11y -- --warnings`, about 270, no errors): Select, TreeSelect and
  AutoComplete set `aria-controls` while the popup is closed; tables in EditableGrid, PrintLayout,
  Descriptions, ThreeWayMatch, VendorScorecard and Table have no name option; progress bars and radio
  groups in the templates have no name; `<eui-tabs>` always sets `aria-controls`. Text over gradients can't
  be measured by the check and needs a look by eye.
- SCurveSchedule Excel chart: not yet opened in real Excel / LibreOffice (only checked by XML tools); the
  `SUMIF` path for very large schedules with progress is unverified in LibreOffice.

## [0.6.0] - 2026-12-10

### Added
- Background (React, Web Components `<eui-background>`, Vue `EuiBackground`, Blazor `EuiBackground`): a
  decorative background behind its children. Patterns (`dots`, `grid`, `lines`, `plus`, `waves`), twinkling
  `stars`, a `gradient`, a glow from the top (`spotlight`), soft color spots (`mesh`) or blurred, slowly swaying
  spots (`aurora`); `colors` (theme names, preset names or CSS
  colors), `size`, `opacity`, `fade` (top, bottom, edges, center), `grain`, `animated`, `speed`, `angle`.
  Plain CSS: nothing is loaded, the layers ignore the mouse and screen readers, movement stops when the OS
  asks for reduced motion, and a color that is not a plain color (`url()`, quotes, `;`) is ignored.
- Core: `recipes/background.js` (`backgroundLook`, `backgroundColor`).
- Docs: a "Background" page in the layout group with four examples.
- CodeBlock (React, Web Components `<eui-code-block>`, Vue `EuiCodeBlock`, Blazor `EuiCodeBlock`): code with
  syntax colors and a copy button; `items` puts several versions in tabs (arrow keys, Home, End), `title`,
  `lineNumbers` (or the first line's number), `highlightLines` (`[2, 5]` or `'2, 4-6'`), `wrap`, `maxHeight`,
  `variant` (`dark`, `light`), `onCopied`, `locale` (id_ID: "Salin kode", "Tersalin"). The code is always shown as
  text; the small built-in highlighter knows js, ts, jsx, tsx, html, xml, vue, razor, css, json, csharp and bash.
- Core: `CodeBlock/highlight.js` (`highlightCode`, `codeLines`, `codeLanguage`, `lineSet`, `dedentCode`) and
  `recipes/code-block.js` (classes, `copyText`).
- Docs: a "Code Block" page in the data display group with four examples.
- Anchor (React, Web Components `<eui-anchor>`, Vue `EuiAnchor`, Blazor `EuiAnchor`): links to the sections of a
  long page. The section being read is marked while the page (or `getContainer` / `container`) scrolls, and a
  click scrolls there smoothly (instantly with reduced motion); `direction` (`vertical` with sub-links,
  `horizontal`), `affix` (sticky), `offsetTop` (`affix-top` in the elements: `offsetTop` is a built-in DOM
  property), `targetOffset`, `bounds`, `getCurrentAnchor`, `onClick` / `navigate` (cancelable), `onChange`,
  `replace`, `updateHash` (off for hash routers), `locale` (id_ID: "Di halaman ini"). Only same-page `#id`
  links are taken over; other links stay plain links.
- Badge.Ribbon (React `Badge.Ribbon` / `Ribbon`, Web Components `<eui-ribbon>`, Vue `EuiRibbon`, Blazor
  `EuiRibbon`): a label on the top corner of a card that sticks out past its edge with a folded corner;
  `text` (or `slot="text"` content), `color` (theme, preset or plain CSS color; anything else falls back to
  primary; the text color keeps 4.5:1), `placement` (`end`, `start`). Core: `recipes/ribbon.js`. Docs: on the
  "Avatar, Badge & Tag" page with two examples.
- Radar chart (React): several measures side by side, one spoke per category (`xField`), one shape per series
  (`colorField` / `seriesField`); `smooth` closed curves, `area` / `areaOpacity`, `point`, `gridShape`
  (`polygon`, `circle`), `yAxis`, and the shared chart props (legend toggling, `meta`, colors, loading). Hover or
  the arrow keys read a spoke's values; the data is also a hidden table for screen readers. Core:
  `Chart/chartRadar.js`. Docs: on the "Charts" page with two examples.
- Compare (React, Web Components `<eui-compare>`, Vue `EuiCompare`, Blazor `EuiCompare`): two versions of the
  same view stacked (a map or aerial photo, a video, a revised document before and after) with a divider to
  slide between them; both layers keep the same size and position so they line up exactly. `before` / `after`
  (slots `before` / `after`, Blazor `BeforeContent` / `AfterContent`), `value` / `defaultValue` / `onChange`
  (Vue `v-model`, Blazor `@bind-Value`), `layout` (`horizontal`, `vertical`), `trigger` (`drag` by the handle,
  `hover` follows the pointer), `step`, `beforeLabel` / `afterLabel` (fade when the divider covers them),
  `height`, `locale` (id_ID: "Posisi pembanding"). The handle is a slider for the keyboard (arrows, PageUp /
  PageDown, Home, End) and screen readers. Splitter is unchanged: it shares space between different panels.
  Core: `Compare/compare.js` and `recipes/compare.js`. Docs: a "Compare" page in the data display group with
  three examples.
- Core: `Anchor/anchor.js` (`anchorId`, `flatAnchors`, `activeAnchor`, `scrollToAnchor`, `writeHash`) and
  `recipes/anchor.js`.
- Docs: an "Anchor" page in the navigation group with three examples. The docs pages now show their code in
  the CodeBlock component (guides, "Use in other frameworks", "Show code").

### Fixed
- Splitter: the collapse arrows on a divider were hard to hit; a click a little off them landed on the drag
  grip and started a resize instead. The arrows are larger (with a wider invisible target), sit 12px from the
  grip, and always show on touch screens (no hover there).

### Security
- Blazor (.NET 10): `Microsoft.AspNetCore.Components.Web` 10.0.16, which brings the fixed
  `Microsoft.Extensions.Validation` (ASP.NET Core denial-of-service advisory GHSA-rqwp-67g9-2w53).

## [0.5.0] - 2026-12-09

### Added
- Chat (React): a conversation window with message bubbles (yours on the right), day dividers, runs of one
  sender, delivery state (sending, sent, delivered, read, failed with Retry), quoted replies, files and picture
  previews, clickable links, "is typing", older messages on demand (`hasMore` / `onLoadMore`, the view keeps its
  place), an "Unread messages" line (`unreadFrom`), a "new messages" button while reading further up, and a
  composer (Enter sends, Shift + Enter for a new line, attach files, a rejected `onSend` Promise keeps the text).
- Conversations (React): the list of chats beside a Chat, with last message, time, unread counter, pinned and
  muted marks, online dot, search, and arrow-key moves.
- Web Components: `<eui-chat>` (events `send` with `waitUntil`, `retry`, `load-more`) and `<eui-conversations>`
  (events `change`, `search`).
- Vue: `EuiChat` and `EuiConversations` (`v-model:activeKey`).
- Blazor: `EuiChat` (`ChatMessage`, `ChatAttachment`, `ChatMessageStatus`; `OnSend`, `OnRetry`, `OnLoadMore`)
  and `EuiConversations` (`ConversationItem`, `@bind-ActiveKey`, `OnSearch`).
- Core: `Chat/chatUtils.js` with the logic of both (`groupMessages`, `dayLabel`, `clockTime`, `listTime`,
  `matchConversations`, `pinnedFirst`, `linkSegments`, `countText`), and the classes React and the elements share
  (`recipes/chat.js`, `recipes/avatar.js`: Avatar's gradients and initials now come from core).
- Docs: a new "Chat" page in the business group, with four Chat examples and one Conversations example.
- Page templates (docs, ready to copy): a new "Common pages" group with master data (list, Drawer form, deactivate,
  Excel import), an approval inbox for every document type, a report (grouped table with subtotals, chart, Excel
  export, print preview), users and permissions (role × module matrix), an audit log (before / after comparison),
  and sign-in, forgot password and error pages; the purchasing group gains a purchase order made from approved
  requests, goods receipt with partial deliveries, a vendor quotation comparison and a vendor profile. The shared
  template frame now sets the Indonesian component texts for every page in it.
- Theme colors `skeleton` / `skeleton-dark` (CSS `--color-skeleton` / `--color-skeleton-dark`) for loading
  placeholders: Skeleton, Card `loading`, Statistic `loading`, AISummary while it streams and the Image placeholder
  all use them, and they are clearly visible now (before: 6–10% black, hard to see on white). The docs show
  skeleton demo cards while the examples load instead of empty grey boxes.
- Theme tokens `badgeSize` / `badgeFontSize` (CSS `--badge-size` / `--badge-font-size`, defaults 18px / 11.5px),
  tuned for the default font; change both when you use another font.
- Core package: 119 public types exported by name from the package root (for example `TaxResult`, `MenuItem`,
  `LocalePack`, `Filter`, `FilterField`), for `import type { ... } from '@klaveriuzent/essential-ui-core'`.

### Changed
- Project layout (no change for apps): every npm package has its own `build` script and keeps its build tools in
  `packages/<package>/scripts/` (the Web Components Vite config moved to `packages/wc/vite.config.js`); the root
  `npm run build:*` commands stay the same. The Node flags for reading the TypeScript sources live in one place
  (`scripts/run-source.mjs`). Tests are grouped by what they test: `tests/core`, `tests/react` (with `render/`),
  `tests/wc`, `tests/vue`, `tests/docs`, `tests/tooling` and `tests/types/<package>`.
- React package entry: the font is now loaded by the CSS entries (`style.css` and `tailwind.css` @import it)
  instead of the JavaScript entry. The JavaScript entry imports no CSS any more, so plain Node can import it
  (server rendering with a bundler that leaves packages external, tests); apps that load one of the two CSS files
  as documented see no difference.
- React package: internal module paths (`@klaveriuzent/essential-ui/components/...`, `/lib/...`) are closed in the
  exports map. They were never documented and had no types; the main entry and the per-component entries
  (`@klaveriuzent/essential-ui/Button`) stay.
- Repository layout: the React package moved from the repository root to `packages/react` (its own
  `package.json`, README and build), next to the core, Web Components, Vue and Blazor packages. The package name
  (`@klaveriuzent/essential-ui`), its import paths and CSS files stay the same, so apps change nothing. The root is
  now a private project folder (docs site, scripts, tests, MCP server); `npm run build:lib` writes
  `packages/react/lib/` and `packages/react/types/`, and `npm run pack:lib` still creates the `.tgz` in the root.
- The core package is written in TypeScript (strict). The published package ships compiled JavaScript and type
  declarations in `lib/`; import paths stay the same. Several types are more precise than before: loose values
  are `unknown` instead of `any`, helpers that pass rows or items through keep the caller's own type, and binary
  data (zip, xlsx) is `Uint8Array<ArrayBuffer>`.
- The Web Components and Vue packages are written in TypeScript (strict) too, published the same way (`lib/`).
  The element props are typed in the element classes themselves, and the build checks them against each element's
  `static props`. No `any` is left in their public types:
  - Web Components: `<eui-select>` callbacks (`filterOption`, `optionRender`, `tagRender`, column `render`) get the
    option as `SelectOption` and accept a callback typed with the app's own option type; `locale` of select, date
    picker and range picker is typed from the locale packs; a modal's `okButtonProps` / `cancelButtonProps` are
    `EuiButtonProps`. Table rows (`dataSource`, `detail.record`) are `unknown` (cast to your row type, or type your
    callbacks with it).
  - Vue: every event handler gets its real detail type (for example `EuiSelect` `@change` gets
    `SelectChangeDetail`), and the v-model of select, date picker and range picker has the type of the element's
    value (`string | null` for a date).
  - Each element lists its events and their detail types (`static events`), checked against the events it fires.
- `<eui-config-provider>` is in `HTMLElementTagNameMap`, so `document.querySelector('eui-config-provider')` is typed.
- The React package is written in TypeScript (strict) too. Its published types (`types/`) are now written by tsc
  from the components themselves instead of from the docs tables, and contain no `any` (before: about 220):
  - Every component has an exported props type (`ButtonProps`, `TableProps<T>`, `FormProps<V>`, ...), and the
    part, item and helper types too, for `import type { ... } from '@klaveriuzent/essential-ui'`.
  - Components that pass app data are generic: Table, EditableGrid, Tree, TreeSelect, Transfer, LineItems,
    KanbanBoard, Select, AutoComplete, Cascader, the charts, SchemaForm, ImportWizard and others take the app's row,
    item or option type, so `render`, `onRow`, `optionRender` and similar callbacks see it.
    `Form.useForm<V>()` / `FormInstance<V>` type the values.
  - ConfigProvider `components` presets are checked per component (a misspelled preset prop is an error).
  - Renamed types: the EditableGrid column is `EditableGridColumn` (was `ColumnProps`), the Table column
    `TableColumn` (was `Column`), the Column chart props `ColumnChartProps`, the Form rule `FormRule` (was
    `Rule`); `BaseProps` gave way to `PartProps<Part>`. `InputTextAreaProps` still works as an alias of
    `TextAreaProps`.
  - Stricter where the component needs a value: `TabItem.key`, the `key` of a clickable sidebar menu item,
    `BudgetMeter.List` item `key` and `SlaBadge` `deadline` are required; chart field props (`xField`,
    `yField`, ...) are required where the chart cannot draw without them, and typed as keys of the row.
  - Input takes a `ref` to the native `<input>`.
- Core package types are more precise, so the React components need no casts on them (36 fewer):
  - `CONFIRM_ICONS` and `ALERT_TYPES` are readonly literal types.
  - Locale packs: `ApprovalInbox.sla` takes SlaBadge texts and `ApprovalInbox.reasonModal` takes ReasonModal
    texts (they were typed `undefined`), and `Scheduler.lang` is a known key. New types `LocaleLinks` and
    `WithLocaleLinks`.
  - `CascaderOptionType` is an interface whose `children` have the option's own type (`this[]`): an option type
    whose children are a different type no longer fits.
  - Select: `SelectColumn.render` is a method and its `key` also accepts `bigint`; `flattenOptions` keeps the option
    type, and `SelectOptionGroupOf<O>` is new. AutoComplete: `normalizeOptions` / `filterOptions` keep the option
    and input types.
  - FlowDiagram: `FlowRoute` and `FlowClip` are generic (same defaults), and `removeNode`, `duplicateNode`,
    `disconnectNode`, `copyNodes`, `copySelection` and `pasteNodes` return the app's own node, link, group and note
    types.
  - SchemaForm: `SchemaField` has `placeholder`, `help` and `text`; a rule's `message` is a string, its `validator`
    is `(rule, value) => unknown` (a promise still works), and `len` / `min` / `max` / `whitespace` are typed;
    `fieldRules` returns `FormRule[]`.
  - ImportWizard `templateSheet()` returns `XlsxSheet`; EditableGrid `displayCell` needs only the column's `type`,
    `format`, `precision` and `options`.
- Docs, READMEs, the site description and the MCP server instructions all describe ESSENTIAL UI the same way: a UI
  library for business apps, in React, Web Components, Vue and Blazor (before: "a set of React components", "UI kit"
  or "component kit" in different places). General statements no longer speak of React alone: "over 90 components"
  (the React package has all of them, the others follow), the introduction's technology table lists every package
  platform, and React stays named only where a sentence is about the React package.

### Fixed
- Badge counts (also inside Tabs, NotificationCenter and every framework layer): the digits now sit exactly in
  the middle of the pill. Their text box is trimmed to the digits (cap height to baseline) and the size is tuned
  so the browser's whole-pixel baseline rounding lands on the center at 100%, 125%, 150% and 200% screen scale
  (before: up to half a pixel low). Digits have equal width.
- SmartFilter: a query that names a select field without options (for example options still loading) no longer
  throws.
- VendorScorecard: a rise with decimals ("+1,5") keeps its plus sign in number locales that write a decimal comma.
  The `change` text now gets the change as a number and, as a second argument, the formatted number:
  `change(delta, text)`; texts written for one argument keep working.
- FlowDiagram paste: a clip from outside (clipboard, hand-built) may leave out nodes, links, groups or notes, and
  links or group members that point at steps outside the clip are left out instead of breaking the paste.
- `<eui-card tools>`: a tool name that is a built-in object member (`"toString"`, `"constructor"`) is skipped like
  any unknown name instead of breaking the card's render.
- `<eui-range-picker required>`: when the end date is the empty one, the browser's "fill in this field" now
  focuses the end date instead of the start date.
- readXlsx: a sheet without a name in the workbook is called `Sheet1`, `Sheet2`, ... by its position instead of
  `undefined`.
- Scheduler: with a `title` that is an element, the grid's accessible name no longer reads "[object Object]".
- Signature: a canvas without a 2D context (some test or locked-down browsers) no longer throws; it just does not draw.
- Checkbox inside a Checkbox.Group without a `value` no longer adds `undefined` to the group's value.
- AISummary sources: every source gets its own React key. Before, all text sources shared one key (`"false"`), and
  two sources with the same title shared one too, so React could drop or mix them up when the list changed.
- Dropdown.Button: `className` and `style` go on the whole button group. Before, they landed on the wrapper of the
  arrow button only.
- Statistic.Countdown no longer accepts `precision`, `groupSeparator` and `decimalSeparator` in its type: they never
  changed anything, the countdown text comes from `format`.
- Upload: the internal flag that Upload.Dragger sets is no longer part of the public `UploadProps` type.
- React package size: the built-in icons are marked pure, so an app's bundler drops every icon it does not use.
  Before, any component pulled in all 247 icons: an app using only Button shipped 74 kB (minified), now 17 kB.
  `npm run size` checks what typical imports cost (gzip budgets per case) and runs on CI.
- New checks on every CI run: every docs demo is rendered on the server (no window / document) and inside React
  StrictMode, where it must mount and unmount without errors and leave no listeners, timers, portals or scroll lock
  behind; and `npm run smoke` packs the four npm packages, installs them in a throwaway app, and checks plain Node
  imports, server rendering (React and Vue), strict TypeScript (bundler and nodenext), Vite builds with every CSS
  entry and the package contents, also with the lowest supported React (19.0) and Vue (3.4).
- The accessibility check of every demo (`npm run a11y`) now blocks CI on any error (it was report-only).
- Dropdown with `trigger="hover"`: unmounting it within the open or close delay no longer throws from a leftover
  timer.
- Breakpoints (`useBreakpoint`, Grid, Space, Descriptions): the screen size listeners are removed when the last
  component using them unmounts, instead of staying for the life of the page.
- Web Components type declarations: a side-effect import between modules (`import './button.ts'`) is written as
  `.js` like the others, so tools that do not map `.ts` to `.d.ts` read them.
- Core and Web Components READMEs: the type declarations are in `lib/` (they said `types/`).
- ApprovalInbox no longer overflows its container on phones: its column may shrink below the width of the tab bar
  and search box.
- VendorScorecard.Compare: the visually hidden "best" texts stay inside the table's scroll box instead of widening
  the page on phones.
- Docs: VendorScorecard.Grade has its API table.
- Docs API tables match the React props again: missing props added (for example Modal.confirm `okType` /
  `okButtonProps` / `okCancel` / `afterClose`, NotificationCenter `title` / `maxHeight`, notification `type`, Upload
  `method`, the Table locale texts, Form.Item `getValueFromEvent`, the `aria-label` of several fields), wrong rows
  corrected (BottomSheet `getContainer` type, TimePicker.RangePicker steps, DiffViewer part names listed as props),
  and old prop names (`destroyOnClose`, `dropdownRender`, Steps `type: 'default'`, Timeline `variant: 'default'`)
  mentioned where their current name is. A new test (`tests/docsApi.test.js`) reads the props types with the
  TypeScript compiler and fails when a table and the code disagree.
- Docs: the Tabs `type` default is `'pills'` (the docs table said `'line'`).

## [0.4.0] - 2026-12-07

### Added
- Credits to Claude Opus 5.5 (Anthropic) in the README and on the Introduction page.
- A test that guide pages never repeat the page title or description the docs frame already shows.
- Docs: a Changelog page (`#/changelog`) drawn from CHANGELOG.md with the kit's own components (latest version,
  release date and counts, filter by kind of change, search, a link to each GitHub release page), and a
  changelog button in the docs header. The MCP server's `get_guide("changelog")` returns CHANGELOG.md.
- README (both languages): a prominent link to the online docs, quick links, status badges (CI, docs deploy,
  release, license, activity, issues and pull requests), the package architecture as a diagram, a quick start
  per framework, and a security contact.
- `@klaveriuzent/essential-ui-vue`: ESSENTIAL UI for Vue 3, Vue components (`EuiButton`, `EuiInput`,
  `EuiTable`, ...) over the Web Components for the 18 ported components. `v-model` on fields (per
  keystroke, `.lazy` on change), selects and pickers, plus `v-model:open` (modal, drawer: a close request
  updates the state, and with an `@ok` listener the app closes after saving), `v-model:activeKey`,
  `v-model:checked`, `v-model:collapsed` and `v-model:selectedRowKeys`; named slots (`#title`, `#extra`,
  `#footer`, tab keys) become element slots; events are emitted with `(detail, event)`. A plugin
  (`app.use(EssentialUI, options)`) registers every component and passes its options to `configure()`;
  `confirm` / `info` / `success` / `warning` / `error` are exported too. Types generated from the
  components (props with their allowed values, events, `v-model`). Plain props are written as attributes,
  so server-rendered HTML (Nuxt) already carries them; no `compilerOptions.isCustomElement` needed. Docs:
  a Vue column in the support matrix, a Vue tab under "Use in other frameworks", the Vue guide now uses the
  package; the MCP server answers `framework: "vue"` with the Vue usage, props, `v-model` and events.
- Web Components: properties set on an element before it is defined (a framework rendered the tag before
  the element script loaded) are now picked up when the element upgrades, instead of hiding the
  element's own properties.

### Changed
- GitHub Actions updated to their Node 24 versions (still pinned to commit SHAs).

## [0.3.0] - 2026-12-07

### Added
- `@klaveriuzent/essential-ui-wc`: ESSENTIAL UI as Web Components (`<eui-*>`), plain custom elements with
  no framework and no dependency besides the core. Light DOM, so Tailwind classes, `classNames` and
  `data-slot` CSS reach every part; content written inside an element is slotted into the right part
  and keeps working when Angular, Vue, Svelte or Blazor update it. Fields post with native forms
  (Razor Pages, Laravel, Django). Strict-CSP safe (no innerHTML, no style attributes), safe to import
  during server rendering, typed for strict TypeScript (`HTMLElementTagNameMap`). First elements:
  button, tag, checkable tag, badge, alert, card, tabs, input (password, search), textarea, select,
  date picker, range picker, table, modal (+ confirm / info / success / warning / error), drawer, plus
  `configure()` and `<eui-config-provider>`. One-file bundle and prebuilt CSS for pages without a bundler.
- `Klaveriuzent.EssentialUI.Blazor` (NuGet): typed Razor components over the Web Components for .NET 8
  and 10: enums for choices, `EventCallback<T>` events, `@bind-Value` / `@bind-Open` / `@bind-ActiveKey`
  and more, generic `EuiTable<TItem>` / `EuiSelect<TOption>` with source-generated JSON (trimming / AOT
  safe), every render mode including static SSR. Built with warnings as errors and the trimming / AOT
  analyzers on; render tests without test packages.
- Class recipes in the core for Button, Tag, Badge, Alert, Card, Tabs, Input, Select, DatePicker,
  Table, Pagination, Modal, Drawer and the checkbox / radio box: the React components and the Web
  Components draw the same classes.
- Docs: a "Frameworks & Packages" guide (which package for which stack, setup and an example for React,
  plain HTML, ASP.NET Razor Pages / MVC, Blazor, Angular, Vue, Svelte, Laravel and Django, the element
  conventions, a support matrix and the package status), and a "Use in other frameworks" block on every
  component page that has a Web Component / Blazor version.
- MCP server: detects the app's stack first; `get_component` takes a `framework`, new
  `get_framework_guide`, `list_components` shows and filters support per framework, `scaffold_page`
  says plainly that it writes React only.
- `readXlsx` / `unzip` options for limits (`maxRows`, `maxCols`, `maxCells`, `maxEntryBytes`,
  `maxTotalBytes`, `maxEntries`); SchemaForm `allowFieldProps`.

### Security
- Link URLs from data can no longer run script: `javascript:` / `vbscript:` (and `data:` for links)
  are blocked in the Web Components and Blazor (`setAttrs`, core `safeUrl`) and `data:` in the React
  Button; `target="_blank"` links get `rel="noopener noreferrer"`.
- Table CSV export neutralises spreadsheet formulas (`=`, `+`, `-`, `@`, tab, CR) in text cells.
- A crafted .xlsx can no longer freeze or crash the tab: row / column / cell and decompression limits,
  only the needed zip entries are inflated, and a linear scanner replaces regexes that were quadratic
  on unclosed tags.
- CommentThread mentions: a long comment full of `@` no longer freezes every reader (40k characters:
  16 s before, under 0.1 s now). DiffViewer no longer allocates gigabytes for two large, very
  different texts (it shows a short "too large to compare" note).
- SchemaForm: path lookups ignore `__proto__` / `constructor` / `prototype`; `field.props` that could
  send files elsewhere or add handlers (`action`, `headers`, `withCredentials`, `customRequest`,
  `on*`) are dropped unless `allowFieldProps` is set; a schema is documented as trusted code.
- LineItems / TaxSummary: a negative discount can no longer raise the total unnoticed; numeric strings
  count as numbers instead of 0. KanbanBoard cover URLs are escaped for CSS. The Upload demo previews
  images in the page instead of opening uploaded SVGs in a new tab.
- Blazor Table / Select events return the server's own rows / options, looked up by key, never the
  copies the browser sends.
- MCP `scaffold_page`: text from the request is always written as string literals (no code injection,
  apostrophes and line breaks keep the code valid); the server no longer stops on non-object messages.
- GitHub Actions: the release runs in two jobs (build with a read-only token, publish without running
  project code, in the `release` environment), Pages permissions are per job, every checkout drops the
  token, actions are pinned to commit SHAs with Dependabot updates.

### Changed
- `npm test` runs `tests/*.test.js` (the Web Components tests run with the render tests).
- The docs header and the Getting Started file names show the package version from package.json.

## [0.2.0] - 2026-12-07

### Added
- `@klaveriuzent/essential-ui-core`: a second package with everything that does not depend on React,
  as plain ES modules with no dependencies: the theme (`theme.css`, `tailwind.css`), class merging
  (`tw`, `cx`), the customization helpers (`slots`, `mergeProps`), field class recipes, icon shapes,
  locale packs, overlay / focus / breakpoint helpers and the business logic (tax, terbilang, approval
  matrix, filters, schema forms, flows, xlsx). It is the base for the planned Web Components, Vue,
  Svelte and Angular layers. Type declarations are generated from JSDoc and checked against strict
  TypeScript (`skipLibCheck: false`). The React package depends on it and re-exports the same helpers.
- GitHub Releases: pushing a version tag also creates the Release page from this changelog.
- `ConfigProvider`: app-wide texts (locale), field size / disabled / variant, and theme colors.
- Page templates in the docs: purchase request list, detail and form pages, a purchasing
  dashboard, and a settings page, each a full page inside AdminLayout, ready to copy.
- `npm run visual`: screenshot every demo in light and dark mode and compare with baseline images
  (`--update` to accept changes); HTML report with baseline / current / diff.
- `npm run a11y`: accessibility check of every demo (accessible names, alt text, duplicate ids,
  tab order, keyboard reach, aria references, roles, WCAG AA text contrast).
- `CHANGELOG.md` and `RELEASING.md`.
- GitHub Actions: CI (lint, tests, docs and library build, accessibility check), docs site on
  GitHub Pages, and a Release workflow that publishes a tagged version to GitHub Packages.
- `DOCS_BASE` sets the docs site's public path (default `/`), so it can be served from a sub-path.
- `SchemaForm`: a form built from a JSON schema (sections, conditions, read-only mode, custom widgets).
- `ApprovalMatrix`: editor for approval rules per amount band and document type, and
  `resolveApprovalMatrix()` that turns a document into ApprovalFlow steps.
- `TaxSummary` with `computeTax()` (PPN, DPP, PPh withholding) and `AmountInWords` with `terbilang()`
  (Indonesian and English).
- `LineItems` `summary={false}` hides its total rows; `Radio.Group` and `Checkbox.Group` take their
  name from the Form.Item label (or `aria-label`).
- Component render and interaction tests (Vitest, `npm run test:render`), run by `npm test`.
- Per-component imports (`@klaveriuzent/essential-ui/Button`); the library is now one module per
  file, so apps only load what they use, and modules carry `'use client'` for server rendering.
- Page templates for five more divisions, each with three full pages: Finance (reimbursement claim,
  payment queue, budget dashboard), HR (leave list, leave form, HR dashboard), Sales (pipeline board,
  quotation, sales dashboard), Warehouse (stock list, stock count, transfer between warehouses) and
  IT & GA (helpdesk tickets, ticket detail, meeting room booking). The template frame (`Shell`) takes
  its app name, menu, user and notifications as props.
- `Table` and `Progress` accept `aria-label` / `aria-labelledby`.
- `TimePicker` and `TimeRangePicker` (24-hour values, typed input, steps, min / max).
- `Scheduler`: hour-by-hour schedule of resources (rooms, vehicles, people) for a day or a week,
  with slot selection by mouse or keyboard; the meeting room template uses it.
- `Table` `rowClassName`; `EditableGrid` column `cellStatus` and `required(row)` checked on empty cells.
- Charts take a value axis range (`yAxis`, Bar `xAxis`: `{ min, max, zero, nice }`); bar lengths
  always keep 0.
- `ThreeWayMatch.Badge` (`MatchBadge`) for table cells; `LineItems` `layout` with a stacked layout
  on narrow containers.

- Built-in icon set grows from 60 to 247 icons (exported with an `Icon` suffix); the docs and page
  templates use only built-in icons, so copying a demo needs no icon package.
- `ConfigProvider` `icons`: replace any icon drawn inside the components app-wide (also in popups,
  `message`, `notification` and `Modal.confirm`); `useIcons()` lets app components follow the same map.
- Customization layer: components take `classNames` / `styles` per part next to `className` /
  `style`, and mark their parts with `data-slot` (`card`, `card-header`, ...) for plain CSS. Your
  classes win over the built-in ones for the same property (`p-0` replaces the built-in padding).
  Every component has it, plus a ConfigProvider preset (sub-components under dotted keys such as
  `'Form.Item'`); `message` / `notification` take the same keys in their call config and `config()`.
- New render props and options found while doing it, among others: Select `optionRender` /
  `popupRender` / `tagRender` and option groups, DatePicker / Calendar `cellRender`, Table and
  EditableGrid column `onCell`, Modal `footer` as a function, Tabs `tabRender`, Form `requiredMark`
  / `labelWidth` / `itemClassNames`, Upload `itemRender`, Pagination `itemRender`, AppSidebar
  `menuItemRender`, Kanban `columnHeaderRender`, Scheduler `resourceRender` / `slotClassName`,
  ApprovalFlow / DocumentHeader / SlaBadge `statusMap`, ApprovalFlow `stepRender`, ApprovalInbox
  `itemRender`, LineItems extra `columns`, Button / Avatar / FloatButton any CSS `color`.
- `ConfigProvider` `components`: default props per component name
  (`{ Card: { variant: 'outlined' }, Button: { shape: 'round' } }`); the props where a component is
  used still win, classes and styles merge.
- `ConfigProvider` `theme`: `borderRadius` (scales every corner radius), `radiusSm` / `radiusMd` /
  `radiusLg` / `radiusXl`, and `spacing` (the spacing step: denser or roomier layouts).

### Fixed
- Form fields in the default horizontal layout collapsed to zero width on phones.
- `KanbanBoard`: Enter on a focused card opens it (`onItemClick`); Space still picks it up.
- `Calendar`: events on days of the neighbouring months keep full contrast.
- `DocumentHeader`: the document number wraps instead of being cut off on phones.
- Chart data tables for screen readers no longer widen narrow pages.

### Changed
- Sample data across the docs is industry-neutral (generic departments, items and branch locations).
- The package is now `@klaveriuzent/essential-ui`, MIT licensed, published to GitHub Packages.
- The package no longer ships source maps (about half the size).
- Minimum Node.js is 22.13 (Node 20 is no longer supported).
- Overlays (Modal, Drawer, Popover, Dropdown, Tour, Image preview, BottomSheet) render nothing on the
  server instead of failing.
- A user class now replaces the built-in class for the same CSS property everywhere (before, only
  some defaults such as margin or width were dropped).
- `style` lands on the outer element of fields (Input, TextArea, DatePicker, RangePicker, TimePicker,
  InputNumber, Checkbox, ...); it used to reach the native `<input>`. Use `styles.input` for that.
- Unknown props (id, aria-*, data-*) now reach the root element of every component; several used to
  drop them. Popover `className` lands on the whole bubble instead of its inner content box. Button
  wraps its text, icon and spinner in their own elements. Alert `closeIcon={false}` hides the close
  button even with `closable`.
- A ConfigProvider preset also reaches components used inside other components (the Spin in Table,
  the Buttons in a Modal footer), so an app-wide look applies everywhere.

## [0.1.0] - 2026-12-04

First version: a React component kit (Tailwind CSS v4) for business apps such as purchasing and
approvals, with bilingual (Indonesian / English) docs, a library build, and an MCP server for AI
assistants.

### Added
- **Components (2026-12-04):** 17 more components and three docs pages (Advanced Choices,
  Calendar, Documents & Labels):
  - Data entry: AutoComplete, TagInput, InputOTP (also `Input.OTP`), Rate, TreeSelect, Cascader,
    Transfer, ColorPicker.
  - Data display: Tree, Image with full-screen preview and PreviewGroup, Calendar, Watermark,
    QRCode (own encoder, SVG), Barcode (Code 128).
  - Layout and feedback: Splitter, FloatButton (with Group and BackTop), Tour.
- Slider (single value or range, marks, value tooltip), Carousel (scroll or fade, seamless loop,
  autoplay that pauses for hover / focus / reduced motion, swipe) and DiffViewer (text diff line by
  line with changed words marked, record diff field by field with number deltas).
- MCP server (`npm run mcp`) with `list_components`, `get_component`, `search_docs` and
  `get_guide`, plus a "Using with AI (MCP)" guide; bilingual README.
- FlowDiagram editor (menus, groups, notes, inspector, validation, multi-select, minimap),
  CommentThread, FilterBar, NotificationCenter, SlaBadge, RangePicker with presets, Countdown.
- KanbanBoard (styles, swimlanes), lookup Select with columns, Table groups with subtotals, CSV
  export and print, Card tools, Signature.
- Workflow components (ApprovalFlow, ReasonModal, LineItems, CurrencyInput) and component
  variants; charts (Column, Bar, Line, Area, Pie, Tiny) and loading components (Skeleton,
  LoadingBar).
- Admin layout demo pages (dashboard, items, vendors, purchase request, purchase order, reports,
  settings).
- Row / Col, Space, Spin, Empty, Result, Tag, message, notification; Table expandable rows,
  summary rows and fixed columns.
- Library build so other apps can install the kit (`npm run build:lib`, `npm run pack:lib`), with
  prebuilt CSS, a Tailwind entry and the theme tokens.
- Demo preview page and docs site with lazily loaded demos.

### Changed
- Dark mode pass across components, docs theme switch, header theme switch.
- Own default looks; redesigned message, notification, Breadcrumb, Descriptions, Result, choice
  controls, popups, Upload and picker panels.
- Linting moved to Oxlint; icons are built into the kit; hardened npm installs.

### Fixed
- Priority 1–3 UI bugs from the component audit; keyboard and screen reader improvements.

[Unreleased]: https://github.com/klaveriuzent/ESSENTIAL_UI/compare/v0.7.0...HEAD
[0.7.0]: https://github.com/klaveriuzent/ESSENTIAL_UI/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/klaveriuzent/ESSENTIAL_UI/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/klaveriuzent/ESSENTIAL_UI/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/klaveriuzent/ESSENTIAL_UI/releases/tag/v0.4.0
[0.3.0]: https://github.com/klaveriuzent/ESSENTIAL_UI/releases/tag/v0.3.0
[0.2.0]: https://github.com/klaveriuzent/ESSENTIAL_UI/releases/tag/v0.2.0
[0.1.0]: https://github.com/klaveriuzent/ESSENTIAL_UI/releases/tag/v0.1.0
