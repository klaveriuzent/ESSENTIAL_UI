# Changelog

All notable changes to ESSENTIAL UI are listed here.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions follow
[Semantic Versioning](https://semver.org/) (see [RELEASING.md](RELEASING.md)).

## [Unreleased]

### Upgrading
- Tree, TreeSelect with `treeCheckable`: rows that cannot be pressed (`disabled`, `disableCheckbox`) now take part in the
  check state. Look at this when your app checks such rows or saves what `onCheck` / `onChange` gives:
  - A locked row your app checks is shown as checked and stays in `onCheck`. Before, it looked unchecked, and its key was
    gone after the first press anywhere in the tree.
  - A parent is partly checked, and in `halfCheckedKeys`, when only a locked child is checked. Before, it was empty.
  - A locked parent can change through its children: it is checked when all children that can change are, and partly
    checked when some are. Its key then comes and goes in `onCheck` and `halfCheckedKeys`, also when your app never
    checked it, and the parents above count it.
  - With `checkStrictly` parents and children have nothing to do with each other: every row keeps exactly the state you
    give it. Use it when a locked parent must never change.

### Added
- LineItems: the table has a name for screen readers, "Line items" / "Daftar barang" (text `table` in `locale`).
  `aria-label` and `aria-labelledby` now name the table instead of the box around it.
- Calendar: the month / year switch has a name, "View" / "Tampilan" (text `view` in `locale`).
- Checkbox, and the checkboxes of Table, Transfer, Tree and TreeSelect: the check is drawn in a short stroke (0.2 s) when
  a box is ticked. Only the box you tick moves: the rows that follow "select all" or a parent in a tree show their check
  at once, so long lists stay calm and fast. A box that is already ticked when the page opens stands still, and with
  "reduce motion" on the check appears at once.

### Fixed
- Tree, TreeSelect: a row with `disabled` or `disableCheckbox` that the app checks is shown as checked, also to screen
  readers, and its key no longer disappears from `onCheck` / `onChange`. Checking or unchecking its parent leaves it as it
  is. See Upgrading for what changes for parents.
- TreeSelect with `treeCheckable`: a value whose row is locked has no remove button on its tag, and Backspace and Clear
  leave it. A checked parent whose children are all locked stays in the value.
- Form (Web Components, Vue, Blazor): `disabled` on the form also reaches native inputs, selects and textareas outside a
  form item, including ones added later. A field the app disabled itself stays disabled when the form is enabled again.
  Buttons stay usable, as before.
- FlowDiagram: the title of a group in the `info` color was just under the contrast limit (4.49:1, needs 4.5:1). The
  tint of every group is a little lighter.
- Docs: the slides in the Carousel examples are darker, so the white text on them is readable (it was 2.25:1 at worst).
- Docs: the tables, the tree, the comparison and the option group in the examples have a name for screen readers.
- Accessibility check (`npm run a11y`): text over a gradient is now measured, against the worst of its colors, instead of
  skipped. No more false warnings for Select, Slider, Collapse, InputOTP and plain separators.
- Development: a run of the render tests no longer fails now and then with every test green ("window is not defined"):
  work React still had queued at the end of a test file now runs before its browser environment is taken down.
- Development: `ws` 8.23.4, which closes four security reports. It is used by the tests only and was never part of a
  published package.
- Docs: the Changelog page shows the current known issues, limits and ideas at the top, and says that they are about now,
  the latest version included. They no longer count as changes.
- Docs: the changelog starts at 0.9.0. The older versions are in the file at the tag v0.9.0, linked at the end.

### Known issues

Checked against the code on 2026-12-31; what was still open from 0.7.0 was checked again on 2027-01-02. Limits and
wishes have their own lists below.

- Web Components: an app that bundles the package itself still gets the whole icon set in its main file (about 12 kB
  gzip, also when it imports only one element), because the bundler cannot split a file that the elements also import
  directly. Only the ready-made dist file loads the set on demand.
- SCurveSchedule Excel export: the file and its chart have not been opened in Excel or LibreOffice yet. The `SUMIF`
  formulas that very large schedules with progress use are checked only by our own test, not by a spreadsheet program.

### Limits

Left this way on purpose, for backward compatibility, or because the browser sets the limit.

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
- Pagination: no item count by default (opt in with `showTotal={true}`); turning it on by default would
  change every Table pager.
- Blazor Pagination has no boolean for the locale item count; use `ShowTotalTemplate="true"`.
- Anchor: `replace` still defaults to `false` (a history entry per click) to keep behaviour; Back now
  scrolls to the section, and a repeat click on the same link adds no entry.
- FloatButton: a name is still not required by the types (that would break existing code); only the
  development warning.
- Blazor `EuiForm`: does not add `DataAnnotationsValidator` itself (adding it would double the messages in
  apps that already add one); the error summary and the submit wait of `<eui-form>` do not apply because the
  EditForm submits.
- InputNumber: in a field with no min / max, Home / End move the caret (they only jump to a bound that
  exists).
- DatePicker: `picker="week"`, `picker="time"` and `showTime` still use the browser's input (an own week
  panel and a date + time panel need their own design; the browser inputs work with keyboard and screen
  readers).
- Select (Web Components / Blazor): the "Try again" button shows whenever `load-error` is set (the element
  cannot tell whether a `retry` listener exists).
- Cascader: a `loadData` that returns nothing and never changes `options` keeps its spinner (there is no
  signal that it ended); return a Promise.
- Card: `hoverable` without `href` still lifts the card on hover, kept for backward compatibility
- Collapse: the panel border `#dee2e6` is about 1.3:1; not checked in high contrast mode.
- SCurveSchedule: at 375 px the left columns scroll away, so the work item names leave the screen
- Descriptions: bordered lines ≈ 1.3:1 contrast; no strong line token for high contrast mode
- Timeline: the horizontal list is focusable and named but keeps the list role instead of `role="region"`,
  so list semantics are not lost.
- Timeline: the gray line #dee2e6 is about 1.3:1 against the page (decorative)
- Compare: the line-only divider (default) still has no visible grip mark; `handle` stays off by default so
  nothing covers the content.
- ThreeWayMatch: without `formatter` or a currency in ConfigProvider, prices show as plain numbers without
  "Rp".
- PrintLayout: page numbers and `footerNote` use @page margin boxes, which not every browser prints yet;
  there is no in-flow fallback.
- AmountInWords: the words are italic by default, which is hard to read for long upper-case text.
- AISummary the top accent line uses fixed sky and violet colors instead of theme tokens.
- AISuggestion: a dismissed suggestion shows again after a reload or remount; the app has to remember the
  rejection.
- SwipeAction: on desktop there is no hint that rows can be dragged, and the row text cannot be selected or
  copied.
- BottomSheet: only Tab is kept inside the open sheet; the page behind is not made inert, so screen readers that ignore
  `aria-modal` can still leave it. Left this way on purpose for now: inert would also silence messages (toasts) shown
  while the sheet is open.
- Conversations (React): built-in texts are English without a ConfigProvider locale.
- Alert: the border of the `soft` boxes is only about 1.3-1.5:1 against the page.
- Progress: the classic look replaces the number with the ✓ / ✕ icon instead of showing both.
- Spin: the default status text is English ("Loading"); the docs app does not set the Indonesian locale for
  it by default.
- Skeleton: the shapes are faint against their background (about 1.3:1 light, 1.6:1 dark).
- Tooltip: the hint is linked to the element only while it is open; text that must always be read belongs in
  the aria-label.
- Popover: the bubble border is faint (about 1.3:1 in light, 1.9:1 in dark mode); the shadow carries the
  edge.
- Popover: hover mode closes 0.1 s after the pointer leaves, which is short for crossing the 10 px gap to
  the panel.
- Modal: the default OK text is still "OK"; the docs now ask for a verb + noun label ("Save item"), but the
  default was kept so existing apps do not change text.
- Tour: after Next, focus moves to the panel, so keyboard users need several Tab presses to get back to the
  Next button.
- Web Components: `svgIcon` gives the icon no title, so an icon-only use has no text alternative unless the
  caller adds one.
- Vue: a one-way `:open="true"` on a modal or drawer cannot reopen it after the user closed it (the value did not
  change, so Vue passes nothing on; a development warning says so). Use `v-model:open`, or set it to false first.
- Table: `virtual` does not turn the pager off; use `pagination={false}` (`pagination="false"` on the element) to
  scroll through every row.
- Table (Blazor): cell and expanded-row templates follow the browser's page, filter and sort through its `change`
  events, so they arrive just after the rows.
- Tooltip (Web Components, Vue, Blazor): `id` and `aria-*` stay on the element and are not passed to the bubble, which
  has an id of its own (React passes them on).
- Dropdown and Breadcrumb (Web Components): labels and titles are text, or DOM nodes set from JavaScript.
- Dropdown: with the hover trigger, keyboard focus alone does not open the menu; ArrowDown, Enter or Space does.
- Notification (Blazor): an action's `OnClick` cannot keep the card open (it reaches .NET after the fact); use
  `CloseOnClick = false`.
- SCurveSchedule: zoom changes only the width of the period columns; row height and text size stay.

### Ideas for later

Nothing is broken here: features and components that do not exist yet.

- Web Components, Vue, Blazor: many React components do not exist there yet, also beyond the ones named below: the
  admin layout and menu, the charts, Tree, TreeSelect, AutoComplete, TimePicker, Progress, Timeline and most business
  components.
- Table: filters are not kept in the URL (an app can keep them from `onChange` itself).
- Table (Blazor): no `HiddenColumns` parameter yet (`Columns[].Hidden` only); `getRowLabel`,
  `disabledReason` and `responsive` need JS properties (not passed from .NET).
- Dropdown (Web Components): no `popupRender`, no per-item `onClick`, and Blazor takes one `Trigger`
  (unchanged from 0.7.0: needs new API).
- Blazor Pagination still has no `ItemRender` (unchanged; the element builds its buttons in the browser).
- Affix: still React only (no `<eui-affix>`, Vue or Blazor version); the docs now say so and suggest
  `position: sticky` with a scroll-padding of your own. A new element needs index, size-budget and Blazor
  work.
- FloatButton: still React only (no Web Components / Vue / Blazor version).
- Form (Web Components, Vue, Blazor): still no FormDraft, no `shouldUpdate`, no reset Undo; Blazor also has no
  `dependencies` (its rules live in the EditForm);
  `valuePropName` is detected, not set.
- LineItems: there is no Web Components / Vue / Blazor version yet (needs a new element in each package and
  a size budget change).
- Upload: there is no built-in hint slot under the trigger yet (limits are only shown when a file is
  refused); use Form.Item `extra`.
- Upload: still React only (Web Components, Vue and Blazor have no Upload).
- Slider: no Web Components / Vue / Blazor version yet (needs a new element).
- DatePicker (Web Components): `picker="month"` still uses the browser's input.
- DatePicker / RangePicker (Blazor): no `DisabledDate` (a function; it lives in the browser).
- Select: undo of a remove / clear is keyboard-only (Ctrl+Z, announced); there is no visible "Undo" button
  yet.
- Switch (Blazor): no async-save hook like `waitUntil`; use `Loading` and set `Checked` back yourself.
- TreeSelect: no type-ahead in the tree yet (typing first letters to move to a row; Tree has none either).
- Cascader: clearing cannot be undone (no undo step); use `allowClear={false}` where that matters.
- Cascader: still only in React (no Web Components, Vue or Blazor version) and has no `multiple` mode.
- Transfer: Web Components, Vue and Blazor have no Transfer yet.
- Table: the selection bar does not take a server total (`pagination.total` is not part of Table's
  pagination config; Table has no server-side mode).
- SelectionBar: not yet in Web Components, Vue or Blazor (Table there has no bulk-action bar either).
- Tree: no `*` key (open all siblings) and no type-ahead (typing first letters to move to a row).
- Tree: no development warning when the tree has neither `aria-label` nor `aria-labelledby`.
- Tree: the search mark covers only the first match in a title, and none when `titleRender` is used; no
  helper for custom titles.
- Collapse: no Arrow Up/Down and Home/End keys between panel titles.
- Collapse: no Web Components, Vue or Blazor version yet.
- Carousel: Web Components, Vue and Blazor have no Carousel yet.
- Image: no `aria-busy` on the root while loading and `loading="lazy"` is not the default
- Waterfall: the running total shows only in the tooltip and table, not at the connector ends
- Descriptions: no `copyable` option per item to copy a value
- Descriptions: small uppercase 12 px labels; no option for normal-case labels
- Descriptions: exists only in React (no Web Components / Vue / Blazor version yet).
- ApprovalFlow: notes of rejected / revision levels have no "Reason:" prefix
- ApprovalFlow: Web Components, Vue and Blazor still have no ApprovalFlow
- FlowDiagram: Only in React; Web Components, Vue and Blazor have no FlowDiagram yet.
- Calendar: no "Today" button in the small calendar
- Calendar: not available in Web Components, Vue and Blazor yet, so the fixes are React only.
- Scheduler: the "now" line has no visible time label.
- Scheduler: the "Today" button is disabled while today is shown instead of jumping back to the current
  time.
- Scheduler: a week cell with many bookings grows without limit (no "+N more").
- Scheduler: the room booking demo only shows a toast when a booking is clicked; no details dialog with
  edit, delete and undo.
- Scheduler: no Web Components, Vue or Blazor version yet.
- Typography: Paragraph has no option to limit the line length (for example 70 characters).
- Typography: editable text (an edit button, a labelled textarea, Enter to save, Esc to cancel) does not
  exist yet.
- CodeBlock: the language of the code is not shown in the header and is not part of the code area's name.
- CodeBlock: long code has no "Show all / Collapse" control; only `maxHeight` with scrolling.
- BudgetMeter: the legend does not say that "This request" is not approved yet.
- BudgetMeter: there is no prop for the date or period the amounts are from.
- VendorScorecard: the vendor name is always an `h3`; there is no prop for the heading level.
- AmountInWords: no `prefix` or `wrap` option for the "# Satu juta rupiah #" form used on some invoices.
- AmountInWords: copying the line also copies the label and colon; there is no copy button for the words
  alone.
- SmartFilter: chips cannot be edited in place; apply them and change them in FilterBar.
- SmartFilter: there is no slot for a privacy note such as "the text is sent to the server to be read".
- AISummary sources are listed under the summary only; there are no per-point references ([1]) that tie a
  sentence to its source.
- AISummary long summaries cannot be collapsed (no `collapsible` with `aria-expanded`).
- AISummary the title is always an h3 and summary headings h4; there is no `headingLevel` prop.
- AISuggestion.Group: the title is always an `h3`; there is no prop for the heading level.
- AISuggestion.Group: no `status` prop for loading, error or empty yet (only the single AISuggestion has
  it).
- SwipeAction: at the long-swipe point there is no text such as "Release to reject" and nothing is announced
  to screen readers.
- SwipeAction: right-to-left pages are not supported; the sides do not swap.
- Chat: a picture attachment uses the file name as its alt text; there is no `alt` field on attachments.
- Conversations: no grouping by date ("Today", "Yesterday", "Last 7 days" headings).
- Conversations: no jump to a row by typing its first letters, and arrow down in the search box does not
  move to the first row.
- Conversations: no inline rename of a conversation (rename can be offered through `actions`).
- Alert: the message has no heading level option (e.g. an `<h3>` title part), so page heading navigation
  skips it.
- Message: Blazor has no `action` option yet (it needs a callback from the browser).
- Message: Blazor `MessageOptions` has no `Icon` and no `OnClick` yet; in Web Components `icon` takes a DOM node only,
  not an icon name.
- Message: no `aria-busy` is set on the area a loading message is about.
- Progress: with `steps` the read text does not say "3 of 5 steps" by default (use `valueText`).
- Progress: the `success` segment has no built-in text like "45% received / 80%".
- Progress: no development warning when a bar has no name of its own (the built-in name is used).
- Skeleton: `Skeleton.Image` is fixed at 96 px and has no width / height props.
- Skeleton: there is no Web Components, Vue or Blazor version yet.
- Empty: no optional live region (`role="status"`) for an Empty that replaces results outside Table.
- Tooltip and Popover (Blazor): `Trigger` takes one value, not a list.
- Popover: the contextMenu trigger exists only in the Web Components version.
- Drawer: there is no `push` option to shift a parent drawer when a nested one opens.
- Drawer: `placement` left / right is physical, so right-to-left pages are not mirrored.
- Drawer (Web Components, Vue, Blazor): `dirty` asks only for ×, Esc and the mask; a Cancel button the app puts in the
  footer closes without asking (React has `footer={(requestClose) => ...}`).
- Tour: screen readers are not told which part of the page a step points at; there is no option to read the
  target's name.
- DocumentViewer: no keyboard shortcuts for zoom (+ / - / 0) or rotating left.
- DocumentViewer: no hint that a large file may load slowly.
- Barcode: the value text sits inside the SVG image and there is no copy button, so it is hard to select and
  copy.
- Table: there is no export-only column and no time zone option for exported dates, so the audit log page
  converts times to a WIB wall-clock Date itself (a local time inside a daylight-saving gap could still
  shift by an hour).
- Input.Password: has no built-in Caps Lock hint; the sign-in template detects it in the page code.
- Form (React): Form.Item has no `shouldUpdate` (no render function that follows other fields' values).
- Form: `dirtyGuard` counts the form as saved only after a successful submit; there is no way to mark it
  saved after a draft is saved to the server, so pages that save drafts keep their own leave warning.
- Form: the error summary lists form fields only, not errors in EditableGrid or LineItems cells, so pages
  with a grid build their own combined summary.
- ImportWizard: no step-change or "has a file" callback, so a page that guards closing must watch the file
  input itself.
- CommentThread: no draft-change callback for the main reply box, so a page that guards leaving reads the
  textarea itself.
- SlaBadge: has no paused state (for a ticket waiting on the requester); the page writes "dijeda" itself.
- Blazor: `EuiCompare` has no `Handle` parameter yet.
- Size: the React budgets were raised to just above the current sizes (Table 77.8 of 80 kB, everything 577.3
  of 580 kB); what Table and the form fields pull in has not been trimmed yet.
- Templates, Pemesanan ruang: a weekly booking can only be changed or cancelled one date at a time, not as a whole series.

## [0.9.0] - 2026-12-31

### Upgrading
- **No export and no prop was removed.** Check the points below in an app that comes from 0.8.x; the full lists are under
  Added, Changed and Fixed.
- **Button in a Form (React):** a submit button shows `loading` by itself while the Form waits for the Promise of
  `onFinish`. `loading={false}` turns it off.
- **Disabled Button with a reason:** `disabledReason` shows in a bubble and is no longer in the `title` attribute. A test that reads
  `title` needs an update.
- **Tests that look for roles or names:** notification cards are a group named by type and title (no `role="alert"` /
  `role="status"`), their close button is named after the card, the DocumentHeader heading includes a text `type`, its
  menu button is "More actions", and the field of ReasonModal is named "Reason".
- **Dropdown:** the arrow keys also stop on disabled items.
- **Drawer and BottomSheet:** a BottomSheet is at most 640 px wide, and a top or bottom Drawer leaves a strip of the page in
  view on a short screen.
- **AmountInWords:** the root is a `<div>`, no longer a `<p>`; check CSS that selects the `<p>`.
- **TaxSummary:** the PPh row reads "PPh 23 2% × Rp 1.200.000" instead of "PPh 23 (2%)".
- **Charts:** texts and the room for them grow with the user's text size. Nothing changes at the usual 16 px, except that
  legend buttons are a little taller.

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
- Templates, Daftar PR: "Ekspor semua hasil" downloads every row of the current tab, filters and search as Excel or CSV,
  without selecting rows first.
- Templates, Penerimaan barang: each photo is tied to an item or to the whole delivery; a rejected item needs its own photo
  before posting. "Ingatkan vendor" shows the message first, so it can be changed before it is sent.
- Templates, Perbandingan RFQ: a warning when the chosen quotation may expire before all approvers have decided.
- Templates, Vendor profile: "Ubah data" opens a form for the contact, terms and address, with Undo.
- Templates, shared frame: `purchasingMenu(waiting)` builds the purchasing menu with a live count, and `DATA_TIME` holds the
  "Data per ... WIB" text.
- Templates, shared: `useUrlState` in `templates-shared/_url.js` keeps filters, tabs and choices in the page address.
  Pengaturan (tab), Master barang, Laporan, Riwayat aktivitas (filters) and Pengguna & hak akses (tab, role) use it, so a
  reload or a shared link opens the same view.
- Templates, Umum: `commonMenu(waiting)` and the `waiting` prop of `CommonShell` keep the approval badge up to date.
- Templates, Pengaturan: "Kembalikan ke bawaan" with Undo for notifications and approval rules, and a heading with one
  sentence on every tab.
- Templates, Master barang: Undo after deactivating or activating; an item no document uses can be deleted, with Undo.
- Templates, Kotak persetujuan: the summary tiles filter the list, and "Lihat semua keputusan" opens the older decisions.
- Funnel: `color` also takes a list with one color per stage.
- Templates, Pipeline penjualan: "Buat penawaran" opens the quotation form with the customer and deal filled in; the add
  deal form asks before typed values are thrown away.
- Templates, Dashboard penjualan: a line with the part of the year target that no sales person has yet.
- Templates, Daftar cuti: the view, tab, search and filters are kept in the page address; "Unduh Excel" downloads a real
  file and says which requests are in it.
- Templates, Form cuti: when the balance is too low the page offers shorter dates or unpaid leave; colleagues who are on
  leave in the same days are marked in the list of substitutes.
- Templates, Dashboard anggaran: "Unduh laporan" downloads a real Excel or CSV file, named after the period and location.
- Templates, Keuangan: `finMenu(toVerify)` builds the finance menu with a live count.
- Templates, Audit log: an empty state to try, the data time with "Muat ulang" on the page, and search in notes and IP
  addresses.
- Templates, Stok opname: opened directly, the page starts with choosing a warehouse, a rack and a count sheet, with the
  day, counters, status and items left of each sheet; a sheet cannot be started before its counting day. The open sheet
  is kept in the page address, and going back to the list keeps what was counted. "Cetak lembar hitung" opens a real
  sheet to print, in bin order, with an empty quantity column and without the system quantity.
- Templates, Stok barang: a click on a summary tile filters the list; the location, search and stock level are kept in the
  page address.
- Templates, Pemesanan ruang: a booking can repeat every week until a date (at most 12 weeks); the dates that clash are named
  and can be skipped. A room that is too small offers larger free rooms, and an empty list has a "Pesan ruang" button.
- Templates, Detail tiket: "Eskalasi ke vendor servis" opens a form (vendor, work, cost); reassigning can carry a note for the
  new technician; taking, waiting, going on and reassigning have Undo.
- Templates, Tiket IT: a click on a summary card shows its tickets.
- Templates, Penerimaan barang: opened directly, the page starts with the orders that wait for goods; pick one, or scan or
  type its number or that of the delivery note. A delivery note received before is reported. The open order is kept in the
  page address, and each order keeps its own draft.
- Templates, Halaman error 404: the page shows the address that was asked for.
- Templates, Halaman masuk, Lupa kata sandi and the error pages without the app frame set the browser tab title.
- SmartFilter: counted periods and quarters: "3 hari terakhir", "last 14 days", "2 minggu lalu", "3 days ago", "kuartal ini",
  "last quarter".
- TimePicker: locale text `separator` (":" or ".") between hours and minutes in the field. Core: `formatTime` option `separator`.
- Chat (React, Web Components, Vue, Blazor): locale text `emptyReadOnly`, shown instead of "Say hello" when nobody can write.
- RangePicker: locale text `endBeforeStart`. ReasonModal: locale text `busy`.
- DocumentHeader: `backLabel` (says where the back button leads) and `headingLevel` (default 1). PrintLayout:
  `headingLevel` of the document title (default 2). PrintLayout.Table: `emptyText`, "No items" by default.
- Conversations (all packages): `disabledReason` per item, shown in place of the description of a disabled row.
- Carousel: Home and End go to the first and last slide.
- Core: `isoTime` in `time.js`, the value for `<time datetime>`.
- New texts (English and Indonesian): Statistic `timeLeft`, Image `toolbar`, CommentThread `emptyActivity`,
  `emptyReadOnly`, `newTab`, DiffViewer `empty`, `emptyValue`, Typography `newTab`, PrintLayout `notDated`, `logo`,
  `noItems`, TaxSummary `label`, SmartFilter `clear`, AISuggestion `from`, `to`, Chat `messages`, Conversations `label`,
  Progress `active`.
- New texts (English and Indonesian): SmartFilter `applyEmpty` (why Apply is disabled while the box is empty), ReasonModal
  `reason` (the label of the field when there are no quick reasons). ThreeWayMatch `toleranceNote` gets the formatted
  `priceAbsolute` as its second argument.
- Web Components: an icon name that does not exist gives one warning in the console.
- Docs: accessibility notes for SwipeAction, the keyboard keys of the Image preview, the size `1em` for an Icon next to text,
  names for the content of Compare, a Chat that fills a phone screen, and what the browser's PDF viewer does in DocumentViewer.
- Table.Summary.Cell: `scope` makes it a header cell (`<th>`). Rate: a function `character` also gets `filled`, so it can
  return an outline for the empty drawing.
- `<eui-chat>`: `allow-retry="false"` leaves out the Retry button on failed messages. Core: `treemapBeside` in
  `Chart/chartShapes.js`.
- SmartFilter: Ctrl+Z or an Undo button brings back a sentence cleared with Esc or ×. Texts `cleared` and `undoClear`.
- DocumentHeader: when the `onClick` of a confirmed action returns a Promise that fails, the dialog stays open and shows the
  error's message with "please try again" (text `confirmFailed`). Core: `computePosition` takes `turn`.
- Typography: locale text `disabledLabel` ("Unavailable:"), read by screen readers before a disabled Text, Paragraph or
  Title.

### Changed
- BottomSheet: at most 640 px wide and centered on a wide screen (it spanned the whole width).
  `styles={{ root: { maxWidth: 'none' } }}` brings the full width back.
- Drawer (all packages): without an own `height`, a top or bottom drawer leaves a strip of the page in view on a short
  screen, such as a phone on its side.
- Charts: legend buttons, "Show table" and the Treemap path links are at least 24 px high, 44 px on touch screens (they
  were about 16), so a chart with a legend is a little taller.
- Size budget of the React "everything" bundle raised from 580 to 585 kB (gzip) for the changes above.
- Size budget of the Web Components bundle raised from 170 to 175 kB (gzip) for the changes above.
- Gantt (Indonesian texts): "Pekerjaan" and "Tonggak" instead of "Tugas" and "Milestone".
- Button (React): a submit button inside a Form shows `loading` by itself while the Form waits for `onFinish`'s Promise,
  as `<eui-form>` already did. `loading={false}` turns it off.
- notification (all packages): a card is a group named by its type and title instead of `role="alert"` / `role="status"`,
  which some screen readers read twice. Errors still interrupt; a warning now waits its turn. The close button is named
  after its card ("Close PO approved" instead of "Close"). Tests that look for these roles or the name "Close" need an update.
- Templates, purchasing pages: plain Indonesian for the last English labels ("Permintaan pembelian", "Pesanan pembelian",
  "Pusat biaya", "Persetujuan", "penyetuju", "tagihan"), and breadcrumbs without links to `#`.
- Templates: the time left reads "3 jam" and "2 hari 4 jam" instead of "3j" and "2h 4j", on every page that uses `SLA_ID`.
- Templates, Dashboard pengadaan: the queue says who has to decide instead of repeating "Diajukan", and approval time is
  shown per department with a line at the average instead of twice per month.
- Templates, Vendor profile: company details no longer repeat the page header, the menu button shows "Aksi lain", and the
  tiles say how many cancelled orders are left out.
- Templates, Umum: plain Indonesian ("Permintaan pembelian (PR)", "Pesanan pembelian (PO)", "Penggantian biaya", "Aturan
  persetujuan", "Staf Pembelian"); the menu says "Beranda" like the breadcrumb, which no longer links to `#`. The document
  type key `Reimbursement` in `templates-common-shared/_data.js` is now `Penggantian biaya`.
- Templates, Audit log: the page is called "Riwayat aktivitas", as it also lists sign-ins and exports; a change of rights
  names the rights, and a decision shows its note.
- Templates, Master barang: import and export sit next to each other; the export is an Excel file of the shown items (no
  longer CSV).
- Templates, Lupa kata sandi and Pengaturan: a new password needs 12 characters; the forgotten password page no longer asks
  for capitals and digits, but refuses common passwords and the name in the email.
- Templates: billions are written "Rp 1,4 miliar" instead of "Rp 1,4 M", which could read as millions, on every page that
  uses `shortRupiah`.
- Templates, Keuangan: plain Indonesian ("Portal Keuangan", "Penggantian biaya", "Pusat biaya", "Cocok dengan PO",
  "Barang belum diterima"); the approval types in `templates-fin-shared/_data.js` changed with them. "Vendor" and
  "Invoice" stay, as the people who use these pages say them.
- Templates, Penjualan: "Portal Penjualan", "Beranda", "Tingkat kemenangan" (was "Win rate"), "tanggal tutup" (was
  "closing"), "persetujuan", "Kuantitas", "Berlaku sampai", "Manajer Penjualan".
- Templates, Dashboard penjualan: the funnel uses the stage colors of the Pipeline page.
- Templates, SDM: "Portal SDM", "Beranda", "Pengganti" (was "Delegasi"), "Sisa waktu" (was "SLA"); leave types
  are a colored dot and text, and sick leave no longer has the warning color; the pages say that collective leave does not use the annual balance.
- Templates, SDM: `templates-hr-shared/_data.js` has `annualBalance`, `balanceEffect`, `isShort` and `leaveDuring` in
  place of `availableBalance` and `reservedDays`: every year has its own balance.
- Templates, Dashboard SDM: weeks are date ranges ("23–27 Nov") and the running week is marked; the headcount change is
  a number of people ("+3 orang").
- Templates, Reimbursement: the policy says what happens with an amount over the limit; the page is called "Ajukan klaim"
  like its menu item.
- Templates, Laporan: the KPI icons share one color instead of status colors.
- Templates, Gudang: "Portal Gudang", "Beranda" and "Stok opname" in the menu; the sample data has one long item name, and
  `signedRupiah` and `WH_COMPANY` (letterhead) are shared by the pages.
- Templates, Stok opname: Indonesian terms: "persetujuan" (was "approval"), "Periksa selisih" (was "Review selisih"),
  "dibandingkan dengan stok per ..." (was "cut-off stok"), "Jumlah fisik" and "Jumlah sistem" (was "Qty"), "Satuan".
- Templates, Transfer gudang: one name everywhere, and full column titles "Jumlah dikirim", "Jumlah diterima" and "Satuan".
  The row number column, which only repeated the start of the code, is gone, so the available stock stays in view on a phone.
- Templates, Stok barang: rows that are out of stock come first, then the low ones (largest shortage first).
- Templates, IT & GA: "Portal Layanan" (was "Service Desk"), "Beranda", "Bagian Umum" (was "General Affairs") and "Pemesanan
  ruang & alat" (was "Booking"); the ticket list is called "Semua tiket" everywhere.
- Templates, Detail tiket: only the technician who holds the ticket can work on it or resolve it; someone else takes it over
  first. Times show the year and "WIB"; "Ekst." and "Tiket 12 bulan terakhir" are written out.
- Templates, Pemesanan ruang: times are written "09.00".
- TimePicker with the Indonesian texts writes "09.00". The value and `timeString` keep the colon, and both forms can be typed.
- SmartFilter: "7 hari lalu" is the day seven days ago, no longer the last seven days (that is "7 hari terakhir").
- Known issues are split into problems, limits and ideas; five entries that no longer applied are gone.
- DocumentHeader: a text `type` is read as part of the heading ("Purchase order PO-001"), so tests that look for the
  heading by the number alone need the full name. The menu button is named "More actions" (was "More").
- Default texts: CodeBlock `tabs` "Code versions" (was "Languages"), DocumentViewer position "File 2 of 3" (was
  "2 of 3"), Indonesian ApprovalMatrix bands "Di atas Rp ..." (was "> Rp ..."). ApprovalMatrix `stepTitle`,
  `stepApprovers`, `removeStep`, `stepEarlier`, `stepLater` also get the band's range.
- Popconfirm (all packages): with a danger OK button the default icon is a triangle, not only a red circle.
- LoadingBar: `aria-valuenow` moves in steps of 10, and `aria-busy` is gone from the bar (set it on the content that loads).
- Conversations (all packages): the root is a navigation landmark named by the title, or "Conversations".
- ReasonModal: without quick reasons the field is named "Reason" (was "Note"); the placeholder is "Explain the reason" (was
  "Explain what needs to change"). Tests that look for the field by its old name need the new one.
- SmartFilter: shorter default placeholder, `e.g. "orders over 100m"`, so it fits on a phone.
- AmountInWords: the root is a `<div>` (was a `<p>`), so a `label` with block elements gives valid HTML. CSS that selects the
  `<p>` needs a change.
- SlaBadge: the Indonesian text starts with a capital, "Sisa 2hr 5j".
- Docs examples: Indonesian texts in the Alert, Spin, Modal, Timeline, Descriptions, Icon, PrintLayout and chart examples;
  buttons and titles name the action and the item, and errors say why and what to do next.
- Progress: the track has a thin gray edge (3:1 against the page), so the part still to go is seen; with your own
  `trailColor` there is none. The text inside a bar or ring grows with the user's text size.
- Rate: the empty drawing of your own `character` is smaller than the filled one, so they do not differ by color only.
- Treemap: the arrow keys go to the tile beside the current one on the screen; they followed the data order.
- With "reduce motion" on, every loading spinner now turns slowly; those of Button, Upload, Tree, Image, ExtractReview,
  FlowDiagram, AISuggestion and a round Progress stood still.
- EuiChat (Blazor): no Retry button without an `OnRetry` handler, as in React.
- Dropdown (all packages): the arrow keys, Home, End and typing also stop on disabled items, so screen readers read their
  `disabledReason`. A menu still opens on the first item that can be picked.
- Transfer: the lists go above each other when the Transfer itself is narrower than 520 px; it followed the window (640 px).
- Docs: the figures on the Changelog page are named "Total releases" and "Total changes" (were "Versions" and "Changes"), and
  the full page example of AdminLayout is in Indonesian. The search box of the Changelog page fills its row, in line with the cards.
- Gantt `rowHeight` / `listWidth` and SCurveSchedule `columnWidth` / `nameWidth` are px at the default text size and now
  grow with the user's text size, like the texts in them.
- Button (React, Web Components, Blazor): the `disabledReason` is no longer set as the native `title`.
- TaxSummary: the PPh label is written like the PPN one and names the amount it applies to: "PPh 23 2% × Rp 1.200.000" (was
  "PPh 23 (2%)"). Core: the PPh rows of `computeTax` carry that amount as `base`.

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
- Templates, Buat PO: the side menu, breadcrumb and user menu ask before unsaved changes are lost; a category the vendor does
  not supply is named in words, not only by color; on phones the request table no longer scrolls sideways.
- Templates, Form PR: the cost center list follows the chosen department.
- Templates, shared frame: menu badges are counted from the sample data and say what they count to screen readers.
- Templates, Daftar PR: the data time is shown on screen.
- Templates, Detail PR: the @mention list offers the finance director, who is part of the approval.
- Templates, Penerimaan barang: how late a delivery is, is worked out from the dates; "2 jenis barang" instead of "2 barang".
- Templates, Perbandingan RFQ: vendor names stay in view while scrolling down, item amounts are labelled, and submitting
  no longer says the same thing twice.
- ApprovalInbox (React): urgency is checked again every minute, so the Urgent tab and the row tags no longer fall behind the
  SLA badges on a page that stays open.
- Templates, Pengaturan: Save goes off again when the saved value is typed back; a changed email mentions the confirmation
  link; the sample department matches the job title.
- Templates, Master barang: a taken code names the item that uses it and the next free code; codes are written in capitals.
- Templates, Kotak persetujuan: the open document has a background and `aria-current`; the reject and revise dialogs name the
  document; on a phone "Setujui" comes first; a long attachment name no longer covers the approval flow.
- Templates, Laporan: a note says why there is no comparison; the export and print buttons say why they are off; on a phone
  the table fits without scrolling sideways.
- Templates, Pengguna & hak akses: unticking "Lihat" says which other rights go along, also to screen readers.
- Templates, Audit log: an empty log no longer reads like a filter that matches nothing.
- Templates, Pipeline penjualan: taking a deal out of Menang or Kalah asks first and removes the old lost reason; the win
  rate shows a dash instead of 0% when no deal is closed; the summary and the board have headings, and the column totals
  a label for screen readers.
- Templates, Penawaran harga: a payment term picked by hand is kept when the customer changes, with a button for the
  customer's usual term; the product list has a label and a required mark; the discount limit comes from the matrix, and
  its help text names the 40% maximum; on a phone the approval card follows the discount field.
- Templates, Dashboard penjualan: the growth column says what it compares with.
- Templates, SDM: approvers really have 2 working days; weekends and holidays were counted before.
- Templates, SDM: leave in the next year, or across New Year, uses the balance of the year each day falls in.
- Templates, Daftar cuti and Dashboard SDM: Setujui is disabled with its reason when the balance is too low; the list
  shows "Hari kerja" and the data time.
- Templates, Form cuti: the balance card shows what is left now next to what is left after; a doctor's note is not sent
  with another leave type and comes back with sick leave; approvers read "Menunggu"; the contact error says which
  characters are allowed.
- Templates, Dashboard SDM: a holiday in the date panel reads "Hari libur (…) · n orang cuti", no longer as a schedule.
- Templates, Reimbursement: the labels of the expense lines belong to their fields and mark required ones; the summary no
  longer says "Ditransfer" twice; the result names the finance director for claims above Rp 5.000.000; on a phone the
  lines use the full width.
- Templates, Hutang usaha: after holding an invoice from its Drawer, focus goes to the next row; dates always show the
  year; the list has a heading; menu badge and notification are counted from the data and say what they count.
- Templates, Dashboard anggaran: the page says how long approvers have to decide.
- Templates, Daftar cuti and Dashboard anggaran: the time left is no longer cut off.
- Templates, Stok barang: "Dialokasikan" and "Stok minimum" can be sorted, long item and warehouse names wrap instead of
  being cut off, the item code button has a focus ring, and the "Gudang" breadcrumb no longer links to "#".
- Templates, Stok opname: a positive value has a "+" in the net total and the list of differences too.
- Templates, Transfer gudang: the destination is checked again when the source warehouse changes.
- Templates, Tiket IT: the summary cards follow the search and filters, and "Selesai hari ini" counts the calendar day in WIB
  instead of the last 24 hours.
- Templates, Detail tiket: "Kembali" and "Buang dan keluar" leave the page instead of showing a message, "Garansi habis" is
  worked out from the warranty date, and the technician field in "Tugaskan ulang" has a name for screen readers.
- Templates, Pemesanan ruang: the button stays active with a clash and moves focus to the clash message.
- Templates, Form PO: a note under the total says that PPN 11% equals PPN 12% on a DPP of 11/12, and the code shows how to
  print it that way.
- Templates, Halaman masuk: the slogan in the brand panel is no longer a heading before the page h1, and the sample password
  sits in its own preview note, marked in the code to be removed before going live.
- Templates, error pages in the app frame: the title is said once, as the page h1.
- RangePicker: typing one end past the other keeps both dates and says that the end is before the start, instead of swapping
  them.
- Modal (React, Web Components, Vue, Blazor): in the full-screen phone layout the × button stays in view.
- Chat (all versions): the "new messages" button sits just above the composer, however tall it grows.
- Carousel: a click during the slide animation is done afterwards instead of being ignored.
- Card (all versions): many or long actions wrap onto a second line.
- Statistic: no rounding noise (0.1 + 0.2 shows 0.3) or exponents (1e21), and a long number only breaks between its groups.
- Image: a long caption in the preview wraps, on a dark strip.
- Timeline: long text in a compact time chip wraps.
- SwipeAction, Scheduler: text on a custom hex or rgb color is black or white, whichever is easier to read.
- DocumentHeader: a loading action is locked and shows a spinner in the menu too.
- ReasonModal: while saving, the reasons and the note are locked, and closing says that saving is still running.
- ApprovalInbox: a click that lands on the next row within half a second after a row left the list is dropped.
- SCurveSchedule: Undo starts over when other items come in from the page.
- Popover, Tooltip, Popconfirm: the panel hides while its trigger is scrolled out of view, unless the focus is inside it.
- Select: a plain `<label htmlFor>` names it, and a click on the label focuses it.
- Scheduler, room booking example: the button stays active with a clash and leads to the message; cancelled bookings no longer
  count as clashes.
- Screen readers now get: the title with the value of a Statistic and a Countdown in words; the slide after a move in
  Carousel; the picture's name in the Image preview; the approver's name once and the position also in a horizontal
  ApprovalFlow; "empty" for an empty value in DiffViewer; the number of problems in FlowDiagram; the month in Calendar with
  `headerRender` and full names in its year view; all rows of a grouped Scheduler; the band in the button names of
  ApprovalMatrix; a budget that comes near its limit or goes over in BudgetMeter; confidence and status of the source
  boxes in ExtractReview; "from ... to ..." in AISuggestion; "in progress" for an active Progress; a name for TaxSummary,
  for the single picture of DocumentViewer, and (all packages) for the Chat log and its messages.
- InputNumber, CurrencyInput: the help and error of their Form.Item stay linked while the field changes.
- CommentThread: the send shortcut is linked to the field (⌘ on a Mac); attachments show their full name on hover and say
  that they open a new tab; the empty text fits an empty Activity filter and a thread without `onSubmit`.
- DiffViewer: long titles and labels wrap; "Nothing to compare" for empty data; the note for texts that are too large says what
  to do.
- Tooltip (all packages): a hint that repeats the name of its button is not read twice. Ribbon (all packages): the full text
  shows on hover. Typography.Link: a link with `target="_blank"` says so on hover and to screen readers.
- ApprovalMatrix: column headings on wide screens; an empty matrix without `dimensions` can start its first rule.
- PrintLayout: the title is a heading, a logo without a company name has a name, an empty signature date is no longer read as
  underscores, and the footer text is larger and darker.
- SmartFilter: the clear button is named "Clear text"; focus on a chip marks the word it came from.
- Touch areas of 44 px: Modal × (all packages), AISummary, FlowDiagram toolbar, DiffViewer fold button, and the search box of
  Conversations (all packages). The Image preview toolbar wraps on a phone, so its last button is no longer cut off.
- Clearer to see: the focus ring in Calendar and on the Alert × (all packages), the PullToRefresh arrow, the text of an active
  Progress, the badge and thumb icons of AISummary, and the "Why?" button in AISuggestion.Group.
- Conversations (all packages): times carry the full date for screen readers and in `<time datetime>`.
- Tour: warns in development when the target of a step is not on the page.
- ThreeWayMatch: the tolerance note also names `priceAbsolute` ("price 2% or Rp 5.000").
- Docs, Chat messenger example: on a phone it shows the list or the conversation, with a button back to the list.
- Docs examples: the card stack of SwipeAction has buttons with text, Compare marks the active position, the asset label of
  Barcode keeps the recommended blank margin, ExtractReview reads the confidence to screen readers, AmountInWords links the
  figure to its words, Timeline uses `<time dateTime>`, and long names in the Icon gallery are no longer cut off.
- Button (all packages): no hover look while disabled with a `disabledReason`.
- LineItems: the labels of the totals are row headers (`<th>`, were `<td>`), so screen readers read them with the
  amount.
- VendorScorecard: grade C uses the theme's warning text color, also for its ring, which was too light. In Compare the hover
  shade also covers the sticky cells.
- Carousel: on right-to-left pages the slides, a swipe, the arrows and the left / right keys follow the reading direction;
  after the first slide the view was empty there.
- Tooltip, Popover, Popconfirm (all packages): with no room on the chosen side or its opposite, the bubble goes beside the
  element instead of covering it. Every popup now also flips when it has to shift sideways to fit; it covered its trigger
  then. When no side has room it still overlaps.
- DocumentHeader: an open confirm dialog follows its action, so a changed text, handler or state shows at once.
- Table (React): with `virtual`, the row holding the focus stays drawn (and focused) when it scrolls out of view.
- Table (React, Web Components): with `virtual`, the arrows, Home and End on clickable rows reach every row, not only the
  drawn ones; Tab finds a clickable row in view when the last one used is scrolled out.
- Button (React, Web Components, Blazor): `disabledReason` shows in a small bubble on hover and on keyboard focus.
- Upload: picture-card shows the failure reason in full under the tile.
- Charts: the texts follow the user's text size, and margins, labels and row heights make room for them; Gauge keeps its
  value inside the circle when the text is large.
- FlowDiagram: on touch, the + after each of several outputs has a full 44 px area (at 100% zoom) that does not overlap those
  of the same step; the "Add step" button keeps its icon and full width on touch.
- Typography: a disabled Text, Paragraph or Title says so to screen readers.

---

The history before 0.9.0 is in [CHANGELOG.md at the tag v0.9.0](https://github.com/klaveriuzent/ESSENTIAL_UI/blob/v0.9.0/CHANGELOG.md).

[Unreleased]: https://github.com/klaveriuzent/ESSENTIAL_UI/compare/v0.9.0...HEAD
[0.9.0]: https://github.com/klaveriuzent/ESSENTIAL_UI/releases/tag/v0.9.0
