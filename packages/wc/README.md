# @klaveriuzent/essential-ui-wc

[ESSENTIAL UI](https://klaveriuzent.github.io/ESSENTIAL_UI/) as **Web Components**: plain custom
elements (`<eui-button>`, `<eui-table>`, ...) without a framework, for business apps such as purchasing and
approvals. They look and behave like the React components, with the same prop names, part names and theme.

Use them in plain HTML, server-rendered pages (ASP.NET Razor Pages / MVC, Laravel Blade, Django, PHP),
HTMX / Alpine.js, Angular, Vue, Svelte, Solid or Qwik. Blazor apps get typed wrappers in
`Klaveriuzent.EssentialUI.Blazor`. Per-framework setup and examples:
[Frameworks & Packages](https://klaveriuzent.github.io/ESSENTIAL_UI/#/frameworks).

- **Light DOM, no shadow root**: your Tailwind classes, `classNames` and `data-slot` selectors reach every part.
- **Real form fields inside**: `<eui-input name>`, `<eui-select name>`, the date pickers post with a plain `<form>`.
- **Strict CSP**: no `eval`, no markup built from strings, no `style` attributes written.
- **SSR import-safe**: importing on the server registers nothing; the elements come alive in the browser.
- **Typed**: declarations in `lib/` (`document.querySelector('eui-select')` is an `EuiSelect`).

## Install

The package is published to GitHub Packages. In the app's `.npmrc`:

```
@klaveriuzent:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

`GITHUB_TOKEN` is a GitHub token with the `read:packages` scope.

```bash
npm install @klaveriuzent/essential-ui-wc
```

## Without a bundler (script tag)

Copy `dist/essential-ui-wc.js` (every element plus the core, one ES module) and `dist/style.css` (prebuilt
CSS) to your static folder:

```html
<link rel="stylesheet" href="/vendor/essential-ui-wc/style.css">
<script type="module" src="/vendor/essential-ui-wc/essential-ui-wc.js"></script>

<form method="post" action="/requests">
  <eui-input name="vendor" placeholder="Vendor name" required></eui-input>
  <eui-select name="unit" options='[{"value":"pcs","label":"Pieces"},{"value":"box","label":"Box"}]'></eui-select>
  <eui-range-picker name="period" presets></eui-range-picker>  <!-- posts period=START&period=END -->
  <eui-button html-type="submit" type="primary">Save</eui-button>
</form>
```

The bundle also exports the API: `import { configure, modal } from '/vendor/essential-ui-wc/essential-ui-wc.js'`.

## With a bundler

```js
import '@klaveriuzent/essential-ui-wc';            // registers every element
import '@klaveriuzent/essential-ui-wc/style.css';  // prebuilt CSS
// or one element only: import '@klaveriuzent/essential-ui-wc/button.js';
```

In a Tailwind v4 app, instead of `style.css`:

```css
@import "tailwindcss";
@import "@klaveriuzent/essential-ui-wc/tailwind.css";
```

## Conventions

- **Attributes are kebab-case, properties camelCase**: `allow-clear` / `allowClear`, `html-type` / `htmlType`.
  A property set from JavaScript wins over the attribute.
- **Data as JSON attributes**: `options`, `columns`, `data-source`, `items`, `tools`, `theme`, `class-names`
  take a JSON string, so a server template can write them; from JavaScript set the property to an object.
- **Functions only as properties**: a column `render`, `onRow`, `optionRender`, `cellRender`, ...
- **Events are CustomEvents** with kebab-case names and the data in `detail`:
  `select.addEventListener('change', (e) => e.detail.value)`. The inner field's native `input` / `change`
  events do not leave the element. `close`, `ok` and `cancel` are cancelable with `preventDefault()`.
- **Named content with `slot="..."`**: children are the main content; `slot="title"`, `slot="extra"`,
  `slot="footer"`, `slot="actions"`, ... go to that part. Framework-rendered content works too.
- **Host `class` / `style` go to the root part**: the host itself is `display: contents`, so
  `<eui-button class="w-full">` works like `className` in React.
- **Parts**: `class-names` / `styles` per part, and `data-slot="button-icon"` (and so on) on every part.
- **Settings**: `configure({ theme, components, locale, componentSize })` for the whole app,
  `<eui-config-provider theme='...' components='...'>` for one part of the page. The element's own
  attributes win, then the nearest provider, then `configure()`.
- **Theme and dark mode**: the core theme's CSS variables; dark mode with the `dark` class on `<html>`.
  `setDarkMode(dark, { from: button })` switches it with an animation, the new look spreading in a circle
  from the button (`transitionTheme(update, { from })` for your own change of theme); browsers without view
  transitions, and "reduce motion", switch at once.
- **Modals and drawers** render into `<body>` while open: put the `<form>` inside them, or give fields a
  `form` attribute. `modal.confirm / info / success / warning / error` open dialogs without markup.
- **Messages**: `message.success('Saved')` (also `info`, `warning`, `error`, `loading`; `message.open({...})`,
  `message.config({...})`, `message.destroy()`) shows a short notice at the top of the page and returns a
  handle: call it to close, or `await` it to wait until it closes.
- **Notifications**: `notification.success({ message, description })` (also `info`, `warning`, `error`,
  `open`; `notification.config({...})`, `notification.destroy()`) shows a card in a corner of the screen
  (`placement`), with `actions` buttons, `duration` (0 = stays), `key` (update in place), `pauseOnHover` and
  `showProgress`; it returns the same kind of handle.

Each element's source file starts with a comment listing its attributes, slots, events, methods, parts and
form behaviour.

## Elements

| Element | Component |
| --- | --- |
| `<eui-button>` | Button |
| `<eui-tag>`, `<eui-checkable-tag>` | Tag, Tag.CheckableTag |
| `<eui-badge>` | Badge |
| `<eui-alert>` | Alert |
| `<eui-card>` | Card |
| `<eui-tabs>` | Tabs |
| `<eui-input>`, `<eui-input-password>`, `<eui-input-search>`, `<eui-textarea>` | Input, Input.Password, Input.Search, Input.TextArea |
| `<eui-input-number>` | InputNumber |
| `<eui-checkbox>`, `<eui-checkbox-group>` | Checkbox, Checkbox.Group |
| `<eui-radio>`, `<eui-radio-button>`, `<eui-radio-group>` | Radio, Radio.Button, Radio.Group |
| `<eui-switch>` | Switch |
| `<eui-select>` | Select |
| `<eui-date-picker>`, `<eui-range-picker>` | DatePicker, DatePicker.RangePicker |
| `<eui-form>`, `<eui-form-item>` | Form, Form.Item |
| `<eui-table>` | Table |
| `<eui-modal>` (+ `modal.confirm` and friends) | Modal |
| `<eui-drawer>` | Drawer |
| `<eui-config-provider>` (+ `configure()`) | ConfigProvider |
| `<eui-chat>`, `<eui-conversations>` | Chat, Conversations |
| `<eui-tooltip>` | Tooltip |
| `<eui-popover>` | Popover |
| `<eui-popconfirm>` | Popconfirm |
| `<eui-dropdown>`, `<eui-dropdown-button>` | Dropdown, Dropdown.Button |
| `<eui-spin>` | Spin |
| `<eui-empty>` | Empty |
| `<eui-pagination>` | Pagination |
| `message.success / info / warning / error / loading` (no element) | Message |
| `notification.open / success / info / warning / error` (no element) | Notification |
| `<eui-steps>` | Steps |
| `<eui-breadcrumb>` | Breadcrumb |
| `<eui-anchor>` | Anchor |
| `<eui-ribbon>` | Badge.Ribbon |
| `<eui-background>` | Background |
| `<eui-code-block>` | CodeBlock |
| `<eui-compare>` | Compare |

The other components are React-only for now; the docs site shows the support of every component.

## Security notes

- URL attributes (e.g. `href`) are filtered: `javascript:` and similar addresses are blocked.
- Everything given to an element (table rows, select options) is written into the page and visible to
  anyone who opens it: pass view models with only the shown fields.
- Write JSON attributes with your framework's encoder (`@Json.Serialize`, Blade `@json`, Django
  autoescape), never by joining strings.

MIT License. Icon shapes from Lucide (ISC), see `THIRD_PARTY_NOTICES.md`.
