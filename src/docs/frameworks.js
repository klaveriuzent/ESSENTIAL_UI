/*
 * Which ESSENTIAL UI package to use with which framework, and what each package offers.
 *
 * Plain data, no JSX: the docs site (the "Frameworks & Packages" guide and the "Use in other frameworks"
 * block on component pages) and the MCP server (mcp/frameworks.js) both read this file.
 *
 * Kept accurate by tests/docs/frameworks.test.js:
 * - WC_ELEMENTS lists exactly the elements defined in packages/wc/src (`X.define('eui-...')`), each with
 *   the file that defines it;
 * - BLAZOR_COMPONENTS lists exactly the public components in packages/blazor/src/Components;
 * - VUE_COMPONENTS lists exactly the components exported by packages/vue/src/index.ts (`components`);
 * - PACKAGES carries the same versions as the package.json files and the Blazor .csproj;
 * - every component id used here exists in src/docs/pages.js.
 *
 * Text shown to people is { id, en }; `code` spans inside it are written with backticks (Markdown style)
 * and turned into <code> on the docs site. Code samples use fictional companies and generic items.
 */

/** Release status of a package. */
export const STATUS = {
  stable: { id: 'Stabil', en: 'Stable' },
  new: { id: 'Baru', en: 'New' },
  next: { id: 'Berikutnya (belum dirilis)', en: 'Next (unreleased)' },
  planned: { id: 'Direncanakan', en: 'Planned' },
};

/**
 * The packages. `file` is where the real version lives (checked by the test); planned packages have none.
 * Released / new packages are listed first, then the roadmap in its agreed order.
 */
export const PACKAGES = [
  {
    id: 'react',
    name: '@klaveriuzent/essential-ui',
    label: 'React',
    registry: 'npm (GitHub Packages)',
    version: '0.7.0',
    status: 'stable',
    file: 'packages/react/package.json',
    what: { id: 'Semua komponen sebagai komponen React.', en: 'Every component as a React component.' },
  },
  {
    id: 'core',
    name: '@klaveriuzent/essential-ui-core',
    label: 'Core',
    registry: 'npm (GitHub Packages)',
    version: '0.7.0',
    status: 'stable',
    file: 'packages/core/package.json',
    what: {
      id: 'Inti tanpa framework: tema CSS, class, ikon, teks bahasa, dan logika bisnis. Dipakai paket lain; bisa juga dipakai sendiri.',
      en: 'Framework-free core: theme CSS, classes, icons, locale texts and business logic. Used by the other packages; usable on its own too.',
    },
  },
  {
    id: 'wc',
    name: '@klaveriuzent/essential-ui-wc',
    label: 'Web Components',
    registry: 'npm (GitHub Packages)',
    version: '0.7.0',
    status: 'new',
    file: 'packages/wc/package.json',
    what: {
      id: 'Elemen HTML <eui-*> tanpa framework, untuk HTML biasa, halaman dari server, Angular, Vue, Svelte, dan lainnya.',
      en: 'Framework-free <eui-*> HTML elements, for plain HTML, server-rendered pages, Angular, Vue, Svelte and more.',
    },
  },
  {
    id: 'blazor',
    name: 'Klaveriuzent.EssentialUI.Blazor',
    label: 'Blazor',
    registry: 'NuGet (GitHub Packages)',
    version: '0.7.0',
    status: 'new',
    file: 'packages/blazor/src/EssentialUI.Blazor.csproj',
    what: {
      id: 'Komponen Razor bertipe (EuiButton, EuiTable, ...) di atas Web Components.',
      en: 'Typed Razor components (EuiButton, EuiTable, ...) over the Web Components.',
    },
  },
  {
    id: 'vue',
    name: '@klaveriuzent/essential-ui-vue',
    label: 'Vue 3',
    registry: 'npm (GitHub Packages)',
    version: '0.7.0',
    status: 'new',
    file: 'packages/vue/package.json',
    what: {
      id: 'Komponen Vue 3 (EuiButton, EuiTable, ...) di atas Web Components, dengan v-model, slot bernama, event, tipe TypeScript, dan plugin. Untuk Vite dan Nuxt. Dirilis pertama kali di versi 0.4.0.',
      en: 'Vue 3 components (EuiButton, EuiTable, ...) over the Web Components, with v-model, named slots, events, TypeScript types and a plugin. For Vite and Nuxt. First released in version 0.4.0.',
    },
  },
  { id: 'angular', name: '-', label: 'Angular', registry: 'npm', version: '-', status: 'planned', what: { id: 'Paket khusus Angular. Sampai rilis: pakai Web Components.', en: 'A dedicated Angular package. Until then: use the Web Components.' } },
  { id: 'svelte', name: '-', label: 'Svelte', registry: 'npm', version: '-', status: 'planned', what: { id: 'Paket khusus Svelte. Sampai rilis: pakai Web Components.', en: 'A dedicated Svelte package. Until then: use the Web Components.' } },
];

/** Agreed order of the next dedicated packages (Vue shipped in 0.4.0): Angular, then Svelte. */
export const ROADMAP = ['angular', 'svelte'];

/** Which package to use for which stack (the decision table). `guide` = id in GUIDES. */
export const STACKS = [
  { stack: 'React (Vite, Next.js, React Router)', pkg: 'react', guide: 'react', note: { id: 'Semua komponen tersedia.', en: 'Every component is available.' } },
  { stack: 'Preact', pkg: 'react', guide: 'react', note: { id: 'Lewat `preact/compat` (alias react â†’ preact/compat).', en: 'Through `preact/compat` (alias react â†’ preact/compat).' } },
  { stack: 'Blazor (Web App, Server, WebAssembly)', pkg: 'blazor', guide: 'blazor', note: { id: 'Komponen Razor bertipe, semua render mode.', en: 'Typed Razor components, every render mode.' } },
  { stack: 'ASP.NET Razor Pages / MVC', pkg: 'wc', guide: 'aspnet', note: { id: 'Elemen <eui-*> di file .cshtml; form dikirim biasa (post).', en: '<eui-*> elements in .cshtml files; forms post the usual way.' } },
  { stack: 'Angular', pkg: 'wc', guide: 'angular', note: { id: 'Web Components sampai paket Angular rilis.', en: 'Web Components until the Angular package ships.' } },
  { stack: 'Vue 3 / Nuxt', pkg: 'vue', guide: 'vue', note: { id: 'Komponen Vue dengan `v-model`, slot, dan event (paket khusus). Elemen <eui-*> langsung juga bisa.', en: 'Vue components with `v-model`, slots and events (dedicated package). The <eui-*> elements directly work too.' } },
  { stack: 'Svelte / SvelteKit', pkg: 'wc', guide: 'svelte', note: { id: 'Web Components sampai paket Svelte rilis.', en: 'Web Components until the Svelte package ships.' } },
  { stack: 'Solid, Qwik, Lit', pkg: 'wc', guide: 'web-components', note: { id: 'Web Components lewat bundler.', en: 'Web Components through a bundler.' } },
  { stack: 'HTMX, Alpine.js', pkg: 'wc', guide: 'html', note: { id: 'Web Components; elemen tetap jalan saat HTML diganti dari server.', en: 'Web Components; the elements keep working when the server swaps HTML in.' } },
  { stack: 'Laravel Blade', pkg: 'wc', guide: 'laravel', note: { id: 'Sama seperti HTML biasa; data JSON lewat `@json`.', en: 'Same as plain HTML; JSON data through `@json`.' } },
  { stack: 'Django', pkg: 'wc', guide: 'django', note: { id: 'Sama seperti HTML biasa; data JSON lewat atribut atau `json_script`.', en: 'Same as plain HTML; JSON data through an attribute or `json_script`.' } },
  { stack: 'HTML biasa / plain HTML, PHP', pkg: 'wc', guide: 'html', note: { id: 'Satu tag <script type="module"> dan satu file CSS, tanpa bundler.', en: 'One <script type="module"> tag and one CSS file, no bundler.' } },
  { stack: 'Aplikasi mobile native / native mobile', pkg: null, guide: null, note: { id: 'Tidak termasuk cakupan ESSENTIAL UI (khusus aplikasi web).', en: 'Out of scope (ESSENTIAL UI is for web apps).' } },
];

/** Every <eui-*> element, the file that defines it, and the docs component it belongs to. */
export const WC_ELEMENTS = [
  { tag: 'eui-button', file: 'button.ts', component: 'button' },
  { tag: 'eui-tag', file: 'tag.ts', component: 'tag' },
  { tag: 'eui-checkable-tag', file: 'tag.ts', component: 'tag' },
  { tag: 'eui-badge', file: 'badge.ts', component: 'badge' },
  { tag: 'eui-alert', file: 'alert.ts', component: 'alert' },
  { tag: 'eui-card', file: 'card.ts', component: 'card' },
  { tag: 'eui-tabs', file: 'tabs.ts', component: 'tabs' },
  { tag: 'eui-input', file: 'input.ts', component: 'input' },
  { tag: 'eui-input-password', file: 'input.ts', component: 'input' },
  { tag: 'eui-input-search', file: 'input.ts', component: 'input' },
  { tag: 'eui-textarea', file: 'textarea.ts', component: 'input' },
  { tag: 'eui-input-number', file: 'input-number.ts', component: 'inputnumber' },
  { tag: 'eui-checkbox', file: 'checkbox.ts', component: 'checkbox' },
  { tag: 'eui-checkbox-group', file: 'checkbox.ts', component: 'checkbox' },
  { tag: 'eui-radio', file: 'radio.ts', component: 'radio' },
  { tag: 'eui-radio-button', file: 'radio.ts', component: 'radio' },
  { tag: 'eui-radio-group', file: 'radio.ts', component: 'radio' },
  { tag: 'eui-switch', file: 'switch.ts', component: 'switch' },
  { tag: 'eui-select', file: 'select.ts', component: 'select' },
  { tag: 'eui-date-picker', file: 'date-picker.ts', component: 'datepicker' },
  { tag: 'eui-range-picker', file: 'range-picker.ts', component: 'datepicker' },
  { tag: 'eui-table', file: 'table.ts', component: 'table' },
  { tag: 'eui-modal', file: 'modal.ts', component: 'modal' },
  { tag: 'eui-drawer', file: 'drawer.ts', component: 'drawer' },
  { tag: 'eui-config-provider', file: 'config-provider.ts', component: 'configprovider' },
  { tag: 'eui-chat', file: 'chat.ts', component: 'chat' },
  { tag: 'eui-anchor', file: 'anchor.ts', component: 'anchor' },
  { tag: 'eui-ribbon', file: 'ribbon.ts', component: 'ribbon' },
  { tag: 'eui-compare', file: 'compare.ts', component: 'compare' },
  { tag: 'eui-background', file: 'background.ts', component: 'background' },
  { tag: 'eui-code-block', file: 'code-block.ts', component: 'codeblock' },
  { tag: 'eui-conversations', file: 'conversations.ts', component: 'conversations' },
  { tag: 'eui-tooltip', file: 'tooltip.ts', component: 'tooltip' },
  { tag: 'eui-popover', file: 'popover.ts', component: 'popover' },
  { tag: 'eui-popconfirm', file: 'popconfirm.ts', component: 'popconfirm' },
  { tag: 'eui-dropdown', file: 'dropdown.ts', component: 'dropdown' },
  { tag: 'eui-dropdown-button', file: 'dropdown.ts', component: 'dropdown' },
  { tag: 'eui-spin', file: 'spin.ts', component: 'spin' },
  { tag: 'eui-empty', file: 'empty.ts', component: 'empty' },
  { tag: 'eui-pagination', file: 'pagination.ts', component: 'pagination' },
  { tag: 'eui-steps', file: 'steps.ts', component: 'steps' },
  { tag: 'eui-breadcrumb', file: 'breadcrumb.ts', component: 'breadcrumb' },
  { tag: 'eui-form', file: 'form.ts', component: 'form' },
  { tag: 'eui-form-item', file: 'form.ts', component: 'form' },
];

/** Every public Blazor component, its file in packages/blazor/src/Components, and its docs component. */
export const BLAZOR_COMPONENTS = [
  { name: 'EuiButton', file: 'EuiButton.cs', component: 'button' },
  { name: 'EuiTag', file: 'EuiTag.cs', component: 'tag' },
  { name: 'EuiCheckableTag', file: 'EuiTag.cs', component: 'tag' },
  { name: 'EuiBadge', file: 'EuiBadge.cs', component: 'badge' },
  { name: 'EuiAlert', file: 'EuiAlert.cs', component: 'alert' },
  { name: 'EuiCard', file: 'EuiCard.cs', component: 'card' },
  { name: 'EuiTabs', file: 'EuiTabs.cs', component: 'tabs' },
  { name: 'EuiTabPane', file: 'EuiTabs.cs', component: 'tabs' },
  { name: 'EuiInput', file: 'EuiInput.cs', component: 'input' },
  { name: 'EuiInputPassword', file: 'EuiInput.cs', component: 'input' },
  { name: 'EuiInputSearch', file: 'EuiInput.cs', component: 'input' },
  { name: 'EuiTextarea', file: 'EuiInput.cs', component: 'input' },
  { name: 'EuiInputNumber', file: 'EuiInputNumber.cs', component: 'inputnumber' },
  { name: 'EuiCheckbox', file: 'EuiChoice.cs', component: 'checkbox' },
  { name: 'EuiCheckboxGroup', file: 'EuiChoice.cs', component: 'checkbox' },
  { name: 'EuiRadio', file: 'EuiChoice.cs', component: 'radio' },
  { name: 'EuiRadioButton', file: 'EuiChoice.cs', component: 'radio' },
  { name: 'EuiRadioGroup', file: 'EuiChoice.cs', component: 'radio' },
  { name: 'EuiSwitch', file: 'EuiChoice.cs', component: 'switch' },
  { name: 'EuiSelect', file: 'EuiSelect.cs', component: 'select', generic: 'TOption' },
  { name: 'EuiSelectOf', file: 'EuiSelectOf.cs', component: 'select', generic: 'TOption, TValue' },
  { name: 'EuiDatePicker', file: 'EuiDatePicker.cs', component: 'datepicker' },
  { name: 'EuiRangePicker', file: 'EuiDatePicker.cs', component: 'datepicker' },
  { name: 'EuiTable', file: 'EuiTable.cs', component: 'table', generic: 'TItem' },
  { name: 'EuiModal', file: 'EuiModal.cs', component: 'modal' },
  { name: 'EuiDrawer', file: 'EuiDrawer.cs', component: 'drawer' },
  { name: 'EuiConfigProvider', file: 'EuiConfigProvider.cs', component: 'configprovider' },
  { name: 'EuiChat', file: 'EuiChat.cs', component: 'chat' },
  { name: 'EuiAnchor', file: 'EuiAnchor.cs', component: 'anchor' },
  { name: 'EuiRibbon', file: 'EuiRibbon.cs', component: 'ribbon' },
  { name: 'EuiCompare', file: 'EuiCompare.cs', component: 'compare' },
  { name: 'EuiBackground', file: 'EuiBackground.cs', component: 'background' },
  { name: 'EuiCodeBlock', file: 'EuiCodeBlock.cs', component: 'codeblock' },
  { name: 'EuiConversations', file: 'EuiConversations.cs', component: 'conversations' },
  { name: 'EuiTooltip', file: 'EuiTooltip.cs', component: 'tooltip' },
  { name: 'EuiPopover', file: 'EuiPopover.cs', component: 'popover' },
  { name: 'EuiPopconfirm', file: 'EuiPopconfirm.cs', component: 'popconfirm' },
  { name: 'EuiDropdown', file: 'EuiDropdown.cs', component: 'dropdown' },
  { name: 'EuiDropdownButton', file: 'EuiDropdown.cs', component: 'dropdown' },
  { name: 'EuiSpin', file: 'EuiSpin.cs', component: 'spin' },
  { name: 'EuiEmpty', file: 'EuiEmpty.cs', component: 'empty' },
  { name: 'EuiPagination', file: 'EuiPagination.cs', component: 'pagination' },
  { name: 'EuiSteps', file: 'EuiSteps.cs', component: 'steps' },
  { name: 'EuiBreadcrumb', file: 'EuiBreadcrumb.cs', component: 'breadcrumb' },
  { name: 'EuiForm', file: 'EuiForm.cs', component: 'form' },
  { name: 'EuiFormItem', file: 'EuiForm.cs', component: 'form' },
];

/** Every Vue component exported by packages/vue/src/index.ts (`components`), the element it renders, and its docs component. */
export const VUE_COMPONENTS = [
  { name: 'EuiButton', tag: 'eui-button', component: 'button' },
  { name: 'EuiTag', tag: 'eui-tag', component: 'tag' },
  { name: 'EuiCheckableTag', tag: 'eui-checkable-tag', component: 'tag' },
  { name: 'EuiBadge', tag: 'eui-badge', component: 'badge' },
  { name: 'EuiAlert', tag: 'eui-alert', component: 'alert' },
  { name: 'EuiCard', tag: 'eui-card', component: 'card' },
  { name: 'EuiTabs', tag: 'eui-tabs', component: 'tabs' },
  { name: 'EuiInput', tag: 'eui-input', component: 'input' },
  { name: 'EuiInputPassword', tag: 'eui-input-password', component: 'input' },
  { name: 'EuiInputSearch', tag: 'eui-input-search', component: 'input' },
  { name: 'EuiTextarea', tag: 'eui-textarea', component: 'input' },
  { name: 'EuiInputNumber', tag: 'eui-input-number', component: 'inputnumber' },
  { name: 'EuiCheckbox', tag: 'eui-checkbox', component: 'checkbox' },
  { name: 'EuiCheckboxGroup', tag: 'eui-checkbox-group', component: 'checkbox' },
  { name: 'EuiRadio', tag: 'eui-radio', component: 'radio' },
  { name: 'EuiRadioButton', tag: 'eui-radio-button', component: 'radio' },
  { name: 'EuiRadioGroup', tag: 'eui-radio-group', component: 'radio' },
  { name: 'EuiSwitch', tag: 'eui-switch', component: 'switch' },
  { name: 'EuiSelect', tag: 'eui-select', component: 'select' },
  { name: 'EuiDatePicker', tag: 'eui-date-picker', component: 'datepicker' },
  { name: 'EuiRangePicker', tag: 'eui-range-picker', component: 'datepicker' },
  { name: 'EuiTable', tag: 'eui-table', component: 'table' },
  { name: 'EuiModal', tag: 'eui-modal', component: 'modal' },
  { name: 'EuiDrawer', tag: 'eui-drawer', component: 'drawer' },
  { name: 'EuiConfigProvider', tag: 'eui-config-provider', component: 'configprovider' },
  { name: 'EuiChat', tag: 'eui-chat', component: 'chat' },
  { name: 'EuiAnchor', tag: 'eui-anchor', component: 'anchor' },
  { name: 'EuiRibbon', tag: 'eui-ribbon', component: 'ribbon' },
  { name: 'EuiCompare', tag: 'eui-compare', component: 'compare' },
  { name: 'EuiBackground', tag: 'eui-background', component: 'background' },
  { name: 'EuiCodeBlock', tag: 'eui-code-block', component: 'codeblock' },
  { name: 'EuiConversations', tag: 'eui-conversations', component: 'conversations' },
  { name: 'EuiTooltip', tag: 'eui-tooltip', component: 'tooltip' },
  { name: 'EuiPopover', tag: 'eui-popover', component: 'popover' },
  { name: 'EuiPopconfirm', tag: 'eui-popconfirm', component: 'popconfirm' },
  { name: 'EuiDropdown', tag: 'eui-dropdown', component: 'dropdown' },
  { name: 'EuiDropdownButton', tag: 'eui-dropdown-button', component: 'dropdown' },
  { name: 'EuiSpin', tag: 'eui-spin', component: 'spin' },
  { name: 'EuiEmpty', tag: 'eui-empty', component: 'empty' },
  { name: 'EuiPagination', tag: 'eui-pagination', component: 'pagination' },
  { name: 'EuiSteps', tag: 'eui-steps', component: 'steps' },
  { name: 'EuiBreadcrumb', tag: 'eui-breadcrumb', component: 'breadcrumb' },
  { name: 'EuiForm', tag: 'eui-form', component: 'form' },
  { name: 'EuiFormItem', tag: 'eui-form-item', component: 'form' },
];

/** The elements / Blazor components / Vue components of a docs component id. */
export const elementsOf = (componentId) => WC_ELEMENTS.filter((e) => e.component === componentId).map((e) => e.tag);
export const vueOf = (componentId) => VUE_COMPONENTS.filter((c) => c.component === componentId).map((c) => c.name);
export const blazorOf = (componentId) => BLAZOR_COMPONENTS.filter((c) => c.component === componentId).map((c) => c.name + (c.generic ? `<${c.generic}>` : ''));

/**
 * Short, real usage per component for the "Use in other frameworks" block and the MCP server:
 * html = markup with the elements, js = optional script for events / methods, vue = Vue SFC (Vue package),
 * blazor = Razor.
 */
export const SNIPPETS = {
  button: {
    html: `<eui-button type="primary" icon="plus">New request</eui-button>
<eui-button html-type="submit" loading>Save</eui-button>
<eui-button href="/orders">Orders</eui-button>`,
    js: `document.querySelector('eui-button').addEventListener('click', () => {
  // a normal DOM click, like any button
});`,
    vue: `<EuiButton type="primary" icon="plus" @click="create">New request</EuiButton>
<EuiButton html-type="submit" :loading="saving">Save</EuiButton>
<EuiButton variant="filled" color="success" class="w-full">Approve</EuiButton>

<script setup>
import { ref } from 'vue';
const saving = ref(false);
const create = () => { /* a normal DOM click */ };
</script>`,
    blazor: `<EuiButton Type="ButtonType.Primary" Icon="plus" OnClick="Create">New request</EuiButton>
<EuiButton HtmlType="ButtonHtmlType.Submit" Loading="saving">Save</EuiButton>
<EuiButton Variant="ButtonVariant.Filled" Color="success" Class="w-full">Approve</EuiButton>

@code {
    bool saving;
    void Create() { /* ... */ }
}`,
  },
  tag: {
    html: `<eui-tag color="success">Approved</eui-tag>
<eui-tag closable>Office chairs</eui-tag>
<eui-checkable-tag checked>Printer toner</eui-checkable-tag>`,
    js: `// close is cancelable: preventDefault() keeps the tag
document.querySelector('eui-tag[closable]').addEventListener('close', (e) => e.preventDefault());
document.querySelector('eui-checkable-tag').addEventListener('change', (e) => console.log(e.detail.checked));`,
    vue: `<EuiTag color="success">Approved</EuiTag>
<EuiTag v-for="item in items" :key="item" closable @close="items.splice(items.indexOf(item), 1)">{{ item }}</EuiTag>
<EuiCheckableTag v-model:checked="onlyOpen">Open orders only</EuiCheckableTag>

<script setup>
import { ref } from 'vue';
const onlyOpen = ref(false);
const items = ref(['Office chairs', 'Printer toner']);
</script>`,
    blazor: `<EuiTag Color="success">Approved</EuiTag>
@foreach (var item in items)
{
    <EuiTag @key="item" Closable OnClose="() => items.Remove(item)">@item</EuiTag>
}
<EuiCheckableTag @bind-Checked="onlyOpen">Open orders only</EuiCheckableTag>

@code {
    bool onlyOpen;
    List<string> items = ["Office chairs", "Printer toner"];
}`,
  },
  badge: {
    html: `<eui-badge count="5">
  <eui-button icon="bell" aria-label="Notifications"></eui-button>
</eui-badge>
<eui-badge count="120" overflow-count="99"></eui-badge>
<eui-badge dot color="success"><span>Approvals</span></eui-badge>`,
    vue: `<EuiBadge :count="5"><EuiButton icon="bell" aria-label="Notifications" /></EuiBadge>
<EuiBadge :count="120" :overflow-count="99" />
<EuiBadge dot color="success"><span>Approvals</span></EuiBadge>`,
    blazor: `<EuiBadge Count="5"><EuiButton Icon="bell" AriaLabel="Notifications" /></EuiBadge>
<EuiBadge Count="120" OverflowCount="99" />
<EuiBadge CountText="New" Color="success" />`,
  },
  alert: {
    html: `<eui-alert type="success" message="Purchase order sent to PT Alfa Jaya" show-icon></eui-alert>
<eui-alert type="warning" closable>
  <span slot="message">Budget almost used up</span>
  <span slot="description">Office chairs: 92% of the yearly budget.</span>
  <eui-button slot="action" size="small">Details</eui-button>
</eui-alert>`,
    vue: `<EuiAlert type="success" message="Purchase order sent to PT Alfa Jaya" show-icon />
<EuiAlert v-if="showBudget" type="warning" message="Budget almost used up" closable @close="showBudget = false">
  <template #description>Office chairs: 92% of the yearly budget.</template>
  <template #action><EuiButton size="small">Details</EuiButton></template>
</EuiAlert>

<script setup>
import { ref } from 'vue';
const showBudget = ref(true);
</script>`,
    blazor: `@if (showBudget)
{
    <EuiAlert Type="AlertType.Warning" Message="Budget almost used up" Closable OnClose="() => showBudget = false">
        <DescriptionContent>Office chairs: 92% of the yearly budget.</DescriptionContent>
        <Action><EuiButton Size="EuiSize.Small">Details</EuiButton></Action>
    </EuiAlert>
}

@code {
    bool showBudget = true;
}`,
  },
  card: {
    html: `<eui-card title="Purchase request PR-0012" variant="outlined" tools='["collapse","reload"]'>
  <a slot="extra" href="/pr/12">Open</a>
  Office chairs, 12 pcs, for CV Beta Mandiri.
  <eui-button slot="actions" type="text">Approve</eui-button>
  <eui-button slot="actions" type="text" danger>Reject</eui-button>
</eui-card>`,
    js: `// the card shows its loading look until the promise settles
document.querySelector('eui-card').addEventListener('reload', (e) => e.detail.waitUntil(fetchRows()));`,
    vue: `<EuiCard title="Purchase request PR-0012" variant="outlined" :tools="['collapse', 'reload']"
         v-model:collapsed="folded" @reload="(detail) => detail.waitUntil(fetchRows())">
  <template #extra><a href="/pr/12">Open</a></template>
  Office chairs, 12 pcs, for CV Beta Mandiri.
  <template #actions>
    <EuiButton type="text">Approve</EuiButton>
    <EuiButton type="text" danger>Reject</EuiButton>
  </template>
</EuiCard>

<script setup>
import { ref } from 'vue';
const folded = ref(false);
const fetchRows = () => new Promise((resolve) => setTimeout(resolve, 500));
</script>`,
    blazor: `<EuiCard Title="Purchase request PR-0012" Variant="CardVariant.Outlined"
         Tools="[CardTool.Collapse, CardTool.Reload]" @bind-Collapsed="folded"
         OnReload="Reload" Loading="loading">
    <Extra><a href="/pr/12">Open</a></Extra>
    <ChildContent>Office chairs, 12 pcs, for CV Beta Mandiri.</ChildContent>
    <Actions>
        <EuiButton slot="actions" Type="ButtonType.Text">Approve</EuiButton>
        <EuiButton slot="actions" Type="ButtonType.Text" Danger>Reject</EuiButton>
    </Actions>
</EuiCard>

@code {
    bool folded, loading;
    async Task Reload() { loading = true; await Task.Delay(500); loading = false; }
}`,
  },
  tabs: {
    html: `<eui-tabs items='[{"key":"general","label":"General"},{"key":"items","label":"Items","icon":"list"}]'>
  <div slot="general">Requester, cost center, ...</div>
  <div slot="items">Office chairs, printer toner, ...</div>
  <eui-button slot="extra" size="small">Export</eui-button>
</eui-tabs>`,
    js: `document.querySelector('eui-tabs').addEventListener('change', (e) => console.log(e.detail.activeKey));`,
    vue: `<EuiTabs :items="tabs" v-model:activeKey="active">
  <template #general>Requester, cost center, ...</template>
  <template #items>Office chairs, printer toner, ...</template>
  <template #extra><EuiButton size="small">Export</EuiButton></template>
</EuiTabs>

<script setup>
import { ref } from 'vue';
const active = ref('general');
const tabs = [{ key: 'general', label: 'General' }, { key: 'items', label: 'Items', icon: 'list' }];
</script>`,
    blazor: `<EuiTabs Items="tabs" @bind-ActiveKey="active">
    <EuiTabPane Key="general">Requester, cost center, ...</EuiTabPane>
    <EuiTabPane Key="items">Office chairs, printer toner, ...</EuiTabPane>
</EuiTabs>

@code {
    string active = "general";
    TabItem[] tabs = [new("general", "General"), new("items", "Items") { Icon = "list" }];
}`,
  },
  input: {
    html: `<eui-input name="vendor" placeholder="Vendor name" allow-clear></eui-input>
<eui-input-password name="password" required></eui-input-password>
<eui-input-search enter-button="Search" placeholder="Order number"></eui-input-search>
<eui-textarea name="note" rows="3" show-count maxlength="200"></eui-textarea>`,
    js: `const vendor = document.querySelector('eui-input[name="vendor"]');
vendor.addEventListener('input', (e) => console.log(e.detail.value)); // every keystroke
vendor.addEventListener('change', (e) => console.log(e.detail.value)); // on blur
document.querySelector('eui-input-search').addEventListener('search', (e) => find(e.detail.value));`,
    vue: `<EuiInput v-model="vendor" name="vendor" placeholder="Vendor name" allow-clear />
<EuiInputPassword v-model="password" name="password" required />
<EuiInputSearch enter-button="Search" placeholder="Order number" :loading="searching" @search="(detail) => find(detail.value)" />
<!-- .lazy: updates on change (blur) instead of every keystroke -->
<EuiTextarea v-model.lazy="note" :rows="3" show-count :max-length="200" />

<script setup>
import { ref } from 'vue';
const vendor = ref('');
const password = ref('');
const note = ref('');
const searching = ref(false);
const find = (text) => { /* ... */ };
</script>`,
    blazor: `<EuiInput @bind-Value="vendor" Name="vendor" Placeholder="Vendor name" AllowClear />
<EuiInputPassword @bind-Value="password" Name="password" Required />
<EuiInputSearch EnterButtonText="Search" OnSearch="Find" Loading="searching" />
<EuiTextarea @bind-Value="note" AutoSize MinRows="2" MaxRows="6" />

@code {
    string? vendor, password, note;
    bool searching;
    async Task Find(string text) { searching = true; /* ... */ searching = false; }
}`,
  },
  select: {
    html: `<eui-select name="vendor" placeholder="Choose a vendor" allow-clear
  options='[{"value":"alfa","label":"PT Alfa Jaya"},{"value":"beta","label":"CV Beta Mandiri"}]'></eui-select>

<eui-select name="items" mode="multiple" required>
  <option value="chair">Office chairs</option>
  <optgroup label="Supplies"><option value="toner" selected>Printer toner</option></optgroup>
</eui-select>`,
    js: `document.querySelector('eui-select[name="vendor"]')
  .addEventListener('change', (e) => console.log(e.detail.value, e.detail.option));`,
    vue: `<EuiSelect v-model="vendorId" :options="vendors" name="vendorId" placeholder="Choose a vendor" allow-clear
           @change="(detail) => console.log(detail.option)" />
<EuiSelect v-model="units" :options="unitOptions" mode="multiple" />

<script setup>
import { ref } from 'vue';
const vendorId = ref(null);
const units = ref([]);
const vendors = [{ value: 'alfa', label: 'PT Alfa Jaya' }, { value: 'beta', label: 'CV Beta Mandiri' }];
const unitOptions = [{ value: 'pcs', label: 'Pieces' }, { label: 'Packs', options: [{ value: 'box', label: 'Box' }] }];
</script>`,
    blazor: `<EuiSelect Options="vendors" @bind-Value="vendorId" Name="vendorId" AllowClear />
<EuiSelect Options="units" Multiple @bind-Values="chosenUnits" />
@* typed values: an int id, a Guid, an enum, ... *@
<EuiSelectOf Options="vendorsByNo" @bind-Value="vendorNo" AllowClear />

@code {
    string? vendorId;
    IReadOnlyList<string> chosenUnits = [];
    int? vendorNo;
    SelectOption[] vendorsByNo = [new("12", "PT Alfa Jaya"), new("15", "CV Beta Mandiri")];
    SelectOption[] vendors = [new("alfa", "PT Alfa Jaya"), new("beta", "CV Beta Mandiri")];
    SelectOption[] units = [new("pcs", "Pieces"), SelectOption.Group("Packs", [new("box", "Box")])];
}`,
  },
  datepicker: {
    html: `<eui-date-picker name="deliveryDate" default-value="2026-03-15" min="2026-01-01"></eui-date-picker>
<eui-date-picker picker="month" name="period"></eui-date-picker>
<!-- posts period=START&period=END -->
<eui-range-picker name="range" presets></eui-range-picker>`,
    js: `document.querySelector('eui-date-picker').addEventListener('change', (e) => console.log(e.detail.value)); // 'YYYY-MM-DD' or null
document.querySelector('eui-range-picker').addEventListener('change', (e) => console.log(e.detail.value)); // [start, end] or null`,
    vue: `<EuiDatePicker v-model="deliveryDate" name="deliveryDate" min="2026-01-01" />
<EuiDatePicker v-model="period" picker="month" />
<EuiRangePicker v-model="range" name="range" presets />

<script setup>
import { ref } from 'vue';
const deliveryDate = ref('2026-03-15'); // 'YYYY-MM-DD' or null
const period = ref(null);
const range = ref(null); // [start, end] or null
</script>`,
    blazor: `<EuiDatePicker @bind-Value="deliveryDate" Name="deliveryDate" Min="2026-01-01" />
<EuiRangePicker @bind-Value="period" Name="period" ShowPresets />

@code {
    string? deliveryDate = "2026-03-15";
    DateRange? period; // period.Start, period.End: 'YYYY-MM-DD'
}`,
  },
  table: {
    html: `<eui-table row-key="no" columns='[
    {"title":"Number","dataIndex":"no","sorter":true},
    {"title":"Vendor","dataIndex":"vendor","filters":[{"text":"PT Alfa Jaya","value":"PT Alfa Jaya"}]},
    {"title":"Amount","dataIndex":"amount","align":"right"}]'
  data-source='[{"no":"PO-001","vendor":"PT Alfa Jaya","amount":3000},
    {"no":"PO-002","vendor":"CV Beta Mandiri","amount":1250}]'
  expandable resizable summary='[{"content":"Total","colSpan":3},{"content":"4.250","align":"right"}]'>
  <!-- slot="cell-{rowKey}-{columnKey}": the content of that cell -->
  <span slot="cell-PO-001-vendor"><b>PT Alfa Jaya</b> (preferred)</span>
  <!-- slot="expanded-{rowKey}": with expandable, that row gets an expand button -->
  <div slot="expanded-PO-002">Delivery: 2 weeks, partial shipment allowed.</div>
</eui-table>`,
    js: `const table = document.querySelector('eui-table');
// functions can only be properties: set the columns from JavaScript to use render
table.columns = [
  { title: 'Number', dataIndex: 'no', sorter: true },
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: (value) => value.toLocaleString('id-ID') },
];
table.rowSelection = { type: 'checkbox' };
table.addEventListener('selection-change', (e) => console.log(e.detail.selectedRowKeys));
table.addEventListener('row-click', (e) => open(e.detail.record.no));
table.expandable = { expandedRowRender: (record) => \`Vendor: \${record.vendor}\`, expandRowByClick: true };
// summary cells count the selection and expand columns too
table.summary = (pageData) => [{ content: 'Total', colSpan: 3 }, { content: pageData.reduce((sum, r) => sum + r.amount, 0), align: 'right' }];
// tens of thousands of rows: draw only the rows in view (needs a height; 480 when scroll.y is missing)
// <eui-table virtual pagination="false" scroll='{"y":400}'>, or:
// Object.assign(table, { virtual: true, pagination: false, scrollConfig: { y: 400 } });
// the filtered, sorted rows of every page; Excel keeps numbers as numbers
document.querySelector('#export').addEventListener('click', () => table.exportFile('xlsx', 'orders'));
// loading with no rows yet shows placeholder rows; a failed load shows the reason and a Reload button
async function load() {
  Object.assign(table, { loading: true, error: false });
  try {
    table.dataSource = await (await fetch('/api/orders')).json();
  } catch {
    table.error = 'The server did not answer. Check the connection, then reload.';
  }
  table.loading = false;
}
table.addEventListener('retry', load);`,
    vue: `<EuiTable ref="table" row-key="no" :columns="columns" :data-source="rows" :row-selection="{ type: 'checkbox' }"
          v-model:selectedRowKeys="selected" @row-click="(detail) => open(detail.record.no)" :expandable="{}" resizable>
  <!-- a named slot per cell / expanded row; a key on the content keeps it with its row -->
  <template v-for="row in rows" #[\`cell-\${row.no}-vendor\`]>
    <b :key="row.no">{{ row.vendor }}</b>
  </template>
  <template v-for="row in rows" #[\`expanded-\${row.no}\`]>
    <p :key="row.no">Notes for {{ row.no }}</p>
  </template>
</EuiTable>
<!-- the exposed el is the table element: table.value.el.exportFile('csv', 'orders') -->
<!-- 10k rows: <EuiTable virtual :pagination="false" :scroll-config="{ y: 400 }" ...> draws only the rows in view -->
<!-- a failed load: <EuiTable :loading="loading" :error="failed && 'The server did not answer'" @retry="load" ...> -->

<script setup>
import { ref } from 'vue';
const table = ref(null);
const selected = ref([]);
const rows = [{ no: 'PO-001', vendor: 'PT Alfa Jaya', amount: 3000 }, { no: 'PO-002', vendor: 'CV Beta Mandiri', amount: 1250 }];
const columns = [
  { title: 'Number', dataIndex: 'no', sorter: true },
  { title: 'Vendor', dataIndex: 'vendor' },
  // functions work here: data props are set as properties
  { title: 'Amount', dataIndex: 'amount', align: 'right', render: (value) => value.toLocaleString('id-ID') },
];
const open = (no) => { /* ... */ };
</script>`,
    blazor: `<EuiTable @ref="table" DataSource="rows" ItemTypeInfo="AppJson.Default.OrderRow" Columns="columns" RowKey="no"
          SelectionType="TableSelectionType.Checkbox" @bind-SelectedRowKeys="selected"
          OnRowClick="e => Open(e.Record)" Resizable @bind-ColumnWidths="widths" Summary="summary"
          @bind-ExpandedRowKeys="expanded" OnExpand="Expanded">
    <ExpandedRowTemplate>Delivery notes for @context.No</ExpandedRowTemplate>
</EuiTable>
<!-- the filtered, sorted rows of every page, made in the browser (interactive render modes) -->
<EuiButton OnClick="Export">Export</EuiButton>
<!-- 10k rows: <EuiTable Virtual ShowPagination="false" Scroll='new() { Y = "400" }' ...> draws only the rows in view -->
<!-- a failed load: <EuiTable Loading="loading" ErrorMessage="@failure" OnRetry="Load" ...> shows the reason and a Reload button -->

@code {
    // a view model with only the shown fields: every property is written into the page
    public record OrderRow(string No, string Vendor, decimal Amount);

    IReadOnlyList<OrderRow> rows = [new("PO-001", "PT Alfa Jaya", 3000m), new("PO-002", "CV Beta Mandiri", 1250m)];
    IReadOnlyList<string> selected = [];
    IReadOnlyList<string> expanded = [];
    // column key -> pixels; keep it (e.g. per user) to restore the widths next time
    IReadOnlyDictionary<string, int> widths = new Dictionary<string, int>();
    EuiTable<OrderRow> table = default!;
    TableColumn[] columns =
    [
        new("Number", "no") { Sorter = true },
        // a template instead of the value (rendered for the rows on the current page)
        new TableColumn<OrderRow>("Vendor", "vendor") { CellTemplate = row => @<b>@row.Vendor</b> },
        new("Amount", "amount") { Align = ColumnAlign.Right },
    ];
    // summary cells count the selection and expand columns too
    TableSummaryCell[] summary = [new("Total") { ColSpan = 4 }, new("4.250") { Align = ColumnAlign.Right }];
    void Open(OrderRow row) { /* ... */ }
    // e.Record is the server's own row (found by key), never the browser's copy
    void Expanded(TableExpandEventArgs<OrderRow> e) { /* e.Record, e.Key, e.Expanded */ }
    Task Export() => table.ExportAsync(TableExportFormat.Xlsx, "orders");
}

// AppJson.cs: source-generated JSON (no reflection; safe with trimming and AOT)
[JsonSourceGenerationOptions(PropertyNamingPolicy = JsonKnownNamingPolicy.CamelCase)]
[JsonSerializable(typeof(OrderRow))]
public partial class AppJson : JsonSerializerContext { }`,
  },
  modal: {
    html: `<eui-button id="approve-btn" type="primary">Approve</eui-button>
<eui-modal id="approve" title="Approve request" ok-text="Approve">
  Approve purchase request PR-0012 for office chairs?
</eui-modal>`,
    js: `import { modal } from '@klaveriuzent/essential-ui-wc';

const dialog = document.getElementById('approve');
document.getElementById('approve-btn').addEventListener('click', () => dialog.show());
// OK spins until the promise settles, then closes (stays open when it rejects)
dialog.addEventListener('ok', (e) => e.detail.waitUntil(fetch('/api/pr/12/approve', { method: 'POST' })));

// without markup, like Modal.confirm in React
modal.confirm({ title: 'Delete draft?', content: 'PR-0012 will be removed.', onOk: () => removeDraft() });`,
    vue: `<EuiButton type="primary" @click="open = true">Approve</EuiButton>
<!-- v-model:open: Cancel, x, mask and Esc set open to false; with @ok the app closes after saving.
     Use v-model:open, not a one-way :open="open": after the user closes a one-way modal, open stays true,
     so setting it to true again changes nothing and the modal cannot reopen. -->
<EuiModal v-model:open="open" title="Approve request" ok-text="Approve" :confirm-loading="saving" @ok="approve">
  Approve purchase request PR-0012 for office chairs?
</EuiModal>

<script setup>
import { ref } from 'vue';
import { confirm } from '@klaveriuzent/essential-ui-vue';

const open = ref(false);
const saving = ref(false);
async function approve() {
  saving.value = true;
  await fetch('/api/pr/12/approve', { method: 'POST' });
  saving.value = false;
  open.value = false;
}
// without markup:
const removeDraft = () => confirm({ title: 'Delete draft?', content: 'PR-0012 will be removed.', onOk: () => { /* ... */ } });
</script>`,
    blazor: `<EuiButton OnClick="() => open = true">Approve</EuiButton>
<EuiModal @bind-Open="open" Title="Approve request" OkText="Approve" OnOk="Approve" ConfirmLoading="saving">
    Approve purchase request PR-0012 for office chairs?
</EuiModal>

@code {
    bool open, saving;
    async Task Approve()
    {
        saving = true;
        await Task.Delay(500); // save
        saving = false;
        open = false;
    }
}`,
  },
  drawer: {
    html: `<eui-drawer id="vendor" title="Vendor details" size="large">
  <eui-button slot="extra" type="primary">Edit</eui-button>
  CV Beta Mandiri, office chairs and printer toner.
</eui-drawer>`,
    js: `const drawer = document.getElementById('vendor');
drawer.show(); // or set drawer.open = true; close() / Esc / mask closes it
drawer.addEventListener('close', (e) => console.log(e.detail.trigger)); // 'close' | 'mask' | 'escape'`,
    vue: `<EuiButton @click="details = true">Vendor details</EuiButton>
<EuiDrawer v-model:open="details" title="Vendor details" size="large">
  <template #extra><EuiButton type="primary">Edit</EuiButton></template>
  CV Beta Mandiri, office chairs and printer toner.
</EuiDrawer>

<script setup>
import { ref } from 'vue';
const details = ref(false);
</script>`,
    blazor: `<EuiButton OnClick="() => details = true">Vendor details</EuiButton>
<EuiDrawer @bind-Open="details" Title="Vendor details" Size="DrawerSize.Large">
    <ExtraContent><EuiButton Type="ButtonType.Primary">Edit</EuiButton></ExtraContent>
    <ChildContent>CV Beta Mandiri, office chairs and printer toner.</ChildContent>
</EuiDrawer>

@code {
    bool details;
}`,
  },
  configprovider: {
    html: `<eui-config-provider theme='{"primary":"#7c3aed","borderRadius":8}' components='{"Button":{"shape":"round"}}'>
  <eui-button type="primary">Uses the purple theme</eui-button>
</eui-config-provider>`,
    js: `import { configure } from '@klaveriuzent/essential-ui-wc';
import { idID } from '@klaveriuzent/essential-ui-core';

// app-wide; a provider sits on top of it, and attributes on an element still win
configure({ theme: { primary: '#7c3aed' }, locale: idID, componentSize: 'small' });`,
    vue: `<EuiConfigProvider :theme="{ primary: '#7c3aed', borderRadius: 8 }" :components="{ Button: { shape: 'round' } }">
  <EuiButton type="primary">Uses the purple theme</EuiButton>
</EuiConfigProvider>

<!-- app-wide, in main.js: the plugin options go to configure()
  app.use(EssentialUI, { theme: { primary: '#7c3aed' }, locale: idID, componentSize: 'small' }); -->`,
    blazor: `<EuiConfigProvider Theme="theme" ComponentSize="EuiSize.Small">
    <EuiButton Type="ButtonType.Primary">Uses the purple theme</EuiButton>
</EuiConfigProvider>

@code {
    EuiTheme theme = new() { Primary = "#7c3aed", BorderRadius = 8 };
}`,
  },
  ribbon: {
    html: `<eui-ribbon text="New" color="success">
  <eui-card title="Purchasing portal">Request items and follow approvals in one place.</eui-card>
</eui-ribbon>

<eui-ribbon placement="start" color="#7c3aed">
  <b slot="text">v0.6.0</b>
  <eui-card title="Next release">...</eui-card>
</eui-ribbon>`,
    vue: `<EuiRibbon text="New" color="success">
  <EuiCard title="Purchasing portal">Request items and follow approvals in one place.</EuiCard>
</EuiRibbon>`,
    blazor: `<EuiRibbon Text="New" Color="success" Placement="RibbonPlacement.Start">
    <EuiCard Title="Purchasing portal">Request items and follow approvals in one place.</EuiCard>
</EuiRibbon>`,
  },
  compare: {
    html: `<eui-compare before-label="2024" after-label="2026">
  <img slot="before" src="block-2024.jpg" alt="Block in 2024">
  <img slot="after" src="block-2026.jpg" alt="Block in 2026">
</eui-compare>

<script>
  document.querySelector('eui-compare').addEventListener('change', (e) => console.log(e.detail.value));
</script>`,
    vue: `<EuiCompare v-model="position" before-label="2024" after-label="2026">
  <template #before><img src="block-2024.jpg" alt="Block in 2024"></template>
  <template #after><img src="block-2026.jpg" alt="Block in 2026"></template>
</EuiCompare>`,
    blazor: `<EuiCompare @bind-Value="position" BeforeLabel="2024" AfterLabel="2026" Layout="CompareLayout.Horizontal">
    <BeforeContent><img src="block-2024.jpg" alt="Block in 2024" /></BeforeContent>
    <AfterContent><img src="block-2026.jpg" alt="Block in 2026" /></AfterContent>
</EuiCompare>

@code {
    double position = 50;
}`,
  },
  anchor: {
    html: `<div class="flex gap-6">
  <main class="flex-1">
    <section id="vendor">...</section>
    <section id="items">...</section>
    <section id="tax">...</section>
  </main>
  <eui-anchor affix-top="64" class="w-48"
    items='[{"href":"#vendor","title":"Vendor"},{"href":"#items","title":"Items","children":[{"href":"#tax","title":"Tax"}]}]'></eui-anchor>
</div>`,
    js: `const toc = document.querySelector('eui-anchor');
toc.addEventListener('change', (e) => console.log('reading', e.detail.activeHref));
// a router that uses the hash (#/page): leave the address alone
toc.updateHash = false;`,
    vue: `<EuiAnchor :items="links" :affix-top="64" @change="(d) => (current = d.activeHref)" />

<!-- links = [{ href: '#vendor', title: 'Vendor' }, { href: '#items', title: 'Items', children: [{ href: '#tax', title: 'Tax' }] }] -->`,
    blazor: `<EuiAnchor Items="links" AffixTop="64" OnChange="(href) => current = href" />

@code {
    string current = "";
    AnchorItem[] links =
    [
        new("#vendor", "Vendor"),
        new("#items", "Items") { Children = [new("#tax", "Tax")] },
    ];
}`,
  },
  background: {
    html: `<eui-background variant="grid" fade="edges" class="block rounded-lg">
  <div class="p-8 text-center">
    <h2>Purchasing portal</h2>
    <eui-button type="primary">New request</eui-button>
  </div>
</eui-background>

<eui-background variant="aurora" animated grain colors='["primary","purple","#22d3ee"]' class="block min-h-64"></eui-background>`,
    vue: `<EuiBackground variant="grid" fade="edges" class="block rounded-lg">
  <div class="p-8 text-center">
    <h2>Purchasing portal</h2>
    <EuiButton type="primary">New request</EuiButton>
  </div>
</EuiBackground>

<EuiBackground variant="aurora" animated grain :colors="['primary', 'purple', '#22d3ee']" class="block min-h-64" />`,
    blazor: `<EuiBackground Variant="BackgroundVariant.Grid" Fade="BackgroundFade.Edges" class="block rounded-lg">
    <div class="p-8 text-center">
        <h2>Purchasing portal</h2>
        <EuiButton Type="ButtonType.Primary">New request</EuiButton>
    </div>
</EuiBackground>

<EuiBackground Variant="BackgroundVariant.Aurora" Animated Grain Colors="colors" class="block min-h-64" />

@code {
    string[] colors = ["primary", "purple", "#22d3ee"];
}`,
  },
  codeblock: {
    html: `<eui-code-block language="ts" title="orders.ts" line-numbers highlight-lines="2">
  <template>
    const res = await api.get('/purchase-orders');
    return res.data.items;
  </template>
</eui-code-block>

<eui-code-block items='[{"key":"html","label":"HTML","language":"html","code":"<eui-button>Save</eui-button>"},{"key":"npm","label":"npm","language":"bash","code":"npm install @klaveriuzent/essential-ui-wc"}]'></eui-code-block>`,
    js: `const block = document.querySelector('eui-code-block');
block.code = await fetch('/samples/order.json').then((r) => r.text()); // always shown as text
block.addEventListener('copied', (e) => console.log('copied', e.detail.key));`,
    vue: `<EuiCodeBlock language="ts" title="orders.ts" :code="code" line-numbers highlight-lines="2" />

<EuiCodeBlock :items="samples" v-model:active-key="tab" @copied="onCopied" />`,
    blazor: `<EuiCodeBlock Language="ts" Title="orders.ts" Code="@snippet" LineNumbers HighlightLines="2" />

<EuiCodeBlock Items="samples" @bind-ActiveKey="tab" OnCopied="Copied" />

@code {
    string snippet = "const res = await api.get('/purchase-orders');";
    string tab = "html";
    CodeBlockItem[] samples =
    [
        new("html", "HTML", "<eui-button>Save</eui-button>") { Language = "html" },
        new("blazor", "Blazor", "<EuiButton>Save</EuiButton>") { Language = "razor" },
    ];
    void Copied(CodeBlockCopiedEventArgs e) { }
}`,
  },
  chat: {
    html: `<eui-chat title="Rina Wati" description="Online" current-user='"Admin Demo"' attachment
  messages='[{"key":"1","author":"Rina Wati","content":"Is the quotation ready?","time":"2026-12-09T08:30:00"}]'>
  <eui-button slot="extra" type="text" icon="phone" aria-label="Call"></eui-button>
</eui-chat>`,
    js: `const chat = document.querySelector('eui-chat');
chat.addEventListener('send', (e) => {
  const { text, replyTo, files } = e.detail; // the composer is already empty
  const key = crypto.randomUUID();
  chat.messages = [...chat.messages, { key, author: 'Admin Demo', content: text, replyTo, time: new Date().toISOString(), status: 'sending' }];
  e.detail.waitUntil(api.send(text, files).then(() => {
    chat.messages = chat.messages.map((m) => (m.key === key ? { ...m, status: 'sent' } : m));
  }));
});
chat.addEventListener('retry', (e) => resend(e.detail.key));`,
    vue: `<EuiChat title="Rina Wati" description="Online" current-user="Admin Demo" :messages="messages" attachment @send="send">
  <template #extra><EuiButton type="text" icon="phone" aria-label="Call" /></template>
</EuiChat>

<script setup>
import { ref } from 'vue';
const messages = ref([{ key: '1', author: 'Rina Wati', content: 'Is the quotation ready?', time: '2026-12-09T08:30:00' }]);
const send = ({ text, replyTo }) => {
  messages.value = [...messages.value, { key: crypto.randomUUID(), author: 'Admin Demo', content: text, replyTo, time: new Date().toISOString(), status: 'sent' }];
};
</script>`,
    blazor: `<EuiChat Title="Rina Wati" Description="Online" CurrentUser="Admin Demo" Messages="messages" Attachment OnSend="Send">
    <Extra><EuiButton Type="ButtonType.Text" Icon="phone" aria-label="Call" /></Extra>
</EuiChat>

@code {
    List<ChatMessage> messages = [new("1", "Rina Wati", "Is the quotation ready?") { Time = DateTimeOffset.Now }];

    void Send(ChatSendEventArgs e) =>
        messages = [.. messages, new(Guid.NewGuid().ToString(), "Admin Demo", e.Text) { ReplyTo = e.ReplyTo, Time = DateTimeOffset.Now, Status = ChatMessageStatus.Sent }];
}`,
  },
  conversations: {
    html: `<eui-conversations title="Chats" show-search active-key="rina"
  items='[{"key":"rina","title":"Rina Wati","description":"Quotation attached","unread":2,"online":true},{"key":"po","title":"PO-2026-0142","description":"Goods received","pinned":true}]'>
</eui-conversations>`,
    js: `document.querySelector('eui-conversations').addEventListener('change', (e) => openChat(e.detail.activeKey));`,
    vue: `<EuiConversations title="Chats" show-search :items="chats" v-model:activeKey="active" />

<script setup>
import { ref } from 'vue';
const active = ref('rina');
const chats = [
  { key: 'rina', title: 'Rina Wati', description: 'Quotation attached', unread: 2, online: true },
  { key: 'po', title: 'PO-2026-0142', description: 'Goods received', pinned: true },
];
</script>`,
    blazor: `<EuiConversations Title="Chats" ShowSearch Items="chats" @bind-ActiveKey="active" />

@code {
    string active = "rina";
    ConversationItem[] chats =
    [
        new("rina", "Rina Wati") { Description = "Quotation attached", Unread = 2, Online = true },
        new("po", "PO-2026-0142") { Description = "Goods received", Pinned = true },
    ];
}`,
  },
  inputnumber: {
    html: `<eui-input-number name="qty" min="1" max="99" value="1"></eui-input-number>
<eui-input-number name="price" step="0.5" precision="2" addon-before="Rp" controls-layout="stacked"></eui-input-number>
<eui-input-number name="budget" format="thousands" addon-before="Rp"></eui-input-number>`,
    js: `document.querySelector('eui-input-number[name="qty"]').addEventListener('change', (e) => console.log(e.detail.value)); // a number, or null`,
    vue: `<EuiInputNumber v-model="qty" name="qty" :min="1" :max="99" />
<EuiInputNumber v-model="price" :step="0.5" :precision="2" addon-before="Rp" controls-layout="stacked" />
<EuiInputNumber v-model="budget" format="thousands" addon-before="Rp" />

<script setup>
import { ref } from 'vue';
const qty = ref(1);
const price = ref(null);
const budget = ref(1250000);
</script>`,
    blazor: `<EuiInputNumber @bind-Value="qty" Name="qty" Min="1" Max="99" />
<EuiInputNumber @bind-Value="price" Step="0.5m" Precision="2" AddonBefore="Rp" ControlsLayout="InputNumberControlsLayout.Stacked" />
<EuiInputNumber @bind-Value="budget" Format="InputNumberFormat.Thousands" AddonBefore="Rp" />

@code {
    decimal? qty = 1, price, budget = 1250000;
    decimal? price;
}`,
  },
  checkbox: {
    html: `<eui-checkbox name="agree" required>I agree to the terms</eui-checkbox>
<eui-checkbox-group name="items" options='["Office chairs","Printer toner","Paper"]' value='["Paper"]'></eui-checkbox-group>`,
    js: `document.querySelector('eui-checkbox').addEventListener('change', (e) => console.log(e.detail.checked));
document.querySelector('eui-checkbox-group').addEventListener('change', (e) => console.log(e.detail.value)); // the checked values`,
    vue: `<EuiCheckbox v-model:checked="agree" name="agree">I agree to the terms</EuiCheckbox>
<EuiCheckboxGroup v-model="items" name="items" :options="['Office chairs', 'Printer toner', 'Paper']" />

<script setup>
import { ref } from 'vue';
const agree = ref(false);
const items = ref(['Paper']);
</script>`,
    blazor: `<EuiCheckbox @bind-Checked="agree" Name="agree">I agree to the terms</EuiCheckbox>
<EuiCheckboxGroup Options="options" @bind-Value="items" Name="items" />

@code {
    bool agree;
    IReadOnlyList<string> items = ["paper"];
    ChoiceOption[] options = [new("chair", "Office chairs"), new("toner", "Printer toner"), new("paper", "Paper")];
}`,
  },
  radio: {
    html: `<eui-radio-group name="delivery" options='[{"label":"Pickup","value":"pickup"},{"label":"Courier","value":"courier"}]' value="pickup"></eui-radio-group>
<eui-radio-group option-type="button" button-style="solid" options='["Daily","Weekly","Monthly"]'></eui-radio-group>
<eui-radio-group name="priority">
  <eui-radio value="low">Low</eui-radio>
  <eui-radio-button value="high">High</eui-radio-button>
</eui-radio-group>`,
    js: `document.querySelector('eui-radio-group').addEventListener('change', (e) => console.log(e.detail.value));`,
    vue: `<EuiRadioGroup v-model="delivery" name="delivery" :options="deliveries" />
<EuiRadioGroup v-model="priority" option-type="button">
  <EuiRadio value="low">Low</EuiRadio>
  <EuiRadioButton value="high">High</EuiRadioButton>
</EuiRadioGroup>

<script setup>
import { ref } from 'vue';
const delivery = ref('pickup');
const priority = ref('low');
const deliveries = [{ label: 'Pickup', value: 'pickup' }, { label: 'Courier', value: 'courier' }];
</script>`,
    blazor: `<EuiRadioGroup Options="deliveries" @bind-Value="delivery" Name="delivery" />
<EuiRadioGroup @bind-Value="priority" OptionType="RadioOptionType.Button" ButtonStyle="RadioButtonStyle.Solid">
    <EuiRadio Value="low">Low</EuiRadio>
    <EuiRadioButton Value="high">High</EuiRadioButton>
</EuiRadioGroup>

@code {
    string? delivery = "pickup";
    string? priority = "low";
    ChoiceOption[] deliveries = [new("pickup", "Pickup"), new("courier", "Courier")];
}`,
  },
  switch: {
    html: `<eui-switch name="notify" default-checked aria-label="Email notifications"></eui-switch>
<eui-switch variant="segmented" checked-children="EN" un-checked-children="ID"></eui-switch>`,
    js: `document.querySelector('eui-switch').addEventListener('change', (e) => console.log(e.detail.checked));`,
    vue: `<EuiSwitch v-model:checked="notify" aria-label="Email notifications" />
<EuiSwitch v-model:checked="english" variant="segmented" checked-children="EN" un-checked-children="ID" />

<script setup>
import { ref } from 'vue';
const notify = ref(true);
const english = ref(false);
</script>`,
    blazor: `<EuiSwitch @bind-Checked="notify" AriaLabel="Email notifications" />
<EuiSwitch @bind-Checked="english" Variant="SwitchVariant.Segmented" CheckedChildren="EN" UnCheckedChildren="ID" />

@code {
    bool notify = true;
    bool english;
}`,
  },
  tooltip: {
    html: `<eui-tooltip title="Approve this request">
  <eui-button type="primary">Approve</eui-button>
</eui-tooltip>
<eui-tooltip placement="bottom" color="danger" trigger="click">
  <span slot="title">Budget <b>92%</b> used</span>
  <eui-button>Budget</eui-button>
</eui-tooltip>`,
    js: `document.querySelector('eui-tooltip').addEventListener('open-change', (e) => console.log(e.detail.open));`,
    vue: `<EuiTooltip title="Approve this request">
  <EuiButton type="primary">Approve</EuiButton>
</EuiTooltip>
<EuiTooltip v-model:open="hint" placement="bottom" color="danger">
  <template #title>Budget <b>92%</b> used</template>
  <EuiButton>Budget</EuiButton>
</EuiTooltip>

<script setup>
import { ref } from 'vue';
const hint = ref(false);
</script>`,
    blazor: `<EuiTooltip Title="Approve this request">
    <EuiButton Type="ButtonType.Primary">Approve</EuiButton>
</EuiTooltip>
<EuiTooltip @bind-Open="hint" Placement="TooltipPlacement.Bottom" Color="red">
    <TitleContent>Budget <b>92%</b> used</TitleContent>
    <ChildContent><EuiButton>Budget</EuiButton></ChildContent>
</EuiTooltip>

@code {
    bool hint;
}`,
  },
  dropdown: {
    html: `<eui-dropdown trigger="click" menu='[{"key":"edit","label":"Edit","icon":"pencil"},{"key":"more","label":"Export","children":[{"key":"pdf","label":"PDF"},{"key":"xlsx","label":"Excel"}]},{"type":"divider"},{"key":"delete","label":"Delete","danger":true}]'>
  <eui-button icon="chevron-down">Actions</eui-button>
</eui-dropdown>
<eui-dropdown-button type="primary" menu='[{"key":"draft","label":"Save as draft"},{"key":"template","label":"Save as template"}]'>
  Submit PO-0012
</eui-dropdown-button>`,
    js: `document.querySelector('eui-dropdown').addEventListener('select', (e) => console.log(e.detail.key, e.detail.keyPath));
document.querySelector('eui-dropdown-button').addEventListener('click', () => console.log('submit'));`,
    vue: `<EuiDropdown :menu="actions" trigger="click" v-model:open="open" @select="(d) => run(d.key)">
  <EuiButton icon="chevron-down">Actions</EuiButton>
</EuiDropdown>
<EuiDropdownButton type="primary" :menu="saveAs" @click="submit" @select="(d) => run(d.key)">Submit PO-0012</EuiDropdownButton>

<script setup>
import { ref } from 'vue';
const open = ref(false);
const actions = [{ key: 'edit', label: 'Edit', icon: 'pencil' }, { type: 'divider' }, { key: 'delete', label: 'Delete', danger: true }];
const saveAs = [{ key: 'draft', label: 'Save as draft' }, { key: 'template', label: 'Save as template' }];
const run = (key) => { /* ... */ };
const submit = () => { /* ... */ };
</script>`,
    blazor: `<EuiDropdown Menu="actions" Trigger="DropdownTrigger.Click" @bind-Open="open" OnSelect="Run">
    <EuiButton Icon="chevron-down">Actions</EuiButton>
</EuiDropdown>
<EuiDropdownButton Type="ButtonType.Primary" Menu="saveAs" OnClick="Submit" OnSelect="Run">Submit PO-0012</EuiDropdownButton>

@code {
    bool open;
    DropdownItem[] actions = [new("edit", "Edit") { Icon = "pencil" }, DropdownItem.Divider(), new("delete", "Delete") { Danger = true }];
    DropdownItem[] saveAs = [new("draft", "Save as draft"), new("template", "Save as template")];
    void Run(DropdownSelectEventArgs e) { /* e.Key, e.KeyPath, e.Item */ }
    void Submit() { }
}`,
  },
  popover: {
    html: `<eui-popover title="PR-0012" content="Office chairs, 12 units">
  <eui-button>Details</eui-button>
</eui-popover>
<eui-popover trigger="click" placement="bottomLeft">
  <span slot="title">Vendor</span>
  <div slot="content">PT Sinar Maju Abadi <a href="/vendors/12">Open</a></div>
  <eui-button>Vendor</eui-button>
</eui-popover>`,
    js: `document.querySelector('eui-popover').addEventListener('open-change', (e) => console.log(e.detail.open));`,
    vue: `<EuiPopover title="PR-0012" content="Office chairs, 12 units">
  <EuiButton>Details</EuiButton>
</EuiPopover>
<EuiPopover v-model:open="vendor" trigger="click" placement="bottomLeft">
  <template #title>Vendor</template>
  <template #content>PT Sinar Maju Abadi <a href="/vendors/12">Open</a></template>
  <EuiButton>Vendor</EuiButton>
</EuiPopover>

<script setup>
import { ref } from 'vue';
const vendor = ref(false);
</script>`,
    blazor: `<EuiPopover Title="PR-0012">
    <Content>Office chairs, 12 units</Content>
    <ChildContent><EuiButton>Details</EuiButton></ChildContent>
</EuiPopover>
<EuiPopover @bind-Open="vendor" Trigger="PopoverTrigger.Click" Placement="TooltipPlacement.BottomLeft">
    <TitleContent>Vendor</TitleContent>
    <Content>PT Sinar Maju Abadi <a href="/vendors/12">Open</a></Content>
    <ChildContent><EuiButton>Vendor</EuiButton></ChildContent>
</EuiPopover>

@code {
    bool vendor;
}`,
  },
  popconfirm: {
    html: `<eui-popconfirm title="Delete this draft?" description="PR-0012 will be removed." ok-text="Delete" ok-button-props='{"danger":true}'>
  <eui-button danger>Delete</eui-button>
</eui-popconfirm>`,
    js: `const pop = document.querySelector('eui-popconfirm');
// a promise keeps OK loading until it settles; a rejection keeps the bubble open
pop.onConfirm = () => fetch('/api/drafts/PR-0012', { method: 'DELETE' });
pop.addEventListener('cancel', () => console.log('kept'));`,
    vue: `<EuiPopconfirm title="Delete this draft?" description="PR-0012 will be removed." ok-text="Delete" :ok-button-props="{ danger: true }" @confirm="remove" @cancel="kept">
  <EuiButton danger>Delete</EuiButton>
</EuiPopconfirm>

<script setup>
// @confirm gets the click event; a returned promise keeps OK loading until it settles
const remove = () => fetch('/api/drafts/PR-0012', { method: 'DELETE' });
const kept = () => console.log('kept');
</script>`,
    blazor: `<EuiPopconfirm Title="Delete this draft?" Description="PR-0012 will be removed." OkText="Delete"
               OkButtonProps="new() { Danger = true }" OnConfirm="DeleteAsync" OnCancel="Kept">
    <EuiButton Danger>Delete</EuiButton>
</EuiPopconfirm>

@code {
    // the OK button spins until the task completes; then the bubble closes
    async Task DeleteAsync() => await Http.DeleteAsync("api/drafts/PR-0012");
    void Kept() { }
}`,
  },
  spin: {
    html: `<eui-spin></eui-spin>
<eui-spin tip="Loading orders" delay="300">
  <div class="p-6">Order list</div>
</eui-spin>`,
    js: `const spin = document.querySelector('eui-spin[tip]');
spin.spinning = true;
await loadOrders();
spin.spinning = false;`,
    vue: `<EuiSpin :spinning="loading" tip="Loading orders" :delay="300">
  <div class="p-6">Order list</div>
</EuiSpin>
<EuiSpin fullscreen :spinning="saving" tip="Saving" />`,
    blazor: `<EuiSpin Spinning="loading" Tip="Loading orders" Delay="300">
    <div class="p-6">Order list</div>
</EuiSpin>
<EuiSpin Fullscreen Spinning="saving" Tip="Saving" />

@code {
    bool loading = true, saving;
}`,
  },
  empty: {
    html: `<eui-empty></eui-empty>
<eui-empty image="simple" description="No purchase requests"></eui-empty>
<eui-empty description="No vendors yet">
  <eui-button type="primary">Add vendor</eui-button>
</eui-empty>`,
    vue: `<EuiEmpty />
<EuiEmpty image="simple" description="No purchase requests" />
<EuiEmpty description="No vendors yet">
  <EuiButton type="primary" @click="addVendor">Add vendor</EuiButton>
</EuiEmpty>`,
    blazor: `<EuiEmpty />
<EuiEmpty Image="EmptyImage.Simple" Description="No purchase requests" />
<EuiEmpty Description="No vendors yet">
    <EuiButton Type="ButtonType.Primary" OnClick="AddVendor">Add vendor</EuiButton>
</EuiEmpty>

@code {
    void AddVendor() { }
}`,
  },
  pagination: {
    html: `<eui-pagination total="230" page-size="20" show-size-changer show-quick-jumper></eui-pagination>
<eui-pagination simple total="120"></eui-pagination>
<eui-pagination total="230" show-total="{from}-{to} of {total} orders"></eui-pagination>`,
    js: `const pager = document.querySelector('eui-pagination');
pager.showTotal = (total, [from, to]) => \`\${from}-\${to} of \${total} orders\`;
pager.addEventListener('change', (e) => loadPage(e.detail.current, e.detail.pageSize));`,
    vue: `<EuiPagination v-model:current="page" v-model:pageSize="size" :total="230" show-size-changer show-quick-jumper />

<script setup>
import { ref } from 'vue';
const page = ref(1);
const size = ref(20);
</script>`,
    blazor: `<EuiPagination @bind-Current="page" @bind-PageSize="size" Total="230" ShowSizeChanger="true" ShowQuickJumper />
<EuiPagination Total="230" ShowTotal="@((total, range) => $"{range.From}-{range.To} of {total} orders")" />

@code {
    int page = 1, size = 20;
}`,
  },
  form: {
    html: `<eui-form layout="vertical" initial-values='{"vendor":"PT Alfa Jaya"}' dirty-guard>
  <eui-form-item name="vendor" label="Vendor" rules='[{"required":true}]'>
    <eui-input></eui-input>
  </eui-form-item>
  <eui-form-item name="email" label="Email" rules='[{"required":true},{"type":"email"}]' extra="We send the PO here">
    <eui-input></eui-input>
  </eui-form-item>
  <eui-form-item name="delivery" label="Delivery date" tooltip="Leave empty for the earliest date">
    <eui-date-picker></eui-date-picker>
  </eui-form-item>
  <eui-button type="primary" html-type="submit">Save</eui-button>
</eui-form>`,
    js: `const form = document.querySelector('eui-form');
// after validation passes; waitUntil keeps the form busy (submit ignored, button loading) until the save settles
form.addEventListener('finish', (e) => e.detail.waitUntil(save(e.detail.values)));
form.addEventListener('finish-failed', (e) => console.log(e.detail.errorFields));
// a validator is a function, so it is a property
form.querySelector('eui-form-item[name="vendor"]').rules = [{ required: true }, { validator: async (rule, value) => { if (await isBlocked(value)) throw new Error('Vendor is blocked'); } }];
await form.validate(); // resolves with the values, rejects with { values, errorFields }
form.resetFields();`,
    vue: `<EuiForm ref="form" v-model="order" layout="vertical" @finish="save">
  <EuiFormItem name="vendor" label="Vendor" :rules="[{ required: true }]">
    <EuiInput />
  </EuiFormItem>
  <EuiFormItem name="email" label="Email" :rules="[{ required: true }, { type: 'email' }]" extra="We send the PO here">
    <EuiInput />
  </EuiFormItem>
  <EuiButton type="primary" html-type="submit">Save</EuiButton>
</EuiForm>

<script setup>
import { ref } from 'vue';
const form = ref(null); // form.value.validate(), form.value.resetFields()
const order = ref({ vendor: 'PT Alfa Jaya', email: '' });
const save = (values) => { /* ... */ };
</script>`,
    blazor: `<EuiForm Model="order" OnValidSubmit="Save" Layout="FormLayout.Vertical">
    <DataAnnotationsValidator />
    <EuiFormItem Label="Vendor" For="() => order.Vendor">
        <EuiInput @bind-Value="order.Vendor" />
    </EuiFormItem>
    <EuiFormItem Label="Email" For="() => order.Email" Extra="We send the PO here">
        <EuiInput @bind-Value="order.Email" />
    </EuiFormItem>
    <EuiButton Type="ButtonType.Primary" HtmlType="ButtonHtmlType.Submit">Save</EuiButton>
</EuiForm>

@code {
    OrderForm order = new();
    void Save() { /* ... */ }

    class OrderForm
    {
        [Required] public string? Vendor { get; set; }
        [Required, EmailAddress] public string? Email { get; set; }
    }
}`,
  },
  steps: {
    html: `<eui-steps current="1" items='[{"title":"Request"},{"title":"Approval","description":"Manager"},{"title":"Order"}]'></eui-steps>
<eui-steps clickable type="numbered" direction="vertical" current="0" items='[{"title":"Request"},{"title":"Approval"},{"title":"Order","icon":"truck"}]'></eui-steps>`,
    js: `const steps = document.querySelector('eui-steps[clickable]');
steps.addEventListener('change', (e) => console.log('step', e.detail.current));`,
    vue: `<EuiSteps v-model:current="step" :items="items" type="numbered" />

<script setup>
import { ref } from 'vue';
const step = ref(1);
const items = [{ title: 'Request' }, { title: 'Approval', description: 'Manager' }, { title: 'Order', icon: 'truck' }];
</script>`,
    blazor: `<EuiSteps Items="steps" @bind-Current="step" Type="StepsType.Numbered" />

@code {
    int step = 1;
    StepItem[] steps = [new("Request"), new("Approval") { Description = "Manager" }, new("Order") { Icon = "truck" }];
}`,
  },
  breadcrumb: {
    html: `<eui-breadcrumb items='[{"title":"Home","href":"/","icon":"house"},{"title":"Purchasing","href":"/purchasing"},{"title":"PR-2026-0012"}]'></eui-breadcrumb>`,
    js: `const trail = document.querySelector('eui-breadcrumb');
trail.addEventListener('navigate', (e) => {
  e.preventDefault(); // let the router take over
  router.push(e.detail.href);
});`,
    vue: `<EuiBreadcrumb :items="trail" @navigate="(detail, event) => { event.preventDefault(); router.push(detail.href); }" />

<script setup>
const trail = [{ title: 'Home', href: '/', icon: 'house' }, { title: 'Purchasing', href: '/purchasing' }, { title: 'PR-2026-0012' }];
</script>`,
    blazor: `<EuiBreadcrumb Items="trail" />

@code {
    BreadcrumbItem[] trail = [new("Home") { Href = "/", Icon = "house" }, new("Purchasing") { Href = "purchasing" }, new("PR-2026-0012")];
}`,
  },
};

/** For components without a Web Component / Blazor version yet: what to use instead (MCP answers). */
export const NEAREST = {
  currencyinput: { to: 'input', how: { id: '`<eui-input inputmode="decimal" prefix="Rp">` / `<EuiInput InputMode="decimal" Prefix="Rp">`', en: '`<eui-input inputmode="decimal" prefix="Rp">` / `<EuiInput InputMode="decimal" Prefix="Rp">`' } },
  timepicker: { to: 'datepicker', how: { id: '`<eui-date-picker picker="time">` / `<EuiDatePicker Picker="DatePickerMode.Time">`', en: '`<eui-date-picker picker="time">` / `<EuiDatePicker Picker="DatePickerMode.Time">`' } },
  autocomplete: { to: 'select', how: { id: '`<eui-select show-search>` / `<EuiSelect ShowSearch>`', en: '`<eui-select show-search>` / `<EuiSelect ShowSearch>`' } },
  taginput: { to: 'select', how: { id: '`<eui-select mode="multiple">` / `<EuiSelect Multiple>`', en: '`<eui-select mode="multiple">` / `<EuiSelect Multiple>`' } },
  reasonmodal: { to: 'modal', how: { id: '`<eui-modal>` berisi `<eui-textarea>` / `<EuiModal>` berisi `<EuiTextarea>`', en: '`<eui-modal>` holding an `<eui-textarea>` / `<EuiModal>` holding an `<EuiTextarea>`' } },
};

/** Conventions shared by every <eui-*> element (and, through them, the Blazor components). */
export const CONVENTIONS = [
  {
    title: { id: 'Atribut kebab-case, properti camelCase', en: 'Kebab-case attributes, camelCase properties' },
    text: {
      id: 'Setiap prop bisa ditulis sebagai atribut (`allow-clear`, `html-type`, `ok-text`) atau diisi sebagai properti dari JavaScript (`allowClear`, `htmlType`, `okText`). Nama dan nilainya sama dengan versi React. Properti dari JavaScript menang atas atribut.',
      en: 'Every prop is an attribute (`allow-clear`, `html-type`, `ok-text`) and a JavaScript property (`allowClear`, `htmlType`, `okText`), with the same names and values as the React version. A property set from JavaScript wins over the attribute.',
    },
  },
  {
    title: { id: 'Data sebagai atribut JSON', en: 'Data as JSON attributes' },
    text: {
      id: 'Prop berisi data (`options`, `columns`, `data-source`, `items`, `tools`, `theme`, `class-names`) menerima teks JSON di atribut, jadi bisa langsung ditulis dari server (Razor, Blade, Django). Dari JavaScript, isi propertinya dengan objek biasa.',
      en: 'Data props (`options`, `columns`, `data-source`, `items`, `tools`, `theme`, `class-names`) take a JSON string attribute, so the server can write them (Razor, Blade, Django). From JavaScript, set the property to a plain object.',
    },
  },
  {
    title: { id: 'Fungsi hanya lewat properti', en: 'Functions only as properties' },
    text: {
      id: 'Fungsi (mis. `render` kolom tabel, `onRow`, `optionRender`, `cellRender`) tidak bisa ditulis di atribut. Isi lewat properti dari JavaScript. Dari atribut JSON, kolom tabel menampilkan nilai apa adanya.',
      en: 'Functions (a table column `render`, `onRow`, `optionRender`, `cellRender`) cannot be attributes. Set them as JavaScript properties. From a JSON attribute a table column shows its plain value.',
    },
  },
  {
    title: { id: 'Event berupa CustomEvent dengan detail', en: 'Events are CustomEvents with a detail' },
    text: {
      id: 'Nama event kebab-case (`change`, `open-change`, `row-click`, `press-enter`) dan datanya ada di `event.detail` (mis. `e.detail.value`). Event `input` / `change` asli dari field di dalam elemen tidak keluar, jadi yang Anda terima selalu milik elemen itu. Event seperti `close`, `ok`, `cancel` bisa dibatalkan dengan `preventDefault()`.',
      en: 'Event names are kebab-case (`change`, `open-change`, `row-click`, `press-enter`) and the data is in `event.detail` (e.g. `e.detail.value`). The native `input` / `change` events of the inner field do not leave the element, so what you get is always the element\'s own. Events such as `close`, `ok`, `cancel` can be cancelled with `preventDefault()`.',
    },
  },
  {
    title: { id: 'Isi bernama lewat slot="..."', en: 'Named content through slot="..."' },
    text: {
      id: 'Anak elemen menjadi isi utama; anak dengan `slot="title"`, `slot="extra"`, `slot="footer"`, `slot="actions"` dan seterusnya masuk ke bagiannya. Isinya boleh dari framework apa pun (komponen Angular, Vue, Svelte, Blazor): elemen tidak memakai shadow DOM, dan perubahan dari framework tetap diikuti.',
      en: 'Children become the main content; children with `slot="title"`, `slot="extra"`, `slot="footer"`, `slot="actions"` and so on go to that part. The content can come from any framework (Angular, Vue, Svelte, Blazor components): the elements use no shadow DOM and follow the framework\'s later changes.',
    },
  },
  {
    title: { id: 'class dan style menuju bagian root', en: 'class and style go to the root part' },
    text: {
      id: 'Elemen <eui-*> sendiri tidak memakan tempat (`display: contents`). `class` dan `style` yang Anda tulis di elemen disalin ke bagian root-nya, jadi `<eui-button class="w-full">` bekerja seperti `className` di React, juga saat framework mengubah class belakangan.',
      en: 'The <eui-*> host takes no room itself (`display: contents`). The `class` and `style` you write on it are copied to its root part, so `<eui-button class="w-full">` works like `className` in React, also when a framework changes the class later.',
    },
  },
  {
    title: { id: 'classNames, styles, dan data-slot', en: 'classNames, styles and data-slot' },
    text: {
      id: 'Bagian dalam diatur dengan `class-names` / `styles` (JSON per bagian, nama bagian sama dengan React), dan setiap bagian punya `data-slot` (mis. `data-slot="button-icon"`) untuk CSS sendiri.',
      en: 'Inner parts are styled with `class-names` / `styles` (JSON per part, the same part names as React), and every part carries `data-slot` (e.g. `data-slot="button-icon"`) for your own CSS.',
    },
  },
  {
    title: { id: 'configure() dan <eui-config-provider>', en: 'configure() and <eui-config-provider>' },
    text: {
      id: '`configure({ theme, components, locale, componentSize })` mengatur seluruh aplikasi; `<eui-config-provider theme=\'...\' components=\'...\'>` mengatur satu bagian halaman (popup di dalamnya ikut). Urutan menang: atribut di elemen, lalu provider terdekat, lalu `configure()`.',
      en: '`configure({ theme, components, locale, componentSize })` sets the whole app; `<eui-config-provider theme=\'...\' components=\'...\'>` sets one part of the page (its popups too). What wins: the element\'s own attributes, then the nearest provider, then `configure()`.',
    },
  },
  {
    title: { id: 'Aman untuk CSP ketat dan SSR', en: 'Strict CSP and SSR safe' },
    text: {
      id: 'Elemen tidak membuat HTML dari teks, tidak memakai `eval`, dan tidak menulis atribut `style`, jadi jalan dengan Content Security Policy ketat. Mengimpor paketnya di server (SSR: Nuxt, SvelteKit, Angular SSR, Next.js) aman: elemen baru didaftarkan saat ada browser.',
      en: 'The elements never build HTML from strings, use no `eval` and write no `style` attributes, so they run under a strict Content Security Policy. Importing the package on the server (SSR: Nuxt, SvelteKit, Angular SSR, Next.js) is safe: the elements register only when there is a browser.',
    },
  },
  {
    title: { id: 'Tema dan mode gelap', en: 'Theme and dark mode' },
    text: {
      id: 'Warna, sudut, dan jarak memakai tema yang sama dengan React (variabel CSS dari paket core). Mode gelap aktif dengan class `dark` di `<html>`. Untuk mengganti warna pakai `configure({ theme })`, `<eui-config-provider theme>`, atau CSS dari halaman Pembuat Tema.',
      en: 'Colors, radius and spacing use the same theme as React (CSS variables from the core package). Dark mode turns on with the `dark` class on `<html>`. Change colors with `configure({ theme })`, `<eui-config-provider theme>` or the CSS from the Theme Builder page.',
    },
  },
];

/** Security notes for apps that use the elements / Blazor components. */
export const SECURITY = [
  {
    id: 'Atribut berisi URL (mis. `href` tombol) disaring: alamat `javascript:` dan sejenisnya diblokir, jadi data dari pengguna tidak bisa menjalankan skrip lewat link.',
    en: 'URL attributes (e.g. a button `href`) are filtered: `javascript:` and similar addresses are blocked, so user data cannot run script through a link.',
  },
  {
    id: 'Ekspor CSV menetralkan rumus: teks yang diawali `=`, `+`, `-`, `@` tidak dijalankan sebagai rumus saat dibuka di aplikasi spreadsheet.',
    en: 'CSV export neutralises formulas: text starting with `=`, `+`, `-`, `@` does not run as a formula when opened in a spreadsheet app.',
  },
  {
    id: 'Semua data yang dikirim ke elemen (baris tabel, opsi select) tertulis di halaman dan bisa dilihat siapa pun yang membukanya. Kirim view model berisi kolom yang ditampilkan saja; harga pokok, catatan internal, dan data rahasia lain jangan ikut.',
    en: 'All data given to the elements (table rows, select options) is written into the page and visible to anyone who opens it. Pass a view model with only the shown fields; cost prices, internal notes and other confidential fields must stay out.',
  },
  {
    id: 'Blazor: `EuiTable` dan `EuiSelect` mencari baris / opsi berdasarkan key di server, jadi `OnRowClick`, `OnSelectionChange`, dan `OnChange` memberi objek milik server, bukan salinan dari browser (yang bisa dipalsukan). Key yang tidak dikenal dibuang.',
    en: 'Blazor: `EuiTable` and `EuiSelect` look rows / options up by key on the server, so `OnRowClick`, `OnSelectionChange` and `OnChange` give your server-side objects, not the browser\'s copies (which can be forged). Unknown keys are dropped.',
  },
  {
    id: 'Isi atribut JSON dari server dengan encoder bawaan framework (`@Json.Serialize`, `@json`, autoescape Django), jangan dirangkai sendiri dari teks.',
    en: 'Write JSON attributes from the server with the framework\'s own encoder (`@Json.Serialize`, `@json`, Django autoescape), never by joining strings yourself.',
  },
];

const NPMRC = `# .npmrc in the app folder
@klaveriuzent:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=\${GITHUB_TOKEN}`;

export const NPMRC_NOTE = {
  id: 'Paket ada di GitHub Packages. `GITHUB_TOKEN` adalah token GitHub dengan izin `read:packages` (wajib walaupun repo publik).',
  en: 'The packages live on GitHub Packages. `GITHUB_TOKEN` is a GitHub token with the `read:packages` scope (required even though the repository is public).',
};

const WC_INSTALL = `${NPMRC}

npm install @klaveriuzent/essential-ui-wc`;

const WC_IMPORT = `// main.ts / main.js: registers every <eui-*> element
import '@klaveriuzent/essential-ui-wc';
import '@klaveriuzent/essential-ui-wc/style.css';
// Tailwind v4 app instead of style.css, in the main CSS:
//   @import "tailwindcss";
//   @import "@klaveriuzent/essential-ui-wc/tailwind.css";`;

/**
 * Setup and a minimal working example per stack. `pkg` = id in PACKAGES. `cheat` = the binding rules in
 * one line each (also used by the MCP server next to a component's element markup).
 * Each step: { text: { id, en }, code?, lang? }.
 */
export const GUIDES = {
  react: {
    title: 'React',
    pkg: 'react',
    install: `${NPMRC}

npm install @klaveriuzent/essential-ui`,
    steps: [
      {
        text: { id: 'Muat CSS sekali di `main.jsx` (aplikasi tanpa Tailwind):', en: 'Load the CSS once in `main.jsx` (app without Tailwind):' },
        code: `import '@klaveriuzent/essential-ui/style.css';`,
        lang: 'js',
      },
      {
        text: { id: 'Atau, aplikasi dengan Tailwind v4, di CSS utama:', en: 'Or, in a Tailwind v4 app, in the main CSS:' },
        code: `@import "tailwindcss";
@import "@klaveriuzent/essential-ui/tailwind.css";`,
        lang: 'css',
      },
      {
        text: { id: 'Pakai komponennya:', en: 'Use the components:' },
        code: `import { Button, Card, Table } from '@klaveriuzent/essential-ui';

const rows = [{ no: 'PO-001', vendor: 'PT Alfa Jaya' }, { no: 'PO-002', vendor: 'CV Beta Mandiri' }];

export default function Orders() {
  return (
    <Card title="Purchase orders" extra={<Button type="primary">New</Button>}>
      <Table rowKey="no" dataSource={rows} columns={[{ title: 'Number', dataIndex: 'no' }, { title: 'Vendor', dataIndex: 'vendor' }]} />
    </Card>
  );
}`,
        lang: 'jsx',
      },
      {
        text: { id: 'Preact: pakai paket React lewat `preact/compat`, mis. di `vite.config.js`:', en: 'Preact: use the React package through `preact/compat`, e.g. in `vite.config.js`:' },
        code: `resolve: { alias: { react: 'preact/compat', 'react-dom': 'preact/compat', 'react/jsx-runtime': 'preact/jsx-runtime' } }`,
        lang: 'js',
      },
    ],
    notes: [
      { id: 'React dan React DOM 19 tidak ikut dibundel: aplikasi memasangnya sendiri, jadi hanya ada satu salinan React.', en: 'React and React DOM 19 are not bundled: the app installs them itself, so there is only one copy of React.' },
      { id: 'Semua komponen, tabel props, dan contohnya ada di halaman komponen di situs ini.', en: 'Every component, its props table and examples are on the component pages of this site.' },
    ],
  },

  html: {
    title: { id: 'HTML biasa (tanpa bundler)', en: 'Plain HTML (no bundler)' },
    pkg: 'wc',
    install: `${WC_INSTALL}

# then copy the two prebuilt files to your static folder, e.g. public/vendor/essential-ui-wc/
#   node_modules/@klaveriuzent/essential-ui-wc/dist/essential-ui-wc.js
#   node_modules/@klaveriuzent/essential-ui-wc/dist/style.css`,
    steps: [
      {
        text: {
          id: 'Satu file JavaScript (semua elemen beserta intinya) dan satu file CSS. Tidak perlu bundler:',
          en: 'One JavaScript file (every element plus the core) and one CSS file. No bundler needed:',
        },
        code: `<!doctype html>
<html lang="id">
<head>
  <meta charset="utf-8">
  <link rel="stylesheet" href="/vendor/essential-ui-wc/style.css">
  <script type="module" src="/vendor/essential-ui-wc/essential-ui-wc.js"></script>
</head>
<body>
  <form method="post" action="/requests">
    <eui-input name="vendor" placeholder="Vendor name" required></eui-input>
    <eui-select name="unit" options='[{"value":"pcs","label":"Pieces"},{"value":"box","label":"Box"}]'></eui-select>
    <eui-date-picker name="neededBy"></eui-date-picker>
    <eui-button html-type="submit" type="primary">Save</eui-button>
  </form>
  <script type="module" src="/js/requests.js"></script>
</body>
</html>`,
        lang: 'html',
      },
      {
        text: { id: 'Event dan pengaturan dari file JavaScript sendiri (`/js/requests.js`):', en: 'Events and settings from your own JavaScript file (`/js/requests.js`):' },
        code: `import { configure } from '/vendor/essential-ui-wc/essential-ui-wc.js';

configure({ theme: { primary: '#7c3aed' } });
document.querySelector('eui-select[name="unit"]').addEventListener('change', (e) => {
  console.log('unit', e.detail.value);
});`,
        lang: 'js',
      },
    ],
    notes: [
      { id: 'HTMX dan Alpine.js: elemen yang disisipkan dari server langsung hidup; dengarkan event-nya seperti biasa (`@change="unit = $event.detail.value"` di Alpine).', en: 'HTMX and Alpine.js: elements swapped in from the server come alive at once; listen to their events as usual (`@change="unit = $event.detail.value"` in Alpine).' },
      { id: 'PHP biasa: tulis data JSON dengan `htmlspecialchars(json_encode($data), ENT_QUOTES)` di atribut.', en: 'Plain PHP: write JSON data with `htmlspecialchars(json_encode($data), ENT_QUOTES)` in the attribute.' },
    ],
    cheat: [
      'Attributes: kebab-case (`allow-clear`, `html-type`); JSON for data (`options=\'[...]\'`).',
      'Properties from JS: camelCase objects / functions (`el.options = [...]`, `el.columns[0].render = fn`).',
      'Events: `el.addEventListener(\'change\', (e) => e.detail.value)`.',
      'Forms: fields with `name` post natively; a range picker posts the name twice.',
    ],
  },

  'web-components': {
    title: { id: 'Web Components lewat bundler (Vite dan lainnya)', en: 'Web Components with a bundler (Vite and others)' },
    pkg: 'wc',
    install: WC_INSTALL,
    steps: [
      {
        text: { id: 'Impor sekali di titik masuk aplikasi. Bisa juga satu elemen saja, mis. `@klaveriuzent/essential-ui-wc/button.js`:', en: 'Import once in the app entry. One element alone works too, e.g. `@klaveriuzent/essential-ui-wc/button.js`:' },
        code: WC_IMPORT,
        lang: 'js',
      },
      {
        text: { id: 'Pakai elemennya di HTML / template, dan atur dari JavaScript:', en: 'Use the elements in HTML / templates, and drive them from JavaScript:' },
        code: `import { configure } from '@klaveriuzent/essential-ui-wc';

configure({ theme: { primary: '#7c3aed' }, componentSize: 'small' });

const select = document.createElement('eui-select');
select.options = [{ value: 'alfa', label: 'PT Alfa Jaya' }, { value: 'beta', label: 'CV Beta Mandiri' }];
select.addEventListener('change', (e) => console.log(e.detail.value));
document.querySelector('#vendor-field').append(select);`,
        lang: 'js',
      },
    ],
    notes: [
      { id: 'TypeScript: tipe ada di paketnya (`EuiButton`, `EuiSelect`, ...), dan `document.querySelector(\'eui-select\')` langsung bertipe.', en: 'TypeScript: types ship with the package (`EuiButton`, `EuiSelect`, ...), and `document.querySelector(\'eui-select\')` is typed.' },
      { id: 'Solid, Qwik, Lit: tulis elemennya di JSX / template seperti tag HTML biasa; isi data lewat properti (Solid: `prop:options={...}`), event lewat `on:change` / `addEventListener`.', en: 'Solid, Qwik, Lit: write the elements in JSX / templates like plain HTML tags; set data through properties (Solid: `prop:options={...}`), events through `on:change` / `addEventListener`.' },
    ],
    cheat: [
      'Attributes: kebab-case; properties: camelCase (objects and functions only as properties).',
      'Events: CustomEvent, data in `e.detail`.',
      'Content: children, plus `slot="title"`, `slot="extra"`, `slot="footer"`, ...',
    ],
  },

  aspnet: {
    title: 'ASP.NET Razor Pages / MVC',
    pkg: 'wc',
    install: `${WC_INSTALL}

# copy the prebuilt files to wwwroot (or with your own copy step):
#   node_modules/@klaveriuzent/essential-ui-wc/dist/essential-ui-wc.js -> wwwroot/lib/essential-ui-wc/
#   node_modules/@klaveriuzent/essential-ui-wc/dist/style.css         -> wwwroot/lib/essential-ui-wc/`,
    steps: [
      {
        text: { id: 'Di `Pages/Shared/_Layout.cshtml` (atau `Views/Shared/_Layout.cshtml` untuk MVC), di dalam `<head>`:', en: 'In `Pages/Shared/_Layout.cshtml` (or `Views/Shared/_Layout.cshtml` for MVC), inside `<head>`:' },
        code: `<link rel="stylesheet" href="~/lib/essential-ui-wc/style.css" asp-append-version="true" />
<script type="module" src="~/lib/essential-ui-wc/essential-ui-wc.js" asp-append-version="true"></script>`,
        lang: 'html',
      },
      {
        text: {
          id: 'Form biasa: `<eui-input name>` dan `<eui-select name>` menyimpan nilainya di field form asli, jadi post biasa dan model binding langsung jalan. Range picker mengirim nama yang sama dua kali (awal lalu akhir) â†’ `string[]`:',
          en: 'A plain form: `<eui-input name>` and `<eui-select name>` keep their value in real form fields, so a normal post and model binding just work. The range picker posts its name twice (start, then end) â†’ `string[]`:',
        },
        code: `@page
@model NewRequestModel

<form method="post">
    <eui-input name="Vendor" placeholder="Vendor name" required></eui-input>
    <eui-select name="Unit" options='@Json.Serialize(Model.Units)'></eui-select>
    <eui-range-picker name="Period" presets></eui-range-picker>
    <eui-button html-type="submit" type="primary">Save</eui-button>
</form>`,
        lang: 'razor',
      },
      {
        text: { id: 'PageModel-nya:', en: 'Its PageModel:' },
        code: `public class NewRequestModel : PageModel
{
    [BindProperty] public string? Vendor { get; set; }
    [BindProperty] public string? Unit { get; set; }
    [BindProperty] public string[] Period { get; set; } = [];   // ["2026-01-01", "2026-01-31"]

    public object[] Units { get; } =
    [
        new { value = "pcs", label = "Pieces" },
        new { value = "box", label = "Box" },
    ];

    public IActionResult OnPost()
    {
        if (!ModelState.IsValid) return Page();
        // Period[0] = start, Period[1] = end ('YYYY-MM-DD'), both empty when no range was picked
        return RedirectToPage("Index");
    }
}`,
        lang: 'csharp',
      },
    ],
    notes: [
      { id: '`@Json.Serialize` memakai camelCase dan meng-escape tanda kutip, jadi aman di atribut ber-kutip tunggal.', en: '`@Json.Serialize` uses camelCase and escapes quotes, so it is safe in a single-quoted attribute.' },
      { id: 'Token antiforgery tetap ditambahkan otomatis oleh tag helper `<form method="post">`.', en: 'The antiforgery token is still added automatically by the `<form method="post">` tag helper.' },
      { id: 'Modal dan drawer pindah ke `<body>` saat dibuka: taruh `<form>` di dalam modal, atau beri field atribut `form="id-form"`.', en: 'Modals and drawers move to `<body>` when open: put the `<form>` inside the modal, or give fields a `form="form-id"` attribute.' },
      { id: 'Butuh komponen bertipe C#? Pakai Blazor (`Klaveriuzent.EssentialUI.Blazor`).', en: 'Want typed C# components? Use Blazor (`Klaveriuzent.EssentialUI.Blazor`).' },
    ],
    cheat: [
      'Write elements in .cshtml; JSON data with `options=\'@Json.Serialize(Model.Items)\'`.',
      'Fields with `name` post with the form; a range picker posts `name` twice â†’ `string[]`.',
    ],
  },

  blazor: {
    title: 'Blazor',
    pkg: 'blazor',
    install: `dotnet nuget add source "https://nuget.pkg.github.com/klaveriuzent/index.json" --name klaveriuzent --username <github-user> --password <token-with-read:packages>
dotnet add package Klaveriuzent.EssentialUI.Blazor`,
    steps: [
      {
        text: {
          id: '`Program.cs`: tidak ada service yang perlu didaftarkan. Cukup setup Blazor biasa dengan render mode yang Anda pakai:',
          en: '`Program.cs`: no services to register. The usual Blazor setup with the render modes you use is enough:',
        },
        code: `builder.Services.AddRazorComponents()
    .AddInteractiveServerComponents()        // InteractiveServer / Auto
    .AddInteractiveWebAssemblyComponents();  // InteractiveWebAssembly / Auto`,
        lang: 'csharp',
      },
      { text: { id: '`_Imports.razor`:', en: '`_Imports.razor`:' }, code: `@using EssentialUI.Blazor`, lang: 'razor' },
      {
        text: { id: '`App.razor` (atau halaman host), di dalam `<head>`:', en: '`App.razor` (or the host page), inside `<head>`:' },
        code: `<link rel="stylesheet" href="_content/Klaveriuzent.EssentialUI.Blazor/style.css" />
<!-- only needed for pages rendered statically (no interactivity); interactive pages load it by themselves -->
<script type="module" src="_content/Klaveriuzent.EssentialUI.Blazor/essential-ui-wc.js"></script>`,
        lang: 'html',
      },
      {
        text: { id: 'Halaman interaktif dengan `@bind`:', en: 'An interactive page with `@bind`:' },
        code: `@page "/requests/new"
@rendermode InteractiveServer

<EuiInput @bind-Value="vendor" Placeholder="Vendor name" AllowClear />
<EuiSelect Options="units" @bind-Value="unit" />
<EuiDatePicker @bind-Value="neededBy" />
<EuiRangePicker @bind-Value="period" ShowPresets />
<EuiButton Type="ButtonType.Primary" OnClick="Save">Save</EuiButton>

@code {
    string? vendor, unit, neededBy;
    DateRange? period;
    SelectOption[] units = [new("pcs", "Pieces"), new("box", "Box")];
    void Save() { /* vendor, unit, neededBy, period.Start, period.End */ }
}`,
        lang: 'razor',
      },
    ],
    notes: [
      {
        id: 'Render mode: static SSR (tanpa interaktivitas; field dengan `Name` ikut terkirim saat form di-post), InteractiveServer, InteractiveWebAssembly, dan Auto. `@bind-*` dan event (`OnClick`, `OnChange`) hanya jalan di mode interaktif.',
        en: 'Render modes: static SSR (no interactivity; fields with `Name` post with the form), InteractiveServer, InteractiveWebAssembly and Auto. `@bind-*` and events (`OnClick`, `OnChange`) only run in interactive modes.',
      },
      { id: 'Pilihan berupa enum (`ButtonType.Primary`, `TabsType.EditableCard`); isi bernama berupa `RenderFragment` (`Extra`, `Footer`, `Action`, ...).', en: 'Choices are enums (`ButtonType.Primary`, `TabsType.EditableCard`); named content is a `RenderFragment` (`Extra`, `Footer`, `Action`, ...).' },
      { id: 'Two-way binding: `@bind-Value`, `@bind-Values`, `@bind-Checked`, `@bind-ActiveKey`, `@bind-Collapsed`, `@bind-Open`, `@bind-SelectedRowKeys`.', en: 'Two-way binding: `@bind-Value`, `@bind-Values`, `@bind-Checked`, `@bind-ActiveKey`, `@bind-Collapsed`, `@bind-Open`, `@bind-SelectedRowKeys`.' },
      { id: '`EuiTable` / `EuiSelect` dengan tipe sendiri butuh JSON source-generated (`ItemTypeInfo="AppJson.Default.OrderRow"`), jadi aman untuk trimming dan AOT. Kirim view model, bukan entity database.', en: '`EuiTable` / `EuiSelect` with your own types need source-generated JSON (`ItemTypeInfo="AppJson.Default.OrderRow"`), so they are safe with trimming and AOT. Pass view models, not database entities.' },
      { id: 'Target: .NET 8 (LTS) dan .NET 10. Detail lengkap ada di README paket Blazor.', en: 'Targets: .NET 8 (LTS) and .NET 10. Full details are in the Blazor package README.' },
    ],
    cheat: [
      'Razor components `Eui*` with typed parameters; enums for choices.',
      'Two-way: `@bind-Value`, `@bind-Open`, `@bind-ActiveKey`, ...; events are `EventCallback<T>`.',
      'Named content: `RenderFragment` parameters (`Extra`, `Footer`, `Action`, `TitleContent`, ...).',
    ],
  },

  angular: {
    title: 'Angular',
    pkg: 'wc',
    install: WC_INSTALL,
    steps: [
      {
        text: { id: 'Impor elemennya di `main.ts`, dan CSS-nya di `angular.json` (`styles`) atau `styles.css`:', en: 'Import the elements in `main.ts`, and the CSS in `angular.json` (`styles`) or `styles.css`:' },
        code: `// main.ts
import '@klaveriuzent/essential-ui-wc';

// angular.json -> "styles": ["node_modules/@klaveriuzent/essential-ui-wc/dist/style.css", "src/styles.css"]`,
        lang: 'ts',
      },
      {
        text: {
          id: 'Tambahkan `CUSTOM_ELEMENTS_SCHEMA` di komponen yang memakai elemen <eui-*>. `[prop]` mengisi properti (cocok untuk objek dan array), `[attr.nama]` mengisi atribut. Event dibaca lewat `$any($event).detail`:',
          en: 'Add `CUSTOM_ELEMENTS_SCHEMA` to the components that use <eui-*> elements. `[prop]` sets a property (good for objects and arrays), `[attr.name]` sets an attribute. Read events through `$any($event).detail`:',
        },
        code: `import { Component, CUSTOM_ELEMENTS_SCHEMA } from '@angular/core';

@Component({
  selector: 'app-new-request',
  standalone: true,
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  template: \`
    <eui-input [value]="vendor" placeholder="Vendor name" allow-clear
               (input)="vendor = $any($event).detail.value"></eui-input>
    <eui-select [options]="units" [value]="unit" [attr.placeholder]="unitLabel"
                (change)="unit = $any($event).detail.value"></eui-select>
    <eui-modal [open]="confirmOpen" title="Save request?" (open-change)="confirmOpen = $any($event).detail.open"
               (ok)="save()">Save the request for {{ vendor }}?</eui-modal>
    <eui-button type="primary" (click)="confirmOpen = true">Save</eui-button>
  \`,
})
export class NewRequestComponent {
  vendor = '';
  unit: string | null = null;
  unitLabel = 'Unit';
  confirmOpen = false;
  units = [{ value: 'pcs', label: 'Pieces' }, { value: 'box', label: 'Box' }];
  save() { /* ... */ }
}`,
        lang: 'ts',
      },
    ],
    notes: [
      { id: '`ngModel` dan `formControlName` tidak didukung pada elemen <eui-*>: ikat `[value]` lalu perbarui dari `(input)` (setiap ketikan) atau `(change)` (saat selesai). Untuk Reactive Forms, panggil `control.setValue($any($event).detail.value)` di handler event.', en: '`ngModel` and `formControlName` are not supported on <eui-*> elements: bind `[value]` and update it from `(input)` (every keystroke) or `(change)` (when committed). With Reactive Forms, call `control.setValue($any($event).detail.value)` in the event handler.' },
      { id: 'Nama event ber-tanda hubung ditulis apa adanya: `(open-change)`, `(row-click)`, `(press-enter)`.', en: 'Dashed event names are written as they are: `(open-change)`, `(row-click)`, `(press-enter)`.' },
      { id: 'Konten Angular (komponen, `@if`, `@for`) boleh ditaruh di dalam elemen, termasuk dengan `slot="..."`.', en: 'Angular content (components, `@if`, `@for`) can go inside the elements, also with `slot="..."`.' },
      { id: 'Angular SSR: impor paketnya aman di server; elemen hidup setelah sampai di browser.', en: 'Angular SSR: importing the package is safe on the server; the elements come alive in the browser.' },
    ],
    cheat: [
      'Add `schemas: [CUSTOM_ELEMENTS_SCHEMA]` to the component.',
      '`[options]="units"` sets the property (objects / arrays); `[attr.placeholder]="x"` sets an attribute; plain `allow-clear` works too.',
      'Events: `(change)="v = $any($event).detail.value"`; dashed names as is: `(open-change)`, `(row-click)`.',
      'No `ngModel` / `formControlName`: bind `[value]` + `(input)` or `(change)`.',
    ],
  },

  svelte: {
    title: 'Svelte / SvelteKit',
    pkg: 'wc',
    install: WC_INSTALL,
    steps: [
      {
        text: { id: 'Impor sekali, mis. di `src/routes/+layout.svelte` (SvelteKit) atau `main.js`:', en: 'Import once, e.g. in `src/routes/+layout.svelte` (SvelteKit) or `main.js`:' },
        code: `<script>
  import '@klaveriuzent/essential-ui-wc';
  import '@klaveriuzent/essential-ui-wc/style.css';
</script>

<slot />`,
        lang: 'svelte',
      },
      {
        text: {
          id: 'Svelte mengisi properti bila elemen punya properti dengan nama itu (jadi objek dan array langsung bisa), selain itu atribut. Svelte 5 memakai `onchange`, Svelte 4 `on:change`:',
          en: 'Svelte sets a property when the element has one with that name (so objects and arrays just work), otherwise an attribute. Svelte 5 uses `onchange`, Svelte 4 `on:change`:',
        },
        code: `<script>
  let vendor = $state('');
  let unit = $state(null);
  const units = [{ value: 'pcs', label: 'Pieces' }, { value: 'box', label: 'Box' }];
</script>

<!-- Svelte 5 -->
<eui-input value={vendor} placeholder="Vendor name" allow-clear
  oninput={(e) => (vendor = e.detail.value)}></eui-input>
<eui-select options={units} value={unit} onchange={(e) => (unit = e.detail.value)}></eui-select>

<!-- Svelte 4: on:input={(e) => (vendor = e.detail.value)}  on:change={(e) => (unit = e.detail.value)} -->
<p>{vendor} / {unit}</p>`,
        lang: 'svelte',
      },
    ],
    notes: [
      { id: '`bind:value` tidak bekerja pada elemen <eui-*>: ikat `value={...}` dan perbarui dari event `input` / `change`.', en: '`bind:value` does not work on <eui-*> elements: pass `value={...}` and update it from the `input` / `change` events.' },
      { id: 'Event ber-tanda hubung di Svelte 5: `onopen-change={...}`; di Svelte 4: `on:open-change={...}`.', en: 'Dashed events in Svelte 5: `onopen-change={...}`; in Svelte 4: `on:open-change={...}`.' },
      { id: 'SvelteKit SSR: impor paketnya aman di server.', en: 'SvelteKit SSR: importing the package is safe on the server.' },
    ],
    cheat: [
      'Svelte sets a property when the element has it (`options={units}` works), otherwise an attribute.',
      'Events: Svelte 5 `onchange={(e) => (v = e.detail.value)}`; Svelte 4 `on:change={...}`.',
      'No `bind:value`: pass `value={v}` and update from `input` / `change`.',
    ],
  },

  vue: {
    title: 'Vue 3 / Nuxt',
    pkg: 'vue',
    install: `${NPMRC}

# brings @klaveriuzent/essential-ui-wc with it; Vue 3.4+ is a peer dependency
npm install @klaveriuzent/essential-ui-vue`,
    steps: [
      {
        text: {
          id: 'Di `main.js`: pasang plugin-nya (semua komponen `Eui*` langsung terdaftar, dan opsinya diteruskan ke `configure()`: tema, prop bawaan per komponen, bahasa, ukuran), lalu muat CSS-nya sekali. Tidak perlu mengatur `compilerOptions.isCustomElement`:',
          en: 'In `main.js`: install the plugin (every `Eui*` component is registered, and its options go to `configure()`: theme, default props per component, locale, size), then load the CSS once. No `compilerOptions.isCustomElement` needed:',
        },
        code: `import { createApp } from 'vue';
import EssentialUI from '@klaveriuzent/essential-ui-vue';
import '@klaveriuzent/essential-ui-wc/style.css';
import App from './App.vue';

createApp(App).use(EssentialUI, { theme: { primary: '#7c3aed' }, componentSize: 'middle' }).mount('#app');

// Tailwind v4 app instead of style.css, in the main CSS:
//   @import "tailwindcss";
//   @import "@klaveriuzent/essential-ui-wc/tailwind.css";
// Without the plugin, import only what you use: import { EuiButton, EuiInput } from '@klaveriuzent/essential-ui-vue';`,
        lang: 'js',
      },
      {
        text: {
          id: 'Komponen SFC dengan `v-model`, slot bernama, dan event. Event memberi `(detail, event)`:',
          en: 'An SFC with `v-model`, named slots and events. Events give `(detail, event)`:',
        },
        code: `<script setup>
import { ref } from 'vue';

const vendor = ref('');
const unit = ref(null);
const active = ref('general');
const confirmOpen = ref(false);
const units = [{ value: 'pcs', label: 'Pieces' }, { value: 'box', label: 'Box' }];
const tabs = [{ key: 'general', label: 'General' }, { key: 'items', label: 'Items' }];

function onUnit(detail, event) {
  console.log(detail.value, detail.option, event.type);
}
async function save() {
  await fetch('/api/requests', { method: 'POST', body: JSON.stringify({ vendor: vendor.value, unit: unit.value }) });
  confirmOpen.value = false; // with @ok, the app closes the modal after saving
}
</script>

<template>
  <EuiCard title="New purchase request">
    <template #extra>
      <EuiButton type="primary" @click="confirmOpen = true">Save</EuiButton>
    </template>
    <EuiTabs :items="tabs" v-model:activeKey="active">
      <template #general>
        <EuiInput v-model="vendor" placeholder="Vendor name" allow-clear />
        <EuiSelect v-model="unit" :options="units" placeholder="Unit" @change="onUnit" />
      </template>
      <template #items>Office chairs, printer toner, ...</template>
    </EuiTabs>
  </EuiCard>

  <EuiModal v-model:open="confirmOpen" title="Save request?" ok-text="Save" @ok="save">
    Save the request for {{ vendor || 'PT Alfa Jaya' }}?
  </EuiModal>
</template>`,
        lang: 'vue',
      },
      {
        text: {
          id: 'Nuxt: daftarkan plugin-nya di file plugin Nuxt, dan CSS-nya di `nuxt.config.ts`. Di server, komponen ditulis sebagai tag `<eui-*>` beserta atribut biasanya (teks, angka, boolean); di browser elemennya hidup dan data berupa objek / array / fungsi ikut diisi:',
          en: 'Nuxt: register the plugin in a Nuxt plugin file, and the CSS in `nuxt.config.ts`. On the server the components render as `<eui-*>` tags with their plain attributes (text, numbers, booleans); in the browser the elements come alive and object / array / function data is set:',
        },
        code: `// plugins/essential-ui.ts
import EssentialUI from '@klaveriuzent/essential-ui-vue';

export default defineNuxtPlugin((nuxtApp) => {
  nuxtApp.vueApp.use(EssentialUI, { theme: { primary: '#7c3aed' } });
});

// nuxt.config.ts
export default defineNuxtConfig({
  css: ['@klaveriuzent/essential-ui-wc/style.css'],
});`,
        lang: 'ts',
      },
      {
        text: {
          id: 'Atau pakai elemen <eui-*> langsung, tanpa paket Vue (paket Web Components saja). Beri tahu Vue bahwa tag `eui-*` adalah elemen biasa, isi data lewat properti, dan baca event dari `$event.detail`; `v-model` tidak bisa di sini:',
          en: 'Or use the <eui-*> elements directly, without the Vue package (the Web Components package only). Tell Vue that `eui-*` tags are custom elements, set data through properties and read events from `$event.detail`; `v-model` does not work here:',
        },
        code: `// vite.config.js (Nuxt: nuxt.config.ts -> vue: { compilerOptions: { ... } })
vue({ template: { compilerOptions: { isCustomElement: (tag) => tag.startsWith('eui-') } } })

// main.js
import '@klaveriuzent/essential-ui-wc';
import '@klaveriuzent/essential-ui-wc/style.css';

<!-- template -->
<eui-input :value="vendor" placeholder="Vendor name" @input="vendor = $event.detail.value"></eui-input>
<eui-select :options.prop="units" :value="unit" @change="unit = $event.detail.value"></eui-select>`,
        lang: 'js',
      },
    ],
    notes: [
      {
        id: 'Paket Vue dirilis pertama kali di versi 0.4.0. Elemen <eui-*> langsung (langkah terakhir) juga tetap bisa dipakai, mis. untuk elemen yang belum punya komponen Vue.',
        en: 'The Vue package was first released in version 0.4.0. Using the <eui-*> elements directly (the last step) keeps working too, e.g. for elements without a Vue component yet.',
      },
      {
        id: '`v-model`: Input, InputPassword, InputSearch, dan Textarea berubah setiap ketikan (`v-model.lazy` = saat selesai / change); Select, DatePicker, dan RangePicker saat nilai dipilih. Lainnya: `v-model:open` (Modal, Drawer), `v-model:activeKey` (Tabs), `v-model:checked` (CheckableTag), `v-model:collapsed` (Card), `v-model:selectedRowKeys` (Table).',
        en: '`v-model`: Input, InputPassword, InputSearch and Textarea update on every keystroke (`v-model.lazy` = when committed / change); Select, DatePicker and RangePicker when a value is picked. Others: `v-model:open` (Modal, Drawer), `v-model:activeKey` (Tabs), `v-model:checked` (CheckableTag), `v-model:collapsed` (Card), `v-model:selectedRowKeys` (Table).',
      },
      {
        id: '`v-model:open` di Modal / Drawer: tombol Batal, Ã—, klik mask, dan Esc mengubah state-nya menjadi `false`, dan elemen tidak menutup sendiri (state yang menentukan). Kalau ada `@ok`, modal tetap terbuka sampai aplikasi selesai menyimpan lalu mengisi `false`. Pakai `v-model:open`, bukan `:open` satu arah: setelah pengguna menutup modal yang diikat satu arah, state Anda tetap `true`, jadi mengisi `true` lagi tidak mengubah apa pun bagi Vue dan modal tidak bisa dibuka lagi (dalam mode pengembangan muncul peringatan di console).',
        en: '`v-model:open` on Modal / Drawer: Cancel, Ã—, a mask click and Esc set the state to `false`, and the element does not close by itself (the state decides). With an `@ok` listener the modal stays open until the app has saved and sets it to `false`. Use `v-model:open`, not a one-way `:open`: after the user closes a one-way bound modal your state is still `true`, so setting `true` again is no change for Vue and the modal cannot reopen (in development a console warning says so).',
      },
      {
        id: 'Event: `@change="(detail, event) => ..."`, nama ber-tanda hubung ditulis apa adanya (`@open-change`, `@row-click`, `@press-enter`). `event.preventDefault()` tetap bisa untuk event yang bisa dibatalkan (mis. `@close` pada tag). `@click` pada `EuiButton` adalah klik DOM biasa.',
        en: 'Events: `@change="(detail, event) => ..."`, dashed names as they are (`@open-change`, `@row-click`, `@press-enter`). `event.preventDefault()` still works for cancelable events (e.g. `@close` on a tag). `@click` on `EuiButton` is the normal DOM click.',
      },
      {
        id: 'Prop sama dengan tabel API (`allow-clear` atau `allowClear`). Nilai biasa (teks, angka, boolean) ditulis sebagai atribut, jadi ikut di HTML dari server; objek, array, dan fungsi diisi sebagai properti, jadi `render` kolom tabel bisa dipakai. `class`, `style`, `id`, dan `aria-*` diteruskan ke elemennya.',
        en: 'Props match the API tables (`allow-clear` or `allowClear`). Plain values (text, numbers, booleans) are written as attributes, so they are in the server-rendered HTML; objects, arrays and functions are set as properties, so a table column `render` works. `class`, `style`, `id` and `aria-*` pass through to the element.',
      },
      {
        id: 'Slot bernama Vue menjadi bagian elemen: `<template #title>`, `#extra`, `#footer`, `#actions`, dan key tab (`#general`). Slot default menjadi isi utama.',
        en: 'Named Vue slots become the element parts: `<template #title>`, `#extra`, `#footer`, `#actions`, and tab keys (`#general`). The default slot is the main content.',
      },
      {
        id: 'TypeScript: tipe props, event, dan `v-model` ikut di paketnya. `ref` pada komponen memberi `el` (elemen <eui-*>), `focus()`, dan `blur()`.',
        en: 'TypeScript: types for props, events and `v-model` ship with the package. A `ref` on a component gives `el` (the <eui-*> element), `focus()` and `blur()`.',
      },
    ],
    cheat: [
      '`app.use(EssentialUI, options)` (options â†’ `configure()`), or `import { EuiButton, ... } from \'@klaveriuzent/essential-ui-vue\'`; CSS: `@klaveriuzent/essential-ui-wc/style.css`. No `isCustomElement` needed.',
      'Props as in the API tables (`allow-clear` / `allowClear`); data with `:options="units"`, `:columns="columns"` (functions allowed).',
      '`v-model` on Input / InputPassword / InputSearch / Textarea (per keystroke, `.lazy` = on change) and Select / DatePicker / RangePicker (on change); `v-model:open`, `v-model:activeKey`, `v-model:checked`, `v-model:collapsed`, `v-model:selectedRowKeys`.',
      'Events: `@change="(detail, event) => ..."`; dashed names as is: `@open-change`, `@row-click`.',
      'Named content: `<template #title>`, `#extra`, `#footer`, tab keys (`#general`).',
      'Nuxt: register the plugin in `plugins/essential-ui.ts`; tags render on the server with their plain attributes and come alive on the client.',
    ],
  },

  laravel: {
    title: 'Laravel Blade',
    pkg: 'wc',
    install: `${WC_INSTALL}

# with Vite (resources/js/app.js): import '@klaveriuzent/essential-ui-wc'; import '@klaveriuzent/essential-ui-wc/style.css';
# without a bundler: copy dist/essential-ui-wc.js and dist/style.css to public/vendor/essential-ui-wc/`,
    steps: [
      {
        text: {
          id: 'Sama seperti HTML biasa. Data JSON ditulis dengan `@json` (meng-escape kutip, jadi aman di atribut ber-kutip tunggal). Range picker memakai `name="period[]"` supaya PHP menerimanya sebagai array:',
          en: 'Same as plain HTML. Write JSON data with `@json` (it escapes quotes, so it is safe in a single-quoted attribute). Give the range picker `name="period[]"` so PHP reads it as an array:',
        },
        code: `<form method="post" action="{{ route('requests.store') }}">
    @csrf
    <eui-input name="vendor" value="{{ old('vendor') }}" placeholder="Vendor name" required></eui-input>
    <eui-select name="unit" options='@json($units)'></eui-select>
    <eui-range-picker name="period[]" presets></eui-range-picker>
    <eui-button html-type="submit" type="primary">Save</eui-button>
</form>

{{-- controller: $units = [['value' => 'pcs', 'label' => 'Pieces'], ['value' => 'box', 'label' => 'Box']];
     $request->input('period') === ['2026-01-01', '2026-01-31'] --}}`,
        lang: 'blade',
      },
    ],
    notes: [{ id: 'Livewire: elemen tetap hidup setelah Livewire memperbarui HTML; kirim nilainya lewat event, mis. `x-on:change="$wire.set(\'unit\', $event.detail.value)"`.', en: 'Livewire: the elements stay alive after Livewire updates the HTML; send values through events, e.g. `x-on:change="$wire.set(\'unit\', $event.detail.value)"`.' }],
    cheat: ['JSON data with `options=\'@json($items)\'`; range picker `name="period[]"`.'],
  },

  django: {
    title: 'Django',
    pkg: 'wc',
    install: `${WC_INSTALL}

# copy dist/essential-ui-wc.js and dist/style.css to a static folder, e.g. static/vendor/essential-ui-wc/`,
    steps: [
      {
        text: {
          id: 'Sama seperti HTML biasa. Data JSON: buat teks JSON di view lalu tulis di atribut (autoescape Django meng-escape kutipnya), atau pakai `json_script` dan isi propertinya dari file JavaScript. Range picker: baca dengan `request.POST.getlist("period")`:',
          en: 'Same as plain HTML. JSON data: build the JSON text in the view and write it in the attribute (Django autoescape escapes its quotes), or use `json_script` and set the property from a JavaScript file. Range picker: read it with `request.POST.getlist("period")`:',
        },
        code: `{% load static %}
<link rel="stylesheet" href="{% static 'vendor/essential-ui-wc/style.css' %}">
<script type="module" src="{% static 'vendor/essential-ui-wc/essential-ui-wc.js' %}"></script>

<form method="post">
  {% csrf_token %}
  <eui-input name="vendor" placeholder="Vendor name" required></eui-input>
  <eui-select name="unit" options="{{ units_json }}"></eui-select>
  <eui-range-picker name="period" presets></eui-range-picker>
  <eui-button html-type="submit" type="primary">Save</eui-button>
</form>

{{ vendors|json_script:"vendors-data" }}
<eui-select id="vendor-select" name="vendor_id"></eui-select>
<script type="module" src="{% static 'js/request-form.js' %}"></script>`,
        lang: 'django',
      },
      {
        text: { id: 'View dan file JavaScript-nya:', en: 'The view and the JavaScript file:' },
        code: `# views.py
units_json = json.dumps([{"value": "pcs", "label": "Pieces"}, {"value": "box", "label": "Box"}])
vendors = [{"value": "alfa", "label": "PT Alfa Jaya"}, {"value": "beta", "label": "CV Beta Mandiri"}]
# POST: request.POST.getlist("period") == ["2026-01-01", "2026-01-31"]

// static/js/request-form.js
document.getElementById('vendor-select').options = JSON.parse(document.getElementById('vendors-data').textContent);`,
        lang: 'python',
      },
    ],
    notes: [{ id: 'Jangan pakai `|safe` untuk JSON di atribut: biarkan autoescape bekerja.', en: 'Do not use `|safe` for JSON in an attribute: let autoescape do its job.' }],
    cheat: ['JSON data: `options="{{ items_json }}"` (autoescaped) or `json_script` + `el.options = JSON.parse(...)`; range picker â†’ `request.POST.getlist(name)`.'],
  },
};

/** Order of the per-stack sections on the guide page (and in the MCP overview). */
export const GUIDE_ORDER = ['react', 'html', 'web-components', 'aspnet', 'blazor', 'angular', 'vue', 'svelte', 'laravel', 'django'];

/** Ids accepted by the MCP `framework` argument and what each one maps to. */
export const FRAMEWORK_TARGETS = {
  react: 'react',
  'web-components': 'wc',
  html: 'wc',
  angular: 'wc',
  vue: 'vue',
  svelte: 'wc',
  blazor: 'blazor',
};
export const FRAMEWORKS = Object.keys(FRAMEWORK_TARGETS);

/** Plain text of a { id, en } value. */
export const tr = (value, lang) => (value && typeof value === 'object' && !Array.isArray(value) && 'en' in value ? value[lang] : value);

/** Support of one docs component: { react: true, wc: [tags], vue: [names], blazor: [names] }. */
export const supportOf = (componentId) => ({ react: true, wc: elementsOf(componentId), vue: vueOf(componentId), blazor: blazorOf(componentId) });
