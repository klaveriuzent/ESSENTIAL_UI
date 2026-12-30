# Changelog

All notable changes to ESSENTIAL UI are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/) (see [RELEASING.md](RELEASING.md)).

## [Unreleased]

### Added
- Form.Item `dependencies` (React, Web Components `<eui-form-item dependencies='["start"]'>`, Vue): the names of the
  fields its rules read. When the user changes one of them, the field is checked again, so an end time is no longer
  left without an error when the start time moves past it. A shown error is checked at once, otherwise on leaving the
  other field; an empty field the user has not touched is left alone. Core: `formShouldRecheck` in `Form/rules.js`.
- notification (React): `showProgress` (per call and in `notification.config`), a bar along the bottom edge that shrinks
  until the card closes and holds with the timer, as the Web Components already had. New part `progress`.
- notification: texts `success`, `info`, `warning`, `error` (English and Indonesian), read by screen readers before the
  title ("Error: Sync failed").
- Drawer (React): `footer` can be a function that gets `requestClose`, for a Cancel button that closes like × does: with
  `dirty` it asks "Discard changes?" first. `onClose` then gets the trigger `'cancel'`.
- BottomSheet: `initialFocus` (`'panel'` as before, `'auto'` for the first field, or a function). Core: `holdPageScroll`
  and `touchScrolls` in `BottomSheet/sheetUtils.js`.
- Tiny: `decorative` hides the chart from screen readers and the Tab key, for a chart next to a number that says it all.
- Area, Line: the tooltip of a stacked chart ends with the total.
- Gantt: Home, End, Page Up and Page Down keys; hovering a week in the header shows its number and dates (locale
  `weekNumber`; core `weekNumber()`).
- Pie: Home and End keys, and a warning in the console when the data holds negative values (they have no slice).
- Pie: `onSliceClick` (click, or Enter / Space on the slice picked with the arrow keys) gets the slice with the categories
  behind it, also for "Other", e.g. to open a filtered list. Locale `clickHint`.
- Column, Bar: `referenceLine` draws one or more dashed lines at a fixed value, such as a target or a budget, with a label;
  also in the tooltip and the table caption. The axis grows to keep them in view.
- Scatter: `trend` draws the best-fitting straight line through all points, or one per series (`'series'`), with a sentence
  for screen readers (locale `trend`). Core: `linearTrend()` in `Chart/chartMarks.js`.
- Charts: locale key `Chart` also has `line`, `area`, `scatter`, `dualAxes`, `sCurve`, `waterfall`, `gantt`, `total` and `target`.

### Changed
- BottomSheet: at most 640 px wide and centered on a wide screen (it spanned the whole width).
  `styles={{ root: { maxWidth: 'none' } }}` brings the full width back.
- Drawer (all packages): without an own `height`, a top or bottom drawer leaves a strip of the page in view on a short
  screen, such as a phone on its side.
- Charts: legend buttons, "Show table" and the Treemap path links are at least 24 px high, 44 px on touch screens (they
  were about 16), so a chart with a legend is a little taller.
- Size budget of the React "everything" bundle raised from 580 to 585 kB (gzip) for the changes above.
- Gantt (Indonesian texts): "Pekerjaan" and "Tonggak" instead of "Tugas" and "Milestone".
- Button (React): a submit button inside a Form shows `loading` by itself while the Form waits for `onFinish`'s Promise,
  as `<eui-form>` already did. `loading={false}` turns it off.
- notification (all packages): a card is a group named by its type and title instead of `role="alert"` / `role="status"`,
  which some screen readers read twice. Errors still interrupt; a warning now waits its turn. The close button is named
  after its card ("Close PO approved" instead of "Close"). Tests that look for these roles or the name "Close" need an update.

### Fixed
- Templates, Booking ruang, and the room booking example of Scheduler: the end time is checked again when the start time
  changes, and in the template the start time when the date changes.
- notification (all packages): the close button is 24 px (was 20), with a 44 px tap area on touch screens and a visible
  focus ring.
- notification (Web Components, Vue, Blazor): the `showProgress` bar is thicker and, on warnings, dark enough to see; it no
  longer shows on cards that stay open. A card that closes is no longer read out again.
- Drawer (all packages): the close button is 32 px (was 28), 44 px on touch screens, with a visible focus ring; the footer
  keeps clear of a phone's home bar.
- Drawer (Web Components, Vue, Blazor): changing `mask` while it is open also switches the scroll lock, and the focus trap
  of a drawer that was opened with a mask, as in React.
- BottomSheet: on touch screens the close button, the resize button and the handle are 44 px; the sheet keeps clear of the
  notch of a phone on its side; a finger on the sheet no longer scrolls the page behind it on iOS.
- Line, Area, Scatter, Sankey, Tiny: numbers follow the number locale in the axis, tooltip and table (they were always
  English).
- Line, Area, Scatter, DualAxes, SCurve, Waterfall, Gantt: the default name for screen readers follows the locale.
- Line, Area, Scatter, DualAxes, SCurve, Pie, Radar, Treemap: hiding every series shows a message and "Show all series",
  as in Column and Bar, instead of an empty drawing.
- DualAxes: the `meta` formatter of `xField` is used on the axis, in the tooltip and in the table.
- Funnel: shows the empty state when every value is 0.
- Heatmap: reaching the chart with the Tab key marks the first cell at once.
- Tiny, Gantt: on touch screens the tooltip stays after a tap, until a tap outside the chart.
- Gantt: hovering a row no longer moves the row picked with the keyboard; Enter on a zoom button after picking a row
  changes the zoom instead of opening that row; the fold button is 24 px (was 20).
- Docs site: the notification examples, the form example of Drawer, and the titles and labels of the Line, Area, Tiny and
  Gantt examples are in Indonesian; the Gantt example uses the built-in Indonesian texts.

## [0.8.2] - 2026-12-30

### Changed
- SelectionBar: the confirm button of an action with `confirm` repeats the action's label ("Delete") instead of "OK".
  An own `okText` still wins.
- `npm run qa:visual` starts a fresh browser for every 40 runs and tries demos that did not load once more. Before, one
  browser did all runs, slowed down and stopped answering, so the last demos were not checked.

### Fixed
- Tabs (all packages): a tab bar with almost no room (for example beside a wide search box on a phone) no longer shows and
  hides its scroll arrows without end. In React this stopped the page with "Maximum update depth exceeded".
- ApprovalInbox: where it is narrow (a phone, or a side panel on a wide screen) the search box has its own line above the
  tabs. Before, it left no room for the tabs, and the component could fail to show at all.
- ApprovalInbox: the approve and reject buttons of a row are 44 px on touch screens, and the checkbox of a row is read as
  "Select PR-0012" instead of only the number (new text `selectOne`).
- Image: a small thumbnail shows only the eye icon on hover instead of a cut-off "Preview", and the hover layer is dark
  enough for its white text on light photos.
- Image, Waterfall: fades stop with the system setting "reduce motion" on.
- ExtractReview: a rejected field is no longer faded, so its text keeps enough contrast; it is still struck through and
  has its "Rejected" tag.
- ApprovalFlow: the avatar of a waiting step is grey but no longer see-through, so its initials can be read.
- DiffViewer: a changed field has a pencil icon instead of a pale yellow dot.
- Typography: the copy button beside a cut Paragraph or Title is centered on the last line and keeps its distance from the
  "more" button. Before, it was squeezed and sat too low.
- Rate: no more warning in the console about hints that the keyboard cannot reach; the hints of its stars belong to the
  slider, which takes the focus and shows them.
- Docs site: the approval inbox template no longer scrolls sideways on phones, the button of the CommandPalette search
  example fits on phones, and the state switch of the ExtractReview example has a name for screen readers.
- Docs site: the SelectionBar examples and the time left in the first ApprovalInbox example are fully in Indonesian instead of mixing in English texts.
- `npm run a11y`: when the docs site itself loads slowly it is tried again and then reported as skipped, instead of
  stopping the run and losing the results of all demos.

## [0.8.1] - 2026-12-29

### Changed
- With the system setting "reduce motion" on, loading spinners turn slowly (one turn in 3 seconds) instead of at full
  speed, so they still read as loading (Spin, Card, Timeline, PullToRefresh and others). Spinners that stopped before, as
  in Button and Upload, still stop.
- Indonesian texts: DiffViewer says "Isian" instead of "Field", and ThreeWayMatch names the order columns "Pesanan
  pembelian (PO)" instead of "Purchase order".
- Docs site: pages open faster. An example is drawn when it comes near the screen instead of all at once, the guides and the
  changelog load when they are opened (the first download is about half as large), and long changelog sections show
  their first changes with a button for the rest.
- `npm run a11y` also focuses every text field of every demo, and the search box of the docs site, and measures the
  contrast of the text and the placeholder in that state (rule `focus-contrast`).

### Fixed
- CommandPalette: the placeholder of the search field has enough contrast (4.5:1) in both themes.
- Docs site: the placeholder of the search box has enough contrast in both themes.
- `npm run test:unit` no longer hangs when the MCP server answers too late on a busy computer: the test in
  `tests/tooling/mcp.test.js` now always stops the server it started, so it fails after 15 seconds and the run goes on.
- Popconfirm (all packages): `okButtonProps.loading` no longer hides the spinner of the OK button while an async
  `onConfirm` is pending.
- Popover (all packages): a click popover closes when Tab takes the focus out of it and its trigger. Focus that a click
  or the app moves does not close it.
- Tooltip and hover Popover (all packages): one that keyboard focus opened stays open when the pointer passes over it and
  leaves; it closes when the focus leaves, or with Esc.
- Collapse: when `activeKey` closes a panel that holds the focus, the focus moves to the panel's title instead of being lost.
- SwipeAction: a swipe starts only on a clearly sideways drag, so slanted scrolling no longer moves the row.
- PullToRefresh: a drag inside a nested scroll area that is scrolled down scrolls that area and no longer starts a pull.
- BudgetMeter: the legend of a budget that is passed shows "Over budget Rp X" without a minus sign.
- Chat (all packages): "is typing…" is no longer announced by screen readers each time it appears; it can still be read.
- Tag: `color="secondary"` has one text color in dark mode instead of two that conflict.
- Chat (Web Components, Vue, Blazor): after a send without `waitUntil` the focus goes back to the text box instead of
  staying on the disabled Send button.
- Badge (all packages): a number above `overflowCount` is read as "more than 99 new" instead of "99+ new". An own `count`
  text still gets "99+".
- Image: the flip buttons of the preview say whether they are on (`aria-pressed`).
- ReasonModal: the description describes the dialog, and the quick reasons are a group named "Common reasons".
- Conversations (all packages): the title names the list for screen readers.
- Drawer (all packages) and BottomSheet: a long title wraps instead of being cut off.
- TaxSummary: an amount no longer breaks between the currency and the number on narrow screens.
- QRCode: a code wider than the screen shrinks to fit it instead of overflowing.
- `npm run a11y` starts a fresh browser for every 15 demos, tries demos that did not load once more, and fails when some
  still did not. Before, they were skipped and the run could pass without checking them.

## [0.8.0] - 2026-12-28

### Upgrading
- **No export and no React prop was removed.** Most changes are behaviour and looks, so check the points below in
  an app that comes from 0.7.0. The full lists are under Added, Changed and Fixed.
- **TypeScript, Image:** `alt` is now required (`alt=""` for a decorative picture); an image without `alt` gets no
  preview.
- **Form:** fields are checked when the user leaves them and on submit, not on every key press.
  `validateTrigger="onChange"` (Web Components `validate-trigger="change"`) keeps the old timing. A failed submit
  now shows a list of the errors above the fields (`errorSummary={false}` hides it), and a form with required fields
  shows the line "Fields marked * are required" (`requiredHint={false}` hides it).
- **CurrencyInput:** a value outside `min` / `max` is no longer cut to the limit on blur. It stays, with an error
  message, and Enter does not submit the form. Check the value again on the server, or with a Form rule.
- **LineItems:** the price can no longer be negative, and a quantity of 0 or less is marked as an error
  (`validate={false}` turns the marks off).
- **Upload:** `maxCount` above 1 refuses extra files instead of dropping the oldest ones.
- **DatePicker, Calendar:** with a locale, dates show in its format (id_ID `25/12/2026`) and the week starts on its
  first day. Values are still `YYYY-MM-DD`; Calendar's `firstDayOfWeek` still wins.
- **InputNumber:** with a locale, the decimal separator follows it (id_ID `2,5`). The value stays a number.
- **Message, Notification:** they stay longer. Messages stay at least 10 seconds (was 3) and errors until closed;
  info and success notifications stay 10 seconds (was 4.5), errors, warnings and cards with buttons until closed. At
  most 3 messages and 5 notifications show at once. Set `duration` and `maxCount` for the old behaviour.
- **Alert:** the type icon shows by default (`showIcon={false}` hides it), and only `error` has `role="alert"`; the
  other types have `role="status"`.
- **Table, List:** the pager shows "1–10 of 125" by default (`showTotal: false` hides it).
- **Space:** a horizontal row wraps by default (`wrap={false}` keeps one line).
- **LoadingBar:** shows after 200 ms (`delay={0}` shows it at once).
- **CodeBlock:** without `wrap`, long lines wrap on screens under 640 px (`wrap={false}` never wraps).
- **Modal:** full screen on narrow phones by default (`fullScreenOnMobile={false}` keeps the box).
- **Callbacks that run at another time:** Popconfirm calls `onCancel` for Esc, a click outside and a click on the
  trigger (without an argument); Tabs calls `onEdit` before the active tab moves; KanbanBoard calls `onChange` once
  when a card moved with the keyboard is dropped; Statistic.Countdown calls `onFinish` at mount when the deadline has
  already passed.
- **SwipeAction:** a long swipe no longer runs a `danger` action by itself; set `fullSwipe` to allow it.
- **ThreeWayMatch:** accepting a variance beyond the tolerance asks for a reason, given to `onAccept` as a fourth
  argument.
- **ExtractReview:** fields with low confidence need a decision before `onSubmit` runs (`requireReview="none"` turns
  this off).
- **ApprovalMatrix:** the move up / down buttons of the bands are gone; bands follow their amounts.
- **Own CSS and tests:** some markup and names changed. Disabled tabs use `aria-disabled` instead of `disabled`;
  AppSidebar parents and items without `href`, and Collapse titles, are `<button>`; Timeline is an `<ol>` and plain
  Descriptions a `<dl>`; the Steps and Timeline lines are filled with `::after`. Buttons and fields have clearer
  names ("Apply" instead of "OK" in the Table filter, "Remove <text>" instead of "Close" on a Tag), so tests that
  look for the old text need an update. Screenshots will differ: field borders, focus rings, chart colors and touch
  sizes changed.
- **Bundle size (gzip):** Table is about 78 kB (was about 54), the form fields 39 kB (was about 27), everything
  577 kB (was about 420) and the Web Components bundle 169 kB (was about 132). An app only pays for the React components it imports.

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

- Table: three states of the body, so "loading", "could not load", "no data yet" and "nothing matches the
  filters" no longer look alike (React, Web Components, Vue, Blazor).
  - Loading with no rows yet shows placeholder rows (as many as a page, at most 5) instead of a spinner over
    an empty table that read "No data"; the table gets `aria-busy` and screen readers hear "Loading data".
    Rows already shown keep the spinner over them while new data loads.
  - New `error` (true or the reason; Web Components: bare attribute or text, Blazor `Error` /
    `ErrorMessage`) replaces the rows with "The data could not be loaded", the reason and a Reload button:
    React `onRetry` (the button is left out without it), the `retry` event in Web Components and Vue,
    `OnRetry` in Blazor. Filters and sorting stay.
  - When the filters hide every row, the body says "No rows match the filters" with a Clear filters button
    (resets the column filters and the filter row, back to page 1, fires `onChange` / `change`) instead of
    "No data". "No data" stays for an empty data source.
  - New texts `noResults`, `clearFilters`, `loading`, `loadError`, `retry` (Indonesian in `idID`), new parts
    `skeleton` and `error`. Core: `hasActiveFilters`, `tableBodyState`, `skeletonRowCount`, `skeletonWidth`
    in `Table/tableUtils`. Docs: a "Table states" example on the Table page.
- Table: active filters show as removable tags above the table, with their count ("2 filters active") and
  "Clear all filters"; removing a tag keeps the focus nearby (next tag, else the column's filter button).
  `filterTags={false}` turns them off. New part `filter-tags`. React and Web Components.
- Table: the result count is announced to screen readers after every filter change ("12 results"), without
  moving the focus. React and Web Components.
- Table: `hiddenColumns` / `defaultHiddenColumns` and `columnWidths` / `onColumnWidthsChange` (React) and
  `hidden-columns`, `column-widths` + the `column-widths-change` event (Web Components,
  `v-model:columnWidths` in Vue), so hidden columns and resized widths can be saved per user and given back.
- Table: `column.responsive` (breakpoints, e.g. `['md']`) leaves secondary columns out of narrow screens;
  they still filter, sort and export. React and Web Components.
- Table: `rowSelection.getRowLabel` names each row checkbox ("Select PO-1042"); by default the first column
  value that is text or a number. `getCheckboxProps` may return `disabledReason`, shown as a tooltip on a
  disabled box and read by screen readers.
- Table: rows made clickable (`onRow` onClick, `expandRowByClick`, Web Components `clickable-rows`) work
  from the keyboard: one row is in the Tab order, arrows / Home / End move between rows, Enter / Space
  click. Blazor `EuiTable` sets `clickable-rows` when `OnRowClick` is set.
- Table locale: `rangeTotal`, `resultCount`, `activeFilters`, `clearAllFilters`, `removeFilter`,
  `filterColumn`, `selectRowNamed`, `sortAscend`, `sortDescend`, `sortCancel` (English and Indonesian).
- AdminLayout: `useAdminLayout()` returns `siderId`, the id of the element around the sidebar, for
  `aria-controls` on the menu button.
- AdminLayout: locale keys `menu` ("Main menu" / "Menu utama"), `loading` ("Loading" / "Memuat…") and
  `loaded` ("Page loaded" / "Halaman selesai dimuat").
- AppSidebar: `loading` prop shows placeholder rows (nav gets `aria-busy`, screen readers hear "Loading
  menu…"); an empty `items` shows the locale text "No menu items" (new locale keys `loading`, `empty`; new
  parts `skeleton`, `empty`).
- AppSidebar: `MenuItem.disabledReason` explains a disabled item in a tooltip on hover / focus and through
  `aria-describedby`; a disabled item with a reason stays reachable by keyboard.
- AppHeader: below `md` the `menuItems` links move into a "More links" menu button (new part `more`) instead
  of disappearing; a pick runs the link's `onClick`, then follows `href` unless `e.preventDefault()` was
  called.
- AppHeader: new locale keys `exitFullscreen`, `switchToLight`, `switchToDark`, `badgeNew`,
  `userMenu(name)`, `nav`, `moreLinks` (en_US + id_ID).
- Core: `appHeaderActionLabel()` in `recipes/app-header` builds an icon button's name with its badge.
- NotificationCenter: `loading` (skeleton rows instead of the empty text), `error` (true or own text) and
  `onRetry` (a "Try again" button); new parts `loading`, `error`, `undo`.
- NotificationCenter: "Mark all as read" can be undone: an "Undo" button brings back the notifications just
  marked. With `onRead` (read state in your data) pass the new `onUnread(keys)` to get the button.
- NotificationCenter: a rise in the unread count is announced once to screen readers (polite, e.g. "2 new
  notifications"), without moving focus.
- Splitter: arrow buttons beside the grip move a divider one step per click, so panels can be resized
  without dragging (`stepButtons`, default `true`; shown on hover / focus, always on touch screens; new part
  `step`).
- Splitter: Shift+Enter on a divider folds the panel after it (Enter still folds the one before), so either
  panel can be folded from the keyboard.
- Splitter: Escape while dragging puts the sizes (and folds) back; a second double-click undoes the reset to
  the starting sizes.
- Splitter locale: `resizeBetween`, `moveLeft`, `moveRight`, `moveUp`, `moveDown` (English and Indonesian).
- Background: `paused` (React, `paused` attribute on `<eui-background>` / Vue, `Paused` in Blazor) holds the
  movement where it is (paint, star layers) with `animation-play-state`, so a page can offer a pause button;
  turning it off goes on from there. Core: `background-paused` class in theme.css.
- Background: `scrim` (true = 0.4, or a strength 0 to 1; Blazor `Scrim` / `ScrimStrength`), a dark veil
  above the colors so light text stays readable. New part `scrim` (`data-slot="background-scrim"`), not
  faded.
- Tabs: the Delete key closes the focused tab of `type="editable-card"` when it can be closed (React,
  `<eui-tabs>`); closable tabs carry `aria-keyshortcuts="Delete"`.
- Tabs: when the tabs do not fit, scroll arrows show at both ends of the strip (for the pointer; the arrow
  keys already reach every tab) and the edges with hidden tabs fade out (new parts `scroll`; locale
  `scrollBack`, `scrollForward`).
- Tabs: `items[].status` (`'error' | 'dirty'`) puts a red / amber dot on the tab and a description for
  screen readers (new part `status`; locale `error`, `dirty`). Blazor: `TabItem.Status` (`TabItemStatus`).
- Tabs: `items[].disabledReason` says why a tab is off: hover text (`title`) and screen-reader description.
  Blazor: `TabItem.DisabledReason`.
- Tabs: `items[].labelText` names the × when `label` is not a string (React) or differs from the label
  (`<eui-tabs>`).
- Tabs: `onEdit` may return `false` on `'remove'` to keep the tab (React); `<eui-tabs>` `edit` is cancelable
  (`preventDefault()`).
- Tabs: demos for many tabs on a narrow screen, status dots, the active tab in the page address (`?tab=`),
  and Undo after closing a tab.
- Core: `tabsClosable`, `tabsOverflow`, `tabsOverflowSame`, `tabsScrollBy`, `tabsScrollIntoList`,
  `tabsFadeClass`, `tabsScrollClass`, `tabsStatusClass` in recipes/tabs.
- Dropdown: `disabledReason` on menu items (React, Web Components, Vue; Blazor
  `DropdownItem.DisabledReason`): small text under a disabled item that says why, linked with
  `aria-describedby`; new part `disabled-reason`.
- Dropdown (React): type-ahead in the menu, as in Web Components (typing jumps to the next item starting
  with those letters).
- CommandPalette: `CommandPalette.Trigger`, a visible "Search commands" button that shows the shortcut and
  names it in `aria-keyshortcuts`.
- CommandPalette: `recent` (controlled keys) and `recentKey` (keeps the last 5 chosen commands in
  localStorage); they are listed first under "Recently used" while the search box is empty.
- CommandPalette: `disabledReason` on an item, shown under the label while it is disabled.
- CommandPalette: no results now names the typed text ("Nothing matches "xyz". Try other words.") with a
  "Clear search" button.
- CommandPalette: new locale keys `searchLabel`, `listLabel`, `noResultsHint(query)`, `clear`,
  `searchError`, `retry`, `recent`, `trigger`, and the `error` part for classNames / styles.
- Breadcrumb: `maxItems` (React, `<eui-breadcrumb max-items>`, Blazor `MaxItems`): a long trail folds its
  middle into a "…" button that shows the whole trail again and moves the focus to the first item that was
  hidden. New locale keys `menu` and `expand` (id_ID + en_US).
- Pagination: `showTotal={true}` (Web Components `show-total="true"`) shows the locale's item count, "1–10
  of 230" / "1–10 dari 230" (new locale key `totalText`). Core `pageJump()` and `pageRange()` helpers.
- Steps: locale texts (`Steps` in id_ID + en_US: `stepLabel`, `finish`, `process`, `wait`, `error`) and a
  `locale` prop (React, `<eui-steps locale>`, Blazor `Locale`). The bar caption defaults to the locale
  ("Langkah N" in Indonesian).
- Affix: `maxCoverage` (default 0.25): content that would cover more than this share of the scroll area
  (e.g. zoomed in on a phone) does not stick and scrolls along; `1` sticks always.
- Core: `focusAnchorTarget`, `hashAnchor`, `warnMissingAnchor`, `revealInRow`, `rowEdgeMask`, `setRowMask`
  (Anchor/anchor.js), `anchorRootStyle` (recipes/anchor.js), `affixFits`, `reserveScrollRoom`,
  `AFFIX_MAX_COVERAGE` (Affix/affix.js); `scrollToAnchor` takes an optional `behavior`, `affixState` an
  optional `{ maxCoverage }`.
- Button: `disabledReason` (React; `disabled-reason` in Web Components and Vue, `DisabledReason` in Blazor).
  With `disabled`, the button stays focusable (`aria-disabled`), screen readers read the reason
  (`aria-describedby`) and it shows on hover (`title`); clicks and form submit stay blocked.
- Button: loading that starts while the button has focus is announced to screen readers ("Loading" /
  "Memuat"), through a polite live region (inside an open modal dialog when the button is in one).
- Button `hold`: screen readers read a hint ("Press and hold to confirm…"); a click without a pointer press
  (screen reader browse mode, voice control) asks to confirm, and a second one within 5 s runs the action.
  Letting go early and a completed hold are announced. React, Web Components (so Vue and Blazor too).
- Button: `locale` prop (React, Web Components) with `loading`, `holdHint`, `holdConfirm`, `holdCancel`,
  `holdDone`; new `Button` key in enUS / idID.
- Core: `Button/a11y.js` (`announce`, `describe`, `undescribe`); `floatButtonColors`, `floatButtonName`,
  `warnFloatButtonName` in `FloatButton/floatButtonUtils.js`; `BUTTON_FOCUS_RING` and the `softDisabled`
  option of `buttonLook`.
- FloatButton: `locale` prop (`newTab`); FloatButton.Group / BackTop locale gets `newTab` too.
- Form: `validateTrigger` on Form and Form.Item (`'onChange'`, `'onBlur'`, a list, `false` / `'submit'`).
- Form: `errorSummary` (default true): after a failed submit a box above the fields lists every error as a
  link to its field, and focus moves to it once; with `errorSummary={false}` focus moves to the first field
  with an error. Web Components: `error-summary` (default true).
- Form: `onFinish` may return a Promise: the form waits, a second submit is ignored, `aria-busy` is set and
  `Form.useStatus()` gives `{ submitting }` (e.g. for the submit button's loading). Web Components: the
  `finish` event's `detail.waitUntil(promise)` does the same and sets `loading` on the submit
  `<eui-button>`; `form.submitting` reads it.
- Form: `requiredHint` (default true, off in the inline layout): the line "Fields marked * are required"
  ("Isian bertanda * wajib diisi") above the fields when a field is required. Web Components:
  `required-hint`.
- Form: `dirtyGuard` (Web Components `dirty-guard`) warns before leaving the page with unsaved changes;
  `Form.DraftStatus` then shows "Unsaved changes" ("Perubahan belum disimpan").
- Form: `isFieldTouched(name)` / `isFieldsTouched(names?, allTouched?)` on the form instance and on
  `<eui-form>` (also on the Vue template ref).
- Form: the reset button offers "Undo" ("Urungkan") while nothing else changed; Undo puts the values back
  and returns focus to the reset button.
- Form.Item: `messageLabel` (Web Components `message-label`): the field's name in messages when the label is
  not plain text.
- FormDraft: "Discard" can be undone ("Draft discarded. Undo").
- Locale: Form `summary`, `requiredHint`, `resetDone`, `undo`, `unsaved`; FormDraft `savedShort`, `failed`,
  `discarded`, `undo`, `unsaved` (en_US and id_ID).
- SchemaForm: `steps` turns each visible section into a step ("Step 2 of 4", Back / Next). Next checks only
  that step's fields and shows wrong ones in the Form's error summary; a last "Check your entries" step
  shows all values (with Edit per section) before submit. Summary links to a field on another step open that
  step first; a failed submit opens the step of the first wrong field; Enter in a text field goes to the
  next step instead of submitting.
- SchemaForm: `draft`, `errorSummary`, `validateTrigger`, `dirtyGuard` and `requiredHint` are passed to
  Form; with `draft` and the built-in actions, `Form.DraftStatus` shows next to the buttons.
- SchemaForm: field `disabledReason` (shown under the field while it is disabled) and `labelText` (the label
  as text when `label` is an element).
- SchemaForm: fields that appear because a condition came true are announced once in a polite live region
  ("New fields: ...").
- SchemaForm core: `labelText(field)` and `isRequired(field, values)` helpers.
- SchemaForm: demo "Form panjang per langkah" (steps, async submit with retry, disabledReason).
- LineItems: `errors` prop ({ [lineKey]: { item?, qty?, unit?, price?, [dataIndex]? } }) shows a message
  under the field with `aria-invalid` and `aria-describedby`, in the table and the stacked layout; with more
  than one message a list above the lines links each one to its field.
- LineItems: `validate` (default true) flags a filled-in quantity of 0 or less and a price below 0; empty
  fields are not flagged.
- LineItems: `onRemove(line, index)` can return false to keep the line; `undoable` (default true) shows "Row
  2 removed" with Undo after a remove (a status message that stays until used or closed); Undo puts the line
  back in its place with its values.
- LineItems: column `ariaLabel` names an extra field when its title is not plain text; render info also gets
  `id` and `errorId`.
- LineItems: core helpers `isBlankLine` (drop blank lines before saving) and `lineIssues`.
- LineItems: parts `errors`, `error`, `notice`; locale texts `emptyHint`, `fieldLabel`, `removeLine`,
  `added`, `removed`, `restored`, `undo`, `dismiss`, `totalNow`, `errorCount`, `errorAt`, `qtyPositive`,
  `priceNegative`.
- Upload: `maxSize` prop (bytes). Larger files are refused with a message that names the limit ("larger than
  2 MB").
- Upload: "Try again" button on every failed row (always visible, keyboard reachable); it sends the same
  file again without a new pick. `itemRender` actions get `retry`.
- Upload: after a remove, a message with "Undo" puts the file back in its place (an upload stopped by the
  remove starts again); the preview URL is freed only once Undo is no longer offered.
- Upload: `UploadFile.alt` describes a picture-card thumbnail; without it the thumbnail is decorative and
  the file name is read.
- Upload: new `notice` part (classNames / styles) for the message near the upload area.
- Upload: new locale keys (en_US + id_ID): listLabel, uploading, progress, done, failed, uploadFailed,
  networkError, serverError, retry, retryFile, wrongType, tooLarge, limitReached, onlyOne, rejected,
  maxFiles, removed, replaced, undo, dismiss, kind.
- Core: `Upload/uploadUtils` with `checkFiles`, `matchesAccept`, `formatBytes`, `describeAccept`.
- ImportWizard: each step has a heading ("Step 3 of 4, Review") that takes the focus on every step change
  (Next, Back, Change, after Import), so keyboard and screen reader users land on the new step instead of
  the page start.
- ImportWizard: a list of problems under the review grid ("Row 15, Price: Enter a number", first 20 plus a
  count); a click selects that cell in the grid.
- ImportWizard: "Download rows with problems (.xlsx)" on the Import step and after the import: the file row,
  the values and the reasons of every skipped row.
- ImportWizard: the Import step sums up the column mapping and the row counts, each with a Change button.
- ImportWizard: `resultExtra` prop for next steps after a successful import (a node, or a function that
  receives `{ imported, skipped, fileName }`).
- ImportWizard: `maxRows` prop (default 100,000) for .xlsx and .csv files alike.
- ImportWizard core: `readCsvRows`, `fileProblem`, `acceptsFile`, `sameMapping`, `rowsChanged`, `keepFixes`,
  `problemSheet`, `IMPORT_MAX_ROWS`, `IMPORT_MAX_CSV_BYTES`.
- ImportWizard locale: `stepTitle`, `tooManyRows`, `tooLarge`, `locked`, `noSheets`, `wrongType`,
  `downloadFailed`, `requiredNote`, `problemsTitle`, `moreProblems`, `problemColumn`, `downloadProblems`,
  `problemsFileName`, `mappingTitle`, `rowsTitle`, `change`, `changeLabel`, `failedHint`, `discardTitle`,
  `discardText`, `discardOk`, `cancel`, `rebuildTitle`, `rebuildText`, `keepFixes`, `rebuild`.
- Signature: a Draw / Type switch (`allowType`, default true). Typing a name draws it in a handwriting font
  into the same PNG data URL, so keyboard, screen reader and unsteady-hand users can fill a required
  signature.
- Signature: "Undo clear" after Clear brings back every stroke, a typed name or a signature from outside,
  until the user signs again.
- Signature: `alt` prop to describe a signed pad to screen readers; the canvas says "empty" or "signed".
- Signature: a polite live region announces "Signature added", "Signature cleared" and "Signature restored".
- Signature: new parts `undo-clear`, `switch` and `input`; new locale keys (undoClear, mode, draw, type,
  typeLabel, empty, signed, added, cleared, restored) in English and Indonesian.
- Input, Input.TextArea (also Web Components `<eui-input>`, `<eui-textarea>`): the character count is read
  in words ("4 of 20 characters", linked with `aria-describedby`; the visible "4 / 20" is hidden from screen
  readers), and the characters left are announced politely when typing pauses near `maxLength` (the last 10
  %, at least 5); without `showCount`, reaching the limit is announced. New locale texts `count(n, max)`,
  `remaining(n)`.
- Input, Input.TextArea (also Web Components): a `status` set on the field itself with no linked message
  shows a status icon plus a word for screen readers ("Error" / "Warning", locale `error` / `warning`), so
  the status is not told by color alone. Inside a Form.Item, or with an `aria-describedby`, the icon stays
  away. New part `status` (`classNames.status`, data-slot `input-status` / `textarea-status`).
- Theme: `--color-line-field` (#7d858d) / `--color-line-field-dark` (#80868e), theme keys `lineField` /
  `lineFieldDark`: the border of form fields.
- InputNumber: `format="thousands"`, `groupSeparator` and `decimalSeparator` in React (the same as Web
  Components); new part `message`.
- InputNumber (also Web Components): a typed number out of min / max sets `aria-invalid` and shows an
  announced message ("Maksimal 100"); on blur / Enter the field is changed to the bound with a notice
  ("Diubah ke 100 (batas maksimal)").
- InputNumber (also Web Components): PageUp / PageDown step by 10, Home / End go to min / max (when set),
  Escape undoes the typing.
- InputNumber (also Web Components): `aria-valuetext` from the shown text (formatter, grouped digits,
  decimal comma).
- InputNumber locale keys `max`, `min`, `clampedMax`, `clampedMin`, `invalid`, `pasteInvalid` (en_US and
  id_ID).
- Core: `InputNumber/numberText.js` (`parseNumberText`, `numberSeparators`, `cleanNumberText`,
  `formatNumberText`, `groupNumberText`, `rangeIssue`).
- Slider: `vertical`, `ariaValueText` and `locale` props; locale keys `start`, `end`, `startOf`, `endOf`
  (id_ID: "Nilai awal" / "Nilai akhir").
- AutoComplete: `error` (true or a message) shows an error row with a "Try again" button instead of "no
  suggestions"; the typed text stays. Retry by click, Enter in the field or Tab to the button; it calls
  `onRetry` or, by default, `onSearch` again with the same text. New parts `error` and `retry`.
- AutoComplete: a hidden live region announces "Searching…", "N suggestions", nothing found or the error
  once the list settles (400 ms), without moving focus. New locale texts `count`, `error`, `retry`.
- AutoComplete: `clearOnEscape` (Esc with the list closed empties the field; a Modal around it stays open)
  and `openOnFocus` (default true).
- AutoComplete: `aria-labelledby` now names the field and the list (it used to land on the outer box);
  inside Form.Item the list is named after the item label.
- Core: `firstActive`, `startsWord` and `suggestionState` in `AutoComplete/autoCompleteUtils`.
- Docs: AutoComplete demo "When the server fails" (error + retry).
- TagInput: adding and removing tags are announced through a polite live region ("Tag a@x.id added, 3 of 6",
  "Tag a@x.id removed").
- TagInput: Ctrl+Z (Cmd+Z) and an Undo button under the field bring back a removed tag at its old place and
  call onChange.
- TagInput: `showCount` shows "3/6" (or the number of tags without maxCount), read as "3 of 6 items".
- TagInput: when the list is full, a hint ("At most 6 items. Remove a tag to add another.") shows while the
  field has focus and is linked through aria-describedby.
- TagInput: chips form a named list (role list / listitem); `tagRender` receives `highlighted`; new parts
  `count`, `hint`, `undo`.
- TagInput: new locale texts duplicates, invalids, overflow, full, added, addedMany, removed, restored,
  confirmRemove, undo, count, list (English and Indonesian).
- TagInput core: `rejectionMessage`, `leftoverText`, `duplicateIndex`, `insertTag` in tagInputUtils.
- InputOTP: `aria-describedby` is set on every box, together with the Form.Item message ids; `aria-required`
  from a required Form.Item goes on every box too.
- InputOTP: `ref` gives `{ focus(), blur(), nativeElement }`; `focus()` goes to the first empty box, or box
  1 when every box is filled (e.g. after a wrong code).
- InputOTP: a status set on the field itself without `aria-describedby` shows an icon and a word for screen
  readers (new part `status`, locale keys `error` / `warning`), so error and warning are not told by color
  alone.
- InputOTP: numeric boxes are named "Digit 2 of 6" (new locale key `numericDigit`); a locale prop that sets
  only `digit` keeps its own names.
- Core: `codeFromText(text, type, length, formatter)` in InputOTP/otpUtils finds a whole code in a pasted
  text.
- CurrencyInput: `locale` texts (min, max, unclear, negative, tooLong) in English and Indonesian; core
  helpers `readPasted`, `rangeIssue`, `typedDecimal`, `deleteAcrossGroup`, `digitCount` and `MAX_DIGITS`.
- CurrencyInput: a "Di dalam Form" demo (Enter blocked out of range, rule `{ type: 'number', min, max }` for
  the Submit button).
- DatePicker / RangePicker: `disabledDate(date)` blocks days; returning a text gives the reason, shown and
  read out when that day is picked or typed (React and Web Components).
- DatePicker: the calendar title opens a month view, then a 12-year view (quick way to birth dates);
  `picker="month"` now uses this own month panel instead of the browser input.
- DatePicker / RangePicker / TimePicker: a `message` part under the field for wrong typing.
- DatePicker / RangePicker locale: `format`, `formatHint`, `weekStart`, `weekdaysLong`, `monthsLong`,
  `todayMark`, `selectedMark`, `invalid`, `minDate`, `maxDate`, `unavailable`, `chooseView`, `prevYears`,
  `nextYears`; RangePicker `rangeLabel`; TimePicker `invalid`, `minTime`, `maxTime`, `unavailable`.
- Core dates: `parseDate`, `formatDate`, `formatOrder`, `readTypedDate`, `dateBlocked`, `dayLabel`,
  `fullDate`, `startOfWeek`, `weekOrder`, `monthFormat`, `formatMonth`, `parseMonth`; `monthGrid`,
  `presetRange` and `isPreset` take a week start. Recipe `viewCell`.
- Select: `onSearch(text)` and `onOpenChange(open)` in React, as the Web Component already had.
- Select: `loadError` (true = built-in text, or own text) with a "Try again" button through `onRetry`
  (React), `load-error` + `retry` event (Web Components), `LoadFailed` / `LoadError` / `OnRetry` (Blazor);
  Enter in an empty list retries; the search text stays.
- Select: `maxTagCount` (`max-tag-count`, Blazor `MaxTagCount`): tags past the count become one "+n" tag
  that names the rest for screen readers (part `more`).
- Select: Home / End and type-ahead (typing a letter jumps to a matching option) when there is no search.
- Select: Ctrl+Z puts back what Backspace, a tag's × or the clear button removed.
- Select: a polite live region reads the number of results, "Nothing matches", loading, the load error and
  what was added / removed / cleared.
- Select: `aria-describedby` / `aria-required` / `aria-invalid` props (React) and `aria-describedby` (Web
  Components, Blazor `AriaDescribedBy`) reach the combobox, the search input included; inside a Form.Item
  its help / error ids and required are added.
- Select: new locale texts `noMatch`, `loading`, `loadFailed`, `retry`, `results`, `added`, `removed`,
  `cleared`, `undoHint`, `restored`, `more`, `moreLabel`; new parts `more`, `loading`, `error`.
- Core: `edgeIndex`, `stepIndex`, `typeAhead`, `isTypeAheadKey`, `splitTags`, `optionRuns`,
  `selectStatusText` in `Select/select`.
- Radio, Radio.Group: `status` ('error' marks the group and every radio `aria-invalid`), in React,
  `<eui-radio>` / `<eui-radio-group>` (so Vue) and Blazor (`Status` on `EuiRadio`, `EuiRadioButton`,
  `EuiRadioGroup`; an `EditForm` field with messages sets it).
- Checkbox, Checkbox.Group: `status` prop in React (it used to come only from Form.Item); the group root now
  gets `aria-invalid` too.
- Checkbox, Radio: `description` and `disabledReason` (also per option of both groups): text under the
  label, linked with `aria-describedby`; the reason shows only while disabled and stays readable (the box
  and label fade, not the root). Radio button look: a tooltip. Web Components `description` /
  `disabled-reason`, Blazor `Description` / `DisabledReason` (also on `ChoiceOption`).
- Checkbox.Group, Radio.Group: `aria-describedby` on the group (Web Components prop, Blazor
  `AriaDescribedBy`); inside a Form.Item / `<eui-form-item>` the group links the item's help / error text,
  and a required Radio.Group gets `aria-required`.
- Docs: Checkbox and Radio demos name every group, show "2 dari 4 lokasi" for select-all, disabled reasons
  and descriptions; new Radio demo "Galat dan wajib".
- Segmented: options take `disabledReason`; with `disabled` it is the radio's description
  (`aria-describedby`) and the tooltip.
- Segmented: Home / End choose the first / last enabled option.
- Segmented: a row that scrolls sideways scrolls the chosen option into view on first show and fades the
  edges where more options are hidden.
- Segmented: development warnings (console) for a group without `aria-label` / `aria-labelledby` and for
  icon-only options without `title`.
- Core: `segmentedIconOnly`, `segmentedIconName`, `segmentedEdgeValue`, `segmentedRevealLeft`,
  `segmentedEdgeMask` and `segmentedLabelClass` in `recipes/segmented`.
- Switch: `onChange` may return a Promise: the switch shows loading until it settles, and when it rejects it
  goes back to its previous state (uncontrolled) with a "could not save" message for screen readers (hidden
  description + polite announcement). `<eui-switch>`: `event.detail.waitUntil(promise)` (Vue the same).
- Switch: `disabledReason` (WC `disabled-reason`, Blazor `DisabledReason`): with disabled the switch stays
  focusable (aria-disabled) and screen readers read the reason.
- Switch: new locale keys `loading` ("Saving…" / "Menyimpan…") and `failed`; core
  `switchSegmentedRootClass({ small })` and `SWITCH_PARTS.checkSmall` / `srOnly`.
- Switch docs: demo "Saving to the server"; the basic demo now uses visible `<label htmlFor>` and help text;
  the API table says a name is required and that the default texts are English without ConfigProvider.
- Rate: `status` prop (Form.Item sets it): 'error' sets `aria-invalid` and outlines the empty stars in red.
- Rate: `locale` prop and `Rate` locale texts (`label`, `valueText`, `empty`, `clearHint`) in English and
  Indonesian.
- Rate: with `tooltips`, the hint of the current value shows above the stars while they have keyboard focus.
- Rate: a "Click again to clear" hint on the chosen star while the pointer is on it (allowClear).
- TreeSelect: `loading`, `error` and `onRetry` props: a spinner in the field, "Loading…" or the failure
  message with a "Retry" button in the dropdown (`aria-busy` while loading).
- TreeSelect: a polite live region announces the number of search results, a removed tag ("X removed"), a
  cleared value, loading and failure; new locale texts `moreLabel`, `removed`, `cleared`, `results`,
  `loading`, `error`, `retry`.
- TreeSelect: the "+n" tag is now a button named with the hidden tags ("2 more: A, B. Show all") that shows
  every tag when pressed; truncated tags and values carry their full text as a tooltip.
- Cascader: `loadData` may return a Promise; a rejection shows "Could not load … / Try again" (Enter on the
  option also retries), resolving without children shows "No items", and the spinner stops.
- Cascader: `levelNames` prop names each column for screen readers and the Back button (default
  `locale.level(n)`).
- Cascader: a polite live region announces loading, load errors, "No items", the search result count / "No
  matches" and "Selected: A / B / C" after a pick.
- Cascader: Home / End and type-ahead (letters jump to the next matching option, the same letter cycles) in
  a column.
- Cascader: below 480 px the popup shows one column per step with a "Back to <level>" button; Esc steps back
  a level there before it closes.
- Cascader: new `status` part (`data-slot="cascader-status"`) for the loading / error / empty pane; locale
  keys `hasChildren`, `loading`, `loadError`, `retry`, `empty`, `results`, `selected`, `back` (en_US and
  id_ID).
- Core: `pathKey`, `samePath` and `findByPrefix` in `Cascader/cascaderUtils`.
- Transfer: `pageSize` splits each list into pages with a "1–50 of 320" text and page buttons (part
  `pagination`).
- Transfer: `undo` (default true): after a move a note "3 items moved to …" with an Undo button stays until
  closed (part `notice`); the move is also announced to screen readers.
- Transfer: `itemLabel(item)` gives the plain text of a row for screen reader texts; items take
  `disabledReason`, shown under the row and read with its checkbox.
- Transfer: arrow up / down, Home and End move between the rows of a list.
- Transfer: new locale texts `moveTo(n, list)`, `moveHint`, `moved(n, list)`, `undo`, `dismiss`,
  `hidden(n)`, `noMatch(query)`, `clearSearch`, `selectAllIn(list)`, `selectAllResults(n, list)`, `source`,
  `target`, `range(from, to, total)`, `prevPage`, `nextPage` (English and Indonesian).
- Core `Transfer/transferUtils`: `pageOf`, `hiddenTicked`, `focusIndexAfterMove`, `rowKeyStep`, `undoMove`.
- ColorPicker: presets take `{ color, label }` next to plain strings; a preset is read as "<label or color
  name> #HEX" and the chosen one shows a check mark.
- ColorPicker: "Restore" (locale `undo`) takes back Clear while the panel is open.
- ColorPicker: new locale keys `undo`, `format`, `red`, `green`, `blue`, `hexError` and `names` (plain color
  names); core `colorNameKey`, `isHexText`, `isLightColor` in colorUtils.
- SelectionBar: `returnFocus` (default true): when the bar closes with focus inside, focus goes back to the
  element used before the bar (e.g. the last ticked checkbox), or to the element the function returns when
  that one is gone; never to `<body>`.
- SelectionBar: `onRestore` shows "Selection cleared · Undo" for a few seconds after Clear selection or Esc.
- SelectionBar: `hiddenCount` shows "N hidden by filters"; `paged` and `pageSelected` give "N on this page
  selected" and "Select all N on every page".
- SelectionBar: `confirm: true` asks with the real count ("Delete 12 items?"), `confirm` may be a function
  of the count, and a confirm without a description says how many items it applies to.
- SelectionBar: a rejected action shows "The action failed", a result `{ ok, failed }` shows "8 succeeded, 2
  failed"; both with Retry and announced.
- SelectionBar: Alt+A moves focus into the open bar (`shortcut`), arrow keys / Home / End move between its
  buttons.
- SelectionBar: on screens under 576 px, plain actions after `overflowAfter` (default 2) go into a "More"
  menu.
- SelectionBar: in `placement="bottom"` the page gets `scroll-padding-bottom` and room at its end, and a
  focused element under the bar is scrolled into view (WCAG 2.4.11).
- Core: `hiddenSelectedCount`, `selectionBarResult`, `orderSelectionActions` in recipes/selection-bar.
- List: `error` and `onRetry` show "The items could not be loaded" with the reason and a "Reload" button.
- List: `filtered` (true or the search term) and `onClearFilters` tell "no results" apart from "no data";
  the message names the search term and offers "Clear filters".
- List: built-in "Load more" with `onLoadMore`, `hasMore` and `loadingMore`: the button shows loading and
  ignores a second click while the returned promise runs, "N new items loaded" is read out, the focus stays
  on the button, and at the end a focusable "All items are shown" takes its place.
- List: new locale texts (`noResultsText`, `noResultsFor`, `clearFilters`, `loadError`, `retry`, `loadMore`,
  `allLoaded`, `loadedMore`, `rangeTotal`) in English and Indonesian; new parts `error` and `skeleton`.
- List: demo "Loading, failed, empty and no results", with an empty text that holds a sentence and a
  "Create" button.
- EditableGrid: ref with `focus()` and `focusCell(rowIndex, column)` to select a cell and focus the grid
  from outside (an open edit is saved first; returns false when there is no such cell).
- EditableGrid: `rowLabel(row, index)` for the row number column, cell names, status messages and the delete
  button (e.g. the row number in a file).
- EditableGrid: `aria-labelledby` and `aria-describedby` are set on the grid element (the shortcut list is
  added to `aria-describedby`).
- EditableGrid: Ctrl+Delete (Cmd+Backspace) and a "Delete row" footer button delete the rows of the
  selection; on touch screens the active row shows its delete button without hover.
- EditableGrid: a visible "Keyboard shortcuts" button opens the shortcut list; F8 / Shift+F8 and a "Next
  problem" button go to the next / previous problem.
- EditableGrid: paste, delete, clear, cut, fill down, undo and redo are announced and shown below the grid
  until the next change (e.g. "12 cells pasted, 2 not valid, 3 columns skipped"); new `notice` and
  `shortcuts` parts.
- EditableGrid (core): `pasteMatrix` also returns `written`, `invalid`, `skipped` and `skippedColumns`; new
  `problemCells` and `nextProblemCell`.
- EditableGrid: new locale keys `shortcuts`, `nextProblem`, `errorRows(n)`, `empty`, `noRows`,
  `rowDeleted(row)`, `rowsDeleted(n)`, `cleared(n)`, `filled(n)`, `pasted(n)`, `pastedInvalid(n)`,
  `pastedSkipped(n)`, `undone`, `redone` (English and Indonesian).
- FilterBar: `searchDebounce` prop waits after the last keystroke before `onSearch` (Enter and clearing call
  it at once; a controlled `searchValue` still shows the typed text).
- FilterBar: `maxChips` prop folds extra chips behind a "+N filters" button with `aria-expanded`.
- FilterBar: `serializeFilters(filters)` / `parseFilters(text, fields?)` keep filters in a URL parameter or
  storage; broken text gives []. New demo "Filters in the page address".
- FilterBar: "Clear all" shows "All filters cleared." (polite) with an Undo button that restores the filters
  exactly.
- FilterBar: the "+ Filter" button shows the number of active filters (also read by screen readers).
- KanbanBoard: every card has a visible actions button (⋯) with "Move to" (columns, swimlane lanes) and Move
  up / down, so cards move without dragging (`cardMenu`, default true; part `card-menu`).
- KanbanBoard: `canMove` may return a reason text; a refused move (pointer, keyboard or menu) is announced
  and shown above the board until closed or the next move (part `notice`, locale `refused`).
- KanbanBoard: `onChange` info has `previous` (the items before the move) for Undo or a rollback when saving
  fails; new demo "Undo and saving to the server".
- KanbanBoard: `layout="auto"` switches to the list layout while the board is narrower than 576px.
- KanbanBoard: core helpers `moveVerdict` and `nextColumnIndex`.
- Tree: `loadData(node)` loads the children of a node with `isLeaf: false` when it opens; a "Loading…" row
  (with `aria-busy` on the branch) shows meanwhile, and a failed load shows a "Could not load. Retry" row
  (click, Enter or Space retries; reopening the branch retries too).
- Tree: a polite live region tells screen readers the number of search results (`locale.results`);
  `announceResults={false}` turns it off.
- Tree: `locale.noMatch(search)` says that a search matched nothing, apart from "No data"; new texts
  `loading`, `loadError`, `retry` (English and Indonesian).
- Tree: `id` now names the root element too (row ids still start with it).
- TreeSelect: forwards `loadData` to its tree.
- Docs: Tree demo "Load children on open".
- Card: `headingLevel` (default 3, `false` = not a heading): the title is announced as a heading
  (`role="heading"`, the look is unchanged); WC `heading-level`, Blazor `HeadingLevel`.
- Card: `href` / `target` make the whole card a link (the title link stretches over the card; extra, tools
  and actions stay clickable) and give it the hover shadow; WC `href` / `target`, Blazor `Href` / `Target`.
- Card: a rejected reload promise shows "Could not reload." with a "Try again" button (React `onReload`, WC
  `waitUntil`); new locale keys `loading`, `reloadFailed`, `retry` (also in `toolLabels`, Blazor
  `CardToolLabels`).
- Statistic: `period` and `asOf` props show which period the number covers and when the data was taken (a
  Date is formatted in the locale); new part `meta`.
- Statistic: `error` prop shows "–" and an error text (true: locale text); new part `error`.
- Statistic: `locale` prop and locale texts (`Statistic` in en_US / id_ID).
- Statistic.Countdown: `finishedText` (default from the locale, "Time is up" / "Waktu habis") shown at zero
  and announced once politely; `null` keeps the zero time.
- Statistic.Countdown: `paused` prop stops the display (the deadline does not move).
- Collapse: `headingLevel` (default 3) puts each panel title in a heading of that level.
- Collapse: item `disabledReason` shows why a locked panel is locked as text in its title; screen readers
  hear it with the title.
- Collapse: item `status` (`'error'` | `'dirty'`) marks the title with a dot and text, also when the panel
  is closed.
- Collapse: closed panels are `hidden="until-found"`, so Find in page reaches their (rendered) content and
  opens the panel; `COLLAPSE_REVEAL_EVENT` dispatched inside a panel opens it too (for moving focus to a
  field in a closed panel).
- Collapse: `locale` texts `expand`, `collapse`, `error`, `dirty` (English and Indonesian).
- Carousel: with `autoplay`, a visible Pause / Play button (text + icon, first in Tab order, new part
  `pause`); Pause holds until Play is pressed.
- Carousel: locale keys `slideOf(n, m)`, `pause`, `play` (English and Indonesian).
- Image: `preview.label` names the preview when `alt` is empty; a decorative image (`alt=""`) gets a preview
  only when `preview` is set on purpose.
- Image: pan without dragging: when zoomed in the arrow keys pan by 10% of the screen and pan buttons appear
  in the toolbar; PageUp / PageDown step through a group (core `panOffset`).
- Image: "Try again" button on the error box and in the preview; it loads `src` again and keeps the focus.
- Image: a small eye icon always marks images that open a preview (touch screens have no hover).
- Image: locale keys `retry`, `previewOf(name)`, `panLeft`, `panRight`, `panUp`, `panDown`.
- Charts: shared props `error` + `onRetry` (message and "Reload" button in place of the chart), `emptyText`,
  `summary` (one visible summary sentence linked with `aria-describedby`) and `tableToggle` (a "Show table"
  button that shows the data table on screen); they work on every chart built on the shared frame.
- Charts: a polite live region in the shared frame reads the active point out ("Mar: 55 Requests") while the
  chart has keyboard focus; hovering stays quiet.
- Column / Bar: `pattern` fills each series with its own hatch (also in the legend swatch), so series differ
  without color.
- Column / Bar: a screen-reader summary sentence with the highest and lowest category.
- Charts: new locale key `Chart` (en/id) for the built-in chart texts; `useChartLocale()` and
  `useChartNumber()` helpers, `cartesianLayout({ locale })`, core `formatNumber(value, compact, locale)`.
- Charts: legend items take `shape: 'dash'` (and the legend `shape="dash"`) for a dashed swatch.
- Docs: Column demo "Loading, failed, empty"; table toggle and pattern controls in the Column / Bar demos.
- Line, Area: `patterns` (default true): with 2+ series each line gets its own dash pattern and, with
  `point`, its own marker shape; the legend shows the same, so series stay apart without color.
- Line, Area: `timeUnit` ('day' | 'month' | 'year'): x values are read as dates, sorted, missing periods
  become gaps (the line breaks) and labels show as dates (Indonesian by default).
- Line, Area: `locale` with `noData`; Scatter: `locale` with `morePoints`; DualAxes: `locale` with
  `notFromZero` (Indonesian texts in idID).
- Scatter: `axisTitle` (default true): x and y axis titles from the meta alias (or field name), y above the
  plot and x below it, so they fit a 375 px screen.
- Scatter: `patterns` (default true): with 2+ series each series gets its own marker shape (circle, square,
  triangle, diamond,...), in the legend too.
- Core: `Chart/chartMarks.js` (`seriesDash`, `markerShape`, `markerPath`, `overlapCount`) and
  `Chart/chartTime.js` (`timeKey`, `fillTimeGaps`, `formatTimeKey`).
- SCurveSchedule: every change (drag or Save in the dialog) shows "Undo"; the button or Ctrl+Z with the
  focus in the schedule restores the items before and calls `onItemsChange` again with them (last 20 steps).
- SCurveSchedule: `loading` (a table-shaped placeholder before the first data, the table dimmed while
  reloading), `error` / `onRetry` (a message and "Reload" in place of the schedule) and `empty` (default: no
  work items yet and how to add them); all read out politely without moving the focus. New part `state`.
- SCurveSchedule: the period numbers in the header take the focus (one tab stop, arrow keys, Home / End,
  Esc) and show the tooltip, so it works without a mouse.
- Waterfall: the chart's label reads the summary "From 2,500 to 2,470 (−30)" (locale `summary`).
- Pie `maxSlices` (default 6, never more than the number of colors): the smallest categories are summed into
  one "Other" slice (locale `other`); the table still lists every category; `maxSlices={false}` draws all
  and warns in the console when colors repeat.
- Pie, Radar, Treemap `locale` (ariaLabel, Pie total/totalShown/other, Radar noData, Treemap
  value/item/groupItem/subtotal/all/levels), with Indonesian texts; numbers and percents follow the
  `numberLocale` of ConfigProvider.
- Treemap drill-down: Enter or a click opens a group (deeper levels become visible), Backspace or the
  breadcrumb goes back; a group legend (`legend`, click hides a group); the data table holds a subtotal row
  per group and every level.
- Funnel locale `next` (conversion in words in the drawing, "89% continue" / "89% lanjut") and `ariaLabel`.
- Core `Chart/chartPie.ts`: `labelInk`, `contrastRatio`, `foldSlices`, `paletteSize`, `percentText`;
  `Chart/chartRadar.ts`: `radarRuns`, `radarDash`.
- Tiny: `period` and `labels` props and a `locale` prop (`Tiny` texts in the locale packs); the default name
  summarizes the trend ("Trend up 21% over 12 weeks, last 52").
- Tiny: a hidden data table with every value, a polite live region that reads the point picked with the
  arrow keys, Home/End/Esc keys, and an empty text ("No data yet").
- Sankey: a `locale` prop (`Sankey` texts: name, roleDescription, node, nodes) and a second hidden table
  with the total of each node.
- Gauge: locale texts `name` and `noData`; Heatmap: locale texts `name` and `roleDescription`.
- Descriptions: `titleLevel` (default 3): the title is now a heading, and it names the list / table
  (`aria-labelledby`).
- Descriptions: `aria-label` / `aria-labelledby` name the list / table itself (no title needed); before they
  only reached the outer div.
- Descriptions: `loading` shows placeholder bars in the shape of the list (hidden from screen readers) and a
  "Loading" status text.
- Descriptions: `locale` prop and locale texts `Descriptions.empty`, `emptyList`, `loading` (id_ID: "Tidak
  ada data", "Belum ada rincian", "Memuat").
- Timeline: `locale` prop and `locale.Timeline` texts (`finished`, `failed`, `pending`, `newestFirst`,
  `label`) in en_US and id_ID; type `TimelineLocale`.
- ApprovalFlow: parallel approvers. Neighbouring levels with the same `step` and `parallel: true` show as
  one step labelled "All must approve" / "One approval is enough" (`mode`), with no line between them; the
  output of `resolveApprovalMatrix()` shows correctly as is.
- ApprovalFlow: the running step carries `aria-current="step"`; every step shows its number, and screen
  readers hear "Step 2 of 4". stepRender `info` gets `stepNumber`, `stepCount`, `parallel` and `current`.
- ApprovalFlow: `waitingSince` on an item shows how long a pending level waits ("waiting 3d 2h"), refreshed
  each minute.
- ApprovalFlow: `approver.onBehalfOf` for a delegate ("Sari Dewi on behalf of Budi Santoso").
- ApprovalFlow: `time` takes a Date or ISO string, formatted in the locale language inside `<time
  dateTime>`; the year shows only when it differs. Other values show as before.
- ApprovalFlow: an empty state ("No approval flow for this document yet" plus the next step) when `items` is
  empty; `empty` replaces it.
- ApprovalFlow: new status `stopped`, new parts `position`, `mode`, `members`, `member`, `waiting`, `empty`;
  core helpers `groupApprovalSteps`, `currentStepIndex`, `formatApprovalTime` in
  `ApprovalFlow/approvalFlow.js`.
- ApprovalFlow: docs demo "Parallel approvers"; the basic demo now uses Indonesian text, ISO times, a
  delegate, a waiting time and a rejected case.
- CommentThread: `onEdit` (Edit on the current user's text comments) and `onDelete` with `undoDelay` (the
  comment hides at once with Undo; `onDelete` runs after the delay, or on unmount).
- CommentThread: `onResolve` (Resolve / Reopen on top-level comments) and `item.resolved` (a Resolved mark).
- CommentThread: `maxLength` (character counter; Send waits until the text fits) and `attachment` (attach
  button; files come in `info.files`).
- DiffViewer: previous / next change buttons in the text-mode header (keys P / N while focus is inside),
  with a "Change 2 of 5" announcement; `showNavigation` (default true) turns them off; new locale texts
  `prevChange`, `nextChange`, `changeOf(i, n)`.
- DiffViewer: `responsive` (default true) shows a split view in one column when the viewer is narrower than
  640 px (or the given number of px); false keeps it side by side.
- DiffViewer: core helpers `changeStarts` and `formatDiffValue` in DiffViewer/diffUtils.
- FlowDiagram: step menu "Connect to" (per output, then the target step) links steps without dragging;
  `canConnect` and existing links disable targets.
- FlowDiagram: step menu "Outgoing links" selects, relabels or deletes each link leaving the step; the
  selected link is announced as "A → B, label".
- FlowDiagram: `loading`, `empty` and `error` props (spinner, empty message with an Add step button in the
  editor, alert message).
- FlowDiagram: Shortcuts help button in the controls, a screen reader hint on the canvas
  (`aria-describedby`) and a "More actions" button beside the selected step that opens its menu.
- FlowDiagram: Shift + arrow keys move the selected steps and notes (10 units; repeated presses are one undo
  step).
- FlowDiagram: locale keys `status`, `leadsTo`, `connectTo`, `outgoing`, `select`, `noTargets`, `loading`,
  `empty`, `shortcuts`, `moreActions`, `hint`, `keys` (English and Indonesian).
- Calendar: `loading` prop marks the grid busy and shows a loading text (locale `loading`), for events
  loaded per month.
- Calendar: `responsive` prop (default true): a fullscreen month narrower than 640 px shows a list of days
  with their full event titles instead of seven thin columns (locale `noEvents` for an empty month).
- Calendar: `disabledDate` may return a text: the reason shows in the cell (fullscreen), as a tooltip, and
  is read out.
- Calendar: locale keys `weekdaysLong`, `weekStart`, `dayEvents(date)`, `loading`, `noEvents` (English and
  Indonesian).
- Core: `parseColor` and `readableTextOn` in `Calendar/calendarUtils`.
- Gantt: `loading`, `error`, `onRetry` and `emptyText` props: a row-shaped placeholder while there are no
  tasks yet, an error message with a Reload button, and an empty sentence instead of a blank 4-week grid;
  all three are read out politely without moving focus.
- Gantt: late tasks (past their last day and below 100%) show "Late" in the list and the table, and a dashed
  red frame on the bar; core `isLate()`.
- Gantt: the toolbar shows "Today, 4 Dec 2026 · 2 late"; the Today button is named "Scroll to today" and the
  zoom buttons sit in a group named by the "Zoom" label.
- Gantt: core `ganttTaskText()` builds the spoken line of a task; new locale keys group, durationLabel,
  taskCount, expandedState, collapsedState, late, lateCount, hiddenIn, todayIs, scrollToday, empty, loading.
- Scheduler: `loading` shows placeholders in the grid and reads out "Loading schedule"; booking waits while
  the toolbar keeps working.
- Scheduler: `error` (true or own text) with `onRetry` replaces the grid with a message and a "Try again"
  button; focus in the grid moves to that button.
- Scheduler: below 640 px (phones, 200 % zoom) the schedule shows as a list per resource with full times,
  titles, status, clashes and a book button; `responsive={false}` keeps the grid.
- Scheduler: `slotDisabledReason` says why a disabled slot cannot be booked, in the slot's name, its tooltip
  and a status line when it is clicked.
- Scheduler: a message when the shown period has no bookings, with a hint to pick a free slot.
- Scheduler: new locale keys `loading`, `loadFailed`, `retry`, `conflict(names)`, `conflictShort`,
  `noEvents`, `noEventsHint`, `noBookings`, `unavailable`, `noFreeSlot`, `firstFree(time)`, `book(time)`;
  new parts `state`, `notice`, `agenda`.
- Scheduler: core helpers `formatTime(date, lang)` and `conflictsOf(events)`.
- Avatar: `name` prop; screen readers read the name (`role="img"`) instead of the initials, and without
  image, icon or children the initials are made from it.
- Avatar.Group: `locale` prop (`more(n)`); the "+N" avatar is now a button named "3 more people" / "3 orang
  lainnya", reached with Tab, opened with Enter / Space, closed with Esc (focus stays on it); hover still
  opens it.
- Badge: `label` prop and `locale` (`count(n)`, `dot`) in React, `<eui-badge>` (`label`, `locale`) and
  Blazor (`Label`); screen readers hear "5 new" / "New items" instead of a bare number or nothing for a dot,
  and the text describes the wrapped element (aria-describedby). A dot badge without words warns in
  development.
- Tag: locale texts `remove(text)` and `removed(text)` (React and `<eui-tag>`).
- SlaBadge: locale texts `near(d)` and `words` (full unit words for screen readers).
- Core: `focusAfterRemove()` / `nextFocusTarget()` in `Tag/remove.ts`, `spokenDuration()` in
  `SlaBadge/sla.ts`.
- Typography: `typeLabel` prop on Text, Paragraph and Title reads the meaning of a success / warning /
  danger color to screen readers ("Warning:", "Important:"); new locale keys `successLabel`, `warningLabel`,
  `dangerLabel`.
- Typography: `delete` and `mark` text are read out as "deleted:" / "highlighted:" (locale keys `deleted`,
  `marked`); copying leaves those words out.
- CodeBlock: new `status` part and locale texts `copyFailedHelp` and `region` (English and Indonesian), in
  React, `<eui-code-block>`, Vue and Blazor.
- Compare: a tap or click on the area (no drag needed) moves the divider to that point, with one `onChange`
  / `change`; links, buttons, fields and the handle inside keep their own clicks, and a drag across the
  content (e.g. panning a map) does not move it (React, Web Components).
- Compare: locale texts `before` / `after` (English "Before" / "After", Indonesian "Sebelum" / "Sesudah")
  for the side names read out by screen readers.
- Icon: new docs demo on accessibility (decorative vs meaningful icons, icon buttons named on the button
  with a tooltip, never color alone).
- DocumentHeader: actions take `confirm` (true or `{ title, content, okText, cancelText }`): a dialog names
  the document and what happens, the focus starts on the safe "Go back" button, and afterwards the focus
  returns to the button or "more" menu that opened it. New locale keys `confirmTitle`, `confirmContent`,
  `confirmCancel`.
- DocumentHeader: actions take `disabledReason`, read by screen readers on buttons and shown under menu
  items.
- ApprovalInbox: approving one document shows an inline message "PR-… approved" (announced, focus stays put)
  that stays until closed; with the new `onUndo` prop it has an Undo button.
- ApprovalInbox: approving several documents asks first in a dialog with the count, total amount and
  document numbers; Cancel has the focus.
- ApprovalInbox: `onApprove` / `onReject` may return `{ failed: [{ key, message }] }`; done documents leave,
  failed ones stay selected with the reason on the row (`item-error` part, `actions.error` in itemRender).
- ApprovalInbox: `loading` (placeholder rows) and `error` + `onRetry` (message with Try again) props.
- ApprovalInbox: A approves and R rejects the focused row; the keys are listed in the toolbar (`shortcuts`
  part), and the focused row's approve / reject buttons are reachable with Tab.
- ApprovalInbox: an empty search names the searched text and offers "Clear search"; each tab has its own
  empty text ("All done:..."). New parts `notice`, `item-error`, `shortcuts` and new locale keys for these
  texts.
- ApprovalMatrix: removing a rule, band or step shows "Undo" for 8 seconds (paused while hovered or
  focused); it restores the matrix exactly, and focus moves to the next (or previous) item after removing
  and back to the item after Undo.
- ApprovalMatrix: `onChange` gets the problems as a second argument (`(value, issues)`), so an app can hold
  back saving while one has level 'error'.
- ApprovalMatrix: `showPreview` adds a "Try a document" box (amount plus conditions from `dimensions`) that
  shows the band and steps that apply and marks them "Applies".
- ApprovalMatrix: bands out of amount order show a note with a "Sort by amount" button; core
  `bandsInOrder()` and `sortBands()` helpers.
- BudgetMeter: `aria-label` / `aria-labelledby` name the meter; in `size="small"` the title (not drawn)
  names the bar as "Budget <title>", so bars in a table have their own names.
- BudgetMeter: without a budget (0 or empty) "No budget set" shows instead of the meter; new locale texts
  `overShort`, `nearShort`, `ofBudget`, `includesRequest`, `noBudget`.
- ThreeWayMatch: `onUnaccept` takes an accepted variance back; after accepting, a message with Undo stays
  until closed, and accepted lines get an "Undo acceptance" button.
- ThreeWayMatch: `extraActions` adds own buttons (e.g. Hold, Reject) next to the built-in ones.
- ThreeWayMatch: `loading` shows placeholder rows; `error` and `onRetry` show an error message with a Reload
  button.
- ThreeWayMatch: a note under the table explains the variance formula (invoice amount − received qty × PO
  price); new parts `diff`, `empty`, `notice`, `note`; new locale texts (id_ID and en_US).
- VendorScorecard.Compare: `rankIncomplete` (false leaves vendors not scored on every criterion without a
  rank, placed last), `caption`, `loading` (placeholder rows, `aria-busy` and a spoken status), `empty` and
  `legend` props; new parts `caption`, `select`, `empty`, `legend`.
- VendorScorecard.Compare: a legend under the table explains the best-value star and how the score and
  grades are calculated (`locale.howCalculated`).
- VendorScorecard: core helpers `scoredCount` and `gradeBandsText`; `rankVendors` rows now carry `scored`,
  `total` and `tied`, and take a `rankIncomplete` option.
- VendorScorecard: new locale texts `tableLabel`, `open`, `scoredOf`, `notRanked`, `tie`, `empty`,
  `loading`, `howCalculated`, `trendSummary` (English and Indonesian).
- PrintLayout: `status` prints the document status (e.g. DRAFT, LUNAS) as boxed text under the number, on
  screen and on paper (new part `status`).
- PrintLayout: `fit` (default `true`) scales the preview down to the container width on narrow screens
  instead of scrolling; the preview is a named region (`locale.preview`) and is focusable with Tab when it
  scrolls.
- PrintLayout.Table: `caption` names the table (shown above it and read by screen readers).
- PrintLayout: Ctrl+P (the browser's Print command) prints only the PrintLayout sheets shown, without menus
  and sidebars; several sheets print one after another, each from a new page on its own paper.
- Core: `pageCss`, `sheetsPageCss`, `fitScale`, `mmToPx` and `PAGE_ATTR` in `PrintLayout/printUtils`;
  `printCss({ page: false })` leaves the @page rule out.
- TaxSummary: `showMethod` writes the rounding rule and the PPN formula under the summary (e.g. "Dibulatkan
  ke rupiah terdekat · PPN 12% × DPP 11/12").
- TaxSummary: `announce` (default true) tells screen readers the new amount payable (or total) about half a
  second after it changes; not on first render, not when the value is the same, and focus stays where it is.
- TaxSummary: DPP, PPN and PPh labels are wrapped in `abbr` with their full name (locale keys `dppTitle`,
  `ppnTitle`, `pphTitle`).
- TaxSummary: new locale keys `deducted`, `discountClamped`, `invalidPph`, `roundingNote` (English and
  Indonesian).
- computeTax: the result also carries `inclusive`, `rounding`, `precision`, `discountClamped` and
  `invalidPph`; the discount row has `clamped` when it was limited.
- normalizePph: optional `onInvalid` callback reports and skips an unknown type instead of throwing.
- AmountInWords: `decimalSeparator` prop and `terbilang()` option; `','` reads Indonesian-format strings
  ("1.250.000,50", "1.000" as one thousand).
- AmountInWords: locale texts `invalid` ("Invalid amount" / "Nominal tidak valid") and `empty` ("No amount
  yet" / "Belum ada nominal").
- AmountInWords: new demo for empty and invalid amounts typed in Indonesian format.
- SmartFilter: `label` prop shows a visible label above the box (also its accessible name); new parts
  `label` and `source`.
- SmartFilter: `parseTimeout` (default 10000 ms; 0 = no limit) stops waiting for `parse`, keeps the built-in
  reading and shows a message; `parse` now gets `ctx.signal`, aborted on a newer text, the time limit or
  unmount.
- SmartFilter: a "Try again" button after a failed or timed-out reading, and its own message when the
  browser is offline.
- SmartFilter: Undo after removing a chip.
- SmartFilter: new locale texts `sourceCustom`, `sourceBuiltIn`, `recognized`, `removed`, `restored`,
  `undo`, `retry`, `timeout`, `offline` (English and Indonesian).
- AISummary `generatedAt` shows "Generated <date, time>" under the summary; a summary made again in the
  panel shows its own time. New core helper `formatGeneratedAt`.
- AISummary `stale` shows "The data changed after this summary was made" with a Regenerate button, announced
  to screen readers, until a new summary is made.
- AISummary "Show previous version": after Regenerate the earlier summary stays one click away.
- AISummary `disabled` and `disabledReason`: the buttons stay visible but do nothing, the reason shows under
  the intro, and `autoGenerate` does not start.
- AISummary `feedbackReasons`: reasons offered after "Not helpful"; picking one calls `onFeedback('down',
  text, reason)`.
- AISummary new locale texts `copyFailed`, `feedbackReason`, `done`, `empty`, `restored`, `showPrevious`,
  `showLatest`, `previousVersion`, `generatedAt`, `stale`, `newTab` (English and Indonesian), and new parts
  `empty`, `stale`, `previous`, `time`, `reasons`.
- ExtractReview: `requireReview` (`'low'` default, `'all'`, `'none'`): pending low-confidence fields must
  get a decision first; pressing submit earlier lists them with links to each row instead of submitting.
- ExtractReview: corrected values are checked by field `type`, with a message under the edit box
  (`aria-invalid` + `aria-describedby`) and Save held back: `number` / `money` refuse text and read `Rp
  1.250.000,50` as 1250000.5, `date` is edited as dd/mm/yyyy with loose typing and a suggestion for days
  that do not exist, new type `npwp` needs 15 or 16 digits; a field `validate(value)` adds an own check.
- ExtractReview: `loading`, `error` + `onRetry` ("Try again") and `empty` states; submit is off while
  loading or failed.
- ExtractReview: document toolbar to zoom in / out and to hide the document (`defaultPreviewCollapsed`
  starts hidden, so the fields come first on narrow screens).
- ExtractReview: after "accept all", a message says how many fields were accepted, with "Undo all" until it
  is closed.
- ExtractReview core: `checkEdited`, `parseDateInput`, `formatDateInput`, `editText` and `blockingFields`
  helpers.
- AISuggestion: `onUndo(value, previous)`; after accept "Accepted: <value> · Undo" shows in the same place,
  and focus moves to the field or Undo instead of the page.
- AISuggestion: `status` (`loading` | `error` | `empty`) with `onRetry` shows a message in place of the
  suggestion.
- AISuggestion: `reveal="onRequest"` shows a "Show AI suggestion" button first, so the user decides before
  seeing the suggestion.
- AISuggestion: Alt+Enter in the bound field accepts the suggestion; the shortcut hint is always visible and
  linked to the field with `aria-describedby`.
- AISuggestion.Group: `onUndo(items)`; after an accept "Accepted: … · Undo" shows under the header, and
  after Accept all one Undo takes back every item.
- AISuggestion: new locale keys `shortcutHint`, `accepted`, `dismissed`, `undo`, `undone`,
  `acceptedCount(n)`, `left(n)`, `confidenceHigh/Medium/Low`, `loading`, `error`, `retry`, `empty`,
  `reveal`; new parts `badge`, `undo`, `status`, `reveal` (Group: `badge`, `status`, `undo`).
- Docs: AISuggestion demo for loading, error, empty and reveal on request.
- SwipeAction: `actionsButton` shows a visible button at the end of the row that opens a menu with every
  action, so they run with one click or tap, without swiping (new part `menu`).
- SwipeAction: `label` names the row for screen readers ("Actions for PO-001"); each action takes
  `ariaLabel`; new locale keys `actionsFor` and `menu`.
- SwipeAction: `onAction` gets a third argument `{ full }`, true when a long swipe ran the action, so the
  app can offer Undo.
- BottomSheet: `onClose` gets a second argument with the reason (`'close'`, `'mask'`, `'esc'` or `'drag'`);
  new type `BottomSheetCloseReason`.
- BottomSheet: `onBeforeClose(reason)` runs before closing; returning `false` (or a Promise of `false`)
  keeps the sheet open, e.g. to protect unsaved input. Repeat requests wait for the pending answer.
- BottomSheet: with `handle={false}` and more than one snap point, a resize button shows in the header, so
  the height can still change without dragging.
- BottomSheet: the handle (and the header resize button) explains the arrow keys to screen readers; new
  locale key `resizeHint`.
- BottomSheet core: `keyboardInset()` in `BottomSheet/sheetUtils` measures how much an on-screen keyboard
  covers.
- PullToRefresh: `showButton` (default `true`) shows a Refresh button at the top at all times (at least 44
  px), so touch and mouse users can refresh without the pull gesture; `showButton={false}` keeps the old
  button that only shows on keyboard focus.
- PullToRefresh: `timeout` (default 15000 ms; 0 = no limit): a refresh that runs longer counts as failed, so
  the indicator and button never stay locked; a late answer is ignored.
- PullToRefresh: `lastUpdated` shows "Last updated at 09.41" next to the button and in the error text.
- PullToRefresh: `onError` is called when a refresh fails or times out.
- PullToRefresh: new parts `bar` and `status` for `classNames` / `styles`; locale keys `lang`, `error`,
  `retry`, `lastUpdated`, `staleSince` (English and Indonesian).
- Core: `pullIntent`, `withTimeout` and `PullTimeoutError` in `PullToRefresh/pullUtils`.
- Chat: `loading` shows placeholder bubbles (and keeps the log busy) instead of "No messages yet" while the
  first messages load; `<eui-chat loading>`, Blazor `Loading`.
- Chat: streamed answers: a message with `streaming: true` keeps the log `aria-busy`, so screen readers read
  it once when it is done; with `onStop` the Send button becomes "Stop generating" (`<eui-chat stoppable>` +
  `stop` event, Blazor `OnStop` and `ChatMessage.Streaming`).
- Chat: `attachment.maxSize` (bytes); a picked file shows its size, and a file that is too large or outside
  `accept` shows why on its chip and holds sending until it is removed (Blazor `MaxSize`). Core
  `chatFileProblem()` and `anyStreaming()`.
- Chat: a visible "Enter to send · Shift + Enter for a new line" hint under the composer on wide screens,
  linked with `aria-describedby`.
- Conversations: `actions` / `onAction` give each enabled row an always visible "More for {title}" button
  beside the row button (never inside it), reachable with Tab; `<eui-conversations>` takes `actions` (JSON
  or a function property) and fires `action`; Blazor `Actions` / `OnAction`.
- Conversations: `onDelete` adds "Delete" at the bottom of the row menu; the row goes at once with an "Undo"
  bar (`undoDuration`, default 8000 ms, at least 5000, waits while hovered or focused), focus moves to the
  next row (or the one before), and `onDelete` runs when the time is up, when another row is deleted or when
  the list unmounts; `<eui-conversations deletable undo-duration>` with a `delete` event; Blazor `OnDelete`
  / `UndoDuration`.
- Conversations: `loading` shows placeholder rows while the list is empty; `error` (true or own message)
  with `onRetry` shows the error and a "Reload" button; `<eui-conversations loading error>` with a `retry`
  event; Blazor `Loading`, `Error`, `OnRetry`.
- Conversations: new parts `more`, `undo`, `loading`, `error`; new locale texts `noMatchFor`, `clearSearch`,
  `results`, `more`, `delete`, `deleted`, `undo`, `loading`, `loadError`, `retry` (English and Indonesian).
- Docs: a Conversations example with row actions, delete with Undo, loading and error states.
- Alert: `role` prop (React, `role` attribute on `<eui-alert>` taken off the host, Blazor `Role`); `''` or
  `null` sets no role.
- Alert: `returnFocus` prop (React: element, function or `false`; WC `return-focus` CSS selector or
  `"false"`; Blazor `ReturnFocus`): where the focus goes after the × closes the alert.
- Alert: a hidden type prefix ("Info:", "Success:", "Warning:", "Error:"; Indonesian "Info:", "Berhasil:",
  "Peringatan:", "Galat:") is read before the message; new locale keys `success`, `info`, `warning`,
  `error`.
- Alert: the close button is described by the message text (`aria-describedby`).
- Message: every message has a close button ("Close message" / "Tutup pesan", `closable: false` hides it);
  Escape inside a message closes it and focus goes back to where it was (React, Web Components, Blazor).
- Message: `action: { label, onClick }` adds one button such as Undo; the message then stays until used or
  closed, is announced politely, and F8 moves focus to the button (React, Web Components).
- Message: F8 moves focus to the newest message (its action, else its close button); F8 again goes back.
- Message: the type is read out first by screen readers ("Success:", "Error:",...), with texts in the new
  `Message` locale (en_US and id_ID); `message.config({ locale })` sets them.
- Message: new core helpers `messageDuration`, `messageLive`, `MESSAGE_FOCUS_KEY`, `MESSAGE_MAX_DURATION`.
- notification: F8 moves focus to the newest card and back again (`config({ hotkey })`, `false` turns it
  off); Escape closes the focused card (React and Web Components).
- notification: a corner with more than two cards shows a "Close all" button ("Tutup semua"); locale keys
  `closeAll` and `region`.
- notification: each corner is a region named "Notifications" ("Notifikasi").
- notification: a card with `onClick` can be focused and clicked with Enter or Space.
- notification: docs demo that keeps every notification in the NotificationCenter list, so a card that
  closed can be read again.
- ConfigProvider (React): `locale.Message` is passed to `message`, and `locale.Modal` to Modal.confirm /
  info / success / warning / error, so both follow the provider's language.
- Progress: `valueText` (string or `(percent, successPercent) => string`) sets the text screen readers read
  (`aria-valuetext`).
- Progress: `announce` announces 25 / 50 / 75 % once per run and "Done" / "Failed" when the status turns to
  it, in a polite live region.
- Progress: `percent={null}` for an unknown amount: no `aria-valuenow`, a sliding segment (a turning arc on
  circles) and the text "Loading…".
- Progress: `locale` prop and locale keys `label`, `done`, `failed`, `loading` (en_US + id_ID).
- Docs: Progress demo "Name, status, and announcements" (aria-labelledby, announce, valueText, unknown
  amount).
- LoadingBar: `status="error"` for a failed load: the line turns red, stays about 2 s instead of fading out
  like a success, and screen readers hear "Failed to load" once. New docs demo pairs it with an error
  message on the page.
- LoadingBar: `timeout` (default 30000 ms, 0 turns it off) and `onTimeout`: a load that runs too long turns
  the line to the warning color and tells screen readers it takes longer than usual.
- LoadingBar: a polite status line for screen readers ("Loading…" only after 1 s, then once "Loaded" or
  "Failed to load"); `announce={false}` turns it off.
- LoadingBar: `useLoadingBar()` counts several loads at once (`start()` / `done()` / `error()`, spread
  `bar.props` onto the bar), so the line ends only when the last load ends. New docs demo.
- LoadingBar: texts come from the locale (`LoadingBar` key in en_US / id_ID, `locale` prop); the default
  name is "Loading" / "Memuat".
- Skeleton: `locale` prop (`{ loading }`, new `Skeleton` locale key: "Loading…" / "Memuat…"), the one text
  screen readers hear while it loads.
- Result: `titleLevel` prop (default 2); the title is now a real heading and shows up in the screen reader
  heading list.
- Result: `autoFocus` prop moves focus to the title when the Result appears (e.g. after it replaces a form);
  the title is then described by the explanation.
- Result: `locale` prop and `Result` locale texts (screen reader status names, plain-language titles and
  explanations for 403 / 404 / 500) in English and Indonesian.
- Result docs: demo of a Result that replaces a form, and a 500 demo with "Try again", "Go back" and a
  copyable reference code.
- Empty docs: demo and guidance for the four kinds of empty state (nothing yet, nothing matches, failed to
  load, no access).
- Tooltip: wrapping nothing that takes keyboard focus (a plain span) logs a console warning once in
  development (React and Web Components).
- Tooltip docs: a "Touch screens and important information" demo, and notes on focusable children, touch
  screens and the hint being linked only while open.
- Popover: an Accessibility table in the docs (when to use hover or click, role, focus, Tab, Esc, long
  content, the development warning).
- Popover: a development warning when a hover-only popover holds links or buttons (React and Web
  Components).
- Popconfirm: `returnFocus` prop (React) picks where focus goes when the trigger is gone after closing; by
  default focus moves to the nearest element after the trigger (else before it), so deleting a table row no
  longer drops focus to the page (React, Web Components, Vue, Blazor).
- Popconfirm: a failed `onConfirm` (rejected promise or a throw) now shows the error's message, or the new
  locale text `failed`, inside the bubble with `role="alert"`; OK is enabled again and focus stays in the
  bubble for a retry (React, Web Components, Vue, Blazor).
- Popconfirm: `<eui-popconfirm>` gains an `error` prop (a message, or `true` for the locale text); Blazor
  `EuiPopconfirm` uses it when `OnConfirm` throws instead of failing the event.
- Popconfirm: a development warning when a danger OK button keeps the default "OK" text.
- Docs: Popconfirm "When to use" (confirmation vs. Undo vs. Modal.confirm) and "Accessibility" tables; demos
  in Indonesian with a failing async example and focus after a deleted row.
- Modal: `dirty` (React, Web Components `dirty`, Blazor `Dirty`): with unsaved changes a click outside does
  not close the modal, and Cancel, × and Esc first ask "Discard changes?" ("Discard changes" / "Keep
  editing"); the cancel callback or event runs only after discarding.
- Modal: `onCancel(e, trigger)` in React now also gets what asked to close (`'cancel' | 'close' | 'mask' |
  'escape'`), like the Web Components `cancel` event.
- Modal: `initialFocus` (`'auto'` default, `'panel'`, or a function; Web Components `initial-focus`): focus
  starts in the first field of the content instead of on the panel; an autofocus field keeps it, and a
  select or date picker as first field leaves focus on the dialog.
- Modal: `fullScreenOnMobile` (default true; Web Components `full-screen-on-mobile`): below the sm
  breakpoint (phones, 200% zoom) the panel fills the screen, the body scrolls, and the header and footer
  stay in view; footer buttons wrap.
- Modal (Web Components): `dialog-role` (`'dialog'` / `'alertdialog'`), `described-by` and `labelled-by` for
  the dialog panel; the confirm functions take `zIndex`. React passes `role` and `aria-describedby` through
  as before (now documented).
- Modal: new locale texts `discardTitle`, `discardContent`, `discardOk`, `discardCancel`, `failed`, `busy`
  (English and Indonesian).
- ReasonModal: `minLength` prop: a minimum length for a typed note, shown as a hint ("At least 10
  characters") from the start and checked on OK; a picked quick reason alone is still enough.
- ReasonModal: a `hint` part (data-slot="reason-modal-hint") and new locale texts `requiredPick`,
  `requiredHint`, `requiredPickHint`, `minLength`, `tooShort` and `failed`.
- Drawer: `dirty` prop (React, Web Components `dirty`, Blazor `Dirty`): with unsaved changes a click on the
  mask does nothing, and × and Esc first ask "Discard changes?" (texts from the Modal locale); `onClose` /
  the `close` event runs only after "Discard changes".
- Drawer: `initialFocus` ('auto' default, 'panel', or a function; Web Components `initial-focus`): with a
  mask, focus starts in the first field of the content.
- Drawer: `onClose` gets a second argument `trigger` ('close' | 'mask' | 'escape').
- Drawer: locale key `label` ("Panel"), the name screen readers hear for a drawer without a title or
  `aria-label`.
- Docs, Drawer: "When to use it" demo (Drawer vs Modal vs a page of its own vs BottomSheet, with links) and
  a "Without a mask" demo.
- Tour: a Skip button on every step but the last (`skip` prop, default true; locale key `skip`; part
  `skip`).
- Tour: `onClose(current, reason)` now passes the reason (`'close' | 'skip' | 'finish' | 'escape'`); the
  docs explain that a "do not show again" choice is stored by the app per user.
- Tour: a step without a title names the panel with the new locale key `label` ("Tour" / "Panduan").
- DocumentViewer: `alt` on `DocumentViewerFile` gives a picture its screen reader text (default: the file
  name).
- DocumentViewer: the toolbar is a named `role="toolbar"`; Left/Right arrows (and Home/End) move between its
  buttons.
- DocumentViewer: a spinner with "Loading file…" while a blob: PDF is read or a picture loads.
- DocumentViewer: a data: picture or PDF can be downloaded (through a blob made on click), also when it
  failed to load.
- Core: `readPdfSource()` tells a PDF source that is a PDF, something else, or could not be read;
  `isDataUrl()`.
- QRCode: `expiresAt` shows the time left under the code, turns `active` into `expired` when it runs out,
  and `warnBefore` (default 2 minutes) brings a warning and an Extend button (`onExtend`); new locale keys
  `expiresIn`, `expiring`, `extend`.
- QRCode: `showValue` writes the value under the code (a link for an http/https URL) and `caption` takes an
  own text, for people who cannot scan; new parts `wrapper`, `caption`, `timer`, `extend`.
- Watermark: `label` (default: the content text) is read once by screen readers before the content;
  `label=""` reads nothing.
- Barcode: an empty value shows a short text instead of bars (locale `empty`, part `empty`).
- Barcode: core helper `invalidChar()` returns the first character Code 128 cannot encode.
- Templates, Perbandingan RFQ: a submitted winner can be withdrawn ("Tarik pengajuan") until the purchasing
  manager approves; the earlier choice and reasons come back and focus returns to the winner group. After
  approval the button is gone and a note says why.
- Templates, Perbandingan RFQ: preview bar with the partial (one vendor has not replied, one item not
  offered), no quotations yet, loading and failed (with Reload) states, plus a "manager approves" step.
- Templates, Perbandingan RFQ: Subtotal and 11% VAT rows before the total; the note says item amounts
  exclude VAT.
- Templates, Vendor profile: a state picker for loading (placeholders, announced "Memuat data vendor"), a
  failed load and a vendor that is not found (both with "Coba lagi" and "Kembali ke daftar vendor"), and a
  new vendor with an empty state and one action per card ("Buat PO", "Unggah dokumen").
- Templates, Vendor profile: tabs Summary, Legal documents, Order history and Evaluation notes, kept in the
  page address (?tab=) so a link or reload opens the same tab and back / forward follow it.
- Templates, Dashboard pengadaan: period filter (Bulan ini, 3 bulan, Tahun ini) with the data time
  ("Diperbarui 4 Des 2026, 09.00 WIB"); every KPI shows its period and is compared with a period of the same
  length (1-4 Des vs 1-4 Nov).
- Templates, Dashboard pengadaan: KPIs, status legend items and budget departments link to the filtered
  list; request numbers in the approval queue link to the request detail.
- Templates, Dashboard pengadaan: preview bar to try the loading, per-card failure (with Reload) and empty
  states; the queue says "Tidak ada PR yang menunggu persetujuan" when empty.
- Templates, Master data: row selection with bulk actions (export, activate again, deactivate with a
  confirmation).
- Templates, Master data: preview bar to try the empty master and a failed save.
- Templates, Audit log: a preview bar to try the loading, failed (with Reload) and no-access states.
- Templates, Audit log: the detail drawer links to the changed record ("Buka BRG-1023"), or says the record
  was deleted.
- Templates, Login & halaman error: new session expired, maintenance and frameless 500 pages (as h1 pages
  without the app frame).
- Templates, Login & halaman error: the sign-in page says "Caps Lock aktif" while Caps Lock is on in the
  password field.
- Templates, Reimbursement: "Klaim saya" in the menu opens a claim list (Table) with the status in words; a
  claim number opens its details with the approval chain.
- Templates, Reimbursement: a claim that needs revision shows the reason with "Perbaiki dan ajukan ulang"; a
  rejected claim shows its reason; a paid claim shows the transfer date and account.
- Templates, Keuangan: `EMPLOYEE_MENU`, `EMPLOYEE_NOTIFICATIONS`, `MY_CLAIMS`, `CLAIM_STATUSES`,
  `CLAIM_MAX_AGE_DAYS` and `RECEIPT_MAX_MB` in the group data; the employee page shows only the employee's
  menu and notifications.
- Templates, Hutang usaha: payment status as text in the list and detail (Terjadwal, Diproses bank, Gagal
  with the reason and "Coba lagi", Dibayar sebagian); a payment dated today goes to the bank and is
  confirmed after a moment.
- Templates, Hutang usaha: "Ubah jadwal" and "Batalkan jadwal" for scheduled or failed payments, in the row
  menu, the selection bar and the detail Drawer.
- Templates, Hutang usaha: partial payment: an amount per invoice when one invoice is scheduled, the
  remaining amount in the list, and a payment history in the detail.
- Templates, Hutang usaha: aging filter (not yet due, overdue, 1–30, 31–60, >60 days); the KPI tiles open
  their tab or filter, and the overdue tile shows the aging counts.
- Templates, Hutang usaha: "Ekspor" downloads the shown list as CSV or Excel (also on the Dibayar tab).
- Templates, Dashboard anggaran: a warning on top names each department over budget (e.g. "Pemasaran lewat
  anggaran −Rp 170 jt") or nearly used up, with links; the remaining-budget tile turns red/amber instead of
  green.
- Templates, Dashboard anggaran: period choice (year, Q4, Q3); card titles follow the period and location.
- Templates, Dashboard anggaran: each department row can ask for a budget transfer or a budget increase,
  with a reason, remaining before/after, the approval flow and a discard check; the request joins the
  approvals list.
- Templates, Dashboard anggaran: loading, per-card failure with reload, and empty states, tried from a
  preview bar.
- Templates, Daftar cuti: a detail Drawer opened from the employee name or "Lihat detail" (dates, working
  days, balance, delegate, team clashes, approval flow); focus goes back to the row on close.
- Templates, Daftar cuti: a "Pengajuan saya" view where the HR manager cancels a waiting or not-yet-started
  request, with Undo.
- Templates, Daftar cuti: loading, failed (with "Coba lagi") and empty states (with "Hapus filter" when
  filters hide everything), tried from a preview bar.
- Templates, Daftar cuti: "N orang di tim juga cuti" in the date cell when people of the same department are
  on approved or waiting leave on the same days.
- Templates, SDM group: `hrMenu(pending)`, `hrNotifications(pending)`, `pendingCount`, `teamOverlap`,
  `overlapsPeriod`, `reservedDays`, `availableBalance`, `MY_LEAVES` and `HR_SELF` in the shared HR menu and
  data; HrShell takes a `pending` count.
- Templates, Dashboard SDM: data time with a reload button, a preview bar to try loading, per-card failure
  (with "Coba lagi") and empty states, and a viewer role switch.
- Templates, Dashboard SDM: period choice (9 or 4 weeks) on the attendance chart, with the range in its
  title; both charts get a summary sentence and a "show as table" toggle.
- Templates, Dashboard SDM: the leave queue gets Approve, Reject (with a reason) and Open per row, says "5
  of N requests", and its decisions update the KPIs, calendar and attendance breakdown.
- Templates, Penjualan: `salesMenu(late)`, `salesNotifications(late)`, `lateCount()`, `isLateDeal` and
  `SALES_TODAY` in the shared sales files; `SalesShell` takes an optional `late` so the menu badge and the
  notification follow the page's data.
- Templates, Pipeline penjualan: Preview bar with loading (skeleton), failed to load (Try again), empty and
  failed save states.
- Templates, Penjualan: shared `MONTH_TARGET` (monthly revenue targets), `WON_BY_MONTH` (deals won per
  month, adding up to the leaderboard total) and a sample `QUOTATIONS` list with validity dates plus
  `expiringQuotations(days)`.
- Templates, Stok barang: rows below the minimum get "Buat PR" with a suggested quantity (minimum -
  available - on order), also for several selected items; the request shows on the row so it is not ordered
  twice.
- Templates, Stok barang: "Lihat kartu stok" shows every movement in a date range, newest first, with
  document numbers and a running balance that ends at the on-hand stock.
- Templates, Stok barang: a "Dalam pemesanan" column (purchase orders not yet received) and the stock of the
  same item at every warehouse and bin in the drawer.
- Templates, Stok barang: scan by code or bin (a scanner's Enter opens the item; the Scan button can use the
  camera where the browser can read barcodes); search also matches bins.
- Templates, Stok barang: loading, failed (with retry) and empty states, "Hapus filter" when nothing
  matches, and "Data per..." with a reload button.
- Templates, Gudang: shared data gains stock lines in several locations, on-order quantities, a stock card
  and a reorder helper (existing exports unchanged).
- Templates, Transfer gudang: "Batalkan transfer" until the goods are received, asking for a reason in a
  ReasonModal; the status reads "Dibatalkan", the history keeps the reason and says what happens to the
  source stock.
- Templates, Transfer gudang: on receipt each line has "Qty diterima" (starts at the quantity sent) and a
  required difference reason (Rusak / Kurang / Lebih); the history reads "Diterima di..., 2 selisih".
- Templates, Transfer gudang: a "Diajukan / Menunggu persetujuan" stage; approval comes from the destination
  warehouse head (a labelled simulation button), not from the submitter.
- Templates, Tiket IT & GA: "Tiket baru" opens a form in a Drawer (title, category, location, priority with
  its meaning and time limit, description, photos); typed input asks before it is thrown away.
- Templates, Tiket IT & GA: the ticket number, the phone card and "Lihat detail" open the ticket details;
  tab, quick filters, filters, search, sort and page live in the URL hash, so Back returns to the same view.
- Templates, Tiket IT & GA: preview bar to try the loading, failed (with retry) and empty states on the
  table and the phone cards.
- Templates, IT & GA group: `TICKET_STATUSES` gains "Ditutup"; new `DONE_STATUSES`, `SLA_HINT`,
  `NEW_TICKETS`, `OVERDUE_TICKET`, `TICKET_HASH` and `itgaMenu(newTickets)`; `ItgaShell` takes `newTickets`.
- Templates, shell: `onNavigate(target, e)` is called before the side menu, a breadcrumb link, the brand
  link or a user menu item leaves the page; `e.preventDefault()` or returning `false` keeps the page, and
  `target.go()` repeats the click later without asking.
- Templates, shell: `titleHeading={false}` shows the page title as plain text, for pages whose
  DocumentHeader already holds the h1.
- Templates, shell: `userRole` sets the line under the user's name (e.g. an acting manager); it defaults to
  the user's description.
- Templates, shell: `homeHref` (default `#/dashboard`) for the brand link and "Beranda".
- Templates, shell: `onNotificationClick` is passed to the notification list, so a click on a notification
  can open its page.
- AGENTS.md: a guide for coding agents and contributors with the repository layout, the commands in CI
  order, the naming, text, sample-data, behaviour and styling conventions, rules per kind of screen (tables,
  forms, dates, dialogs, messages, charts, tabs, actions), how to change a component, a template, the
  changelog and the size budgets, and the known build pitfalls.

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
- Table: the pager shows "1–10 of 125" by default (was only with `pagination.showTotal`); `showTotal: false`
  hides it. React and Web Components.
- Table: the filter menu's "OK" button now says "Apply" ("Terapkan").
- Table: the filter button is named after its column and how many values are active ("Filter Status (2
  active)") instead of "Filter".
- Table: the sort button's tooltip says what the next click does (sort ascending, sort descending, cancel
  sorting).
- AppFooter: `extra` is no longer hidden on small screens; the footer row wraps and `extra` moves below the
  left content.
- AppSidebar: submenu parents and items without `href` are now `<button type="button">` instead of `<a
  href="#">` (no "link" role, middle click no longer opens `#`); `onClick` `domEvent` can come from either
  element.
- AppSidebar: menu rows are at least 44 px tall; in the wide sidebar long labels and group titles wrap
  instead of being cut off.
- AppHeader: free content (`children`) sits in a wrapper that may shrink, so the action buttons stay in view
  on narrow screens.
- AppHeader: the fullscreen button renders after mount, so server and client markup match.
- AppHeader demos: texts in Indonesian; "Keluar" in the user menu is no longer red (`danger` is for actions
  that delete data).
- NotificationCenter: the bell is named "Notifications, 3 unread" (was "Notifications (3)") and has
  `aria-haspopup="dialog"` / `aria-controls`; an own trigger (`children`) gets `aria-expanded`,
  `aria-haspopup` and the unread count as its description.
- NotificationCenter: the "week" group is called "Last 7 days" ("7 hari terakhir"); it covers 2 to 6 days
  ago, so "Earlier this week" could mean last week. The empty All tab says "No notifications yet" ("Belum
  ada notifikasi").
- NotificationCenter: the bell, the tab buttons, "Mark all as read", Undo and Try again are 44 px high on
  touch screens; on narrow screens the panel takes the full width.
- Space: `wrap` is now `true` by default for horizontal rows, and the root never grows past its parent
  (`max-w-full`), so a row of buttons no longer runs past a 375 px screen. Pass `wrap={false}` for one line.
- Splitter: the grip has a target of at least 24 px (44 px on touch screens) and the whole divider line is
  24 px wide on touch screens; the visible line stays 1 px.
- Splitter: collapse buttons are always shown (faint until the divider is hovered or focused) instead of
  only on hover.
- Col: `push` / `pull` use `inset-inline-start` / `inset-inline-end`, so they follow a right-to-left page.
- Row / Col docs: the negative margin of `gutter` (put the row in a padded container) and that `order` /
  `push` / `pull` change the look only, not the Tab or reading order.
- Background: the root no longer clips (`overflow: hidden` moved to the layer, which clips with
  `border-radius: inherit`), so focus rings, popups without a portal and zoomed text of the children are not
  cut off.
- Background aurora: the animation only shifts the layer (no rotate / scale) and the blur is 40 px instead
  of 64 px, lighter for weak devices.
- Background docs: movement longer than 5 seconds next to content needs a visible pause button; at most one
  moving aurora per screen; white text on the default gradient needs a scrim or a card. Demos 02 and 04 have
  a "Jeda gerakan" button with `aria-pressed`; demo 03 uses a still aurora with a scrim and prints dark
  text.
- Tabs: disabled tabs use `aria-disabled` in place of the native `disabled`, so screen readers still read
  them and the reason shows on hover; clicks and arrow keys still skip them. Styles that target `disabled:`
  on the tab should also target `aria-disabled:`.
- Tabs: closing a tab now reports `onEdit` / `edit` first and then moves the active tab to its neighbour
  (before: the other way round). In `<eui-tabs>` a handler that already chose another tab keeps its choice.
- Tabs: the × button is no longer a Tab stop (`tabindex="-1"`); Delete closes the focused tab instead, so
  the tab list keeps one Tab stop.
- Tabs: the × button is 24 px (was 20 px).
- Tabs: docs note that React `destroyOnHidden` loses what was typed in an unmounted pane, while `<eui-tabs>`
  keeps the content.
- Dropdown: a menu level without submenus is never taller than the screen and scrolls inside; every menu is
  at most the screen width and long labels wrap instead of running off the screen (React and Web
  Components).
- Dropdown: menu items are at least 44 px tall on touch screens.
- Dropdown: moving the pointer across other items on the way into an open submenu no longer switches it at
  once (150 ms grace), in React and Web Components.
- Dropdown docs: the `trigger` row and the basic demo recommend `trigger={['click']}` for action menus
  (default stays hover); dangerous items go last after a divider, with confirmation or undo in `onClick`.
- CommandPalette: the search box is named "Search commands" and the list "Results" (both were named like the
  dialog or the placeholder).
- CommandPalette: on screens below 640 px, labels and descriptions wrap to two lines instead of being cut to
  one.
- CommandPalette: when `search` returns results, up to half of `limit` is kept for them, so local matches
  can no longer push all server results out.
- Breadcrumb: an item with both a link and a menu keeps its link; a separate chevron button next to it opens
  the menu (before, the menu replaced the link).
- Breadcrumb: links and menu buttons are at least 24px tall, 44px on touch screens (coarse pointer).
- Pagination: page, jump and prev / next buttons are 44px on touch screens (coarse pointer), in every size
  and variant.
- Pagination: the "Go to" and simple page fields jump on Enter only, not when the field loses focus.
- Steps: with `onChange`, a disabled step is a disabled button (no `aria-disabled` on a plain box); the
  current step stays a button marked `aria-disabled`. `<eui-steps clickable>` does the same for disabled
  steps.
- Steps: bar titles wrap instead of being cut off.
- Anchor (React, Web Components, Vue, Blazor): vertical titles wrap instead of being cut off; horizontal
  links keep one line and carry the full title as a tooltip. Links are taller on touch screens.
- Anchor: renders nothing when there are no links (Web Components: the nav is hidden), so no empty
  navigation landmark is announced.
- Button: the focus ring uses the full primary color (light primary in dark mode) with a 2px gap, so it
  reaches 3:1 next to every look, text and link included (was primary at 30%). React and Web Components.
- Button: with `block`, a long label wraps onto more lines instead of running out of the button.
- Button: the spinner stands still when the user prefers reduced motion.
- Button: on touch screens the tap area grows to at least 44 x 44 px (an invisible layer), the button keeps
  its size.
- FloatButton: with `color`, the icon and text are dark on light colors (info, warning, light hex) and white
  on the others (white on warning was about 1.6:1).
- FloatButton: the description is 12px and wraps instead of being cut off (was 9–10px with an ellipsis).
- FloatButton: the focus ring uses the full primary color.
- FloatButton.Group with `trigger="hover"`: hover follows the mouse only; on touch screens a tap on the main
  button opens and closes the list, and a tap outside closes it. A click on the main button now closes an
  open hover group too (except right after hover opened it).
- Docs: Button demos in Indonesian; FloatButton demo notes `scroll-padding-bottom` so a pinned button does
  not cover the focused element.
- Form: fields are checked when the user leaves a field they changed and on submit, no longer on every key
  press; while the user types, only an error already shown is checked again, so it goes once the value is
  right (React and Web Components). `validateTrigger="onChange"` (Web Components
  `validate-trigger="change"`) keeps the old timing.
- Form.Item: `help` no longer hides the error messages: the help text shows first, the errors under it
  (React and Web Components).
- Form.Item: errors are no longer a `role="alert"` per field; the field reads them through
  `aria-describedby` (help, errors and `extra`), and the failed-submit summary is announced once.
- Form rules: messages say how to fix the value ("Email belum lengkap, contoh: nama@kantor.co.id", web
  address starting with https://, "contoh: 1500"); a number below `max` reads "cannot be more than N"
  instead of "cannot be longer than N".
- FormDraft: the notice is `role="status"` instead of `role="alert"`; Form.DraftStatus announces only "Draft
  saved" (and a failure), not every "Saving draft...".
- Locale id_ID: "draft" is now "draf" in the FormDraft texts.
- SchemaForm: `onFinish` may return a Promise. The submit button shows progress and `aria-busy` while the
  Form waits (a second submit is ignored); a rejection keeps the values, shows "Could not submit" plus the
  Error's message in an alert, and the button reads "Try again". The rejection is still passed on to the
  Form, so a draft is kept.
- SchemaForm: an unknown field type is a `console.warn` for the developer instead of a `role="alert"` box in
  the form; the Indonesian text says "Jenis isian ... tidak dikenal".
- SchemaForm: an untouched required checkbox says "... must be checked" instead of "... is required".
- SchemaForm: the error summary, `aria-required`, `aria-describedby`, validation on blur and reset with Undo
  now come from Form (no own copies).
- LineItems: fields and remove buttons are named with their row and item ("Qty, row 2: Work gloves", "Remove
  row 2: Work gloves").
- LineItems: after Add focus goes to the new item field and "Row 4 added" is announced; after a remove focus
  goes to the remove button now in that place, else the one before, else Add (never to the page body); the
  new total is announced once typing pauses.
- LineItems: the remove button is 32px high and fills its column (was 24px).
- LineItems: an empty editable list says how to start ("No items yet. Add the first item with the button
  below.").
- LineItems: Indonesian "Qty" is now "Kuantitas".
- LineItems: the price field no longer takes a negative value (min 0, applied on blur).
- LineItems: stacked labels are real `<label for>` elements tied to their fields.
- LineItems: docs advise layout `auto` on phones (layout `table` scrolls sideways).
- Upload: `maxCount` above 1 is now a hard limit: extra files are refused with a message instead of silently
  pushing the oldest files out (as documented; `maxCount={1}` still replaces, and says so to screen
  readers).
- Upload: remove / preview buttons are always visible (no longer only on hover); picture-card shows them
  under the tile. Buttons are 44 px on touch screens.
- Upload: a full picture-card list shows "Max N files" instead of hiding the add tile without a word.
- Upload: the focus ring is solid `ring-primary` (was 30 % transparent); row buttons got a focus ring.
- ImportWizard: the unmapped-required message names the fields (`requiredMissing(n, names)`; a one-argument
  override still works).
- ImportWizard: a failed import adds that the rows are still there and how to go on (`failedHint`); the "no
  rows" message says where to look.
- ImportWizard: Indonesian texts say "Lembar" for sheet and "Kolom tujuan" for field.
- ImportWizard: sample values on the mapping step wrap instead of being cut off; the required mark is a
  hidden "*" with "(Required)" for screen readers and a note that explains "*".
- ImportWizard: count chips use the number format of the ConfigProvider locale (en-US without one), not the
  browser's.
- Signature: Undo and Clear show their words next to the icon, have 44 x 44 px targets 16 px apart, and a
  visible focus ring.
- Signature: the root is a `role="group"` named by the Form.Item label (or its own aria-label); "Signature
  pad" is used only without a label. The `id` from Form.Item is on the root (was on the canvas).
- Signature: the empty-pad hint is larger and darker (text-sm, gray-600) for readable contrast.
- Signature: docs say to pick a pen color with at least 4.5:1 contrast against white, and that the pad does
  not scroll the page on touch screens.
- Fields (shared field look: Input, Select, DatePicker, InputNumber, ... also Web Components): borders reach
  3:1. Outlined uses the new field line (3.74:1 on white, 3.55:1 on the page, 4.20:1 / 3.63:1 in dark mode;
  was #dee2e6 at about 1.3:1); filled gets a bottom line in that color; underlined uses it too. Warning
  lines are amber-700 in light mode (5.0:1; the warning yellow was about 1.6:1).
- Fields, borderless: focus shows a solid primary ring (was nothing); error / warning show a colored border
  (was text color only).
- Fields with error / warning: focus doubles the status line (solid ring, or a second underline for
  underlined) instead of a 20 % halo that barely changed.
- Input.Search (also `<eui-input-search>`): `type="search"` and `enterKeyHint="search"` by default (a set
  `type` still wins); the browser's own clear button is hidden.
- Input: the clear, show-password and search icon buttons have a 24 x 24 px click area (layout unchanged).
- Input: without `maxLength` the count counts what people see as one character (an emoji counts once); with
  `maxLength` it counts like the browser's limit, so it reaches the limit exactly when typing stops.
- Docs: Input demos have visible labels or `aria-label`, show `autoComplete` (`current-password`,
  `new-password`, `email`, `tel`, ...), a status with a linked message, a read-only field and a loading
  search; the API table says a placeholder is not a label and `status` alone is not enough.
- InputNumber (also Web Components): `controlsLayout="stacked"` is now an always-visible ▲ / ▼ pair side by
  side at the right, each button 24 × 24 px or more (two stacked buttons cannot reach 24 px in a 32 px
  field).
- InputNumber (also Web Components): the decimal separator follows the locale's global `decimalSeparator`
  (id_ID shows "2,5"); without a locale, or with an own formatter / parser, it stays ".". A form post still
  sends "2.5".
- Slider: rail, track and mark dots reach 3:1 contrast (light and dark), the keyboard focus is a 2 px
  outline, the small size and the handles get a 24 px hit area.
- AutoComplete: with `defaultActiveFirstOption`, Enter only picks the first suggestion when the typed text
  starts one of its words; other free text stays as typed (Enter no longer swaps "ntor" for "Kursi kantor").
- AutoComplete: while `loading`, old results stay dimmed under a "Searching…" row and the listbox gets
  `aria-busy`.
- AutoComplete: the active suggestion has a primary tint plus a 2 px primary bar (was a 5 % grey); option
  rows are at least 44 px on touch screens.
- AutoComplete: labels and descriptions wrap instead of being cut off.
- AutoComplete: the clear button has a 24 px hit area and is named "Clear text" / "Hapus teks"; the "nothing
  found" text says the typed text can still be used.
- TagInput: Backspace in the empty field first marks the last chip; a second Backspace removes it (any other
  key cancels).
- TagInput: one message sums up every rejected entry by reason ("2 entries are already in the list. 3
  entries not added: at most 6 items") instead of only the first.
- TagInput: entries over maxCount stay in the field (like invalid ones) instead of being dropped.
- TagInput: only invalid entries use role="alert" and mark the field invalid; duplicates and the limit are
  read politely.
- TagInput: texts say what to do next ("... is not valid; check how it is written", "At most 6 items; remove
  one first"); the remove button is named "Remove tag X".
- TagInput: the chip that a typed entry duplicates is marked for a moment.
- TagInput: after removing with ×, focus moves to the next chip's ×, else to the input.
- InputOTP: a string `mask` now uses text boxes so the mask character shows (password boxes always drew the
  browser's dot); `mask={true}` keeps password boxes.
- InputOTP docs and demo: `onComplete` is only for checking the code, not for leaving the page or approving;
  the demo links and announces "Kode salah", states the code is valid 10 minutes, offers "Kirim ulang kode"
  without a countdown, and approves with a separate button.
- CurrencyInput: min / max no longer cut the value silently on blur; the value stays and a message ("At most
  Rp 50.000.000") shows with `aria-invalid` and `aria-describedby`. Inside a Form.Item that already shows an
  error, the item's message is used instead.
- CurrencyInput: with `allowNegative` the field asks for the full keyboard (`inputMode="text"`), since phone
  number pads have no minus key.
- CurrencyInput: docs say the component is React only for now (use InputNumber with thousands grouping
  elsewhere).
- DatePicker / RangePicker: the field shows the date in the locale's format (id_ID `25/12/2026`; en_US keeps
  `YYYY-MM-DD`) and reads loose typing (`25/12/2026`, `25-12-26`, `25.12.2026`, ISO); values stay
  `YYYY-MM-DD` (React and Web Components).
- DatePicker / RangePicker: the week starts on the locale's `weekStart` (id_ID Monday, en_US Sunday) in the
  grid and in the `thisWeek` / `lastWeek` presets.
- DatePicker / RangePicker: the format hint is linked with `aria-describedby` and shown in the popup footer.
- DatePicker.RangePicker: on narrow screens the presets sit above the month and the month takes the full
  width.
- DatePicker / RangePicker / TimePicker: bigger day cells, header buttons and time cells on touch screens
  (`pointer: coarse`).
- Select: without search the combobox is an inner span, so the clear button and tag × are no longer inside
  the element with role combobox (no nested interactive controls).
- Select: the clear button is always shown while there is a value, next to the arrow instead of over it;
  clear and tag × are 24 px targets.
- Select: the clear button is named "Clear selection" ("Kosongkan pilihan"); while searching the empty list
  says `Nothing matches "…"`.
- Select: the active option has a bar on the left besides the grey fill; option labels and lookup cells wrap
  instead of being cut off; tags and the chosen value have a `title` with the full text.
- Select: groups are `role="group"` named by their title (was a presentational title row); the listbox is
  named like the field.
- Select: `loading` shows a "Loading…" row in the list and sets `aria-busy` on it.
- Checkbox, Radio: the empty box line uses the field line token (3:1 in light and dark, was about 1.9:1);
  the box has a 24px hit area inside its label (also Table and Transfer selection boxes inside a label).
- Radio.Group button look: segments wrap on narrow screens, use a minimum height (small is now 24px, was
  20px), the focused segment shows a full primary outline, and the chosen segment has a 3:1 edge.
- Segmented: options are at least 44 px tall and wide on touch screens.
- Segmented: docs say when to use Segmented and when Tabs, list `aria-label` / `aria-labelledby` in the API
  table, and note that every arrow key press calls `onChange` (debounce heavy loading); demo result texts
  are `aria-live="polite"`.
- Switch: the off track is darker (`bg-secondary`, dark mode `line-field-dark` with black text), so the
  track, the knob and the text inside reach 3:1 / 4.5:1 in light and dark mode.
- Switch: the focus ring is the full primary color with a 2 px gap (was 30 % primary).
- Switch: `size="small"` (pill and segmented) has an invisible 24 px high click area; its look is unchanged.
- Switch: with a name (aria-label, aria-labelledby, `<label for>`, Form.Item) the text inside is hidden from
  screen readers, so it is not read twice or as the name.
- Switch: the small knob shows a check when on, like the default size.
- Switch: transitions stop with reduced motion.
- Rate: an empty star is an outline in the 3:1 field-border color and a filled star is solid amber-600
  (amber-400 in dark mode), so empty, half and full differ by shape and reach 3:1 contrast.
- Rate: every star has a hit area of at least 24 x 24 px, and every half star 24 px wide with `allowHalf`,
  in all sizes.
- Rate: `readOnly` is a named image ("Rating: 4.5 of 5 stars") out of the tab order instead of a focusable
  slider.
- Rate: the value is read as "3.5 of 5 stars" (locale decimal separator, "3,5 dari 5 bintang" in Indonesian)
  and "Not rated" for 0; without a name the slider is called "Rating".
- Rate: the focus ring is solid (`ring-primary`), and the grow on hover is off with reduced motion.
- TreeSelect: the tag × and clear buttons are 24 × 24 px; the clear button is always shown while there is a
  value and sits left of the arrow instead of on top of it.
- TreeSelect: with `multiple` / `treeCheckable` the search text stays after picking a node, so several
  matches can be picked in a row.
- TreeSelect: the tree is named by `aria-labelledby` (or the Form.Item label) when there is no `aria-label`.
- TreeSelect: typing a letter while the tree has focus goes on in the search field.
- Cascader: columns that do not fit scroll sideways inside the popup (newest column scrolled into view)
  instead of being cut off.
- Cascader: the active row has a primary tint and a 3 px primary bar (3:1) instead of a 5 % grey.
- Cascader: hover expand waits 150 ms, so crossing rows on the way to the next column does not switch it.
- Cascader: options with a level below carry hidden text "has sub-items"; option rows are 44 px tall on
  touch screens and at size large.
- Cascader: the clear button has a 24 px target, shows while the field has focus, and puts focus back on the
  field (without opening the list).
- Cascader: the search input is described by the chosen path (`aria-describedby`), and takes the Form.Item
  `aria-describedby` / `aria-required`.
- Transfer: the move buttons are named by count and target list ("Move 3 items to Approver PO", without
  titles "… to Selected"), use the middle size, and when nothing is ticked stay focusable with the reason
  "Tick items first"; no locale text says left / right any more. An own `moveRight` / `moveLeft` /
  `selectAll` on the `locale` prop still wins.
- Transfer: below 640 px (also at 200 % zoom) the lists stack and the move buttons point down / up; list
  titles and row texts wrap instead of being cut off.
- Transfer: the header count reads "2 of 10 selected" (Indonesian "2 dipilih dari 10") and adds "1 hidden by
  search" when ticked items are hidden; the select-all box names its list and, during a search, how many
  results it ticks.
- Transfer: rows are at least 44 px tall and the one-way remove button fills the row height (44 px wide).
- Transfer: the root group takes the Form.Item label and description; lists without a title are named
  "Available" / "Selected".
- ColorPicker: opening the panel moves focus to the color area; Escape, an outside click or picking a preset
  closes it and returns focus to the trigger; Tab out of the last control / Shift+Tab out of the first
  closes it and goes on from the trigger.
- ColorPicker: picking a preset closes the panel.
- ColorPicker: the trigger is named "<label>: #0D6EFD, blue" (or "No color"), with the shown text when it
  says more; a Form.Item label names it and its help / error describe it; it has `aria-expanded` and
  `aria-controls`, and the dialog is named.
- ColorPicker: hue reads "210°, blue"; the format group is named "Format"; RGB / HSB fields are named Red /
  Green / Blue / Hue / Saturation / Brightness through the locale.
- ColorPicker: tracks have a 24 px pointer area and 20 px thumbs; the area thumb is 20 px and takes Home /
  End / PageUp / PageDown; swatch borders reach 3:1; the popup scrolls instead of being cut off at 200 %
  zoom.
- SelectionBar: danger actions come last, after a separator.
- SelectionBar: the live region sits outside the bar, so the first "1 selected" and "Selection cleared" are
  heard.
- SelectionBar: the whole bar is locked (other actions, Select all, Clear, Esc) while an action runs; quick
  repeat clicks run an action once.
- SelectionBar: "Clear" is now "Clear selection" ("Batalkan pilihan"); the text buttons are always
  underlined and at least 24 px high; action buttons are described by the count (`aria-describedby`).
- Table: the selection bar's total and "Select all" use the filtered rows instead of the whole dataSource,
  name selected rows hidden by filters, say "on every page" when paged, can undo Clear selection, and return
  focus to the header checkbox when the focused row is gone.
- List: with paging the range ("1–10 of 25") shows by default (`showTotal: false` hides it); a page change
  reads out the new range, and from the bottom pager scrolls the list back to its start.
- List: a grid with only `column` gets one column on a phone (xs); `xs` set by hand still wins.
- List: demos name repeated actions after their item ("Buka PR-2026-00456"), use normal-size buttons, and
  read likes and comments as "12 suka", "0 komentar".
- EditableGrid: default `height` is `min(360px, 60vh)` (was 360), so the body keeps room at 200 % zoom.
- EditableGrid: the problem summary names the rows too ("3 problems in 2 rows"); the empty grid says "No
  rows yet. Add a row or paste from a spreadsheet" instead of "—".
- EditableGrid: Undo / Redo buttons carry a text label; footer buttons are larger on touch screens.
- EditableGrid: a second tap on the active cell opens its editor on touch screens.
- EditableGrid: the hint now lists every shortcut (Esc, Delete, Ctrl+Delete, F8, Ctrl+Y).
- ImportWizard: jumping from the problem list uses the grid's `focusCell` instead of simulating a press on
  the cell.
- FilterBar: deleting a saved filter asks once more on the same button ("Delete?"); the button is always
  faintly visible instead of only on hover.
- FilterBar: the chip × is named "Remove filter Status: is Pending" (new locale key `removeFilter`), not
  "Remove Status".
- FilterBar: a filter on a field missing from `fields` now shows as a chip (marked unknown) that can be
  removed, instead of being hidden while still sent in `onChange`.
- KanbanBoard: with the keyboard, `onChange` is called once when the card is dropped (not on every arrow
  key), and Escape no longer calls it.
- KanbanBoard: columns are named with their count and limit ("Submitted, 3 cards, limit 5"), cards sit in
  `role="list"` / `listitem` with a described keyboard hint, the WIP bar is a `meter`, and the over-limit
  state is in words.
- KanbanBoard: on touch screens and pens a card is dragged after a short long press; a quick swipe scrolls
  the page (cards no longer block scrolling).
- KanbanBoard: presses on buttons and links inside a card (itemRender) no longer start a drag or call
  `onItemClick`.
- KanbanBoard: overdue cards say "Overdue" next to the date; dates follow the app's language; fold buttons
  get a 44px touch area; muted texts use 75% ink for contrast.
- Tree: the keyboard row ring is full-strength `ring-primary` (light) / `ring-primary-light` (dark) instead
  of a 40 % tint.
- Tree: a selected row also shows a bar on its left and bolder text, not only a color.
- Tree: the edge of an empty checkbox is darker (3:1).
- Tree: long titles wrap instead of being cut off, and one level of indentation is 16 px on narrow screens
  (24 px from `sm`).
- Tree: on touch screens rows are 44 px tall and the open / close arrow's hit area grows to 44 px.
- Tree: with no rows the root is a named `group` holding the empty message as `role="status"` (a tree needs
  tree items).
- Card: the title wraps instead of being cut off with an ellipsis.
- Card: tool buttons have a full primary focus outline, grow to 44 px on touch screens, sit 4 px apart, and
  the close tool keeps 16 px from the tools before it.
- Card: docs say `hoverable` suits only clickable cards; the tools demo removes the Notes card itself and
  offers Undo.
- Statistic.Countdown: `onFinish` now also runs once at mount when the deadline has already passed
  (documented in the API table).
- Statistic.Countdown: the SSS format ticks once a second when the user prefers reduced motion.
- Collapse: the title is now a real `<button>` inside the heading instead of a `div role="button"`; the
  whole row still toggles on click.
- Collapse: `extra` sits next to the title button instead of inside it, so a button in `extra` is its own
  Tab stop and is not read as part of the title.
- Carousel: any move by the user (arrow, dot, swipe, arrow key) stops autoplay until Play is pressed, so
  touch screens no longer keep rotating.
- Carousel: any focus inside the carousel pauses autoplay, not only keyboard focus.
- Carousel: slides are named "Slide N of M" through the locale instead of "N / M".
- Carousel: dot buttons have a 24x24 px hit area; dots and arrow buttons have a darker fill and an edge so
  they keep 3:1 contrast on light and dark slides.
- Carousel: API docs note the keyboard (focus, then left / right) and warn against turning off both `dots`
  and `arrows`.
- Image: `alt` is required in the TypeScript type and a dev-mode console warning shows when it is missing;
  an image without `alt` gets no preview.
- Image: the preview trigger is named "View preview of {alt}" / "Lihat pratinjau {alt}".
- Image: the counter reads "Image 2 of 5" / "Gambar 2 dari 5", and screen readers hear it once with the alt
  ("Image 2 of 5: {alt}").
- Image: the error text says "Image failed to load: {alt}" / "Gambar gagal dimuat: {alt}".
- Image: preview toolbar and close buttons are 44 px; the toolbar scrolls on narrow screens.
- Charts: the light palette slots 2-5 are darker (#e86c2e, #00a484, #c28500, #d47199) so every series color
  reaches 3:1 against white; a test checks both palettes.
- Column / Bar: the default name comes from the locale ("Grafik kolom" / "Grafik batang") and numbers follow
  `locale.global.numberLocale` (id-ID: "12.500", "12,5 rb").
- Charts: with `loading` and no data yet, a chart-shaped placeholder of fixed height shows instead of "No
  data".
- Charts: when every series is hidden through the legend, a message and a "Show all series" button show
  instead of an empty plot (Column, Bar; other charts can pass `allHidden`).
- Bar: Up / Down arrows move between categories (Left / Right still work); `keyboardProps` takes an
  `orientation`.
- Area (and Line with `area`): the fill always starts at 0: `yAxis.zero: false` is ignored, and when `min` /
  `max` leave 0 out no fill is drawn.
- DualAxes: the axis captions sit in two fixed columns (left caption over the left axis, right over the
  right axis, also when a name wraps on a narrow screen) and both axis lines take their series' color.
- Scatter: plain dots are drawn lighter (opacity 0.6) so overlapping points show through.
- SCurve: without `today` the line at the last reported period reads "Data to {period}" instead of "Today",
  and that period is also in the summary and the chart's label (locale `dataUntil`). "Today" shows only when
  `today` is given and found.
- SCurve: the default plan color is a darker grey (at least 3:1 on white).
- SCurveSchedule: the deviation is written in words ("23.3% late" / "1.1% early") in the summary, the
  tooltip and the Excel notes; the deviation row cells have it as their title.
- SCurveSchedule: the original plan (baseline) curve is dashed, also in the legend.
- SCurveSchedule: a weight total that is not 100% also marks the weight column header (⚠, linked to the
  warning).
- SCurveSchedule editor: the weight is at most 100%; an end period before the start is an error (no more
  silent swap); the progress cannot drop below the period before or rise above a later number; the dialog
  shows the weight total after the edit; the progress field has its own name.
- Waterfall: a bar too narrow for its value gets a small ▲ / ▼, and the legend shows ▲ / ▼ next to increase
  / decrease.
- Radar `point` now defaults to true; each series has its own dash pattern (legend shows it) and 2.5 px
  lines.
- Pie table percents are shares of the whole total (not of the visible slices); the donut says "Total
  (shown)" after a slice is hidden.
- Funnel horizontal layout is drawn top to bottom when columns would be narrower than 72 px; only the five
  darkest ramp steps are used (all at least 3:1 against the surface).
- Tiny: the root is `role="group"` with `aria-roledescription` instead of a focusable `role="img"`; a
  formatter that returns an element no longer puts "[object Object]" in the name.
- Sankey: the arrow keys pass each node (its total) before the flows that leave it; focus starts on the
  first node.
- Sankey: bands are less pale (fill opacity 0.45, 0.7 when highlighted) so they keep 3:1 against the
  surface.
- Gauge: the band's bounds show under the value and in `aria-valuetext` ("Watch (70–90)"); a dev warning
  when a range has no `label`.
- Gauge: an empty value shows "No data yet" (locale) instead of "–", also in `aria-valuetext`.
- Descriptions: the plain variant is a description list (`dl`, with `dt` / `dd` per item) instead of div /
  span.
- Descriptions: `items=[]` shows the sentence "No details" instead of an empty box.
- Descriptions: the column count is cut to what fits the box itself (ResizeObserver), so a narrow side panel
  no longer keeps 3 columns; a bordered box narrower than 480 px puts each label above its value.
- Descriptions: the bordered box scrolls sideways (`overflow-x-auto`) instead of cutting content at 200 %
  zoom.
- Timeline: the root is an ordered list (`<ol>`); with `reverse` it gets `reversed` and its name ends with
  "Newest first" ("Terbaru di atas").
- Timeline: `pending={true}` shows the built-in text "In progress" ("Sedang berlangsung"); the pending item
  has `aria-current="step"`.
- Timeline: two-sided layouts (labels, `mode="alternate"` / `"right"`) fold to one side below `sm`, the
  label above the content.
- Timeline: in two-sided and horizontal layouts the DOM is always label then content; the side is set by
  grid placement.
- ApprovalFlow: levels after a rejection (status left out) are now "Stopped" instead of "Not yet"; the
  `waiting` label is now "Not their turn yet" ("Belum giliran").
- ApprovalFlow: `orientation="horizontal"` stacks vertically below the sm breakpoint instead of scrolling
  sideways.
- CommentThread: each comment is an `article` named by author and full time; Reply buttons are named "Reply
  to <author>" with `aria-expanded`.
- CommentThread: the filter is a group of `aria-pressed` buttons instead of tabs without panels.
- CommentThread: times carry `dateTime` and show the full time in a focusable tooltip instead of `title`.
- CommentThread: the composer has a fixed (screen-reader) label; the placeholder is only an example.
- CommentThread: Reply, filter and action buttons are at least 24 px high and get a 44 px tap area on touch
  screens.
- DiffViewer: record values without `render` now show numbers grouped and dates as a local date in
  `locale.global.numberLocale` (id-ID by default) instead of raw "12450000" / JSON; the number difference
  uses the same format.
- DiffViewer: a fold of unchanged lines is now a toggle with `aria-expanded`; it stays after opening, so
  focus stays on it, and it can be shut again.
- FlowDiagram: status names (done / running / failed / waiting) come from `locale.status` (id: Selesai /
  Berjalan / Gagal / Menunggu) in step labels and the screen reader list.
- FlowDiagram: a step's screen reader label names where it leads ("leads to: B (label)").
- FlowDiagram: idle links and arrows are darker (3:1 against the canvas); link labels are darker, get a halo
  in the canvas color and keep at least 9 px on screen when zoomed out.
- FlowDiagram: on screens narrower than 640 px the fit stops at zoom 0.6 and starts at the top-left; the
  background takes only sideways swipes, so a vertical swipe scrolls the page (steps, notes and group titles
  still take every touch).
- Calendar: `firstDayOfWeek` defaults to the locale's `weekStart` (Monday for Indonesian, Sunday for
  English); the prop still wins.
- Calendar: column headers and cell names use full weekday names; a cell reads "Tuesday, 15 December 2026, 5
  events: <titles>" (also in the small calendar) and a disabled reason.
- Calendar: event chips and the "+n more" button are at least 24 px tall.
- Calendar: events with a CSS color get black or white text, whichever has the higher contrast (was always
  white).
- Gantt: the task list takes at most 40% of the chart width on narrow screens (never under 96 px), so the
  timeline stays usable at 375 px.
- Gantt: the unfinished part of a bar keeps a solid outline, so progress no longer relies on a faint fill
  alone.
- Scheduler: times follow the language (09.00–09.30 in Indonesian) in column headers, bookings and cell
  names; `onSlotClick` still gets 'YYYY-MM-DDTHH:mm'.
- Scheduler: the booking status is written in the booking (tentative dashed, pending dotted), and
  overlapping bookings show "Conflict" and read out "Conflicts with...". Cancelled bookings never clash.
- Scheduler: day slots read out the day, time, resource and state; week cells read out the slot a click
  books, or that none is free.
- Scheduler: row heights, lanes and the name column grow with the browser text size (rem), so larger text is
  not cut off.
- Badge, solid Tag: preset colors (blue, geekblue, cyan, green, gold, orange, volcano, red, magenta, purple,
  gray) use the darker Ribbon shades, so the text keeps at least 4.5:1 contrast; gold and lime now have dark
  text. A unit test checks every preset.
- Avatar: the light ends of the built-in gradients are darker (ocean, sunset, forest, fire, lagoon), so
  white initials keep at least 4.5:1 contrast.
- Avatar: when the image fails to load, its `alt` becomes the avatar's name.
- Tag: the × button is named "Remove <text>" / "Hapus <teks>" (was "Close" / "Tutup"); an own locale with
  only `close` gives "<close> <text>".
- Tag: the × button has a 24 x 24 px click area, no faded look, and a full-strength focus ring;
  Tag.CheckableTag has a full-strength focus ring with offset.
- SlaBadge: near the deadline it shows an hourglass and "Almost due, 30m left" / "Hampir habis, sisa 30mnt",
  so it differs from the normal state without color.
- SlaBadge: Indonesian unit letters are now "hr / j / mnt / dtk" (the old "h" for days read as hours).
- SlaBadge: screen readers hear the time left in full words ("sisa 2 hari 5 jam") and the deadline, which
  was only in the tooltip; no live announcements while it counts down.
- Typography: the copy button is named after the text it copies ("Copy PO-2026-00123", cut at 40 characters)
  and is a 24 px target that does not make the line taller.
- Typography: "Copied" / "Could not copy" now stays for 5 seconds instead of 2, and as long as the button
  has the pointer or focus.
- Typography: Link, the copy button and the "more" button use the stronger primary color, so link text
  reaches 4.5:1 on white and on the page grey.
- Typography: a Link with `onClick` and no `href` acts as a button (role="button", Tab focus, Enter and
  Space).
- CodeBlock: `wrap` not set now wraps long lines on narrow screens (under 640 px) only; `wrap={true}` always
  wraps, `wrap={false}` never does (React, `<eui-code-block>`, Vue; Blazor `Wrap` false means not set).
- CodeBlock: the copy button is 44 px on touch screens.
- CodeBlock: a long title wraps to the next line instead of being cut off.
- CodeBlock: without tabs, the code area is a region named after the title ("Code orders.js") and takes a
  tab stop only when its code does not fit.
- CodeBlock: highlighted lines put their text in a `<mark>`, so screen readers can tell them apart.
- Compare: Up and PageUp now go the same way: right (higher value) in the horizontal layout, up (towards
  before) in the vertical layout; before, ArrowUp lowered the value while PageUp raised it.
- Compare: the slider value read out names both sides ("2024 30%, 2026 70%") and its name adds the text side
  labels ("Comparison position: 2024 / 2026"), so each Compare on a page has its own name.
- Compare: the divider line is 24 px wide to grab (was 16 px), and its keyboard focus shows a
  white-then-primary ring that stays visible on light and dark images.
- Icon docs: the size-and-color demo uses `var(--fg-warning)` for yellow (bright yellow was too faint on
  white) and names the icon-only delete button on the Button with a Tooltip instead of on the icon.
- DocumentHeader: primary buttons always sit last (rightmost) among the buttons, whatever the order of
  `actions`; danger items always sit at the bottom of the "more" menu under a divider.
- DocumentHeader: long meta values wrap instead of being cut off on phones.
- ApprovalInbox: the default empty text now reads "All done: nothing is waiting for your approval".
- ApprovalMatrix: bands no longer have move up / down buttons (moving only made overlaps); bands follow
  their amounts. The step remove button keeps 8px from the move buttons.
- ApprovalMatrix: adding a step focuses its role field, adding a band its upper limit, adding a rule its
  conditions.
- BudgetMeter: segment colors reach 3:1 against the track in light and dark mode (spent dark blue, committed
  blue, this request striped violet instead of the warning yellow), with a 2px gap between neighbouring
  segments.
- BudgetMeter: the meter value text names the budget and this request ("72% used of Rp 1.000.000, remaining
  Rp 280.000, including this request Rp 20.000").
- BudgetMeter: percentages between 99% and 100% keep one decimal, rounded down (shared `formatPercent`), so
  an amount short of the budget never reads "100%".
- ThreeWayMatch: accepting a variance beyond the tolerance first opens a dialog that names the item and the
  variance and needs a reason; `onAccept` gets the reason as a fourth argument.
- ThreeWayMatch: differing cells show the difference in numbers and percent (e.g. "+3,000 (+1.4%)", "−2 pail
  (−17%)"); the line and total variance also show a percent.
- VendorScorecard.Compare: with `onSelect` the vendor name is a real button ("Open scorecard of …") with a 2
  px focus outline; rows are no longer tab stops (a row click still selects).
- VendorScorecard.Compare: the best value per criterion shows a star icon besides its background, so it does
  not rely on color.
- VendorScorecard.Compare: the rank and vendor columns stay fixed on the left while the criteria scroll
  sideways on narrow screens.
- VendorScorecard.Compare: the small trend shows its last change next to it and its label reads the values
  and change in the number locale.
- VendorScorecard and VendorScorecard.Compare: a vendor scored on only some criteria shows "scored N of M"
  with its total (also in the score ring label).
- PrintLayout: `footerNote` defaults to the document number when `number` is a text, so it is printed in the
  bottom left margin of every page (`footerNote=""` for none).
- PrintLayout.Table: column headers have `scope="col"`; summary labels are row headers (`<th scope="row">`).
- TaxSummary: discount and PPh rows show a real minus sign next to the currency (−Rp 50.000) instead of "-
  ", plus a hidden word ("dikurangi") so screen readers read them as deductions; `rowRender` gets the same
  minus in `info.amount`.
- TaxSummary: docs say `rowRender` should return a `dt` + `dd`, and that one rounding mode applies to every
  amount, the discount included.
- AmountInWords: `terbilang()` now accepts strings with thousands separators that cannot be a decimal point
  ("1.000.000", "1.250.000,50", "1,000,000.50"); "1.000" still reads as one unless `decimalSeparator` is
  `','`.
- AmountInWords: a number above `Number.MAX_SAFE_INTEGER` logs a development warning that suggests a string
  or bigint (the words are still shown).
- AmountInWords: docs explain that the component follows the ConfigProvider language (default en, with the
  label in the same locale) while `terbilang()` alone defaults to id.
- SmartFilter: when `parse` is given, the chip row names the source of the reading ("Read by AI" or "Read
  automatically", plus "Reading…" while the custom reader works), so Enter during reading visibly applies
  the built-in result.
- SmartFilter: one short screen reader message after a pause ("Read by AI: 3 filters recognized",
  "Reading…", "Removed: …") replaces the live preview that was read on every keystroke.
- SmartFilter: removed chips stay removed while typing on; clearing the box or picking an example starts
  over.
- SmartFilter: the chip × button is a 24 px target.
- AISummary Regenerate keeps the current summary until the new one is complete; a failed, stopped or empty
  run shows the earlier summary again, unchanged.
- AISummary thumbs stay in place with `aria-pressed`, and the rating can be changed; "Thanks for the
  feedback" shows next to them and is announced.
- AISummary the AI note under the summary also shows while the text streams; with `disclaimer={false}` the
  AI badge still carries the note for screen readers and as a tooltip.
- AISummary the error text says what to do next ("Try again in a moment, or read the document itself").
- AISummary demos use the library's Indonesian texts ("Hentikan" instead of "Berhenti"), keep the AI note
  visible, and show `generatedAt`, `stale`, an empty result and feedback reasons.
- ExtractReview: source boxes are a single Tab stop (arrow keys, Home and End move between boxes); click or
  Enter on a box moves focus to its field row, which is read out with name, value, confidence and status.
- ExtractReview: focus stays in the row after Accept, Reject, Undo, Save and Cancel instead of falling back
  to the page.
- ExtractReview: the "n of m reviewed" counter is a polite live region.
- ExtractReview: row action buttons are 36 px, 44 px on touch screens; the dashed border of
  medium-confidence boxes is a darker amber that reaches 3:1 on white.
- AISuggestion: suggestions are marked as AI: the default label is "AI suggestion" ("Saran AI"), a callout
  or Group with an own title gets an "AI suggestion" badge, and the Group default title is "n AI
  suggestions".
- AISuggestion: confidence shows in words with the percentage ("High confidence (92%)"); a short text reason
  (up to 80 characters) shows right in the inline line.
- AISuggestion: Accept and Dismiss buttons are named with the value ("Accept: IT equipment"); Group row
  buttons name their row.
- AISuggestion.Group: Accept all is now a normal button, not the primary one.
- AISuggestion: a polite live region is in the page before its text; it announces the suggestion, the accept
  and what is left in a Group, without reading the buttons. The root no longer has `role="status"`.
- SwipeAction: when `fullSwipe` is not set, a long swipe no longer runs a side whose outer action is
  `danger`; it only opens that side. Set `fullSwipe` to keep the old behaviour, and offer Undo.
- SwipeAction: action buttons are at least 44 px high with larger text.
- BottomSheet: the content now scrolls with the mouse wheel and the keyboard at every snap point; below the
  top point a finger drag on the content still resizes the sheet.
- BottomSheet: the handle pill now has 3:1 contrast and the focus rings of the handle and the × button are
  solid.
- BottomSheet: the filter demo has a Cancel button, so the sheet with `dismissible={false}` always has a way
  out.
- Chat: the Reply button is always visible (no hover needed, so it works on phones) and is 44 px on touch
  screens.
- Chat: the "Read" tick is an eye icon, so read and delivered differ by shape, not only colour; all ticks
  are full white for contrast.
- Chat: the remove button of a picked file is 24 px.
- Conversations: the list is a single Tab stop (roving tabindex): only the open row (or the last focused
  one) and its "more" button are in the Tab order; arrow keys still move between rows.
- Conversations: long titles wrap onto a second line instead of being cut off.
- Docs: the basic Conversations example uses Indonesian texts.
- Alert: the default role is `alert` only for type `error`; the other types use `status` (was `alert` for
  every type).
- Alert: `showIcon` defaults to `true` for every alert (was only for banners), so the type is never shown by
  color alone.
- Alert: the close button is named "Close message" ("Tutup pesan" in Indonesian), was "Close"/"Tutup".
- Alert: the close button is 24 px with a 44 px click area (was 16 px).
- Alert: on screens narrower than 640 px the action moves to its own row under the text; long words wrap.
- Alert docs: the × is only for messages that may be ignored (an error that still applies stays without ×),
  and the app stores the "closed" state itself (demo with `onClose` and localStorage).
- Message: without a duration a message now stays long enough to read (at least 10 s, longer for long texts,
  up to 30 s) instead of 3 s; errors stay until closed; `message.config({ duration })` still sets the
  default.
- Message: the timer holds while the pointer is over the message or focus is inside it, and runs on with the
  time that was left (React now matches Web Components).
- Message: at most 3 messages show at once by default (`maxCount: 3`); a message that closes by itself is
  pushed out before one that stays, such as an error (also Notification's `maxCount`).
- Message: the stack has two live regions from the start, assertive for errors and polite for the rest;
  items no longer carry `role`, so nothing is announced twice; warnings no longer interrupt.
- Message: full width on narrow screens, and without `top` the stack sits below a top bar on narrow screens
  (8 px from `sm` up).
- Message: `onClick` is deprecated in the docs (a click on the message cannot be reached by keyboard); use
  `action`.
- Notification (React): the hover pause now resumes with the time that was left instead of starting over.
- Message: the demos are in Indonesian, the error demo no longer closes after 5 s, and a new demo shows an
  Undo action.
- notification: without `duration`, info and success cards stay 10 seconds (was 4.5); errors, warnings and
  cards with `btn` / `actions` stay until closed. An explicit `duration` still wins. Same in Web Components
  and Blazor.
- notification: `maxCount` defaults to 5 (was no limit); cards that close by themselves go first and the new
  card always shows.
- notification: cards keep clear of a phone's notch and home bar (safe-area padding); set `bottom` when the
  app has a bottom navigation bar.
- Progress: the bold look shows a small ✓ / ✕ next to the number for success / exception, so the status no
  longer relies on color alone.
- Progress: `aria-valuetext` is set by default: the shown text (also from `format`) plus the status, e.g.
  "70%, Failed".
- Progress: without `aria-label` or `aria-labelledby` the bar is named "Progress" ("Progres") from the
  locale.
- Progress: numbers below 100 are rounded down (99.6 no longer shows "100%"), with one decimal at most in
  the locale's format ("45,5%" in Indonesian).
- Progress: in dark mode the bar uses the lighter status colors, so it keeps 3:1 against its track; the
  inner text turns dark there.
- Docs: Progress demos use Indonesian names, a different one per bar.
- AdminLayout: its LoadingBar no longer announces "Loading…" itself (`announce={false}`); the layout keeps
  its own "page loaded" status, so a long load is not read twice. The bar now shows after the LoadingBar
  delay (200 ms).
- LoadingBar: `delay` now defaults to 200 ms so quick loads don't flash the line, and a shown line stays at
  least 300 ms. Pass `delay={0}` for the old behavior.
- LoadingBar: the glow at the leading edge sits at the logical end, so it follows the reading direction in
  right-to-left pages too.
- Spin: the fullscreen layer is darker (60% instead of 45% black), so the white tip text is readable over a
  light page.
- Spin: the visible spinner is now `aria-hidden`; screen readers get an sr-only `role="status"` region
  instead (React and Web Components).
- Result: the title and explanation sit in a live region (`role="alert"` for error / 500, `role="status"`
  otherwise), so screen readers read the outcome without the user pressing anything; an own `role` on the
  root or `autoFocus` turns it off.
- Result: a screen-reader-only status ("Success", "Failed", "Error 404",...) is read before the title, so
  the status no longer relies on the icon color.
- Result: status 403 / 404 / 500 without `title` / `subTitle` show plain sentences from the locale ("Page
  not found") instead of nothing; pass `null` to hide them.
- Result: darker warning icon color on the light yellow tile, and a darker lock icon on the 403 picture, for
  readable contrast.
- Tooltip: a light custom hex `color` gets dark text instead of white (React and Web Components share the
  same color logic now).
- Tooltip docs: the basic demo is in Indonesian and its plain text example takes focus with `tabIndex={0}`.
- Popover (React): a click popover is a dialog and its trigger gets `aria-haspopup="dialog"`,
  `aria-expanded` and, while open, `aria-controls`; a text-only hover / focus popover is now
  `role="tooltip"` and describes the trigger (`aria-describedby`), as in the Web Components version. A
  trigger with its own `aria-expanded` / `aria-haspopup` keeps them.
- Popover (React): the dialog is named by its title (`aria-labelledby`) unless `aria-label` is given.
- Popover (Web Components): a hover popover with focusable content is now a dialog too (labelled by its
  title, trigger linked with `aria-expanded`).
- Popover, Popconfirm: content taller than the screen scrolls inside the bubble instead of running off it.
- Popover docs: the basic demo keeps the hover example to text and shows the link in the click example; demo
  text in Indonesian.
- Popconfirm: Esc, a click outside and a click on the trigger now call `onCancel` in React, as in Web
  Components (the argument is undefined then); `<eui-popconfirm>` fires `cancel` for a press outside too.
- Popconfirm: while `onConfirm` is pending, Esc, a click outside and Cancel no longer close the bubble.
- Modal.confirm / info / success / warning / error (React, Web Components, Blazor dialogs): the dialog is
  now `role="alertdialog"`, named by its title and described by its content, and focus starts on Cancel (OK
  when there is no Cancel).
- Modal.confirm and friends (React): the default OK / Cancel texts come from the Modal locale instead of
  fixed English text; a ConfigProvider can hand them over with `setDetachedModalLocale` (Modal/detached.ts).
- Modal: a closing or closed modal is out of the accessibility tree at once (`inert`, `aria-hidden`, then
  the `hidden` attribute), also without CSS or transition events (React and Web Components).
- ReasonModal: what is required is said as text above the fields ("Required: pick a reason or write a
  note"), with or without quick reasons, instead of a lone `*`.
- ReasonModal: `okText` now defaults to the locale's OK text instead of a fixed 'OK'; the docs advise naming
  the action (e.g. "Reject request").
- ReasonModal: docs demos are in Indonesian, name the action on the OK button, and a new demo shows
  `minLength` and a failed save.
- Drawer: without a mask the panel is `role="complementary"` (named by its title), focus is not moved into
  it when it opens, and on closing focus goes back to the opener only when it was inside the drawer; focus
  in a page field stays there. Web Components too.
- Drawer: a closed drawer gets `inert` and `aria-hidden` right away and the `hidden` attribute after the
  close animation. Web Components too.
- Docs, Drawer form demo: Save and Cancel moved to the footer (Tab from the last field reaches Save),
  `extra` holds a secondary action, and the form uses `dirty`.
- Tour: Previous, Next, Skip and the close button are at least 44 x 44 px; Next is 48 px tall on narrow
  screens.
- Tour: the step counter reads "Step 2 of 5" ("Langkah 2 dari 5") instead of "2 / 5" and is read out by
  screen readers through `aria-describedby`.
- Tour: the highlight has a white line inside a theme-colored outline, so it stays visible on light and dark
  pages, also without a mask.
- DocumentViewer: the zoom percent button is named "Zoom 75%, fit to view" (starts with the shown text), and
  each zoom change is announced without moving the focus.
- DocumentViewer: file tabs and the zoom percent button grow to 44 px tall on touch screens.
- DocumentViewer: the load error now says the file may be damaged or no longer available and suggests
  downloading it.
- QRCode: the default screen reader name is "QR code" instead of "QR code: <raw value>"; give `aria-label`
  that says where the code leads.
- QRCode: the default blank margin is 4 modules (what scanners need) with or without the frame; it was 1
  with the frame.
- QRCode: with an icon the error level is never below Q, and the icon is kept to at most 30% of the code
  width.
- Watermark: the default marks are fainter (alpha 0.08 light, 0.10 dark) so dim text under them keeps its
  contrast; the docs say it is a light deterrent, not protection.
- Barcode: the SVG no longer shrinks below 1 px per narrowest bar; wrap it in `overflow-x-auto` on narrow
  screens.
- Templates, Daftar PR: the bulk bar is now the shared SelectionBar (count read out to screen readers), with
  counts on the buttons ("Setujui (3)", "Tolak (3)", "Ekspor (3)").
- Templates, Daftar PR: page title is "Daftar PR", matching the breadcrumb and the active menu item.
- Templates, Daftar PR: on narrow screens the Judul and Tanggal columns hide and the Nomor PR column stays
  fixed on the left.
- Templates, Daftar PR: the sample user is a purchasing manager who may approve; a "Staf" role in the
  preview bar hides Setujui/Tolak, and nobody can approve their own request.
- Templates, shared frame: `Shell` sets the browser tab title from the page title ("Daftar PR ·
  E-Procurement"), with a new optional `documentTitle` prop, and puts the old title back on unmount.
- Templates, Detail PR: the page header is now DocumentHeader with the total including VAT, the need-by
  date, who the request waits for and the SLA left; Print moved to the action menu as a print preview.
- Templates, Detail PR: on narrow screens a decision bar with the total sticks to the bottom, so the
  reviewer does not scroll back up to decide.
- Templates, Detail PR: sample comments, the approval note and attachments now match the meeting room
  renovation request.
- Templates, Detail PR: a state picker shows loading, a failed save, a request that is not found and a user
  who may not decide.
- Templates, Form PR: Batal now goes back to the request list, and with unsaved changes it asks first
  ("Lanjut mengisi" has the focus and answers Esc, "Buang perubahan" discards); the side menu and the
  breadcrumb ask the same way.
- Templates, Form PR: values are kept as a draft in the browser (Form draft) and offered back on the next
  visit; "Simpan draf" reports the real save time ("Draf tersimpan 10.42") and Form.DraftStatus sits next to
  the total.
- Templates, Form PR: on phones the sticky bar holds only the total and "Ajukan"; Batal and Simpan draf move
  below it.
- Templates, Form PR: attachments are limited to 10 MB per file (Upload maxSize), and the hint says a draft
  does not keep attachments.
- Templates, Form PO: an issued order or one waiting for approval is locked (fields, request ticks, item
  lines read-only) until "Ubah PO" is confirmed; an edit no longer turns the status back to Draft silently.
- Templates, Form PO: "Terbitkan PO" checks the fields with the Form's linked error summary (focus moves to
  it) instead of a short message that named a color.
- Templates, Form PO: issuing opens a summary dialog (vendor, total, items, delivery date, warehouse, term);
  the button spins while sending, a second click is ignored, and a failure shows a message with "Coba lagi"
  while the fields stay as they were.
- Templates, Form PO: unticking a request says how many items were removed and offers "Urungkan", which
  brings back the items, their edited prices and the tick.
- Templates, Form PO: a bar stuck to the bottom holds the total, the approval limit text (above Rp
  50.000.000 a purchasing manager approves first), "Simpan draf" and the submit button.
- Templates, Form PO: "Simpan draf" shows a saving state and "Draf tersimpan pukul..."; leaving the page
  with unsaved changes asks first.
- Templates, Form PO: changing the vendor keeps a payment term the user picked and says so; otherwise the
  new vendor's standard term is filled in with a note.
- Templates, Form PO: the page has a single h1 (the PO number in DocumentHeader); the breadcrumb moved into
  DocumentHeader and the frame only names the browser tab.
- Templates, Form PO: the print preview is marked DRAF (or "Menunggu persetujuan") until the order is
  issued, and "Cetak" sits in the dialog footer.
- Templates, Penerimaan barang: "Posting penerimaan" now asks first in a summary dialog (lines, value
  received and rejected, warehouse) with "Kembali" focused; the button loads while posting, and a failure
  keeps the dialog and every input with a message and "Coba lagi" (try it with the "gagal posting" state).
- Templates, Penerimaan barang: while posting is not possible, a list above the grid names each cause
  (missing delivery note or date, a rejected line without a reason, a quantity over what is open, missing
  photo proof); each item moves focus to the cell or field, and the posting button gives the reason.
- Templates, Penerimaan barang: unsaved changes are tracked; leaving through the breadcrumb, the menu or by
  closing the tab asks first (Simpan draf / Buang perubahan / Kembali), and the header shows "Draf disimpan
  pukul …" or "Ada perubahan yang belum disimpan".
- Templates, Penerimaan barang: the grid starts with Barang, Terima sekarang, Ditolak, Alasan and Sisa
  (code, ordered and earlier quantities move to the back, no row number column), so a phone shows the item
  and the quantity to fill side by side; problems name the item code.
- Templates, Penerimaan barang: the delivery data (delivery note, date, driver) comes before the item lines;
  photo proof has its own card.
- Templates, Penerimaan barang: Sisa reads "Lengkap" / "Kurang 8" besides its color, Ditolak is no longer
  shown in error red, and the help text no longer explains colors.
- Templates, Penerimaan barang: the document match notes that the received column includes this unposted
  draft.
- Templates, Perbandingan RFQ: no winner is chosen at first; submitting without one shows "Pilih pemenang"
  on the winner group, which is now named by its label.
- Templates, Perbandingan RFQ: the reason error sits on the Alasan group (marked required when needed) and
  focus moves to it; "lowest total price" is no longer offered as a reason for a dearer vendor.
- Templates, Perbandingan RFQ: focus moves to the result after submitting; the comparison table's scroll
  area takes keyboard focus; narrower item column and a "swipe for more vendors" hint on small screens.
- Templates, Perbandingan RFQ: the vendor scorecard table has a caption, empty and loading text, and leaves
  vendors not fully scored unranked.
- Templates, Vendor profile: "Buka blokir" asks for a confirmation first and is recorded in the evaluation
  notes, like blocking.
- Templates, Vendor profile: "Buat PO" warns when a legal document has expired; while the vendor is blocked
  the button says why and a note under it explains.
- Templates, Vendor profile: the document warning has a "Lihat dokumen" button that opens the documents tab,
  and the contact email is a link.
- Templates, Vendor profile: the on-time tile says whether it is above or below the 85% target in words; the
  KPI tiles no longer divide by zero for a vendor without orders.
- Templates, Vendor profile: the document row actions are labelled buttons ("Lihat", "Unggah baru", "Isi
  tanggal") in a column that stays visible on narrow screens.
- Templates, Dashboard pengadaan: the approval queue now comes right after the KPIs, before any chart (also
  on narrow screens and in keyboard order); "Lihat semua" opens the list filtered to Diajukan, sorted by SLA
  left.
- Templates, Dashboard pengadaan: chart titles name their period; the December column and point are marked
  "Des (1–4)", and the column chart sums up the month-to-date comparison and can show its data as a table.
- Templates, Dashboard pengadaan: status chart slices use the same colors as the status tags; request and
  order value use other colors plus hatching.
- Templates, Dashboard pengadaan: budget rows use BudgetMeter with a "Hampir habis" flag from 80% instead of
  a red bar only.
- Templates, Dashboard pengadaan: page text in Indonesian (persetujuan, anggaran); approval-rate change
  shown in points.
- Templates, Pengaturan: the tabs move to the top below the md breakpoint, so the fields keep their full
  width on narrow screens.
- Templates, Pengaturan: notification switches save at once (spinner while saving), with an "Notifikasi
  diperbarui" message and Urungkan; the tab has no Save button and says changes apply immediately.
- Templates, Pengaturan: a tab with unsaved changes shows a dot (Tabs `status="dirty"`), and the forms use
  `dirtyGuard` to ask before leaving the page; Save shows a spinner while saving (`Form.useStatus`).
- Templates, Pengaturan: approval rules say they apply to every user, can be locked with a reason for users
  without the right, and show a "old → new" summary in a confirm dialog before saving.
- Templates, Pengaturan: the director limit shows thousands separators (InputNumber `format="thousands"`);
  "Delegasi saat cuti" moved to the profile tab with a required date range.
- Templates, Master data: on narrow screens the Unit, Min. stock and Changed columns are hidden and the
  action column stays fixed on the right.
- Templates, Master data: a freshly saved item is highlighted; when the filters hide it, the message offers
  "Lihat" to show it.
- Templates, Master data: after deactivating or activating a row that leaves the list, focus moves to the
  next row (or the search).
- Templates, Kotak persetujuan: the summary tiles, the inbox tabs and the SLA badges now use one clock (the
  sample dates are moved to today), and the tiles count what the inbox shows, so "Mendesak" and "Lewat SLA"
  always match the Urgent tab and the badges.
- Templates, Kotak persetujuan: the preview now lists the attachments, the approval flow so far and a link
  to the full document.
- Templates, Kotak persetujuan: a Preview bar shows the loading, load failed (with Try again), empty ("Semua
  beres") and save failed states.
- Templates, Laporan: a running period counts only up to today ("Kuartal 4 2026 (s.d. 4 Des)", the chart has
  no values after today) and its trend compares with the same days of the previous period ("dibanding 1
  Jul–4 Sep 2026").
- Templates, Laporan: the data time ("Data per 4 Des 2026, 09.00 WIB") shows in a summary line above the
  KPIs with the period and departments, and in the Excel file and the printout.
- Templates, Laporan: the KPIs, chart titles and table title name the period.
- Templates, Laporan: the Pie draws at most five slices (smaller groups go into "Lainnya"); the Column chart
  has hatched series and a "Tampilkan tabel" button.
- Templates, Laporan: the Excel file and the printout hold the same columns in the same order as the table
  on screen (with "Rata-rata per PO"); the Excel file keeps the title, filters and column heads in view,
  bolds the heads, subtotals and total, and has a second sheet with the monthly numbers.
- Templates, Laporan: Excel export shows a busy button, names the file when it is done, and says "File gagal
  dibuat. Coba lagi." when it fails.
- Templates, Laporan: loading, failed (with "Muat ulang") and empty states, tried from a preview bar; the
  empty state offers "Hapus filter departemen" or the previous period.
- Templates, Pengguna & hak akses: Save now opens a summary ("+X hak, −Y hak, berlaku untuk N pengguna" with
  the rights added and removed) and the saved message offers Urungkan to restore the previous rights.
- Templates, Pengguna & hak akses: risky rights (delete, approve, and every action on user management) carry
  a warning mark that screen readers hear as "(berisiko)", plus a note under the matrix.
- Templates, Pengguna & hak akses: changing a user's role lists the rights gained and warns when risky
  rights are added (becoming Administrator gets a "Jadikan Administrator" button); the change can be undone
  from the message.
- Templates, Pengguna & hak akses: the member count of a role opens the Users tab filtered by that role, and
  each role shows who changed it last with a link to its change history.
- Templates, Pengguna & hak akses: "Batalkan" is now "Buang perubahan"; the number of unsaved changes is
  announced, and the save bar sticks to the bottom of the screen.
- Templates, Pengguna & hak akses: on narrow screens the role list becomes a Select.
- Templates, Pengguna & hak akses: the invite and role dialogs ask before closing with unsaved input.
- Templates, Audit log: the list starts at the last 7 days of the sample, and the quick ranges follow the
  sample's "today".
- Templates, Audit log: a failed sign-in now has its own "Gagal masuk" action in a danger color, also in the
  action filter.
- Templates, Audit log: the export file holds every changed field with its before and after value, the note,
  the IP and the device; IP and device show on wide screens only but are always exported.
- Templates, Audit log: on narrow screens the User and Module columns step aside (the user name shows under
  the record).
- Templates, Lupa kata sandi: each step change moves focus to a "Langkah N dari 3: …" heading, so screen
  readers read the new step; the final Result takes focus too.
- Templates, Lupa kata sandi: "Kirim ulang kode" waits 60 seconds with a countdown, spins while sending,
  clears the old code and shows an error when sending fails.
- Templates, Lupa kata sandi: wrong codes show the tries left; after 5 the code is cancelled and the code
  boxes lock until a new code is sent.
- Templates, Lupa kata sandi: the code step says "Bila email ini terdaftar…" with a spam folder hint,
  announces "Memeriksa kode…", and the password rules are linked to the field with a polite "Semua syarat
  terpenuhi" message.
- Templates, Halaman masuk: the lockout states the time it ends ("Coba lagi pukul …"), unlocks by itself,
  and "atur ulang kata sandi" is a link; a successful sign-in moves focus to the Result title.
- Templates, Login & halaman error: sign-in and forgot password show "Tidak bisa terhubung" on a network
  failure and keep what was typed.
- Templates, Reimbursement: submit checks the fields and every expense line in one pass and lists all
  problems in the linked error summary.
- Templates, Reimbursement: the submit button waits while sending; a failure keeps the values and offers
  "Coba lagi" ("Simulasi: server gagal" tries it); Simpan draf shows the time the draft was saved.
- Templates, Reimbursement: a submitted claim locks its fields and offers "Tarik kembali".
- Templates, Reimbursement: the hotel limit is checked per night (new nights field), each category shows its
  limit when picked, and the policy text lists every limit from the data.
- Templates, Reimbursement: lines warn when the cost is older than 30 days and when a receipt looks like
  another line's (same file, or same date, category and amount).
- Templates, Reimbursement: a cash advance larger than the claim total shows the amount to return instead of
  Rp 0.
- Templates, Reimbursement: Baca struk shows loading and a failure with "Coba lagi"; closing it after
  reviewing fields asks first; receipts over 5 MB are refused with a message.
- Templates, Reimbursement: the remove button sits at the top of each line, away from the receipt button.
- Templates, Keuangan: the budget transfer sample now moves budget into Pemasaran (IT → Pemasaran) instead
  of out of it.
- Templates, Hutang usaha: bulk actions moved to the Table selection bar with "Pilih semua N" for the whole
  tab; only shown rows are processed, and the bar says how many selected invoices the filter hides.
- Templates, Hutang usaha: every change (siap bayar, tahan, lepas tahanan, jadwalkan, batalkan jadwal) shows
  a message with "Urungkan".
- Templates, Hutang usaha: the source account chosen when scheduling is kept and shown in the detail;
  scheduling invoices that already have a schedule warns that the old one is replaced, and invoices at the
  bank are left out with a note.
- Templates, Hutang usaha: "Tandai siap bayar" names the invoices it skipped because they do not match the
  PO; holding a scheduled invoice says its schedule is cancelled.
- Templates, Hutang usaha: KPI tiles say they cover all data, the tab summary says when a filter applies;
  the empty table tells an empty tab from "no match" with "Hapus filter", shows placeholder rows while
  loading, and has an error state with "Reload".
- Templates, Hutang usaha: on narrow screens the vendor, 3-way match and hold reason columns are hidden (the
  vendor shows under the invoice number); the schedule dialog asks before discarding changes.
- Templates, Dashboard anggaran: the per-department chart now shows actual + PO commitments against each
  budget (BudgetMeter with the over-budget marker and "Lewat anggaran" text) instead of a budget-vs-actual
  Column that left commitments out.
- Templates, Dashboard anggaran: the department table comes right after the KPIs, shows commitments,
  remaining and a text status, puts over-budget rows first, sorts by remaining and ends with a total row
  equal to the KPIs.
- Templates, Dashboard anggaran: department names, document numbers and "Lihat semua" link to real addresses
  (filtered transactions, approval detail) instead of "#".
- Templates, Dashboard anggaran: the location filter uses each location's own numbers (approvals included)
  instead of scaling everything by one share.
- Templates, Daftar cuti: approving one request shows a message with Urungkan that puts it back to waiting;
  bulk approve asks "Setujui N pengajuan cuti?" first, naming the people and the rows left out for a short
  balance.
- Templates, Daftar cuti: bulk actions use SelectionBar and only touch selected rows that are on screen;
  rows hidden by a filter or search are named and left out.
- Templates, Daftar cuti: the "Menunggu" tab is sorted by the nearest SLA deadline and the SLA column can be
  sorted.
- Templates, Daftar cuti: the date filter is now a leave period that shows every leave touching it, not only
  leave starting on that day.
- Templates, Daftar cuti: the leave reason and rejection note wrap in full instead of being cut off with the
  text only in a tooltip.
- Templates, Daftar cuti: the balance column counts the person's other waiting and approved-but-not-taken
  annual leave ("setelah N hari pengajuan lain"), and approving checks that balance.
- Templates, SDM group: the menu badge and the waiting notification follow the page's live data instead of a
  count taken once when the module loads.
- Templates, SDM group: the menu item "Pengajuan cuti" is renamed "Persetujuan cuti", so it differs clearly
  from "Ajukan cuti".
- Templates, SDM group: the deciding user is now the HR manager (Manajer SDM), who may decide leave for
  every department, instead of a finance department head.
- Templates, Form cuti: a failed submit shows the Form error summary with links and focus instead of a toast
  that spoke of red fields.
- Templates, Form cuti: Batal goes back to the leave list and asks "Buang isian?" first when something was
  filled in; the form warns before the page is left with unsaved input.
- Templates, Form cuti: Ajukan waits while sending (second click ignored); a failure keeps the values and
  attachments with "Coba lagi" (try it with "Simulasi: server gagal").
- Templates, Form cuti: the success message names the first approver, takes focus and offers "Lihat
  pengajuan".
- Templates, Form cuti: "Simpan draf" (which saved nothing) is replaced by a real browser draft with its
  saved time shown.
- Templates, Form cuti: one-day leave can be half a day (morning or afternoon); 0.5 day counts in the
  balance and the approval chain.
- Templates, Form cuti: maternity leave can start 30 days from today at the earliest, with the reason shown
  in the calendar, the help text and the error.
- Templates, Form cuti: holidays carry a dot in the calendar and weekends and holidays cannot start or end
  the leave, with the reason (holiday name) read out.
- Templates, Form cuti: the date help text says the balance left after the request, and the sticky action
  bar stays on one line on a phone.
- Templates, Form cuti: the doctor's note upload refuses files over 5 MB.
- Templates, Form cuti: the balance now also counts waiting and approved leave not yet taken, shown as its
  own "Sudah diajukan" figure.
- Templates, SDM data: maternity leave carries `noticeDays: 30` in the leave types, and the leave form reads
  the rule from there.
- Templates, SDM data: unpaid leave is purple instead of grey in every HR page, so it never looks like an
  undecided request.
- Templates, Dashboard SDM: the last day of the attendance sparkline data equals today's attendance rate
  (96.4%).
- Templates, Dashboard SDM: the leave queue now sits right after the KPIs, before the calendar and charts
  (also in tab order and on phones).
- Templates, Dashboard SDM: every KPI opens its list; "Menunggu keputusan" and "Lihat semua" open the leave
  list filtered on waiting requests instead of a dead `#` link.
- Templates, Dashboard SDM: the calendar always shows names (and, for HR, the leave type) as text; on phones
  it becomes a list per date instead of colored dots.
- Templates, Dashboard SDM: leave types such as sick and maternity leave are only shown to the HR team;
  other viewers see "Cuti".
- Templates, Pipeline penjualan: the board uses `layout="auto"`, so the columns stack on narrow screens;
  cards are named by number and customer (titles repeat), and the card's "Move to" menu moves a deal without
  dragging.
- Templates, Pipeline penjualan: late cards show the word "Terlambat", not only a red date.
- Templates, Pipeline penjualan: "Showing x of y deals" with Clear filters while a filter is on, and "No
  deal matches the filters" with Clear filters when nothing is left.
- Templates, Dasbor penjualan: monthly targets, won deals per month and the expiring quotations now come
  from the shared sales data instead of local copies.
- Templates, Penjualan: the unused `FUNNEL` and `WEEKLY_DEALS` sample data, which no longer matched the
  leaderboard, are removed.
- Templates, Penawaran harga: a sent or submitted quotation is now read only; it changes only through "Buat
  revisi" (the revision number goes up, the old version stays in the version history in the header) or
  "Tarik pengajuan", and no longer falls back to Draf by itself when a field changes.
- Templates, Penawaran harga: "Kirim ke pelanggan" / "Ajukan approval" opens a confirm dialog with the
  recipient, total, validity date and terms; the quotation goes out only after "Kirim penawaran".
- Templates, Penawaran harga: a send with errors uses the Form error summary (linked, focused) in place of a
  "marked red" toast.
- Templates, Penawaran harga: send and save draft wait with a spinner and ignore a second click; a failure
  keeps the values (send: the dialog stays open with "Coba lagi"; save: an error message with "Coba lagi");
  a "Simulasi: server gagal" checkbox shows the failure path.
- Templates, Penawaran harga: unsaved changes are guarded when closing the tab or leaving through the side
  menu or breadcrumb.
- Templates, Penawaran harga: the print preview has a "Cetak / simpan PDF" button and uses the same payment
  term text as the form; "Simpan draf" and "Kirim" are hidden once the quotation is locked, and the status
  message says how to change it.
- Templates, Penawaran harga: after send, revise or withdraw, focus moves to the status message.
- Templates, Dashboard penjualan: period filter (this month, this quarter, this year) with the data time
  ("Diperbarui 4 Des 2026, 09.00 WIB"); KPIs show their period and compare with a period of the same length
  (1–4 Nov, 1 Jul–3 Sep, same days of 2025), trends computed from the data.
- Templates, Dashboard penjualan: new "Perlu ditindak" card right after the KPIs: deals past their close
  date, quotations about to expire, and a warning with the shortfall when the deals closing in December are
  less than the remaining year target.
- Templates, Dashboard penjualan: KPIs, funnel stages, sales person names, the December pipeline and every
  "Lihat semua" open the filtered Pipeline, Quotation or Customer list.
- Templates, Dashboard penjualan: the monthly chart now shows revenue against the monthly target (Line)
  instead of revenue and orders.
- Templates, Dashboard penjualan: loading, per-card failure with "Muat ulang", and empty states can be tried
  from a preview bar.
- Templates, Stok barang: "Dipesan" is now "Dialokasikan"; quantities show their unit; the stock level
  filter and the summary tile are both "Rendah atau habis" and count the same lines.
- Templates, Stok barang: "Transfer" opens a prefilled transfer form; "Cetak label" opens the print dialog
  with only the label and no longer claims it was sent to the printer.
- Templates, Stok barang: the Code column stays on the left on narrow screens and less urgent columns hide
  below 576/768 px.
- Templates, Stok barang: the label QR code keeps its quiet zone and the barcode margin is wider, so both
  scan reliably.
- Templates, Gudang: the menu badge and the stock notification are counted from the data ("N barang rendah
  atau habis").
- Templates, Stok opname: counting is blind; the system quantity, difference and value (on screen and on the
  printed sheet) show only in the new "Review selisih" stage, reached with "Selesai hitung, review selisih".
- Templates, Stok opname: "Isi yang kosong = qty sistem" asks first with the number of items (Batal
  focused), marks the lines "Dianggap cocok", and its message has Urungkan to empty them again.
- Templates, Stok opname: "Ajukan approval" opens a summary (items, variances, surplus, shortage, net, sheet
  will be locked) with Batal focused; the button loads while sending, a failure shows a message with "Coba
  lagi" and leaves the sheet unlocked, and focus moves to the "Lembar hitung dikunci" notice afterwards.
- Templates, Stok opname: changes save automatically ("Draf disimpan pukul HH.MM"); leaving through the
  breadcrumb or menu with unsaved changes offers Simpan draf / Buang / Kembali.
- Templates, Stok opname: on phones the count sheet shows one card per item (name and bin, a large Qty fisik
  field, reason and recount, code/unit/note behind "Detail").
- Templates, Stok opname: a "Pindai / ketik kode barang" field jumps to the item's Qty fisik on Enter, and
  names a code that is not on the sheet.
- Templates, Stok opname: a difference of 5 or more, or worth Rp 500.000 or more, needs a recount by another
  person, shown as "Dihitung ulang" in the variance list.
- Templates, Stok opname: what blocks submitting is a clickable list that takes you to the cell, with
  filters "Belum dihitung" / "Berselisih".
- Templates, Stok opname: the locked sheet shows the posting status, and a new "sudah diposting" state shows
  the posted adjustment with its journal number.
- Templates, Transfer gudang: "Kirim barang" and "Konfirmasi diterima" ask first in a dialog that names the
  stock change in numbers ("Stok Gudang Pusat berkurang 102 unit"), with "Kembali" focused.
- Templates, Transfer gudang: one error summary above the form lists wrong fields and item cells as links
  and takes focus; each link moves focus to the field or grid cell.
- Templates, Transfer gudang: stock is checked from the item lines at submit time, so changing the source
  warehouse after typing quantities is caught; a code used twice is refused.
- Templates, Transfer gudang: the step buttons show a loading state and are blocked while running; a failure
  keeps every input and offers "Coba lagi" (try it with the "gagal simpan" control).
- Templates, Transfer gudang: unsaved changes are marked ("Draf disimpan pukul..."), saving a draft is
  logged in the history, and leaving the page asks Simpan draf / Buang / Kembali.
- Templates, Transfer gudang: Kode, Qty kirim and Tersedia are the first grid columns so they stay in view
  on a phone, and the step buttons repeat under the item list (sticky at the bottom).
- Templates, Transfer gudang: history entries carry the time and who did the step.
- Templates, Tiket IT & GA: closing a ticket (row menu, bulk, phone actions) asks for a resolution note and
  shows a message with Undo that restores the status and technician; assigning also has Undo.
- Templates, Tiket IT & GA: bulk actions moved to SelectionBar ("Tugaskan 3 tiket ke…", "Tutup 3 tiket");
  selected tickets hidden by filters are named and left out of the actions.
- Templates, Tiket IT & GA: open tickets are sorted by time left by default, closed tickets after them;
  phones get a sort choice, select boxes, and an Actions button on each card (swiping only uncovers the
  buttons, a long swipe no longer runs an action).
- Templates, Tiket IT & GA: "Hapus semua filter" also turns off the quick filters and the tab; an empty
  result offers "Hapus filter".
- Templates, Tiket IT & GA: the SLA time per priority is explained under the filters and in the priority
  column; "Tiket saya" is renamed "Ditugaskan ke saya" in the menu and the quick filter.
- Templates, Tiket IT & GA: tickets that already have a technician can be passed to another one from the row
  menu.
- Templates, IT & GA group: the "Semua tiket" badge counts the new tickets from the data and is read as "N
  tiket baru"; the notifications name a ticket that is really past its SLA, and ticket TK-2612-0507 matches
  the ticket detail page.
- Templates, Detail tiket: the composer has two clear message kinds, "Balas pemohon" and "Catatan internal";
  internal notes are shaded and labelled "Internal · hanya tim IT", the send button names where the message
  goes ("Kirim ke Sari Dewi" / "Simpan catatan"), and replies under an internal note stay internal.
- Templates, Detail tiket: @mentioning a technician in a reply to the requester stops the send once with a
  warning and a "Jadikan catatan internal" button.
- Templates, Detail tiket: sending, Ambil tiket, Lanjut kerjakan, Tunggu pengguna, Selesaikan and Buka
  kembali wait for the server; a failure keeps the text (or the dialog open with the note) and offers "Coba
  lagi"; a "Simulasi: server gagal" box shows the failure path.
- Templates, Detail tiket: after a status change the focus moves to the new action button instead of the
  page body, and the new status is announced.
- Templates, Detail tiket: "Tunggu pengguna" asks for a message to the requester and shows the resolution
  SLA as paused with the time left; "Buka kembali" asks for a reason, logs it in the history and tells the
  requester.
- Templates, Detail tiket: a resolved ticket shows "Menunggu penilaian" with the automatic close date (3
  days), then the requester's rating and comment and the "Ditutup" status.
- Templates, Detail tiket: leaving through Kembali, the breadcrumb or the side menu with an unsent reply
  asks first, and Selesaikan warns when a reply is not sent yet.
- Templates, Detail tiket: the composer takes attachments and has a 2000-character limit.
- Templates, Booking ruang: the Book button shows "Menyimpan…" and cannot be pressed twice; the Drawer stays
  open until the server answers, and clashes are checked again on submit.
- Templates, Booking ruang: large rooms and orders with refreshments get the status "Menunggu persetujuan
  GA" (tag in My bookings, in the details and a dotted border in the schedule).
- Templates, Booking ruang: room facilities show in the schedule and the room choice; a needed facility the
  room lacks gives a warning with free rooms that have it.
- Templates, Booking ruang: all times carry "WIB", own bookings are marked "(saya)" in the schedule, and
  times that have passed today cannot be picked.
- Templates, Booking ruang: cancelling a booking shows a message with "Urungkan"; the page uses the built-in
  remove-button names of TagInput.
- Templates, Booking ruang: a preview bar simulates a slot taken by someone else or a network failure on the
  next save or cancel.
- Templates, shell: the brand link and "Beranda" in the breadcrumb go to `#/dashboard` instead of `#`.
- Templates, shell: the department "Maintenance" in the sample data is now "Pemeliharaan".
- Templates, shell: the sample count of requests for 1–4 December is now 29 (about 7 a day) instead of 125.
- Templates, Ajukan reimbursement, Penerimaan barang, Buat PR, Pengguna & hak akses, Buat penawaran, Detail
  tiket, Stock opname, Transfer gudang: the leave guard uses the frame's `onNavigate` instead of listening
  to every click on the document; closing the tab still asks.
- Templates, Dashboard pengadaan: "PR masuk" compares with a plausible count for 1–4 Nov, matching the
  smaller sample.
- Templates, Umum: the department "Maintenance" is now "Pemeliharaan".
- Docs, Table bulk actions demo: the description names the bar button "Batalkan pilihan", as the bar shows
  it.
- Web Components: the size budget of the bundle is 170 kB (gzip), was 135 kB, for the dialog, popover,
  notification, conversations and drawer behaviour added in this release.
- Tooling: the English locale generator keeps Alert's own texts file and reads a component's texts from its
  own folder first (Drawer reads a few of Modal's texts); the element type check treats `role` as a DOM
  member; the React type check no longer flags the word "any" inside a string type such as `'all' | 'any'`.
- Docs: the API tables of DualAxes, Funnel, Gauge and Heatmap list the shared chart props (error, onRetry,
  emptyText, summary, tableToggle), and Statistic.Countdown lists period, asOf, error and locale.
- React size budgets (gzip): Button only 9 kB (was 8), Table 80 kB (was 54), form fields 40 kB (was 29),
  everything 580 kB (was 420), for the states, undo, focus handling and texts added in this release.

### Fixed
- CommandPalette trigger, LineItems error summary, PullToRefresh refresh button and failed message: darker
  text in the light theme, so it keeps at least 4.5:1 contrast.
- VendorScorecard: a score that did not change since the last period shows a neutral mark and "No change since last
  period" instead of a green up arrow.
- ExtractReview: a field without a `confidence` says "confidence unknown" in a neutral color instead of "0%" (new
  locale text `unknownConfidence`). It still needs a decision, like a low one.
- PullToRefresh: a mouse pull that the browser interrupts goes back to its place instead of staying stuck, and does
  not refresh.
- Charts: the "Show table" button and the Treemap path links use the lighter primary color in the dark theme
  (contrast was 3.4:1).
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
- Overlays (Modal, Drawer, popups) and the shared Esc layer: Esc while an IME is still composing text (e.g.
  Japanese or Chinese input) cancels the composition only and no longer closes the overlay. Core exports
  `isComposing(e)`.
- AppHeader: the sidebar button points to the sidebar with `aria-controls` (the new `siderId` of
  `useAdminLayout()`).
- Form / SchemaForm types: `onFinish` may return anything again (`unknown`): a Promise keeps the form busy,
  other values are ignored, so existing handlers such as `(v) => v.email` still type-check.
- Table (React): hiding a column with the column chooser now re-applies the filters right away (the rows
  were worked out again only on the next data / filter / sort change).
- AdminLayout: the open mobile sidebar is now a modal dialog named "Main menu": Tab and Shift+Tab stay
  inside the menu and the page behind it (header, content, footer) is inert. Desktop is unchanged.
- AdminLayout: `main` gets `aria-busy` while `loading`, a status line tells screen readers when loading
  ends, and the LoadingBar is named from the locale ("Memuat…") instead of a fixed English "Loading".
- AppSidebar: in the icon-only sidebar the item name (also a ReactNode label or `menuItemRender` output) and
  its `extra` show in a tooltip on hover and on keyboard focus, instead of a browser `title` that only
  worked on hover with string labels.
- AppSidebar: in the icon-only sidebar a parent holding the current page gets `aria-current="true"`, the
  selected fill and a dot; its `aria-expanded` is `false` while the submenu is hidden, so Left no longer
  expands the sidebar.
- AppSidebar: Right on an open submenu moves focus to its first item.
- AppSidebar: menu items and the brand link show a visible focus ring.
- AppSidebar: group titles label their list (`aria-labelledby`).
- AppSidebar: without `logo` and without a text `title`, no stray "A" mark is shown; the fallback letter is
  hidden from screen readers.
- AppHeader: the light / dark button name comes from the locale ("Ganti ke mode gelap / terang") instead of
  fixed English text.
- AppHeader: action buttons with a badge are read with it, e.g. "Notifikasi, 3", "Notifikasi, 99+", "Chat,
  ada yang baru".
- AppHeader: the user button is named "Menu akun <name>" (also below `md`, where only the avatar shows); the
  avatar is hidden from screen readers and its picture has `alt=""`.
- AppHeader: the user button and the "More links" button carry `aria-haspopup` / `aria-expanded` themselves
  (not only the Dropdown wrapper).
- AppHeader: the sidebar button has `aria-expanded` (open on mobile, expanded on desktop).
- AppHeader: the fullscreen button is named "Keluar dari layar penuh" while fullscreen is on.
- AppHeader: the links `<nav>` has its own name ("Link atas"), different from the sidebar.
- NotificationCenter: opening the panel moves focus to its title, the panel is a dialog named by that title
  (a heading), and Tab / Shift+Tab stay inside it. Escape, opening an item or "View all" give focus back to
  the trigger; before, the panel was only reached after tabbing through the whole page and focus fell to the
  page after an item.
- NotificationCenter: unread rows say "Unread" as text for screen readers; the blue dot is hidden from them
  (its `aria-label` on a plain span was ignored).
- NotificationCenter: the All / Unread tabs follow the tab pattern: a linked `tabpanel`, arrow keys, Home
  and End, one tab stop.
- NotificationCenter: focus no longer falls to the page when "Mark all as read" turns disabled (it moves to
  Undo) or when an opened row leaves the Unread tab (it moves to the next row).
- Splitter: when the panels' `min` values add up to more than the container (a narrow screen), they are
  scaled down by the same factor, so the panels fill the container instead of running past it and cutting
  content off (core `roomyMin`, used by `limitsOf` and `fit`).
- Splitter: dividers report the real range from the panels' `min` / `max` in `aria-valuemin` /
  `aria-valuemax` (was always 0 / 100), have an `aria-valuenow` before the first measurement, point to their
  panel with `aria-controls`, and get distinct names with more than two panels ("Resize panels 1 and 2").
- Splitter: a clear 2 px focus outline on dividers, also on ones that can only fold (was a pale ring on the
  grip only).
- Splitter: moving a divider toward a collapsed panel (keys, step buttons, drag) no longer pops it open at
  its minimum; moving a collapsed panel open with the keys now clears its collapsed state (it stayed
  `inert`).
- Background: the layers, grain and scrim are hidden in forced colors mode and in print.
- Background: JSDoc and Blazor comments now list stars and spotlight for size / animated and the spotlight
  default opacity 0.45.
- Tabs: after × or Delete, focus moves to the tab now active, or to the + button when no tab is left,
  instead of falling to the page (React, `<eui-tabs>`).
- Tabs: a tab chosen from outside is scrolled into the strip for every type (card, editable-card and
  `indicator={false}` were skipped).
- Tabs: the line ink bar respects reduced motion.
- `<eui-tabs>`: `aria-controls` is set only when the tab's panel is in the page (with `destroy-on-hidden`,
  inactive panels are taken out).
- `<eui-tabs>`: a disabled tab no longer fires `tab-click`.
- Tabs demo "Add and close tabs" no longer picks the previous tab itself; it uses the library's choice (the
  next tab), as the docs describe.
- Dropdown (React): `aria-haspopup` / `aria-expanded` / `aria-controls` now sit on the trigger's first
  focusable element (as in Web Components), not on the wrapper `<span>` that screen readers never land on.
- Dropdown (React): menu items are out of the Tab order (`tabIndex=-1`); Tab on an item closes the menu and
  moves on from the trigger, instead of walking through every item and then dropping focus at the end of the
  page.
- Dropdown (React): picking an item with the keyboard or mouse gives focus back to the trigger instead of
  losing it to the page (unless the item's handler moved focus itself).
- Dropdown (React): with `trigger={['click']}`, Enter / Space open the menu and focus the first enabled
  item; ArrowDown on an open menu's trigger focuses the first item.
- Dropdown: Esc in a submenu closes that submenu only and goes back to its item; Esc on the top level still
  closes the menu (React and Web Components).
- Dropdown: a group (`type: 'group'`) is labelled by its title (`aria-labelledby`) in React and Web
  Components.
- Dropdown (React): a disabled item with a submenu no longer opens it on hover.
- CommandPalette: a failing `search` (rejected or throwing) no longer shows "No results": local results
  stay, an error message with "Try again" appears, and screen readers hear the error.
- CommandPalette: screen readers hear "Searching..." while the server is asked and then one count, never "0
  results" before the answer.
- CommandPalette: the hotkey ignores keys another handler already took (`preventDefault`, e.g. an editor's
  own Ctrl+K), IME typing, and a held-down key (no more open/close flicker); a hotkey without Ctrl / Cmd /
  Alt (e.g. "/") is ignored while typing in inputs, textareas and contenteditable.
- CommandPalette: Ctrl+K works on non-Latin keyboard layouts (the physical key is used when the typed
  character is not Latin).
- CommandPalette: group names with spaces label their group again (`aria-labelledby` pointed to ids that did
  not exist).
- CommandPalette: Esc while an IME is composing no longer closes the palette.
- CommandPalette: a server result repeating a key no longer gives duplicate options.
- Breadcrumb (React): an item with a menu could not be reached with the keyboard and opened on hover only.
  Its title is now a button (`aria-haspopup="menu"`, `aria-expanded`) that opens on click / tap, Enter,
  Space or ArrowDown with the focus on the first entry; Escape and a pick give the focus back.
- Breadcrumb (React): the last item lost `aria-current="page"` when it had a menu.
- Breadcrumb (Web Components): the menu trigger was a `span role="button"` that Enter and Space did not
  open; it is a native button now.
- Pagination: a page number outside 1..count in the "Go to" / simple field was quietly clamped; now the page
  stays and a message shows ("Hanya halaman 1–20", locale key `jumpInvalid`), linked to the field with
  `aria-describedby` and `aria-invalid`.
- Pagination: a new page is read out to screen readers in every variant, `simple` too ("Halaman 4 dari 20"),
  not only in `minimal`.
- Pagination: after a page change, a focused button that became disabled (next on the last page) or went
  away (a ••• button) dropped the focus to the page; the focus moves to the current page's button.
- Steps: each step's status is read out in words after its title ("Selesai", "Sedang berjalan", "Belum
  dimulai", "Gagal"), in every look.
- Steps: a failed step differed from a finished one only by color in the bar and dot looks; the bar caption
  now has a cross and the dot is a diamond.
- Steps (React): no arrow-key navigation; the arrow keys, Home and End now move between the clickable steps,
  as in Web Components.
- Steps: the "Step N" caption was English text in the code (also Web Components); it comes from the locale
  now.
- Reduce motion: transitions still waited for their `transition-delay`, so Steps changed one step after
  another for up to about 1.2 s; the delay is now zero as well.
- Anchor (React, Web Components, Vue, Blazor): after a link is used, focus moves to its section
  (`tabindex="-1"` when needed, without scrolling again), so the next Tab goes on inside that section and
  screen readers read it.
- Anchor: a sticky vertical list is at most as tall as the screen and scrolls by itself, so every link stays
  reachable at 200 % zoom.
- Anchor: with `updateHash`, the section in the address bar is scrolled to on page load (with
  `targetOffset`, so a sticky header no longer covers it) and again after Back / Forward; clicking the link
  already in the address adds no history entry.
- Anchor: the horizontal row scrolls the active link into view (the row only, not the page) and fades its
  edge where more links hide.
- Anchor: a link to an id that is not on the page warns once in the console instead of failing silently.
- Affix: while stuck, the scroll area keeps a `scroll-padding` of its height (plus offset), so a field
  reached with Tab is scrolled clear of a sticky toolbar or button bar; the area's own value comes back when
  it stops sticking.
- FloatButton: a button without a name (no aria-label and no text tooltip / description) warns once in
  development.
- FloatButton: a link with `target="_blank"` says "(opens in a new tab)" in its name, gets `rel="noopener
  noreferrer"`, and a `javascript:` href is dropped.
- FloatButton.BackTop: after a click, focus moves to the scrolled element or `<main>` instead of dropping to
  `<body>` when the button hides.
- FloatButton.Group: opening and closing no longer remounts the main button (its tooltip and badge wrappers
  stay), so keyboard focus stays on it.
- Form: the draft was cleared before `onFinish` finished; it is now cleared only after `onFinish` succeeds
  (for a Promise, once it resolves). A rejected Promise keeps the values, the draft and the unsaved state,
  and is not thrown again.
- Form: a double click on submit called `onFinish` twice.
- Form.Item: fields got no `aria-describedby` to their help / error text in React, and no `aria-required`
  (React and Web Components); a plain `<input>` / `<select>` / `<textarea>` child now also gets the label's
  `id`, `aria-invalid`, `aria-required` and `aria-describedby`.
- Form: password fields (`input type=password`, e.g. Input.Password) are never saved in a draft, without
  listing them in `exclude`.
- FormDraft: a storage that refuses the draft (full, blocked, private mode) now shows "The draft cannot be
  saved in this browser" in Form.DraftStatus instead of failing silently.
- FormDraft: after Discard / Undo focus moves to the button that takes the pressed one's place instead of
  the page.
- Form rules: spaces around an email or web address no longer make it invalid; `type: 'number'` accepts a
  number typed as text ("12") and `min` / `max` then compare the number; NaN is no longer a number; a
  `pattern` with the `g` flag gives the same answer every time.
- Web Components: native `<input>` / `<select>` / `<textarea>` inside `<eui-form-item>` now follow the
  form's `disabled` (and are enabled again when it goes; fields disabled on their own stay disabled).
- SchemaForm: a label written as an element no longer gives "[object Object]" in the checkbox message, the
  required message (`messageLabel`), the Rate `aria-label` or the signature `alt`.
- SchemaForm: a field hidden by a condition drops its error, so an old error does not come back when it
  shows again.
- SchemaForm: an empty value in read-only mode is read as "Empty" by screen readers (the "-" is hidden from
  them).
- LineItems: read-only mode shows the item and unit labels from `itemOptions` / `units` instead of their
  values.
- LineItems: an extra column whose title is not a string no longer leaves its field without a name.
- LineItems: the discount amount uses a real minus sign (−Rp 250.000), so screen readers say "minus".
- Upload: files refused by `accept`, by a drop of several files without `multiple`, by `maxCount` or by a
  rejected `beforeUpload` no longer vanish silently: a message near the area names the file, the limit and
  the fix, and screen readers read it (`Upload.LIST_IGNORE` stays silent on purpose).
- Upload: progress is a `progressbar` named after the file with its percent; "uploaded" is announced
  politely and "failed" at once.
- Upload: a failed file shows the word "Failed" and the reason (not only a red border / icon tooltip),
  linked to its buttons with `aria-describedby`.
- Upload: built-in request errors are shown in the locale's words ("The connection was lost...", "The server
  refused the file (413)...") instead of "Network error" / "Upload failed (413)"; "Uploading" comes from the
  locale.
- Upload: focus moves to the next row (or the trigger) after a remove, retry, Undo or closing the message,
  instead of falling to the page.
- Upload: a second click on remove while `onRemove` waits removes once; a rejected `onRemove` keeps the file
  instead of an unhandled rejection; request callbacks after unmount or after a newer retry are ignored.
- Upload: long file names wrap on narrow screens and show the full name as a tooltip; spinners and the
  progress bar respect reduced motion.
- Upload: the picture-card add tile is a button inside an `<li>` (was `<li role="button">`); the file list
  is named "Attached files".
- ImportWizard: Back then Next no longer throws away cells fixed in the Review step. When the column mapping
  changed after a fix, a dialog offers "Keep my fixes" (focused first, also Escape; fixes stay for fields
  whose column did not change) or "Build again from the file".
- ImportWizard: "Choose another file" and switching the sheet ask first when the mapping was changed by hand
  or cells were fixed.
- ImportWizard: a file that cannot be read now says why, with a way out: too many rows, too large, locked
  with a password (or old .xls), no sheets, or a file type outside `accept`.
- ImportWizard: CSV files had no size or row limit and could freeze the tab; they now have the same limits
  as .xlsx (100,000 rows, 50 MB).
- ImportWizard: a dropped file is checked against `accept`.
- ImportWizard: "Reading the file…" is announced (status region), the box is `aria-busy` and the file input
  is disabled while a file is read; a later file, a reset or unmounting drops an older read.
- ImportWizard: the grid's status text ("Row n") used the position in the grid; it now uses the file row,
  like the Row column.
- ImportWizard: the sheet select has a label; the drop box focus ring has full contrast.
- ImportWizard: a failing template download shows a message instead of an unhandled rejection.
- ImportWizard: no state update after unmount when an import or file read finishes late; a second click
  while importing does nothing.
- Signature: `aria-invalid` is no longer set on the `role="img"` canvas; in Type mode it is on the name
  field.
- Signature: Clear could not be undone.
- Signature: focus no longer drops to the page when Clear, Undo clear or the last Undo removes the focused
  button.
- Signature: no crash when ResizeObserver is missing.
- Input.Search (also `<eui-input-search>`): the icon-only `enterButton` had no name; it is now "Search" (a
  button with text keeps its text as name).
- Input.Search (also Web Components): while `loading` the button has `aria-busy` and is named "Searching…",
  and Enter or more clicks do not search again.
- Input (also Web Components): the clear button no longer shows on a `readOnly` field.
- InputNumber (also Web Components): "1.000" typed or pasted with id_ID was read as 1; it is now 1000
  ("1.250.000,5", "2,5" and "2.5" also read right).
- InputNumber (also Web Components): pasted text such as "Rp 1.250.000" is cleaned instead of refused; text
  without a number shows a message.
- InputNumber (also Web Components): unreadable text on blur no longer empties the field; the last value
  stays, with a message.
- InputNumber (also Web Components): the stacked buttons are disabled at min / max like the side buttons;
  `readOnly` no longer steps with the buttons or arrow keys (React).
- Slider: range handle names ("Minimum" / "Maximum", "(min)" / "(max)") come from the locale.
- Slider: on touch screens a finger moving across the rail scrolls the page (`touch-pan-y`); a tap picks a
  value, a move along the rail drags.
- Slider: the first and last mark labels line up with the rail ends, so they stay inside on 375 px screens.
- Slider: Escape hides the value bubble (also on hover) without closing a dialog around it.
- Slider: `aria-valuetext` is no longer lost when the tooltip formatter returns an element
  (`ariaValueText`).
- AutoComplete: `aria-controls` / `aria-activedescendant` are set only while the listbox exists.
- AutoComplete: the searching / nothing-found rows are no longer role-less items inside the listbox;
  spinners are hidden from screen readers.
- AutoComplete: Esc no longer gets swallowed by an open-but-empty list (the Esc layer follows the visible
  list), so a Modal around it closes.
- TagInput: the message id comes from useId, so two fields without id no longer share "taginput-error".
- TagInput: the × has a 24 x 24 px hit area and a visible focus ring.
- TagInput: a long tag shows its whole text (wrapping) while its chip has focus or is marked, not only on
  hover.
- TagInput: `aria-describedby` reaches the input (was the outer element) and is joined with Form.Item's help
  text; Form.Item's required sets aria-required.
- TagInput: `onClose` from tagRender does nothing while disabled.
- TagInput: Esc that closes the message, the mark or the undo line no longer also closes a surrounding
  dialog.
- InputOTP: pasting or autofilling a whole code (exactly `length` characters) replaces every box from box 1,
  wherever it lands and whatever was there; before, "12" + "987654" pasted in box 3 gave "129876". Focus
  goes to the last box and `onComplete` runs once.
- InputOTP: a pasted message such as "valid 10 minutes, code 482913" gives 482913 instead of joining every
  digit into 104829.
- InputOTP: with a status, focus no longer paints the primary line over the red / amber status line.
- CurrencyInput: Enter with a value outside min / max no longer submits the form (and does not call
  onPressEnter).
- CurrencyInput: pasted amounts are read in any common format: "1,250,000.50" gives 1250000 (precision 0) or
  1250000.5 (precision 2), not 125000050; "(1.000)" and "Rp 1.250.000,-" are understood; an unclear paste
  ("1.2.3,4,5") leaves the text as it was and shows an example of the format.
- CurrencyInput: a minus typed or pasted while negatives are not allowed is refused with a message instead
  of turning the amount positive.
- CurrencyInput: more than 15 digits are refused with a message instead of being rounded; formatAmount
  writes the digits of 1e21 and up instead of "1e+21".
- CurrencyInput: the currency symbol is read by screen readers (linked with `aria-describedby`); a status
  set on the field still shows its icon.
- CurrencyInput: a "." from a phone keypad is read as the decimal comma where decimals fit, while thousands
  dots typed by hand still group thousands.
- CurrencyInput: Delete just before (and Backspace just after) a thousands dot now removes the digit beyond
  it instead of doing nothing.
- CurrencyInput: pasting into a read-only field no longer changes it; a `ref` passed to the field reaches
  the input.
- CurrencyInput: demo labels name the currency.
- DatePicker / RangePicker / TimePicker: a wrong typed date or time is no longer silently undone; the text
  stays with a message (with a suggestion such as "31/02/2026 tidak ada. Maksudnya 28/02/2026?" or the min /
  max limit), `aria-invalid` and `aria-describedby` (React and Web Components for the dates).
- DatePicker / RangePicker: the calendar grid has `row`s, full weekday names on the column headers, and each
  day is named in full ("Kamis, 3 Desember 2026, hari ini, terpilih").
- DatePicker / RangePicker (Web Components): `aria-controls`, `aria-activedescendant` and unique cell ids
  follow the keyboard day, as in React.
- DatePicker.RangePicker: the wrapper is a named `group`, both inputs have a name (joined with the Form.Item
  label), and the dialog is named.
- DatePicker / RangePicker: the clear button also shows on keyboard focus and on touch screens.
- DatePicker / RangePicker: Home / End go to the start / end of the week; TimePicker columns take Home / End
  (first / last item) and PageUp / PageDown (5 items).
- DatePicker.RangePicker: on a narrow screen `aria-activedescendant` only points at a day of the month that
  shows.
- Select: Enter / Space on a tag × or the clear button opened the list, and Backspace on a × removed the
  last tag; keys on those buttons now only do what the button does.
- Select: after a tag × or the clear button focus went to the page body; it goes back to the combobox /
  search input (without opening the list).
- Select: with show-search the chosen value was not read (it sat only in a drawn span); the input now reads
  it through `aria-describedby`.
- Select: after choosing from filtered results (multiple) the highlight jumped to another option; it stays
  on the chosen one.
- Select: `aria-controls` is set only while the list is open.
- Select (React): a Select that becomes disabled while open closes its list.
- Select (Web Components): a re-render no longer removes the `aria-required` a Form item put on the
  combobox.
- Checkbox: an `indeterminate` box stays indeterminate after a click when the prop does not change (React).
- Segmented: the chosen option has a ring with at least 3:1 against the track in light and dark mode, so it
  shows without relying on the faint fill; in Windows high contrast it takes the system highlight color.
- Segmented: an icon-only option without `title` is named by its value instead of having no name.
- Segmented: `block` labels wrap to the next line instead of being cut off (zoom, narrow screens).
- Switch: `loading` no longer drops focus to the page: it uses aria-disabled instead of the native disabled,
  blocks clicks / Space / Enter itself, and announces "Saving…" when loading starts while it has focus
  (React and `<eui-switch>`).
- Switch: an app `onClick` was silently replaced; it now runs first and `preventDefault()` in it cancels the
  change.
- Switch, segmented without a name: the current side's name was lost while loading (the spinner replaced
  it); it stays for screen readers.
- Switch inside Form.Item: the item's help / error ids are kept in `aria-describedby` with the switch's own.
- Rate: clicking the chosen star again (allowClear) empties the stars at once; the preview returns only
  after the pointer moves.
- Rate: the second click of a double click no longer clears the value the first click set.
- Rate: `size` from Form is now used (the own prop still wins).
- TreeSelect: Enter / Space on a tag × or the clear button pressed that button instead of opening the
  dropdown (the clear button of a single field without search could not be used from the keyboard).
- TreeSelect: after removing a tag, focus moves to the next tag (or the one before it, or the search field)
  instead of being lost.
- TreeSelect: Tab from the open tree closes it and moves on after the field, Shift+Tab returns to the field;
  focus no longer falls to the page end. Focus leaving the field for elsewhere closes the dropdown.
- TreeSelect: `aria-controls` is set only while the dropdown is open, and points to the dropdown (it named
  an id no element had).
- Cascader: a lazy option whose load ended with no children (or an empty `children` list) no longer spins
  forever.
- Cascader: search results set `aria-selected` for the current value (same meaning as in the columns) and
  carry a `title` with the full path.
- Cascader: "No matches" is no longer an `li` without a role inside a listbox.
- Cascader: no state update after unmount when a load settles late; hover and type-ahead timers are cleared.
- Transfer: after moving or removing, focus goes to the neighbour row of the list the items left (its search
  box or the list when it is empty) instead of falling to the page.
- Transfer: an empty list ("No items yet") is told apart from a search without a match ("Nothing matches
  'xyz'" with a Clear search button).
- Transfer: the remove button of a row whose title is an element no longer reads "Remove [object Object]".
- ColorPicker: a wrong hex code is no longer dropped silently: it stays in the field with an error and a
  hint; Escape goes back to the color from before the typing.
- ColorPicker: the fields inside the panel no longer take the Form.Item's id, label or error status.
- SelectionBar: a rejected action Promise was swallowed without any message.
- SelectionBar: closing the bar while focus was inside it sent focus to `<body>`.
- List: loading with no data showed "No data" behind the spinner; it now shows placeholder items only.
- List: the items behind the loading spinner could still be clicked and reached with Tab; they are inert
  now.
- List: horizontal items no longer squeeze the title on a narrow screen (375 px, 200 % zoom): the extra and
  the actions move under the content.
- List: the list of items is named by its header (`aria-labelledby`).
- EditableGrid: deleting a row with the mouse no longer drops focus to the page; it goes back to the grid on
  the next row (or the previous one at the end).
- EditableGrid: a row added with Add row no longer shows "Required" on its empty cells until the person
  leaves the row (onChange `info.errors` still lists them).
- EditableGrid: the grid's table has `role="presentation"` and the row number cells `aria-colindex="1"`, so
  the grid structure is complete and the table needs no name of its own.
- EditableGrid: the active cell's problem is no longer read twice (the status line is no longer a live
  region; the cell keeps its `aria-description`); the status line wraps instead of cutting off on narrow
  screens, and long cell values show their full text on hover.
- EditableGrid: the active cell stays inside the grid when the parent removes rows; removed a focus ring
  class that had no effect.
- FilterBar: panels ("+ Filter", chip editor, saved filters) move focus to their first control on open (also
  after picking a field or going back) and return it to the trigger on Esc, Apply or an outside click; their
  value boxes were never focused before.
- FilterBar: after removing a chip, focus moves to the next chip, then the previous one, then "+ Filter";
  after "Clear all" to "+ Filter"; focus no longer falls to the page body.
- FilterBar: the bar is a named `role="search"` region, the search box has a name, the result count in
  `extra` is a polite live region.
- FilterBar: panels are named dialogs and their triggers carry `aria-haspopup="dialog"`; value boxes, range
  boxes, the option list (a named group) and the condition select have names; the "Save current filters"
  title is a real label of its input.
- FilterBar: chips use stable keys, so removing one no longer moves the open editor to another chip.
- KanbanBoard: `canMove` could be bypassed with the keyboard (it was checked per step); it is now checked
  from the column the card was picked up in, and refused columns are passed over.
- KanbanBoard: a held card that lost focus (Tab, a click elsewhere, a dialog opening) kept the board locked;
  it is now put back and announced, and other cards can be taken at once.
- KanbanBoard: moving a held card into a folded column lost the focus; folded columns are passed over by the
  arrow keys, and a menu move into one focuses its unfold button.
- KanbanBoard: pointer drag start and Escape during a drag are announced.
- KanbanBoard: "No items" shows next to "+ Add card" in an empty column.
- KanbanBoard: the card role description and the date language are no longer hard-coded English.
- Tree: a checkable tree no longer sets `aria-selected` next to `aria-checked` on its rows.
- Tree: `isLeaf: false` without `loadData` still opens an empty branch (unchanged); with `loadData` it now
  loads.
- Card (React): the maximized card moves focus inside, keeps Tab inside, and gives focus back to the
  maximize button on Esc, backdrop click or Restore.
- Card: the maximized card is a dialog named by the card title (`aria-labelledby`), in React and WC.
- Card: the collapse tool has `aria-expanded` and `aria-controls`; every tool button names its card through
  `aria-describedby` on the title.
- Card: closing the card moves the focus to the next element on the page instead of losing it.
- Card: while loading the body has `aria-busy` and a screen reader text "Loading…" (placeholder lines are
  hidden).
- Statistic: trend reads "up 12%, better" / "down 40%, better" to screen readers from the locale; good and
  bad trends also differ in shape (filled vs outlined), not only color.
- Statistic: the trend number uses the locale separators (3,4% in id).
- Statistic: an empty value shows "–" with "No data" for screen readers instead of nothing.
- Statistic: `loading` has "Loading" text for screen readers and keeps the trend line's room so the tile
  does not jump.
- Statistic.Countdown: a deadline already past at mount shows the finished state at once.
- Statistic docs: countdown demo uses a bid deadline with a pause button; new demo for period, loading,
  empty and error.
- Collapse: with `collapsible="icon"` the arrow button had no name; it is now "Expand {label}" / "Collapse
  {label}" and at least 24 px.
- Collapse: a locked panel title could not be focused and its `aria-disabled` meant nothing; it is now a
  focusable button with `aria-disabled="true"`.
- Collapse: the focus ring used 30 % primary (about 1.5:1); it is now full primary.
- Collapse: docs warn that `destroyOnHidden` drops typed form values in closed panels.
- Image: a preview image that fails to load shows a message and "Try again" instead of a broken image.
- Image: the fallback picture no longer carries the original alt and no longer opens a preview.
- Image: the focus stays in the preview when previous / next reach the end of a group (moves to the other
  button) and when a zoom button reaches its limit (now `aria-disabled`).
- Charts: on touch, lifting the finger no longer closes the tooltip; a tap outside the chart closes it.
- Bar: value-axis labels no longer run into each other on narrow screens (only every n-th tick is labelled).
- Line, Area: the tooltip lists a series without a value as "No data" instead of leaving it out; stacked
  series mark a missing value with a hollow ring instead of silently drawing 0.
- DualAxes: a right axis that does not start at 0 gets a break mark and a "Axis does not start at 0" note
  under its caption.
- Scatter: the tooltip says how many more points sit on the same spot ("+2 more points here").
- SCurveSchedule: the curve no longer crashes for one render when the number of periods grows (e.g. after
  undoing a drag of the earliest item).
- SCurveSchedule: dates are formatted with cached formats and the draggable run is found once per row, so
  big schedules render faster.
- Pie, Treemap: labels on slices and tiles use a color with at least 4.5:1 contrast on the fill in light and
  dark mode (per palette slot, or measured for custom colors); colors that cannot be measured get no label.
  Treemap tiles are no longer dimmed on hover (the hovered tile gets an outline), so labels keep their
  contrast.
- Radar: a missing value is no longer drawn at the center like a zero: the outline breaks there, and the
  tooltip and table say "No data".
- Radar: on narrow screens labels are cut instead of shrinking the circle to about 30 px.
- Funnel, Radar: gray texts raised from 4.19:1 to ink/70 (5.7:1); Funnel one-line stage names are cut to
  fit.
- Heatmap: in calendar mode the arrow keys scroll the active day into view on narrow screens, and the
  tooltip stays inside the box.
- Heatmap: cells without data get an outline, so they are not mistaken for the lightest step (legend swatch
  too).
- Sankey: labels of a middle column stop before the next column and get a halo, so they no longer run over
  other labels.
- Gauge: min/max labels use a darker ink (65%) for text contrast.
- Sankey, Gauge, Heatmap: default names and `aria-roledescription` come from the locale (Indonesian under
  id_ID).
- Descriptions: bordered value cells point at their own label (`headers`; `scope="row"` / `scope="col"`), so
  a row with several pairs no longer reads the other labels.
- Descriptions: an empty value (null, undefined, false, '') shows "–" and is read as "No data", in plain and
  bordered.
- Timeline: green and red events are read with "Finished" / "Failed" by screen readers in every variant; a
  pending item with its own text is read with "In progress".
- Timeline: compact and classic dots of finished / failed events carry a ✓ / ✕ mark, so they differ by
  shape, not only by color.
- Timeline: warning / info dots get a darker edge, and steps numbers in those colors use the darker text
  color (3:1 contrast).
- Timeline: the horizontal scroll area can take keyboard focus and has a name ("Timeline" / "Linimasa"
  unless `aria-label` is given).
- ApprovalFlow: in the horizontal layout a rejection or revision note was cut to two lines (full text only
  in a hover tooltip); it now shows in full.
- CommentThread: a rejected `onSubmit` now shows "Comment not sent. Your text is still here." with Try
  again, announced once; focus stays in the field.
- CommentThread: focus goes back to the Reply button after a reply is sent or cancelled, and to the text box
  after a main comment is sent (never to the page body).
- CommentThread: the @mention list follows the combobox pattern (`role="combobox"`, `aria-controls`,
  `aria-activedescendant`, `li` options with ids, the number of suggestions announced).
- CommentThread: avatars are hidden from screen readers so names are not read twice.
- CommentThread: the text box is read-only while sending, so text typed meanwhile is no longer lost.
- CommentThread: reply drafts are kept per comment when the reply is cancelled, closed with Esc or Reply is
  clicked again.
- CommentThread: new comments from other people are announced in a polite live region without moving focus.
- DiffViewer: screen readers now hear "added" / "removed" on every changed line, in split and one-column
  view, including whole new or removed lines (the sign cell has screen-reader text instead of being hidden).
- DiffViewer: text mode has column headings (`th scope="col"`, visually hidden) with the old / new titles,
  so every cell is read with its column.
- DiffViewer: the + / − signs use the strong danger / success colors (light in dark mode) for enough
  contrast.
- DiffViewer: changed words keep their strike-through (del) and underline (ins), so they do not rely on
  color alone.
- Calendar: Enter / Space on an event button no longer selects the focused date; it only runs
  `onEventClick`. Event buttons of the focused cell follow it in the Tab order, other cells' buttons are
  reached with F2, and Esc goes back to the cell.
- Calendar: "+n more" has `aria-expanded` / `aria-haspopup`, its dialog is named ("Events on 15 December"),
  focus moves into it on open and back to the button on Esc; Esc inside the list closes it (key events were
  stopped before reaching the Esc handler).
- Gantt: up / down arrows now read the active row to screen readers ("name, start, end, length, progress,
  after X"; group rows with their task count and state).
- Gantt: the fallback table now has Group, Duration and After columns, and milestones say "Milestone"
  instead of an empty End cell.
- Gantt: a dependency on a task in a collapsed group is no longer dropped: the arrow ends at the group row
  and the read-out says "hidden in group X".
- Gantt: the keyboard-active row gets a solid left bar and a primary tint instead of a faint grey tint.
- Gantt: arrow markers use an id per chart, so two Gantts on one page no longer share one marker.
- Form: before focusing a field with an error (on submit without the error summary, or from a summary link)
  Form sends the bubbling `eui:reveal` event, so a closed Collapse panel around the field opens first.
- Tag: after a tag is closed, focus moves to the next tag, else the previous one, else the box around them,
  never to the page body; screen readers hear "<text> removed" (React and `<eui-tag>`).
- Typography: cut text with an ellipsis tooltip can be reached with Tab, and the tooltip opens on focus.
- Typography: after a one-way "more" button opens the text, focus moves to the opened text instead of
  falling back to the page.
- Typography: a failed copy now shows its own icon, a red button and the tooltip "Could not copy", not only
  a changed screen reader label; an error thrown by `copyable.text` counts as a failed copy.
- CodeBlock: a failed copy now shows an alert icon on the button and "Could not copy. Select the code and
  press Ctrl+C." under the code; it stays until the next copy or tab change instead of going away after 1.6
  seconds.
- CodeBlock: the code area shows a focus ring inside its edges, so the rounded box no longer cuts it off.
- CodeBlock: strings and numbers in the light variant are darker, so they keep 4.5:1 contrast on highlighted
  lines.
- Icon: an icon with `aria-label`, `aria-labelledby` or `title` now gets `role="img"`, and `title` renders
  as the SVG's own `<title>` child instead of an attribute, so the name is read out; icons without a name
  stay `aria-hidden`.
- ApprovalInbox: bulk approve / reject only count and process documents visible in the current tab and
  search; documents selected in another tab or search are never processed.
- ApprovalInbox: a failed approve shows a message with Try again and keeps the selection; a failed reject
  keeps the dialog open with the typed reason and an error message (before, the error was only thrown).
- ApprovalInbox: after rows leave the list (approve or reject, one or many) the focus moves to the next row,
  or to the empty state, instead of being lost to the page.
- ApprovalInbox: rows no longer carry `aria-selected` (not valid on list items) and the row body no longer
  has `role="button"`; the checkbox carries the selected state.
- ApprovalMatrix: problem messages are linked to their fields with `aria-describedby` (fields with an error
  get `aria-invalid`), and new problems are announced once, politely, after typing pauses.
- ApprovalMatrix: a new empty step is not marked red until it is left.
- BudgetMeter: `size="small"` shows over and nearly used up with an icon and a word ("Over", "Nearly used
  up"), not only a color.
- BudgetMeter: `size="small"` with a title no longer points `aria-labelledby` at an element that is not
  rendered.
- ThreeWayMatch: differing cells no longer rely on color alone: they carry an icon and screen-reader text
  ("within tolerance" / "beyond tolerance").
- ThreeWayMatch: with no lines the table shows "No PO lines to match yet" instead of "Match" and "0 of 0
  lines clear"; ThreeWayMatch.Badge with no lines shows a neutral "No lines".
- ThreeWayMatch: accept buttons are named with their item, and the action column header is named "Actions".
- ThreeWayMatch: after accepting or undoing, focus moves to the row's next button (or its status) instead of
  being lost.
- ThreeWayMatch: the table has a caption, `scope="col"` / `scope="colgroup"` headers, and the document
  status and summary are announced when they change.
- ThreeWayMatch: on narrow screens the item column stays in view while the table scrolls sideways; the
  scroll area is a labelled, keyboard-focusable region.
- VendorScorecard.Compare: the table has a name (`caption` or `locale.tableLabel`) and every column header
  has `scope="col"`.
- VendorScorecard.Compare: a shared rank says "tie", and no value is marked best when every vendor has the
  same value.
- VendorScorecard.Compare: an empty vendor list shows an empty text instead of only the header row.
- VendorScorecard and VendorScorecard.Compare: a missing score ("—") is read out as "Not scored" by screen
  readers.
- VendorScorecard: the trend chart label formats its numbers in the number locale.
- PrintLayout: several sheets on one page no longer overwrite each other's paper size; the @page rule is
  added only for the sheet being printed (an A5 landscape delivery note no longer prints on A4 portrait).
- PrintLayout.Table: summary rows (Subtotal, Tax, Total) print once after the last row instead of at the
  bottom of every page.
- PrintLayout: borders set on the page part are printed; only the screen frame (shadow, ring) is removed.
- PrintLayout: signature boxes no longer start a new page on their own, away from the total.
- PrintLayout: printing cleans up when the print dialog closes (afterprint, the print media query, or the
  first key or tap after a mobile print dialog) instead of after a fixed 1 second, and also when `print()`
  throws; a second Print click while printing does nothing.
- PrintLayout.Table: a one-column table with a summary no longer gets `colspan="0"`.
- TaxSummary: the "Prices include VAT" note now also shows when a ready `value` from `computeTax({
  inclusive: true })` is passed.
- TaxSummary: a discount larger than the subtotal now shows "Discount limited to the subtotal" instead of
  being cut silently.
- TaxSummary / computeTax: an unknown PPh type without a rate no longer throws and breaks the page; the
  entry is skipped and an error line is shown in place.
- AmountInWords: an invalid or too large amount (e.g. "12a", NaN, 40 digits) no longer shows the label with
  empty text; it shows "— Invalid amount", sets `data-invalid="true"` on the root and logs one development
  warning naming the value.
- AmountInWords: an empty value (null, undefined, blank string) shows "—" with a screen reader text and
  `data-empty="true"` instead of the label alone.
- SmartFilter: "sejak / mulai / since" a period now includes its first day and "sampai / hingga / until"
  includes its last day (before: "sejak bulan lalu" started after the last day of last month, "sampai bulan
  lalu" ended before its first day); "setelah / sebelum" still leave the period out.
- SmartFilter: a removed chip is known by its content, so a custom reading of the same text arriving later
  no longer hides a different filter or brings the removed one back.
- SmartFilter: after removing a chip, focus moves to the next chip's ×, else the previous one, else the
  input (before: focus fell to the page); after Undo it goes to the restored chip.
- SmartFilter: picking an example keeps focus in the box.
- SmartFilter: the sentence marks and chips stay in step when the reading has a filter on an unknown field.
- AISummary screen readers no longer read the summary chunk by chunk while it streams: one hidden status
  says "Writing the summary…" once, then one message when it is done, stopped or failed.
- AISummary focus no longer drops to the page when Summarize, Stop or Regenerate disappears after a click,
  or when the stream ends: it moves to the button that took its place.
- AISummary an error in the middle of a stream keeps the text that came so far instead of clearing it.
- AISummary an empty result shows "There is nothing to summarize yet" instead of a blank finished panel, and
  does not call `onDone`.
- AISummary Copy announces "Copied", and a failed copy shows and announces a message; the copy timer is
  cleared on unmount.
- AISummary source links say "(opens in a new tab)" to screen readers.
- AISummary a run still in flight no longer updates the panel after it unmounts.
- AISuggestion: Tab in an empty bound field no longer accepts the suggestion; it only moves to the next
  field. Tab accepts only after the user typed the start of the suggestion, and never while an IME composes.
- AISuggestion: buttons have a 44 px touch area on touch screens and at least 24 × 24 px elsewhere, with 8
  px between Accept and ×.
- AISuggestion: the focus ring uses the full primary color (3:1 contrast).
- SwipeAction: after Esc or an action, focus moves to the row itself instead of staying on a covered button
  or dropping to the page.
- SwipeAction: focus leaving the row (Tab to the next row, a screen reader moving on) closes it, so only one
  row stays open.
- SwipeAction: focus from a screen reader on a hidden action now opens its side too, not only keyboard
  focus.
- SwipeAction: when `disabled`, the actions cannot be run any more, also not through a screen reader.
- Accessibility warnings listed as known in 0.7.0: Select, TreeSelect and AutoComplete set `aria-controls`
  only while their popup is open; the tables in EditableGrid, PrintLayout, Descriptions, ThreeWayMatch and
  VendorScorecard can be named; `<eui-tabs>` sets `aria-controls` only when the panel is in the page.
  Still open: a name option for Table, and names for progress bars and radio groups in the templates.
- BottomSheet: an on-screen keyboard on phones no longer hides fields and the footer: snap points are
  measured from the visual viewport, the panel sits above the keyboard, and the focused field scrolls into
  view; a pinch zoom is not taken for a keyboard.
- BottomSheet: the down arrow or PageDown on the handle at the lowest point no longer closes the sheet.
- PullToRefresh: a failed refresh now shows "Could not refresh" (with the time of the data shown) and a Try
  again button, announced once to screen readers; the content stays as it was.
- PullToRefresh: the Refresh button keeps keyboard focus while loading (`aria-disabled` instead of
  `disabled`) and ignores repeat clicks.
- PullToRefresh: the content has `aria-busy` while it refreshes.
- PullToRefresh: a mostly sideways touch move (e.g. a row swipe in the list) no longer starts a pull.
- PullToRefresh: no state update after it unmounts during a refresh.
- Chat: a rejected `onSend` (or `waitUntil` in `<eui-chat>`) now shows "Message not sent. Your text is kept
  — try sending again." above the composer, announced once; text and files stay.
- Chat: a failed message is no longer faded (white text on blue was about 3:1); it keeps full colours and
  gets a danger outline next to the "Not sent" line with its icon.
- Chat: a failed `onLoadMore` (React: an unhandled rejection) now shows "Earlier messages could not be
  loaded" with Retry.
- Chat: loading older messages keeps the log busy and then says once how many came in, instead of reading
  the whole page.
- Chat: after Retry on a failed message, focus moves to the composer (or the log) instead of falling to the
  page.
- Chat (`<eui-chat>`): a message whose status or highlight changes is updated in place, so it is not read
  out again.
- Conversations: the open row is marked by a bar at its left edge and a bold title, not only a faint tint
  (React and `<eui-conversations>`).
- Conversations: the focus ring of a row is solid (full primary color, also in dark mode) instead of a faint
  40% ring.
- Conversations: a search without matches names the search text and offers a "Clear search" button; the
  number of matches is announced while searching.
- Conversations: the online dot is read out by screen readers ("Online"), not only shown as a green dot with
  a tooltip.
- Conversations (`<eui-conversations>`): showing or hiding the empty state no longer moves focus out of the
  search box.
- Alert: after the × closes the alert, the focus moves to the next focusable element (else the previous one,
  else the parent) instead of falling back to the page body.
- Alert: the warning icon (light soft and accent boxes) and the warning accent stripe use a darker amber, so
  they reach 3:1 contrast.
- Alert: on `solid`, the description and the close button keep the full text color (they were below 4.5:1
  and 3:1).
- Alert: the inner wrapper clips only while the alert shrinks away, so long text and the close button's
  focus ring are no longer cut off.
- Message: the warning icon and stripe use the darker light-mode yellow, so they reach 3:1 on white.
- notification (React): the timer now also holds while keyboard focus is inside the card and then runs on
  with the time left, as in Web Components.
- notification: when a focused card closes (close button, an action button, Escape, destroy), focus moves to
  the next card or back to where it was, never to the page.
- notification: the warning icon uses the darker warning text color, so it stands out from its pale tile
  (3:1).
- Progress: the inner percentage moves outside the fill when it does not fit, measured in pixels (narrow
  screens no longer put white text on the light track).
- Progress: the outer number keeps room for about 4 characters instead of shrinking away when zoomed or in
  narrow places.
- Spin: content covered by the spinner is now `inert`, so Tab and Enter cannot reach or run it while it
  loads (React and Web Components).
- Spin: while the fullscreen layer shows, the rest of the page is `inert`, and focus goes back to the
  element that had it when the layer goes (React and Web Components; new core helper `Spin/blockPage`).
- Spin: the "Loading" status is announced once and reliably: the live region is in the page first (always,
  when wrapping content) and its text follows a moment later.
- Skeleton: screen readers now hear one sr-only "Loading…" while it loads, and all shapes are `aria-hidden`.
- Skeleton: the wrapper stays when `loading` turns false (`aria-busy="false"`, `display: contents` around
  the children), so the switch to the real content is announced.
- Skeleton: `Skeleton.Avatar` / `Button` / `Input` / `Image` / `Node` are `aria-hidden` by default (pass
  `aria-hidden={false}` to undo).
- Tooltip: on a native disabled button (or other disabled element that cannot take focus) the wrapper now
  takes the Tab stop with a focus ring, opens on focus and is described by the hint, so keyboard and screen
  reader users get the reason (React and Web Components). A Button with `disabledReason` keeps its own
  single Tab stop.
- Tooltip: no longer removes the child's own `aria-describedby` in React; the hint id is added next to it
  while open.
- Popover (React): opening with a click or Enter / Space moves focus to the first link or button inside, and
  focus goes back to the trigger whenever the panel closes with focus inside (Esc, outside click), instead
  of falling to the page.
- Popover (React and Web Components): links and buttons in an open panel are reachable with Tab from the
  trigger, although the panel sits at the end of the page; Tab past the last one goes on to the element
  after the trigger, Shift+Tab from the first one goes back to the trigger.
- Popconfirm: Web Components, Vue and Blazor focus the Cancel button on opening (OK only when Cancel is
  hidden), so Enter no longer runs a dangerous action at once.
- Popconfirm: the React alertdialog is now named by its title and described by its description
  (`aria-labelledby` / `aria-describedby`).
- Modal.confirm and friends: a rejected (or throwing) `onOk` no longer fails silently: the dialog stays
  open, the spinner stops and the error's message (or "Something went wrong. Please try again.") shows
  inside the dialog (`role="alert"`), with focus kept inside.
- Modal.confirm and friends: Cancel pressed while `onOk` is still pending no longer closes the dialog while
  the action keeps running; Cancel and Esc now show "Still working. Please wait." (`role="status"`).
- Modal (Web Components): Esc, ×, mask or Cancel while an `ok` `waitUntil()` promise is pending no longer
  close it silently; a "still working" hint shows instead.
- Overlays (Modal, Drawer and others on the shared overlay helpers): when the element that opened the
  overlay left the page meanwhile (e.g. a deleted row), focus goes to the nearest focusable element around
  where it was instead of falling to the page body.
- ReasonModal: typed or picked input is no longer lost by a slip: once something is filled in, a click
  outside does nothing and Cancel / × / Esc ask "Discard changes?" first, with focus on "Keep editing".
- ReasonModal: when `onOk` rejects or throws, the dialog stays open with the input kept and shows the cause
  and what to do next (role="alert"), so OK can be pressed again; the error is no longer thrown again as an
  unhandled Promise rejection.
- ReasonModal: OK pressed again while `onOk` is still pending runs nothing.
- ReasonModal: the required / too-short message is linked to the note (`aria-describedby`), focus moves to
  the note, and with quick reasons it says "Pick at least one reason or write a note".
- Drawer: a drawer without a title is no longer announced as an unnamed dialog. Web Components too.
- Tour: with `mask={false}` Tab can leave the panel to the page, which is still usable; Esc still closes and
  focus returns to the opener.
- Tour: on narrow screens a left / right panel that does not fit no longer covers its target; it moves below
  or above the target.
- Popups (tooltips, dropdowns, popovers) aimed at `<body>` render inside the element that is in full screen,
  so they show over a full-screen DocumentViewer instead of behind it.
- DocumentViewer: Zoom out at 25%, Zoom in at 400% and Previous/Next file at the ends of the list stay
  focusable (`aria-disabled` with the reason) instead of dropping the keyboard focus to the page.
- DocumentViewer: a blob: PDF that could not be read (revoked or network error) showed "No preview for this
  file type"; it now shows the load error.
- QRCode: a status change (for example active to expired) is now read out once, through a live region that
  is always in the page; the visible status text is no longer read twice.
- QRCode: the old code under a loading, expired or scanned layer is hidden from screen readers.
- QRCode: the Refresh button text on the expired layer had too little contrast; it now uses the stronger
  primary color on an almost solid white layer.
- Watermark: the marks are printed (they were dropped as a background image by default).
- Barcode: the error message names the character that cannot be used and says what to use instead, without
  technical terms.
- Templates, Daftar PR: deleting a draft shows a message with Urungkan that brings the row back.
- Templates, Daftar PR: bulk approve asks first ("Setujui 3 PR?" with the request numbers) and the result
  message has Urungkan that restores the old statuses.
- Templates, Daftar PR: selected rows hidden by the search or filters are named ("2 tersembunyi oleh
  filter") and are left out of approve, reject and export.
- Templates, Daftar PR: the request number and "Lihat detail" open the request detail (in the URL hash, so
  browser Back works); "Kembali ke daftar" returns to the same tab, filters and table page, with focus back
  on the request link.
- Templates, Daftar PR: an empty filter result shows "Tidak ada PR yang cocok" with "Hapus filter", apart
  from "Belum ada PR" with "Buat PR"; loading and failed-with-retry states can be tried from the preview
  bar.
- Templates, Daftar PR: row action messages are plain Indonesian ("Membuka PR-… untuk diubah", "PR-…
  diduplikat menjadi PR-…") instead of raw menu keys; Duplikat now adds a draft copy.
- Templates, Detail PR: Approve now asks first, naming the request number, the total and the next approver;
  Cancel or Esc changes nothing.
- Templates, Detail PR: the status stays Diajukan and shows the finance director as the next approver after
  the manager approves; Disetujui appears only when every step is approved.
- Templates, Detail PR: decision messages name the request and the next person (e.g. "PR-2026-0158
  disetujui, diteruskan ke Agus Salim") instead of "PR revisi".
- Templates, Detail PR: the approval chain and history show the time and the reason of each decision.
- Templates, Detail PR: after deciding, the greyed-out buttons give way to a note of the decision with its
  time and reason.
- Templates, Detail PR: saving waits on the button, and a failed save keeps the dialog open with the reason
  already filled in.
- Templates, Detail PR: attachments are real files with type, size and a preview instead of a dead link.
- Templates, Detail PR: printing uses a PrintLayout preview, so menus, buttons and the comment box are no
  longer printed.
- Templates, Form PR: "Simpan draf" no longer claims a save that did not happen.
- Templates, Form PR: a submit with errors shows the Form error summary with links and focus, in place of a
  toast about red fields; the item rule names the line ("Baris 2: harga belum diisi") and empty cells get
  their own message.
- Templates, Form PR: "Ajukan" sends asynchronously with a waiting button, a second click is ignored, a
  failure keeps the values with "Coba lagi", and success shows the request number with "Lihat PR", takes
  focus and empties the form so it cannot be sent twice.
- Templates, Form PR: the page explains that fields marked * are required.
- Templates, Penerimaan barang: an over-delivery can be recorded when the extra is put under Ditolak (reason
  "Lebih dari PO"); before, any quantity above what was open was an error.
- Templates, Penerimaan barang: after the whole delivery is rejected, "Nilai diterima kali ini" shows Rp 0
  and the rejected value, waiting list and match count nothing as received.
- Templates, Penerimaan barang: after posting or rejecting, focus moves to the result message instead of
  falling to the page.
- Templates, Penerimaan barang: a missing delivery note no longer shows only a short toast; the field is
  listed above the grid and can be reached from there.
- Templates, Vendor profile: uploading a replacement document no longer makes up a new expiry date (today +
  1 year); it asks for the issue and expiry dates from the document, and until they are filled in the row
  shows "Menunggu dicek" and the warning stays.
- Templates, Vendor profile: the old file is kept as history, an upload can be undone from the message, and
  files of the wrong type or over 5 MB are refused with a message.
- Templates, Dashboard pengadaan: approval time and order value trends pointed up while their charts went
  down; trends are now computed from the same data (approval time 24 to 21 hours shows down 12.5%, better).
- Templates, Pengaturan: the reminder time must be earlier than the approval deadline, and is checked again
  when the deadline changes.
- Templates, Pengaturan: after changing the password the fields are cleared, the message says "Kata sandi
  diganti", and "Minimal 8 karakter" shows from the start.
- Templates, Pengaturan: "Batalkan perubahan" now goes back to the last saved values instead of the values
  from page load.
- Templates, Master data: the add/edit Drawer no longer closes on a backdrop click, and Cancel, × and Esc
  ask "Lanjut mengisi" / "Buang perubahan" once a field was changed.
- Templates, Master data: an empty table now tells "nothing matches" (naming the search word, with "Hapus
  filter") apart from an empty master (with "Tambah barang" and "Impor Excel").
- Templates, Master data: saving waits with a busy button; a failed save keeps the Drawer open with a
  message and the input.
- Templates, Master data: the import now refuses names already in the master or repeated in the file, the
  same rule as the form.
- Templates, Master data: closing the import dialog after a file was chosen asks before throwing the work
  away.
- Templates, Kotak persetujuan: approving now shows "<number> disetujui" with Undo (ApprovalInbox onUndo,
  and the preview's own result panel); Undo puts the document back and removes its log entry.
- Templates, Kotak persetujuan: after a decision in the preview the next document no longer opens under the
  cursor; the preview shows the result with "Buka berikutnya", and right after a row leaves the next row's
  buttons ignore clicks for a moment.
- Templates, Kotak persetujuan: approve / reject from the inbox no longer show a second message next to the
  inbox's own.
- Templates, Kotak persetujuan: saving is simulated as a server call; buttons are locked while it runs, and
  a failed save shows a message with Try again while the document stays in the list (the reason dialog stays
  open with the reason kept).
- Templates, Kotak persetujuan: when the queue is empty the preview says "Semua beres, tidak ada yang
  menunggu Anda" instead of asking to pick a document.
- Templates, Kotak persetujuan: on narrow screens the focus no longer drops to the page after a decision:
  the result panel in the drawer takes it, and after the drawer closes the focus goes to the current row of
  the list.
- Templates, Pengguna & hak akses: leaving through the menu or breadcrumb (or closing the tab) with unsaved
  rights now asks Simpan / Buang perubahan / Tetap di sini.
- Templates, Pengguna & hak akses: a failed save keeps the dialog and every change, with Coba lagi; the
  matrix shows placeholder rows while loading and an error with Reload (preview states "memuat", "gagal
  memuat", "gagal simpan").
- Templates, Pengguna & hak akses: disabled row actions say why (your own role and account, resend only for
  invited users).
- Templates, Pengguna & hak akses: the "locked" and "unsaved" marks of the role list are now read by screen
  readers (visually hidden text instead of aria-label on plain elements).
- Templates, Audit log: exported times now match the screen (WIB) on every computer time zone; the column is
  titled "Waktu (WIB)" with seconds.
- Templates, Audit log: "WIB" is shown in the time column title and the drawer, and the drawer shows the
  time to the second.
- Templates, Audit log: moving to another entry from the record history puts focus on the drawer title
  instead of losing it.
- Templates, Halaman error 403: the note no longer reads as if the access request was already sent.
- Templates, Halaman error 500: "Kode referensi disalin" shows only when copying worked; otherwise the code
  is selected for copying by hand.
- Templates, Reimbursement: closing the success message no longer turns the claim back into a draft and
  enables Ajukan again.
- Templates, Reimbursement: leaving through the menu or breadcrumb with unsaved changes asks "Simpan draf /
  Buang perubahan / Lanjut mengisi"; reloading the page warns first.
- Templates, Reimbursement: removing a line shows "Baris N dihapus" with "Urungkan", which puts the line and
  its receipt back in place.
- Templates, Hutang usaha: the search now finds invoice, vendor invoice and PO numbers, as its placeholder
  says.
- Templates, Dashboard anggaran: the actual-spend trend is computed from the monthly data (Nov vs Okt +6,5%,
  was a fixed 6,2%).
- Templates, Dashboard SDM: the attendance KPI now equals the last point of its sparkline, and its
  comparison is computed from the same numbers against a stated period (average of the 11 working days
  before).
- Templates, Dashboard SDM: unpaid leave no longer shares the grey of undecided requests.
- Templates, Dashboard SDM: the "on leave today" tile says how many leave requests for today are still
  undecided, and approving one moves that person from "Tanpa keterangan" to "Cuti".
- Templates, Dashboard SDM: attendance bars read out "n of 168 employees (x%)" to screen readers.
- Templates, Pipeline penjualan: the lost reason was thrown away; it is now kept on the deal, shown on the
  card, in the Drawer and in the message, and stays after the filters change.
- Templates, Pipeline penjualan: every stage change (drag, keyboard, card menu, Drawer Select, including
  Won) shows a message with Undo that puts back the stage, the place in the column and the column total.
- Templates, Pipeline penjualan: dropping a card on Lost and cancelling the reason puts the card back where
  it was.
- Templates, Pipeline penjualan: a failed save puts the card back and offers Try again.
- Templates, Penjualan: the Pipeline menu badge (was a fixed 6) and the "late deals" notification (said 3)
  now count the late deals from the data, and the badge is labelled "x deal terlambat".
- Templates, Penawaran harga: the related deal is cleared when the customer changes to one it does not
  belong to.
- Templates, Dashboard penjualan: won deals now agree (month <= quarter <= year, year = leaderboard total)
  and "Peluang ditutup Desember" is the sum of open deals closing in December.
- Templates, Dashboard penjualan: both gauges and the leaderboard use one status rule based on the target
  pace, the leaderboard says "Sesuai jalur", "Perlu dikejar" or "Tertinggal" in words, and "per hari kerja"
  says which target it is for.
- Templates, Tiket IT & GA: the search box now looks in the ticket number, title, requester and technician
  (it only matched category and location).
- Templates, Detail tiket: dead `#` links (breadcrumb "Tiket helpdesk", asset name, asset ticket count) are
  plain text now.
- Templates, Booking ruang: a slot booked by someone else a moment ago keeps the form filled, says "Slot ini
  baru saja dipesan orang lain" with free rooms, and moves focus to that message.
- Templates, Booking ruang: a failed save or cancel says what failed and offers "Coba lagi"; the list stays
  unchanged.
- Templates, Booking ruang: closing a changed form (Batal, × or Esc) asks "Buang perubahan?" first.
- Templates, Detail PR and Detail tiket: the page has one h1 (the number in DocumentHeader); the frame's
  title is plain text.
- Templates, shell: on a phone, a cancelled navigation closes the menu drawer, so a leave dialog is not
  hidden behind it.
- Templates, Buat PR, Buat penawaran, Detail tiket: the brand link and the user menu (Profil, Keluar) also
  ask before unsaved changes are lost.
- Message (React and Web Components): F8 is left alone when another handler, such as the notification stack,
  has already taken it, so F8 no longer jumps twice while messages and notifications are both on screen.
- Form (React) draft: a one-time code field (InputOTP) is never saved in a draft, like a password field.

### Known issues

Still open (2026-12-23):

- Table: filters are not kept in the URL (an app can keep them from `onChange` itself).
- Table (Web Components): with `virtual`, a focused clickable row that scrolls far out of view is not kept
  drawn for arrow-key moves past the drawn rows (React the same); arrows move only between drawn rows.
- Table (Blazor): no `HiddenColumns` parameter yet (`Columns[].Hidden` only); `getRowLabel`,
  `disabledReason` and `responsive` need JS properties (not passed from .NET).
- Tabs (React): the app's own choice of active tab made inside `onEdit` is overridden by the library's
  neighbour (`onChange` comes after `onEdit`); leave the choice to the library or return `false` and handle
  the close yourself.
- Tabs (Blazor): `OnEdit` cannot cancel a close (events reach .NET after the fact); the element's `edit` is
  cancelable only from script.
- Tabs: React `destroyOnHidden` still unmounts panes (input state is lost); documented rather than changed,
  since keeping them would change the prop's meaning.
- Dropdown: the default trigger is still hover (changing it would break existing menus); the docs recommend
  click.
- Dropdown: a menu level that has submenus does not scroll (scrolling would cut off the submenus beside it);
  keep long lists flat or in a submenu.
- Dropdown: disabled items are still skipped by the arrow keys, so a screen reader user reaches
  `disabledReason` only in browse mode.
- Dropdown (Web Components): no `popupRender`, no per-item `onClick`, and Blazor takes one `Trigger`
  (unchanged from 0.7.0: needs new API).
- Pagination: no item count by default (opt in with `showTotal={true}`); turning it on by default would
  change every Table pager.
- Blazor Pagination still has no `ItemRender` (unchanged; the element builds its buttons in the browser).
- Blazor Pagination has no boolean for the locale item count; use `ShowTotalTemplate="true"`.
- Affix: still React only (no `<eui-affix>`, Vue or Blazor version); the docs now say so and suggest
  `position: sticky` with a scroll-padding of your own. A new element needs index, size-budget and Blazor
  work.
- Anchor: `replace` still defaults to `false` (a history entry per click) to keep behaviour; Back now
  scrolls to the section, and a repeat click on the same link adds no entry.
- FloatButton: a name is still not required by the types (that would break existing code); only the
  development warning.
- Button `disabledReason`: the hover look of the variant still shows on the focusable disabled button; the
  reason shows as a native title, not a Tooltip.
- FloatButton: still React only (no Web Components / Vue / Blazor version).
- Form (Web Components, Vue, Blazor): still no FormDraft, no `shouldUpdate`, no reset Undo; Blazor also has no
  `dependencies` (its rules live in the EditForm);
  `valuePropName` is detected, not set.
- Blazor `EuiForm`: does not add `DataAnnotationsValidator` itself (adding it would double the messages in
  apps that already add one); the error summary and the submit wait of `<eui-form>` do not apply because the
  EditForm submits.
- Form.Item: a library field that renders its own `aria-describedby` can drop the help / error ids until the
  item renders again (the item adds them to the element after render); Select now merges them itself.
- LineItems: the summary label cells are `<td>`, not `<th scope="row">`: Table.Summary.Cell cannot render a
  header cell yet.
- LineItems: there is no Web Components / Vue / Blazor version yet (needs a new element in each package and
  a size budget change).
- Upload: picture-card shows the failure reason only as a tooltip and to screen readers (the 104 px tile has
  no room for the text); the text and picture lists show it in full.
- Upload: there is no built-in hint slot under the trigger yet (limits are only shown when a file is
  refused); use Form.Item `extra`.
- Upload: still React only (Web Components, Vue and Blazor have no Upload).
- Slider: no Web Components / Vue / Blazor version yet (needs a new element).
- InputNumber: in a field with no min / max, Home / End move the caret (they only jump to a bound that
  exists).
- DatePicker: `picker="week"`, `picker="time"` and `showTime` still use the browser's input (an own week
  panel and a date + time panel need their own design; the browser inputs work with keyboard and screen
  readers).
- DatePicker (Web Components): `picker="month"` still uses the browser's input.
- DatePicker / RangePicker (Blazor): no `DisabledDate` (a function; it lives in the browser).
- Select: undo of a remove / clear is keyboard-only (Ctrl+Z, announced); there is no visible "Undo" button
  yet.
- Select (Web Components / Blazor): the "Try again" button shows whenever `load-error` is set (the element
  cannot tell whether a `retry` listener exists).
- Switch (Blazor): no async-save hook like `waitUntil`; use `Loading` and set `Checked` back yourself.
- Rate: a custom `character` is told apart from an empty one by color only; the outline shape works only for
  the built-in star.
- TreeSelect: no type-ahead in the tree yet (typing first letters to move to a row; Tree has none either).
- Cascader: clearing cannot be undone (no undo step); use `allowClear={false}` where that matters.
- Cascader: a `loadData` that returns nothing and never changes `options` keeps its spinner (there is no
  signal that it ended); return a Promise.
- Cascader: still only in React (no Web Components, Vue or Blazor version) and has no `multiple` mode.
- Transfer: the stacked layout follows the window width (media query), not the width of the box the Transfer
  sits in.
- Transfer: Web Components, Vue and Blazor have no Transfer yet.
- Table: the selection bar does not take a server total (`pagination.total` is not part of Table's
  pagination config; Table has no server-side mode).
- SelectionBar: not yet in Web Components, Vue or Blazor (Table there has no bulk-action bar either).
- Tree: no `*` key (open all siblings) and no type-ahead (typing first letters to move to a row).
- Tree: no development warning when the tree has neither `aria-label` nor `aria-labelledby`.
- Tree: the search mark covers only the first match in a title, and none when `titleRender` is used; no
  helper for custom titles.
- Card: the action bar does not wrap on narrow screens with many or long actions
- Card: `hoverable` without `href` still lifts the card on hover, kept for backward compatibility
- Statistic: title and value are not tied together (`role="group"` + `aria-labelledby`)
- Statistic.Countdown: the time is read as "02:05:33" instead of words, no `role="timer"`
- Statistic: long numbers can wrap between digits (`break-words`)
- Statistic docs: groupSeparator / decimalSeparator defaults read ',' / '.' though they come from the locale
- Statistic: without `precision`, values like 0.1+0.2 or 1e21 show as-is
- Collapse: no Arrow Up/Down and Home/End keys between panel titles.
- Collapse: the panel border `#dee2e6` is about 1.3:1; not checked in high contrast mode.
- Collapse: no Web Components, Vue or Blazor version yet.
- Carousel: a slide change is only announced through `aria-hidden` changes; no hidden "Slide N of M" status
  yet
- Carousel: a click while the slide animation runs is ignored instead of queued
- Carousel: no Home / End keys, and left / right are not swapped for right-to-left pages
- Carousel: Web Components, Vue and Blazor have no Carousel yet.
- Image: the preview dialog and its toolbar share the generic name "Image preview"; not tied to the caption
  yet
- Image: a long caption in the preview is cut off with an ellipsis instead of wrapping
- Image: no `aria-busy` on the root while loading and `loading="lazy"` is not the default
- Image: no separate keyboard shortcut list in the docs (shortcuts are only described in the preview prop
  row)
- Charts (all of them): SVG text stays 12 px and its width is estimated, so it does not grow with the user's text size
- Charts: the sample data shared by the docs examples (`column/_data.js`) still has English department, status and month names
- Waterfall: the running total shows only in the tooltip and table, not at the connector ends
- SCurveSchedule: at 375 px the left columns scroll away, so the work item names leave the screen
- SCurveSchedule: undo history is kept across new `items` from the parent; an outside change and then Ctrl+Z
  goes back to the items before the last edit made in the schedule
- Treemap: the arrow keys follow the data order, not the position of the tiles
- Descriptions: `extra` button name without context in the basic demo ("Edit")
- Descriptions: no `copyable` option per item to copy a value
- Descriptions: bordered lines ≈ 1.3:1 contrast; no strong line token for high contrast mode
- Descriptions: small uppercase 12 px labels; no option for normal-case labels
- Descriptions: exists only in React (no Web Components / Vue / Blazor version yet).
- Timeline: the horizontal list is focusable and named but keeps the list role instead of `role="region"`,
  so list semantics are not lost.
- Timeline: `li` with `display:contents` in the horizontal layout has no explicit `role="listitem"`
- Timeline: demos do not show labels as `<time dateTime>` yet
- Timeline: long words in compact time chips (`whitespace-nowrap`) can overflow
- Timeline: the gray line #dee2e6 is about 1.3:1 against the page (decorative)
- ApprovalFlow: the horizontal layout does not show the approver description (position)
- ApprovalFlow: the approver name is read twice by screen readers (avatar alt plus name text)
- ApprovalFlow: notes of rejected / revision levels have no "Reason:" prefix
- ApprovalFlow: Web Components, Vue and Blazor still have no ApprovalFlow
- CommentThread: the empty text "No comments yet. Start the conversation." also shows for an empty Activity
  filter and without `onSubmit`
- CommentThread: the Ctrl + Enter hint is hidden below `sm`, is not linked by `aria-describedby`, and says
  Ctrl on Mac
- CommentThread: attachment names are truncated without the full name, and links open a new tab without
  telling
- CommentThread: contrast of `text-ink/65` at xs size is not yet measured in light and dark
- DiffViewer: the fold button is about 24 px tall; not 44 px on touch screens.
- DiffViewer: header titles are truncated and record field labels do not wrap.
- DiffViewer: the tooLarge note gives no way out (e.g. "compare part by part").
- DiffViewer: empty data and "no changes" use the same text, and the "—" for an empty value has no
  screen-reader text.
- FlowDiagram: Small targets (the + after an output is 20 px, toolbar buttons 32 px)
- FlowDiagram: The minimap works by pointer only and is not marked decorative
- FlowDiagram: The number of validation issues is not announced when it changes
- FlowDiagram: Only in React; Web Components, Vue and Blazor have no FlowDiagram yet.
- Calendar: with `headerRender` the month change is not announced; no live region in the grid
- Calendar: year view cells are named only by the short month ("Jan"), without year and event count
- Calendar: no "Today" button in the small calendar
- Calendar: focus ring `ring-primary/50` may be under 3:1
- Calendar: wording mixes "agenda" (locale) and "jadwal" (demos)
- Calendar: not available in Web Components, Vue and Blazor yet, so the fixes are React only.
- Scheduler: the "now" line has no visible time label.
- Scheduler: the "Today" button is disabled while today is shown instead of jumping back to the current
  time.
- Scheduler: a week cell with many bookings grows without limit (no "+N more").
- Scheduler: white text on a custom CSS event color does not pick a readable text color automatically.
- Scheduler: group heading rows are rows in the grid but are not counted in `aria-rowcount`.
- Scheduler: the room booking demo disables the submit button on a clash instead of checking on submit, and
  counts cancelled bookings as clashes.
- Scheduler: the room booking demo only shows a toast when a booking is clicked; no details dialog with
  edit, delete and undo.
- Scheduler: no Web Components, Vue or Blazor version yet.
- Ribbon: long text is cut with an ellipsis and there is no way to read it in full (no title or aria-label
  with the full text).
- Badge: the custom badge demo pulses without respecting reduced motion.
- SlaBadge: Indonesian texts mix lower case ("sisa") and capitalised ("Terlambat") starts.
- Badge: the docs do not explain how to name a badge count for screen readers beyond the `label` prop row.
- Typography: a Link with `target="_blank"` has no visible or spoken hint that it opens a new tab.
- Typography: `aria-disabled` on disabled Text, Paragraph and Title (span, div, heading) has no effect for
  screen readers.
- Typography: Paragraph has no option to limit the line length (for example 70 characters).
- Typography: editable text (an edit button, a labelled textarea, Enter to save, Esc to cancel) does not
  exist yet.
- CodeBlock: the language of the code is not shown in the header and is not part of the code area's name.
- CodeBlock: long code has no "Show all / Collapse" control; only `maxHeight` with scrolling.
- CodeBlock: copying again while "Copied" is still shown is not announced a second time.
- CodeBlock: the tab list is always named "Languages", even when the tabs are npm / yarn.
- Compare: the controlled demo lists its buttons as After / Middle / Before and does not mark the active
  position.
- Compare: the docs do not yet say that the content in before / after needs its own accessible name.
- Compare: the line-only divider (default) still has no visible grip mark; `handle` stays off by default so
  nothing covers the content.
- Icon: the default size is a fixed 24 px; the docs do not yet suggest `size="1em"` next to text.
- Icon: the spinning icon and other spinners treat reduced motion differently (one keeps spinning, others
  stop).
- Icon: the gallery demo's copy texts are in English and long icon names are cut off.
- Icon: in Web Components an unknown icon name is removed without a console warning.
- DocumentHeader: the icon-only "more" button is named "More", which does not say it holds actions.
- DocumentHeader: the back button is named "Back" without saying where it leads (the locale text is not a
  function of the list name).
- DocumentHeader: only the document number is in the h1; the type and title line are not part of the page
  heading.
- DocumentHeader: an action's `loading` shows on its button but not on its menu item, and the menu item is
  not locked while it runs.
- ApprovalInbox: the time-left badge uses the same icon for "on time" and "almost out of time" (a SlaBadge
  matter).
- ApprovalMatrix: the band list has no column headings ("Amount" / "Approvers"); the `amount` and
  `approvers` locale texts are unused there.
- ApprovalMatrix: the Indonesian band labels use the symbol ">" ("> Rp 50.000.000") instead of words such as
  "Di atas".
- ApprovalMatrix: button names repeat across bands ("Remove step 1" in every band) and the rule remove
  button does not name the rule.
- ApprovalMatrix: an empty matrix without `dimensions` offers no way to add a rule.
- BudgetMeter: the legend does not say that "This request" is not approved yet.
- BudgetMeter: the near-limit / over warning is not announced when the amounts change while the page is
  open.
- BudgetMeter: there is no prop for the date or period the amounts are from.
- ThreeWayMatch: without `formatter` or a currency in ConfigProvider, prices show as plain numbers without
  "Rp".
- ThreeWayMatch: the tolerance note does not mention `priceAbsolute`.
- ThreeWayMatch: the small text buttons in the action column are below 44 px on touch screens.
- VendorScorecard: grade C uses a fixed amber text color instead of a theme token, and the yellow score ring
  is low in contrast (the number stays readable).
- VendorScorecard: the vendor name is always an `h3`; there is no prop for the heading level.
- VendorScorecard.Compare: the sticky rank and vendor cells keep their own background, so the row hover
  shade does not reach them.
- Templates (RFQ compare): the winner is still preselected and a submitted winner can't be withdrawn.
- PrintLayout: page numbers and `footerNote` use @page margin boxes, which not every browser prints yet;
  there is no in-flow fallback.
- PrintLayout: the document title is a `div`, not a heading with a settable level.
- PrintLayout: a logo given as an image URL has an empty `alt`, even when the company name is empty.
- PrintLayout demos: the purchase order title is in English, and dates are written in mixed formats ("02
  Desember 2026" and "02/12/2026").
- PrintLayout.Table: an empty `data` renders a table without rows and no "no items" text.
- PrintLayout: the footer text is small (10 px) and light grey on paper.
- PrintLayout: an empty signature date is shown as underscores, which screen readers read out.
- TaxSummary: the summary has no group role or accessible name of its own.
- TaxSummary: label patterns differ ("PPN 11%" vs "PPh 23 (2%)") and the PPh label does not name its base.
- AmountInWords: no `prefix` or `wrap` option for the "# Satu juta rupiah #" form used on some invoices.
- AmountInWords: the words are italic by default, which is hard to read for long upper-case text.
- AmountInWords: the docs do not yet show the `id` + `aria-describedby` pattern that links the figure to its
  words for screen readers.
- AmountInWords: copying the line also copies the label and colon; there is no copy button for the words
  alone.
- AmountInWords: the root is a `<p>`, so a block element passed as `label` makes the HTML invalid.
- SmartFilter: chips cannot be edited in place; apply them and change them in FilterBar.
- SmartFilter: Esc clears the whole sentence at once, without an undo.
- SmartFilter: the clear-text button and the chip remove buttons share the name "Remove".
- SmartFilter: the link between a marked word and its chip lights up only on hover, not on keyboard focus.
- SmartFilter: there is no slot for a privacy note such as "the text is sent to the server to be read".
- SmartFilter: "7 hari lalu" is read as a range; "3 hari terakhir", "2 minggu lalu" and "kuartal ini" are
  not recognized.
- SmartFilter: the long default placeholder is cut off on narrow screens (375 px).
- SmartFilter: Apply is disabled while the box is empty, without a hint why.
- AISummary sources are listed under the summary only; there are no per-point references ([1]) that tie a
  sentence to its source.
- AISummary long summaries cannot be collapsed (no `collapsible` with `aria-expanded`).
- AISummary the title is always an h3 and summary headings h4; there is no `headingLevel` prop.
- AISummary the top accent line uses fixed sky and violet colors instead of theme tokens.
- AISummary the icon buttons are 28 px and the thumb icons 14 px; on narrow screens the touch area is below
  40 px.
- AISummary the "AI-generated" badge text is 11 px, below 12 px.
- ExtractReview: the accessible name of a source box gives only the field name and value, not its confidence
  and review status.
- ExtractReview: the `fieldRender` docs example shows the confidence only as a colored tag, without the
  screen-reader text of the built-in row.
- AISuggestion: a dismissed suggestion shows again after a reload or remount; the app has to remember the
  rejection.
- AISuggestion: the "old → new" correction uses `del`/`ins`, which screen readers do not announce as "from …
  to …".
- AISuggestion.Group: the reason button of a row is icon-only, without the visible word.
- AISuggestion.Group: the title is always an `h3`; there is no prop for the heading level.
- AISuggestion.Group: no `status` prop for loading, error or empty yet (only the single AISuggestion has
  it).
- SwipeAction: at the long-swipe point there is no text such as "Release to reject" and nothing is announced
  to screen readers.
- SwipeAction: right-to-left pages are not supported; the sides do not swap.
- SwipeAction: an action with any CSS color always gets white text, even when the contrast is too low.
- SwipeAction: on desktop there is no hint that rows can be dragged, and the row text cannot be selected or
  copied.
- SwipeAction: the round Reject / Approve / Undo buttons in the card stack demo show icons only, without
  text.
- SwipeAction: the docs have no accessibility notes section.
- BottomSheet: only Tab is kept inside the open sheet; the page behind is not made inert, so screen readers that ignore
  `aria-modal` can still leave it. Left this way on purpose for now: inert would also silence messages (toasts) shown
  while the sheet is open.
- PullToRefresh: the arrow starts at 40% opacity, below 3:1 contrast at the start of a pull.
- PullToRefresh: the second docs demo uses its own indicator texts instead of the built-in locale.
- Chat: the "new messages" button stays at a fixed height above the composer and can cover it when the
  composer grows tall.
- Chat: with `disabled`, the empty text still says "Say hello" though the composer is off.
- Chat: messages are plain `div`s (no `role="article"`), and the log has no fallback name without a text
  title.
- Chat: a picture attachment uses the file name as its alt text; there is no `alt` field on attachments.
- Chat (`<eui-chat>`): Retry always shows on failed messages, while React shows it only with `onRetry`.
- Chat: the default height is a fixed 480 px; filling a phone screen (`height="100%"` with `100dvh`) is not
  documented or shown in a demo.
- Conversations: without a `title` the list has no accessible name, and there is no landmark (`nav`).
- Conversations: no grouping by date ("Today", "Yesterday", "Last 7 days" headings).
- Conversations: short times ("Mon", "3/12/26") are ambiguous and `<time>` has no `dateTime`; the full time
  is only in a hover tooltip.
- Conversations: no jump to a row by typing its first letters, and arrow down in the search box does not
  move to the first row.
- Conversations: disabled rows are dimmed with `opacity-50` and give no reason why they cannot be opened.
- Conversations: the search box is 36 px high, below the 44 px touch target on touch screens.
- Conversations (React): built-in texts are English without a ConfigProvider locale.
- Conversations: no inline rename of a conversation (rename can be offered through `actions`).
- Alert: the message has no heading level option (e.g. an `<h3>` title part), so page heading navigation
  skips it.
- Alert: the border of the `soft` boxes is only about 1.3-1.5:1 against the page.
- Alert: the close button has no own visible focus style that also stands out on `solid` boxes.
- Alert: some docs demos still use English texts and errors without a reason and next step.
- Message: Blazor has no `action` option yet (it needs a callback from the browser).
- Message: no `aria-busy` is set on the area a loading message is about.
- Progress: the remaining track is only about 1.2:1 against the surface; a stronger mix or an outline is
  still to come.
- Progress: status="active" shows only through motion; the read text does not say "in progress" and the
  sweep runs over the inner text.
- Progress: with `steps` the read text does not say "3 of 5 steps" by default (use `valueText`).
- Progress: the `success` segment has no built-in text like "45% received / 80%".
- Progress: the classic look replaces the number with the ✓ / ✕ icon instead of showing both.
- Progress: the inner text is a fixed 11 px and the circle text size is in px, not em / rem.
- Progress: no development warning when a bar has no name of its own (the built-in name is used).
- LoadingBar: `aria-busy` is still set on the progressbar itself; it belongs on the content area that is
  loading.
- LoadingBar: with `percent`, `aria-valuenow` changes every frame, which can make screen readers chatty.
- Spin: the default status text is English ("Loading"); the docs app does not set the Indonesian locale for
  it by default.
- Skeleton: the shapes are faint against their background (about 1.3:1 light, 1.6:1 dark).
- Skeleton: `Skeleton.Image` is fixed at 96 px and has no width / height props.
- Skeleton: there is no Web Components, Vue or Blazor version yet.
- Spin: the demo tips are still in English ("Loading vendor data...", "Saving purchase order...").
- Empty: without a ConfigProvider locale the default text stays "No data"; the API table does not mention
  the Indonesian text.
- Empty: no optional live region (`role="status"`) for an Empty that replaces results outside Table.
- Tooltip: when the hint text equals the element's aria-label, screen readers read it twice.
- Tooltip: the hint is linked to the element only while it is open; text that must always be read belongs in
  the aria-label.
- Tooltip: when neither the chosen side nor its opposite fits, the bubble shifts instead of trying a side at
  a right angle, and can cover the element.
- Popover: the bubble border is faint (about 1.3:1 in light, 1.9:1 in dark mode); the shadow carries the
  edge.
- Popover: the panel stays open when its trigger scrolls out of view.
- Popover: hover mode closes 0.1 s after the pointer leaves, which is short for crossing the 10 px gap to
  the panel.
- Popover: the contextMenu trigger exists only in the Web Components version.
- Popconfirm: the danger icon differs from the normal one only by its red color; the shape stays the same.
- Modal: the default OK text is still "OK"; the docs now ask for a verb + noun label ("Save item"), but the
  default was kept so existing apps do not change text.
- Modal: in the full-screen phone layout the × button scrolls away with the content (the header and footer
  stay in view, Cancel and Esc still work).
- Modal: the × button is 28-32 px, below a 44 px touch target on touch screens.
- Modal: the form demo labels ("Save") and the confirm demo titles ("Info", "Failed") are generic; they
  should name the action and the item.
- ReasonModal: the default label "Note" and placeholder "Explain what needs to change" fit a revision, not a
  rejection without quick reasons.
- ReasonModal: while saving, the quick reasons, the note and Cancel stay usable and nothing says what
  cancelling does.
- Drawer: there is no `push` option to shift a parent drawer when a nested one opens.
- Drawer: `placement` left / right is physical, so right-to-left pages are not mirrored.
- Drawer (Web Components, Vue, Blazor): `dirty` asks only for ×, Esc and the mask; a Cancel button the app puts in the
  footer closes without asking (React has `footer={(requestClose) => ...}`).
- Tour: when a step's target is missing, or disappears during a step, the step moves to the center without
  any hint or console warning.
- Tour: screen readers are not told which part of the page a step points at; there is no option to read the
  target's name.
- Tour: after Next, focus moves to the panel, so keyboard users need several Tab presses to get back to the
  Next button.
- DocumentViewer: the file position reads "2 of 3" instead of "File 2 of 3".
- DocumentViewer: no keyboard shortcuts for zoom (+ / - / 0) or rotating left.
- DocumentViewer: the focusable picture area has no accessible name.
- DocumentViewer: docs do not yet say that page numbers, page jump, thumbnails and printing come from the
  browser's PDF viewer, and that scanned PDFs are not read by screen readers (download them).
- DocumentViewer: no hint that a large file may load slowly.
- QRCode: the root has no `aria-busy` while the status is loading.
- Barcode: the value text sits inside the SVG image and there is no copy button, so it is hard to select and
  copy.
- Barcode: the asset label demo uses a blank margin of 6 bar widths, below the recommended 10.
- Templates, Daftar PR: the "Data per …" date is only read by screen readers, not shown on screen.
- Templates, Daftar PR: there is no "export all filtered results" without selecting rows first.
- Templates, shared frame: the menu badges (e.g. 4 on Daftar PR) are fixed numbers, not counted from the
  sample requests.
- Templates, shared frame: SLA time units in the sample texts are single letters (h/j/m/d), which can be
  unclear.
- Templates, Detail PR: some labels are still in English ("Purchase Request", "Cost center", "Approval").
- Templates, Detail PR: the @mention list offers Andi Pratama, who is not involved, but not Agus Salim.
- Templates, Form PR: the page title "Buat Purchase Request" differs from the breadcrumb "Buat PR", and the
  note label still says "approver" in place of "penyetuju".
- Templates, Form PR: the cost center list is not filtered by the chosen department.
- Templates, Form PO: the category tag for a category the vendor does not usually supply is told apart by
  color only.
- Templates, Form PO: wording is mixed ("Menunggu approval" status tag, "Dari PR: 2 PR", card title and
  field label both "Vendor", the payment term reads differently in the print and the form).
- Templates, Form PO: tax is labelled "PPN 11%"; if PPN 12% on a DPP of 11/12 is meant, the labels should
  say so.
- Templates, Form PO: the request table is about 680 px wide and scrolls sideways on a 375 px screen instead
  of showing only title and value.
- Templates, Penerimaan barang: photo proof is not tied to a grid line.
- Templates, Penerimaan barang: "Purchase Order" / "Purchase order" are written both ways, "2 barang" counts
  lines, and some texts still say "qty".
- Templates, Penerimaan barang: "(lewat 1 hari)" and "Lewat batas kirim" are fixed texts, not computed from
  the dates.
- Templates, Penerimaan barang: "Ingatkan vendor" sends at once, without a preview or undo.
- Templates, Penerimaan barang: there is no way to pick the order or scan a delivery note when the page is
  opened directly.
- Templates, Perbandingan RFQ: a toast and the result alert say the same thing after submitting.
- Templates, Perbandingan RFQ: some English terms remain ("Menunggu approval", "approver", "invoice",
  "Purchase Order").
- Templates, Perbandingan RFQ: item amounts are shown as "= Rp …" instead of a labelled "Jumlah: Rp …".
- Templates, Perbandingan RFQ: the vendor names in the table header do not stay visible while scrolling
  down.
- Templates, Perbandingan RFQ: no warning when the winning quotation expires before the approval can finish.
- Templates, Vendor profile: the vendor name, code and categories repeat in the company details below the
  page header.
- Templates, Vendor profile: "PO tahun ini" counts 15 orders while the order history lists 16 (cancelled
  orders), the "PO terbuka" tile shows an amount although its title reads as a count, and two tiles use the
  same icon.
- Templates, Vendor profile: the "…" menu button is named "Aksi lain" for screen readers but shows no word.
- Templates, Vendor profile: the block dialog title could read "Blokir vendor"; an order not yet finished
  shows "-" in the delivery column instead of words.
- Templates, Vendor profile: order numbers link to "#" and "Ubah data" only shows a message.
- Templates, Dashboard pengadaan: the Status column of the approval queue always says "Diajukan"; the
  current approver would be more useful.
- Templates, Dashboard pengadaan: approval time is shown twice (KPI mini chart and the monthly line chart);
  a per-department breakdown would say more.
- Templates, Pengaturan: Save stays on when a value is changed back to the saved one.
- Templates, Pengaturan: no "Kembalikan ke bawaan" (with Undo) for notifications and approval rules.
- Templates, Pengaturan: tab panels have no heading or short intro sentence.
- Templates, Pengaturan: some copy can still be clearer (PR/SLA not explained once; mixed "saya"/"Anda"
  elsewhere).
- Templates, Pengaturan: the active tab is not kept in the URL, so a direct link to "Keamanan" is not
  possible.
- Templates, Pengaturan: sample department does not match the job title, and changing the email does not
  mention a confirmation link.
- Templates, Master data: the deactivate message has no Undo.
- Templates, Master data: "Kode ini sudah dipakai" does not say who uses the code or suggest the next free
  one, and the code is not upper-cased automatically.
- Templates, Master data: wording mixes "PR baru" and "PR dan PO baru", the hint "merek tidak perlu" is
  unclear, and PR/PO are not explained.
- Templates, Master data: import sits in the page toolbar while export sits in the Table toolbar.
- Templates, Master data: the "Master data" breadcrumb links to "#" instead of being plain text.
- Templates, Master data: an item entered by mistake and never used cannot be deleted, only deactivated.
- Templates, Master data: search, category and status are not kept in the URL and are lost on reload.
- Templates, Umum menu: the menu says "Dashboard" while the breadcrumb says "Beranda".
- Templates, Umum menu: the "10" badge has no words (e.g. "10 menunggu persetujuan").
- Templates, Umum data: English terms ("Purchase Request", "Reimbursement") are mixed with Indonesian ones.
- Templates, Kotak persetujuan: the open document is marked only by a colored left border, without
  aria-current or a background.
- Templates, Kotak persetujuan: the summary tiles cannot be clicked to filter the list.
- Templates, Kotak persetujuan: the reject / revise dialog title says "Tolak 1 dokumen" instead of naming
  the document number.
- Templates, Kotak persetujuan: on a 375 px screen the decision buttons stack with "Tolak" on top and
  "Setujui" last.
- Templates, Kotak persetujuan: the item table still says "Qty" instead of "Jumlah", and the page title does
  not match the breadcrumb wording.
- Templates, Kotak persetujuan: the decision log shows only the last 6 entries without a "Lihat semua
  keputusan" link.
- Templates, Kotak persetujuan: ApprovalInbox judges urgency at the time it opens, while SlaBadge keeps
  counting, so after the page stays open for hours a badge can turn "terlambat" before the tiles and the
  Urgent tab do.
- Templates, Laporan: when there is no previous period (Kuartal 2, Semester 1, Tahun) the KPIs show no trend
  and no note saying why.
- Templates, Laporan: the KPI icons use status colors (info, warning, success) only as decoration.
- Templates, Laporan: the export and print buttons are disabled without saying why when there is no data.
- Templates, Laporan: period, departments and grouping are not kept in the page address.
- Templates, Laporan: the "Laporan" breadcrumb links to "#" instead of a report list.
- Templates, Laporan: "PO" is never written out once.
- Templates, Laporan: on a 375 px screen the table needs about 750 px and scrolls sideways; "Rata-rata per
  PO" and "Porsi" are not hidden on narrow screens.
- Templates, Pengguna & hak akses: the active tab and the selected role are not kept in the page address.
- Templates, Pengguna & hak akses: the "Administrasi" breadcrumb still points to "#" instead of a real page.
- Templates, Pengguna & hak akses: unticking "Lihat" clears the other actions of that module without
  announcing it.
- Templates, Audit log: the empty text is the same for "no activity yet" and "nothing matches the filters".
- Templates, Audit log: the filters are not kept in the URL, so a filtered view cannot be shared as a link.
- Templates, Audit log: some wording is still rough ("2 field diubah", "Hak akses diubah" without naming the
  rights, the status note in approvals).
- Templates, Audit log: the page name "Riwayat perubahan" is narrower than its content (sign-ins and exports
  too).
- Templates, Audit log: the read-only note and the "Data per" time sit only in the drawer, without a time or
  a reload button on the page.
- Templates, Audit log: the "Administrasi" breadcrumb links to "#".
- Templates, Audit log: search covers only the record number and name, not the note or IP, and the field
  does not say so.
- Table: there is no export-only column and no time zone option for exported dates, so the audit log page
  converts times to a WIB wall-clock Date itself (a local time inside a daylight-saving gap could still
  shift by an hour).
- Templates, Halaman masuk: the brand panel uses an h2 before the page h1, and the demo does not show
  setting the browser tab title.
- Templates, Halaman masuk: the "Untuk mencoba: contoh123" hint has no note to remove it before going live.
- Templates, Halaman error 404: the frame and the Result both say "Halaman tidak ditemukan", and the page
  does not show the address that was asked for.
- Templates, Login & halaman error: a few English words remain ("reimbursement", "dashboard", "SSO").
- Templates, Lupa kata sandi: the password rules stress letter patterns instead of length (min. 12).
- Input.Password: has no built-in Caps Lock hint; the sign-in template detects it in the page code.
- Templates, Reimbursement: the page title "Ajukan reimbursement" differs from the menu label "Ajukan
  klaim".
- Templates, Reimbursement: field labels in expense lines are plain text not linked to their fields, and
  required line fields carry no * mark.
- Templates, Reimbursement: the summary labels both the net and the total row "Ditransfer".
- Templates, Reimbursement: the success message does not name the finance director for claims above Rp
  5.000.000, and a toast is not shown along with it.
- Templates, Reimbursement: the policy does not say whether an amount over the limit is paid in full or only
  up to the limit.
- Templates, Reimbursement: "Cost center" and "field" are English words in the page text.
- Templates, Keuangan: the app name "Finance Portal" and the words "Klaim biaya" / "Utang" are not
  consistent Indonesian.
- Templates, Keuangan: the payment queue menu badge shows a bare number without a word.
- Templates, Keuangan: some data texts use "isian", "Penerimaan barang" and "Jml" inconsistently with the
  rest.
- Templates, Keuangan: waiting approval types use English names ("Purchase Request", "Invoice",
  "Reimbursement"); the budget page keys its colors on them, so they stay until both change together.
- Templates, Hutang usaha: the "Hutang usaha" breadcrumb links to "#" instead of a real page.
- Templates, Hutang usaha: some labels use English terms (Vendor, Invoice, 3-way match, Purchase order)
  instead of Pemasok, Faktur, Cocok 3 arah, Pesanan pembelian.
- Templates, Hutang usaha: the short KPI amount uses "M" for billions, which can read as millions; short
  dates in the list have no year.
- Templates, Hutang usaha: after holding an invoice from the detail Drawer, focus is not returned to its
  row.
- Templates, Hutang usaha: the invoice table card has no "Daftar invoice" heading.
- Templates, Dashboard anggaran: approval types in the shared finance data still use English words
  ("Purchase Request", "Invoice", "Reimbursement") and the SLA is not explained on the page.
- Templates, Dashboard anggaran: "Unduh laporan" offers no format choice, and the file name does not carry
  the period and location.
- Templates, Daftar cuti: the approve button of a request with too little balance still looks active and
  only explains the problem in a message after the click.
- Templates, Daftar cuti: the "Hari" column title does not say these are working days.
- Templates, Daftar cuti: the "Data per" date is only read by screen readers, not shown on screen.
- Templates, Daftar cuti: the tab and filters are not kept in the URL.
- Templates, Daftar cuti: the export button does not say which rows (tab, filters) it exports.
- Templates, SDM group: the approval deadline is described as 2 working days but counted as 48 calendar
  hours.
- Templates, SDM group: the sample data does not say whether collective leave (cuti bersama) takes from the
  annual balance.
- Templates, SDM group: sick leave uses the warning color, which reads as a problem; a neutral color would
  fit better.
- Templates, Form cuti: the balance card shows only the balance after the request, not the current balance
  next to it.
- Templates, Form cuti: attachments stay in the form value when the type changes away from sick leave.
- Templates, Form cuti: the approval list says "Belum" where "Menunggu" would be clearer.
- Templates, Form cuti: the contact field error does not say which characters are allowed (spaces, +, -).
- Templates, Form cuti: the delegate list does not mark colleagues who are on leave at the same time.
- Templates, Form cuti: the balance card always says "Jatah 2026", even for leave in the next year.
- Templates, Form cuti: when the balance is too low the page does not suggest a shorter leave or unpaid
  leave.
- Templates, Dashboard SDM: some wording still uses less plain terms in places (e.g. "vs").
- Templates, Dashboard SDM: holidays inside a leave period are counted as "jadwal" in the date panel; it
  should say "Hari libur · n orang cuti".
- Templates, Dashboard SDM: week labels like "M1 Des" should be date ranges ("30 Nov–4 Des"), and the
  unfinished week should be marked.
- Templates, Dashboard SDM: the headcount trend shows only a percentage, not the absolute change ("+3
  orang").
- Templates, Pipeline penjualan: moving a deal out of Won/Lost asks nothing and the old lost reason stays on
  the deal (only hidden).
- Templates, Pipeline penjualan: short amounts like "Rp 1,2 M" can be read as millions; no full amount or
  "miliar" wording.
- Templates, Pipeline penjualan: "Win rate" is English and shows 0% when no deal is closed yet.
- Templates, Pipeline penjualan: the column total has no screen reader label ("Total nilai").
- Templates, Pipeline penjualan: the breadcrumb links to `#` and "Buat penawaran" only shows a message
  instead of opening the quotation page.
- Templates, Pipeline penjualan: the summary and the board have no section headings.
- Templates, Pipeline penjualan: Cancel in the add deal form drops the typed values without asking.
- Templates, Penjualan: the app name "Sales CRM" and the menu item "Dashboard" are not in Indonesian.
- Templates, Penawaran harga: some words are not plain Indonesian yet ("approval", "Qty", "UP", "s.d.").
- Templates, Penawaran harga: a payment term picked by hand is overwritten without notice when the customer
  changes.
- Templates, Penawaran harga: the 10% discount limit is written as a constant instead of read from the
  discount matrix.
- Templates, Penawaran harga: the product lines have no field label and no required mark.
- Templates, Penawaran harga: at 375 px the discount approval card comes before the discount field.
- Templates, Penawaran harga: the discount help text does not mention the 40% maximum.
- Templates, Dashboard penjualan: "Win rate" is still English wording.
- Templates, Dashboard penjualan: KPI icon squares use status colors as decoration.
- Templates, Dashboard penjualan: funnel stage colors do not follow the stage colors of the Pipeline page.
- Templates, Dashboard penjualan: the "Pertumbuhan" column does not say what it compares with (2025).
- Templates, Dashboard penjualan: targets per sales person add up to Rp 28,0 M, the year target is Rp 28,4
  M, with no "not assigned" row.
- Templates, Dashboard penjualan: the weekly revenue sample and the monthly won deals and targets live in
  the page, not in the shared sales data.
- Templates, Stok barang: the location, search and stock level filters are not kept in the URL.
- Templates, Stok barang: the summary tiles cannot be clicked to set the matching filter.
- Templates, Stok barang: rows are not sorted by urgency by default, and Dialokasikan and Stok min. cannot
  be sorted.
- Templates, Stok barang: the item code button shows focus only as an underline, not a focus ring.
- Templates, Stok barang: long item names are cut off without a way to read them by touch or keyboard.
- Templates, Stok barang: the "Gudang" breadcrumb links to "#".
- Templates, Gudang: the menu still uses the English words "Inventory" and "Dashboard".
- Templates, Stok opname: a positive variance value in the net total and the "Nilai" column of the variance
  list still has no "+" sign and relies on green.
- Templates, Stok opname: there is no step to pick the warehouse, area or count sheet when the page is
  opened directly.
- Templates, Stok opname: "Cetak lembar hitung" only shows a message; no real printable sheet.
- Templates, Stok opname: wording still mixes "Stock opname", "approval" and "cut-off" with Indonesian
  terms.
- Templates, Transfer gudang: the destination field is not re-checked right away when the source warehouse
  changes (it is caught at submit).
- Templates, Transfer gudang: the page title differs between places ("Transfer gudang" vs "Transfer antar
  gudang").
- Templates, Transfer gudang: the column titles "Qty kirim" and "Sat." are abbreviations without a longer
  title.
- Templates, Tiket IT & GA: the summary cards cannot be clicked to filter, they ignore the filters while the
  tab counts follow them, and "Selesai hari ini" counts the last 24 hours.
- Templates, Tiket IT & GA: the page title "Tiket helpdesk" differs from the breadcrumb and menu item "Semua
  tiket".
- Templates, IT & GA group: the app name "Service Desk" and the menu labels "General Affairs" and "Booking
  ruang & alat" are not in plain Indonesian.
- Templates, Detail tiket: Ambil tiket and Tunggu pengguna show a status message without Undo.
- Templates, Detail tiket: after reassigning to someone else, the old technician can still resolve the
  ticket, and reassigning has no note for the new technician.
- Templates, Detail tiket: Eskalasi and Kembali only show a message instead of opening a form or page.
- Templates, Detail tiket: times show no year and no "WIB".
- Templates, Detail tiket: "Garansi habis" is fixed text instead of being worked out from the warranty date.
- Templates, Detail tiket: abbreviations "Ext." and "Tiket 12 bln" should read "Ekst." and "Tiket 12 bulan
  terakhir".
- Templates, Booking ruang: the Book button is still disabled while the form shows a clash, instead of
  staying active and moving focus to the clash message.
- Templates, Booking ruang: no recurring bookings (weekly until a date, with the clashing dates listed).
- Templates, Booking ruang: times are written "09:00" instead of the Indonesian "09.00" through one format
  helper.
- Templates, Booking ruang: the empty My bookings list has no "Pesan ruang" button.
- Templates, Booking ruang: the "room too small" warning does not offer larger free rooms.
- Templates, Buat PO: has no leave guard for the side menu and breadcrumb, only the browser's warning on
  closing the tab.
- Form (React): Form.Item has no `shouldUpdate` (no render function that follows other fields' values).
- Form: `dirtyGuard` counts the form as saved only after a successful submit; there is no way to mark it
  saved after a draft is saved to the server, so pages that save drafts keep their own leave warning.
- Form: the error summary lists form fields only, not errors in EditableGrid or LineItems cells, so pages
  with a grid build their own combined summary.
- DocumentHeader: the document number is always an h1 and there is no heading-level prop; a `confirm` copies
  the action when it is clicked, so its dialog cannot show an error or a retry.
- ImportWizard: no step-change or "has a file" callback, so a page that guards closing must watch the file
  input itself.
- CommentThread: no draft-change callback for the main reply box, so a page that guards leaving reads the
  textarea itself.
- SlaBadge: has no paused state (for a ticket waiting on the requester); the page writes "dijeda" itself.
- ApprovalInbox: no short lock after a row leaves the list, so the next row's buttons can take a click meant
  for the row that just left (the approval inbox template adds a 1-second lock itself).
- Blazor: `EuiCompare` has no `Handle` parameter yet.
- Web Components: `svgIcon` gives the icon no title, so an icon-only use has no text alternative unless the
  caller adds one.
- Size: the React budgets were raised to just above the current sizes (Table 77.8 of 80 kB, everything 577.3
  of 580 kB); what Table and the form fields pull in has not been trimmed yet.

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

[Unreleased]: https://github.com/klaveriuzent/ESSENTIAL_UI/compare/v0.8.2...HEAD
[0.8.2]: https://github.com/klaveriuzent/ESSENTIAL_UI/compare/v0.8.1...v0.8.2
[0.8.1]: https://github.com/klaveriuzent/ESSENTIAL_UI/compare/v0.8.0...v0.8.1
[0.8.0]: https://github.com/klaveriuzent/ESSENTIAL_UI/compare/v0.7.0...v0.8.0
[0.7.0]: https://github.com/klaveriuzent/ESSENTIAL_UI/compare/v0.6.0...v0.7.0
[0.6.0]: https://github.com/klaveriuzent/ESSENTIAL_UI/compare/v0.5.0...v0.6.0
[0.5.0]: https://github.com/klaveriuzent/ESSENTIAL_UI/compare/v0.4.0...v0.5.0
[0.4.0]: https://github.com/klaveriuzent/ESSENTIAL_UI/releases/tag/v0.4.0
[0.3.0]: https://github.com/klaveriuzent/ESSENTIAL_UI/releases/tag/v0.3.0
[0.2.0]: https://github.com/klaveriuzent/ESSENTIAL_UI/releases/tag/v0.2.0
[0.1.0]: https://github.com/klaveriuzent/ESSENTIAL_UI/releases/tag/v0.1.0
