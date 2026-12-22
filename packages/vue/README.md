# @klaveriuzent/essential-ui-vue

[ESSENTIAL UI](https://klaveriuzent.github.io/ESSENTIAL_UI/) for **Vue 3**: Vue components (`EuiButton`,
`EuiInput`, `EuiTable`, ...) for business apps such as purchasing and approvals. They look and behave like the
React components, with the same prop names, part names and theme.

Each component renders one ESSENTIAL UI Web Component (`<eui-button>`, `<eui-table>`, ... from
`@klaveriuzent/essential-ui-wc`) and makes it feel like Vue:

- **`v-model`** on fields, pickers and selects, plus `v-model:open`, `v-model:activeKey`, `v-model:checked`,
  `v-model:collapsed` and `v-model:selectedRowKeys`.
- **Named slots**: `<template #title>`, `#extra`, `#footer`, tab keys like `#general`.
- **Events** with `(detail, event)`: `@change="(detail) => detail.value"`.
- **Plugin**: `app.use(EssentialUI, options)` registers every component and applies the theme.
- **Typed**: props, events and `v-model` in `lib/index.d.ts`.
- **SSR / Nuxt friendly**: plain props are written as attributes, so the server-rendered HTML already carries them.
- **No `compilerOptions.isCustomElement`** needed: the components render the tags themselves.

> First released in version 0.4.0. The Web Components still work directly too (see
> [How it relates to the Web Components](#how-it-relates-to-the-web-components)).

## Install

The package is published to GitHub Packages. In the app's `.npmrc`:

```
@klaveriuzent:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

`GITHUB_TOKEN` is a GitHub token with the `read:packages` scope (required even though the repository is public).

```bash
npm install @klaveriuzent/essential-ui-vue
```

It brings `@klaveriuzent/essential-ui-wc` with it. Vue 3.4 or newer is a peer dependency.

## Setup

```js
// main.js
import { createApp } from 'vue';
import EssentialUI from '@klaveriuzent/essential-ui-vue';
import '@klaveriuzent/essential-ui-wc/style.css';
import App from './App.vue';

createApp(App)
  .use(EssentialUI, { theme: { primary: '#7c3aed' }, componentSize: 'middle' })
  .mount('#app');
```

The plugin registers every component globally and passes its options to `configure()`: `theme`, default
props per component (`components: { Button: { shape: 'round' } }`), `locale` and `componentSize`.

Without the plugin, import only what you use:

```js
import { EuiButton, EuiInput, configure } from '@klaveriuzent/essential-ui-vue';
```

### CSS

Load the CSS once. `style.css` is prebuilt; in a Tailwind v4 app use the Tailwind entry instead:

```css
@import "tailwindcss";
@import "@klaveriuzent/essential-ui-wc/tailwind.css";
```

Dark mode turns on with the `dark` class on `<html>`. `setDarkMode(dark, { from: button })` switches it with
an animation: the new look spreads in a circle from the button (browsers without view transitions, and
"reduce motion", switch at once).

```vue
<script setup>
import { ref } from 'vue';
import { setDarkMode } from '@klaveriuzent/essential-ui-vue';

const dark = ref(document.documentElement.classList.contains('dark'));
const toggle = (e) => setDarkMode((dark.value = !dark.value), { from: e.currentTarget });
</script>

<template><button @click="toggle">Dark mode</button></template>
```

## Examples

### Fields with `v-model`

```vue
<script setup>
import { ref } from 'vue';

const vendor = ref('');
const note = ref('');
const neededBy = ref(null);  // 'YYYY-MM-DD' or null
const period = ref(null);    // [start, end] or null
</script>

<template>
  <EuiInput v-model="vendor" name="vendor" placeholder="Vendor name" allow-clear />
  <!-- .lazy: updates on change (blur) instead of every keystroke -->
  <EuiTextarea v-model.lazy="note" :rows="3" show-count :max-length="200" />
  <EuiDatePicker v-model="neededBy" min="2026-01-01" />
  <EuiRangePicker v-model="period" presets />
</template>
```

`v-model` on `EuiInput`, `EuiInputPassword`, `EuiInputSearch` and `EuiTextarea` updates on every keystroke
(`.lazy` = on change); on `EuiSelect`, `EuiDatePicker` and `EuiRangePicker` it updates when a value is picked.

### Select

```vue
<script setup>
import { ref } from 'vue';

const vendorId = ref(null);
const items = ref([]);
const vendors = [
  { value: 'alfa', label: 'PT Alfa Jaya' },
  { value: 'beta', label: 'CV Beta Mandiri' },
];
const itemOptions = [
  { value: 'chair', label: 'Office chairs' },
  { label: 'Supplies', options: [{ value: 'toner', label: 'Printer toner' }] },
];
</script>

<template>
  <EuiSelect v-model="vendorId" :options="vendors" placeholder="Choose a vendor" allow-clear
             @change="(detail) => console.log(detail.option)" />
  <EuiSelect v-model="items" :options="itemOptions" mode="multiple" />
</template>
```

### Tabs with slots

```vue
<script setup>
import { ref } from 'vue';

const active = ref('general');
const tabs = [
  { key: 'general', label: 'General' },
  { key: 'items', label: 'Items', icon: 'list' },
];
</script>

<template>
  <EuiTabs :items="tabs" v-model:activeKey="active">
    <template #general>Requester, cost center, ...</template>
    <template #items>Office chairs, printer toner, ...</template>
    <template #extra><EuiButton size="small">Export</EuiButton></template>
  </EuiTabs>
</template>
```

### Modal with `v-model:open`

```vue
<script setup>
import { ref } from 'vue';
import { confirm } from '@klaveriuzent/essential-ui-vue';

const open = ref(false);
const saving = ref(false);

async function approve() {
  saving.value = true;
  await fetch('/api/pr/12/approve', { method: 'POST' });
  saving.value = false;
  open.value = false; // with @ok, the app closes the modal after saving
}

const removeDraft = () =>
  confirm({ title: 'Delete draft?', content: 'PR-0012 will be removed.', onOk: () => { /* ... */ } });
</script>

<template>
  <EuiButton type="primary" @click="open = true">Approve</EuiButton>
  <EuiButton danger @click="removeDraft">Delete draft</EuiButton>

  <EuiModal v-model:open="open" title="Approve request" ok-text="Approve" :confirm-loading="saving" @ok="approve">
    Approve purchase request PR-0012 for office chairs?
  </EuiModal>
</template>
```

Under `v-model:open` (modal and drawer), a close request (Cancel, ×, a mask click, Esc) sets the bound state
to `false`, and the element does not close by itself: the state decides. With an `@ok` listener the modal stays
open until the app sets the state to `false`; without one, OK closes it like Cancel. `confirm`, `info`,
`success`, `warning` and `error` open dialogs without markup. `message.success('Saved')` (also `info`,
`warning`, `error`, `loading`) shows a short notice and returns a handle: call it to close, or `await` it.
`notification.success({ message, description })` (also `info`, `warning`, `error`, `open`) shows a card in a
corner of the screen, with the same kind of handle.

### Table with `v-model:selectedRowKeys`

```vue
<script setup>
import { ref } from 'vue';

const selected = ref([]);
const rows = [
  { no: 'PO-001', vendor: 'PT Alfa Jaya', amount: 3000 },
  { no: 'PO-002', vendor: 'CV Beta Mandiri', amount: 1250 },
];
const columns = [
  { title: 'Number', dataIndex: 'no', sorter: true },
  { title: 'Vendor', dataIndex: 'vendor' },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: (value) => value.toLocaleString('id-ID') },
];
</script>

<template>
  <EuiTable row-key="no" :columns="columns" :data-source="rows" :row-selection="{ type: 'checkbox' }"
            v-model:selectedRowKeys="selected" @row-click="(detail) => console.log(detail.record.no)" />
  <p>{{ selected.length }} selected</p>
</template>
```

## Props

Prop names match the API tables on the docs site; write them kebab-case or camelCase (`allow-clear` /
`allowClear`). Plain values (text, numbers, booleans) are written as attributes, so they are part of the
server-rendered HTML. Objects, arrays and functions are set as properties, so a column `render` or an
`optionRender` function works. `class`, `style`, `id`, `aria-*` and other attributes pass through to the
element, which copies `class` and `style` onto its root part (`<EuiButton class="w-full">`).

## Events

Each component emits its element's events again, with the event detail and the original event:

```vue
<EuiSelect :options="vendors" @change="(detail, event) => console.log(detail.value, event.type)" />
<EuiTag closable @close="(detail, event) => event.preventDefault()">Office chairs</EuiTag>
```

Dashed names are written as they are: `@open-change`, `@row-click`, `@press-enter`, `@selection-change`.
`event.preventDefault()` still works for cancelable events (`close` on a tag keeps it). `@click` on `EuiButton`
is the normal DOM click. `@confirm` on `EuiPopconfirm` is the element's `onConfirm`: it gets the click event, and a
returned promise keeps the OK button loading until it settles (a rejection keeps the bubble open).

| v-model | Components | Updated on |
| --- | --- | --- |
| `v-model` | `EuiInput`, `EuiInputPassword`, `EuiInputSearch`, `EuiTextarea` | `input` (`.lazy`: `change`) |
| `v-model` | `EuiSelect`, `EuiDatePicker`, `EuiRangePicker` | `change` |
| `v-model:open` | `EuiModal`, `EuiDrawer` | `open-change` and close requests |
| `v-model:activeKey` | `EuiTabs`, `EuiConversations` | `change` |
| `v-model:checked` | `EuiCheckableTag`, `EuiCheckbox`, `EuiRadio`, `EuiRadioButton`, `EuiSwitch` (controlled: only the bound state changes it) | `change` |
| `v-model` | `EuiCheckboxGroup`, `EuiRadioGroup` (controlled) | `change` |
| `v-model` | `EuiInputNumber` (a number, `null` when empty) | `change` |
| `v-model:collapsed` | `EuiCard` | `collapse` |
| `v-model:selectedRowKeys` | `EuiTable` | `selection-change` |
| `v-model:open` | `EuiTooltip` (controlled) | `open-change` |
| `v-model:open` | `EuiPopover`, `EuiPopconfirm` (controlled) | `open-change` |
| `v-model:open`, `v-model:selectedKeys` | `EuiDropdown`, `EuiDropdownButton` (controlled) | `open-change`, `select` |
| `v-model:current`, `v-model:pageSize` | `EuiPagination` (controlled) | `change` |
| `v-model:current` | `EuiSteps` (controlled; makes the steps clickable) | `change` |
| `v-model` | `EuiForm` (the values object; a template ref also gives `validate()`, `resetFields()`, `setFieldsValue()`, ...) | `values-change` |

## Slots

The default slot is the main content. A named slot becomes the element slot of the same name: every element
or component in it gets `slot="name"`, and plain text is wrapped in a `<span slot="name">`.

```vue
<EuiCard title="Purchase request PR-0012" :tools="['collapse', 'reload']">
  <template #extra><a href="/pr/12">Open</a></template>
  Office chairs, 12 pcs, for CV Beta Mandiri.
  <template #actions>
    <EuiButton type="text">Approve</EuiButton>
    <EuiButton type="text" danger>Reject</EuiButton>
  </template>
</EuiCard>
```

Each element's source file in `@klaveriuzent/essential-ui-wc` starts with a comment listing its slots, events and
parts.

## Nuxt

Register the plugin in a Nuxt plugin file and the CSS in `nuxt.config.ts`:

```ts
// plugins/essential-ui.ts
import EssentialUI from '@klaveriuzent/essential-ui-vue';

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(EssentialUI, { theme: { primary: '#7c3aed' } });
});
```

```ts
// nuxt.config.ts
export default defineNuxtConfig({
  css: ['@klaveriuzent/essential-ui-wc/style.css'],
});
```

On the server the components render as `<eui-*>` tags with their plain attributes; importing the package there
is safe (the elements register only in the browser). In the browser the elements come alive, and object, array
and function props are set.

## TypeScript

Types ship in `lib/index.d.ts`: props (with their allowed values), events and `v-model` for every component,
the plugin options and `configure()`. A template `ref` on a component gives `el` (the `<eui-*>` element),
`focus()` and `blur()`.

```ts
import type { EuiSelectProps } from '@klaveriuzent/essential-ui-vue';
```

## Components

| Vue component | Element | Component |
| --- | --- | --- |
| `EuiButton` | `<eui-button>` | Button |
| `EuiTag`, `EuiCheckableTag` | `<eui-tag>`, `<eui-checkable-tag>` | Tag, Tag.CheckableTag |
| `EuiBadge` | `<eui-badge>` | Badge |
| `EuiAlert` | `<eui-alert>` | Alert |
| `EuiCard` | `<eui-card>` | Card |
| `EuiTabs` | `<eui-tabs>` | Tabs |
| `EuiInput`, `EuiInputPassword`, `EuiInputSearch`, `EuiTextarea` | `<eui-input>`, `<eui-input-password>`, `<eui-input-search>`, `<eui-textarea>` | Input, Input.Password, Input.Search, Input.TextArea |
| `EuiInputNumber` | `<eui-input-number>` | InputNumber |
| `EuiCheckbox`, `EuiCheckboxGroup` | `<eui-checkbox>`, `<eui-checkbox-group>` | Checkbox, Checkbox.Group |
| `EuiRadio`, `EuiRadioButton`, `EuiRadioGroup` | `<eui-radio>`, `<eui-radio-button>`, `<eui-radio-group>` | Radio, Radio.Button, Radio.Group |
| `EuiSwitch` | `<eui-switch>` | Switch |
| `EuiSelect` | `<eui-select>` | Select |
| `EuiDatePicker`, `EuiRangePicker` | `<eui-date-picker>`, `<eui-range-picker>` | DatePicker, DatePicker.RangePicker |
| `EuiForm`, `EuiFormItem` | `<eui-form>`, `<eui-form-item>` | Form, Form.Item |
| `EuiTable` | `<eui-table>` | Table |
| `EuiModal` (+ `confirm` and friends) | `<eui-modal>` | Modal |
| `EuiDrawer` | `<eui-drawer>` | Drawer |
| `EuiConfigProvider` (+ `configure()`) | `<eui-config-provider>` | ConfigProvider |
| `EuiChat`, `EuiConversations` | `<eui-chat>`, `<eui-conversations>` | Chat, Conversations |
| `EuiTooltip` | `<eui-tooltip>` | Tooltip |
| `EuiPopover` | `<eui-popover>` | Popover |
| `EuiPopconfirm` | `<eui-popconfirm>` | Popconfirm |
| `EuiDropdown`, `EuiDropdownButton` | `<eui-dropdown>`, `<eui-dropdown-button>` | Dropdown, Dropdown.Button |
| `EuiSpin` | `<eui-spin>` | Spin |
| `EuiEmpty` | `<eui-empty>` | Empty |
| `EuiPagination` | `<eui-pagination>` | Pagination |
| `message` (a function, no component) | - | Message |
| `notification` (a function, no component) | - | Notification |
| `EuiSteps` | `<eui-steps>` | Steps |
| `EuiBreadcrumb` | `<eui-breadcrumb>` | Breadcrumb |
| `EuiAnchor` | `<eui-anchor>` | Anchor |
| `EuiRibbon` | `<eui-ribbon>` | Badge.Ribbon |
| `EuiBackground` | `<eui-background>` | Background |
| `EuiCodeBlock` | `<eui-code-block>` | CodeBlock |
| `EuiCompare` | `<eui-compare>` | Compare |

The other components are React-only for now; the docs site shows the support of every component.
`euiComponent(name, tag, Element, config)` builds a Vue component for an element of your own.

## How it relates to the Web Components

The behaviour (keyboard, popups, form fields, accessibility) lives in the Web Components; this package only maps
props, slots, events and `v-model` onto them. So everything in the Web Components README applies: the same
attributes, parts (`class-names`, `data-slot`), theme, security notes and form posting (fields with `name` post
with a plain `<form>`).

You can also use the `<eui-*>` elements directly in Vue, without this package: tell Vue that `eui-*` tags are
custom elements (`compilerOptions.isCustomElement: (tag) => tag.startsWith('eui-')`), import
`@klaveriuzent/essential-ui-wc`, set data with `:options.prop`, and read events from `$event.detail`. `v-model`
does not work on the raw elements.

MIT License. Icon shapes from Lucide (ISC), see `THIRD_PARTY_NOTICES.md`.
