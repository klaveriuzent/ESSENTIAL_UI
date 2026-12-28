/*
 * ESSENTIAL UI for Vue 3: Vue components over the <eui-*> Web Components.
 *
 *   import { createApp } from 'vue';
 *   import EssentialUI from '@klaveriuzent/essential-ui-vue';
 *   import '@klaveriuzent/essential-ui-wc/style.css';
 *   createApp(App).use(EssentialUI, { theme: { primary: '#7c3aed' } }).mount('#app');
 *
 * or import only what you use: import { EuiButton, EuiInput } from '@klaveriuzent/essential-ui-vue';
 * The plugin registers every component globally and passes its options to configure() (theme, default
 * props per component, locale, componentSize).
 */
import { configure } from '@klaveriuzent/essential-ui-wc/config.js';
import { EuiAlert as AlertElement } from '@klaveriuzent/essential-ui-wc/alert.js';
import { EuiBadge as BadgeElement } from '@klaveriuzent/essential-ui-wc/badge.js';
import { EuiRibbon as RibbonElement } from '@klaveriuzent/essential-ui-wc/ribbon.js';
import { EuiButton as ButtonElement } from '@klaveriuzent/essential-ui-wc/button.js';
import { EuiCard as CardElement } from '@klaveriuzent/essential-ui-wc/card.js';
import { EuiAnchor as AnchorElement } from '@klaveriuzent/essential-ui-wc/anchor.js';
import { EuiBackground as BackgroundElement } from '@klaveriuzent/essential-ui-wc/background.js';
import { EuiChat as ChatElement } from '@klaveriuzent/essential-ui-wc/chat.js';
import { EuiCheckbox as CheckboxElement, EuiCheckboxGroup as CheckboxGroupElement } from '@klaveriuzent/essential-ui-wc/checkbox.js';
import { EuiCodeBlock as CodeBlockElement } from '@klaveriuzent/essential-ui-wc/code-block.js';
import { EuiCompare as CompareElement } from '@klaveriuzent/essential-ui-wc/compare.js';
import { EuiConfigProvider as ConfigProviderElement } from '@klaveriuzent/essential-ui-wc/config-provider.js';
import { EuiConversations as ConversationsElement } from '@klaveriuzent/essential-ui-wc/conversations.js';
import { EuiDatePicker as DatePickerElement } from '@klaveriuzent/essential-ui-wc/date-picker.js';
import { EuiDrawer as DrawerElement } from '@klaveriuzent/essential-ui-wc/drawer.js';
import { EuiInputNumber as InputNumberElement } from '@klaveriuzent/essential-ui-wc/input-number.js';
import { EuiInput as InputElement, EuiInputPassword as InputPasswordElement, EuiInputSearch as InputSearchElement } from '@klaveriuzent/essential-ui-wc/input.js';
import { EuiModal as ModalElement } from '@klaveriuzent/essential-ui-wc/modal.js';
import { EuiRadio as RadioElement, EuiRadioButton as RadioButtonElement, EuiRadioGroup as RadioGroupElement } from '@klaveriuzent/essential-ui-wc/radio.js';
import { EuiRangePicker as RangePickerElement } from '@klaveriuzent/essential-ui-wc/range-picker.js';
import { EuiSelect as SelectElement } from '@klaveriuzent/essential-ui-wc/select.js';
import { EuiSwitch as SwitchElement } from '@klaveriuzent/essential-ui-wc/switch.js';
import { EuiTable as TableElement } from '@klaveriuzent/essential-ui-wc/table.js';
import { EuiTabs as TabsElement } from '@klaveriuzent/essential-ui-wc/tabs.js';
import { EuiCheckableTag as CheckableTagElement, EuiTag as TagElement } from '@klaveriuzent/essential-ui-wc/tag.js';
import { EuiTextarea as TextareaElement } from '@klaveriuzent/essential-ui-wc/textarea.js';
import { EuiTooltip as TooltipElement } from '@klaveriuzent/essential-ui-wc/tooltip.js';
import { EuiPopover as PopoverElement } from '@klaveriuzent/essential-ui-wc/popover.js';
import { EuiPopconfirm as PopconfirmElement } from '@klaveriuzent/essential-ui-wc/popconfirm.js';
import { EuiDropdown as DropdownElement, EuiDropdownButton as DropdownButtonElement } from '@klaveriuzent/essential-ui-wc/dropdown.js';
import { EuiSpin as SpinElement } from '@klaveriuzent/essential-ui-wc/spin.js';
import { EuiEmpty as EmptyElement } from '@klaveriuzent/essential-ui-wc/empty.js';
import { EuiPagination as PaginationElement } from '@klaveriuzent/essential-ui-wc/pagination.js';
import { EuiSteps as StepsElement } from '@klaveriuzent/essential-ui-wc/steps.js';
import { EuiBreadcrumb as BreadcrumbElement } from '@klaveriuzent/essential-ui-wc/breadcrumb.js';
import { EuiForm as FormElement, EuiFormItem as FormItemElement } from '@klaveriuzent/essential-ui-wc/form.js';
import type { App, Plugin } from 'vue';
import { euiComponent } from './create.ts';
import type { ComponentConfig, ElementClass, HandleContext, ModelConfig } from './create.ts';

export { euiComponent } from './create.ts';
export { configure } from '@klaveriuzent/essential-ui-wc/config.js';
export { setDarkMode, transitionTheme } from '@klaveriuzent/essential-ui-wc/theme-transition.js';
export type { ThemeTransitionOptions, ThemeTransitionPoint } from '@klaveriuzent/essential-ui-wc/theme-transition.js';
export { confirm, error, info, success, warning } from '@klaveriuzent/essential-ui-wc/modal.js';
export { message } from '@klaveriuzent/essential-ui-wc/message.js';
export { notification } from '@klaveriuzent/essential-ui-wc/notification.js';

/** The plugin options: what configure() takes. */
type EuiOptions = Parameters<typeof configure>[0];

/** v-model on a text field: per keystroke (like v-model on <input>), on commit with .lazy; the field shows the bound text */
const textModel: ModelConfig = { prop: 'modelValue', element: 'value', event: 'input', lazyEvent: 'change', tsType: 'string', hold: true };
/** v-model on a picker / select: when a value is chosen */
// typed like the element's value prop (scripts/component-types.mjs reads it from the element)
const choiceModel: ModelConfig = { prop: 'modelValue', element: 'value', event: 'change' };

// bundlers replace process.env.NODE_ENV; without one (no `process`) there are no warnings
declare const process: { env: Record<string, string | undefined> };
const isDev = (): boolean => {
  try {
    return process.env.NODE_ENV !== 'production';
  } catch {
    return false;
  }
};
const warnedOneWay = new Set<string>();

/**
 * Development only, once per component: a modal / drawer bound with a one-way `:open="true"` closed
 * itself. The app's `open` is still true, so setting it to true again is no change for Vue and
 * cannot reopen it; v-model:open (or an update:open listener) keeps the state in step.
 */
function warnOneWayOpen(component: string): void {
  if (warnedOneWay.has(component) || !isDev()) return;
  warnedOneWay.add(component);
  console.warn(
    `[ESSENTIAL UI] ${component} closed itself while \`open\` is bound one-way (:open without v-model:open or an update:open listener). ` +
      'Your state is still true, so setting it to true again will not reopen it. Use v-model:open.'
  );
}

/**
 * v-model:open on a modal / drawer: a close request (Cancel, ×, mask, Esc; or OK without an @ok
 * listener) becomes update:open(false) and the element does not close by itself: the bound state does.
 */
function closeUnderModel(component: string, closeEvents: string[]): NonNullable<ComponentConfig['handle']> {
  return ({ event, name, emit, bound, props }: HandleContext) => {
    if (!bound('update:open')) {
      if (name === 'open-change' && props.open === true && (event.detail as { open?: unknown } | null)?.open === false) warnOneWayOpen(component);
      return;
    }
    const isOk = name === 'ok';
    if (!closeEvents.includes(name) && !isOk) return;
    if (event.cancelable) event.preventDefault();
    if (isOk && bound('ok')) return; // the app saves, then closes by setting open to false
    emit('update:open', false);
  };
}

export const EuiButton = euiComponent('EuiButton', 'eui-button', ButtonElement);
export const EuiTag = euiComponent('EuiTag', 'eui-tag', TagElement);
export const EuiCheckableTag = euiComponent('EuiCheckableTag', 'eui-checkable-tag', CheckableTagElement, {
  models: [{ prop: 'checked', element: 'checked', event: 'change', read: (d) => d?.checked, controlled: true, tsType: 'boolean' }],
});
/** v-model:checked on a checkbox / radio / switch: the bound value decides (the element's own change is cancelled) */
const checkedModel: ModelConfig = { prop: 'checked', element: 'checked', event: 'change', read: (d) => d?.checked, controlled: true, tsType: 'boolean' };
/** v-model on a checkbox / radio group: the bound value decides */
// typed like the element's value prop (scripts/component-types.mjs reads it from the element)
const groupModel: ModelConfig = { prop: 'modelValue', element: 'value', event: 'change', controlled: true };
export const EuiCheckbox = euiComponent('EuiCheckbox', 'eui-checkbox', CheckboxElement, { models: [checkedModel] });
export const EuiCheckboxGroup = euiComponent('EuiCheckboxGroup', 'eui-checkbox-group', CheckboxGroupElement, { models: [groupModel] });
export const EuiRadio = euiComponent('EuiRadio', 'eui-radio', RadioElement, { models: [checkedModel] });
export const EuiRadioButton = euiComponent('EuiRadioButton', 'eui-radio-button', RadioButtonElement, { models: [checkedModel] });
export const EuiRadioGroup = euiComponent('EuiRadioGroup', 'eui-radio-group', RadioGroupElement, { models: [groupModel] });
export const EuiSwitch = euiComponent('EuiSwitch', 'eui-switch', SwitchElement, { models: [checkedModel] });
/** v-model on an input number: the number (null when empty) whenever it changes */
export const EuiInputNumber = euiComponent('EuiInputNumber', 'eui-input-number', InputNumberElement, {
  models: [{ prop: 'modelValue', element: 'value', event: 'change', tsType: 'number | null' }],
});
export const EuiBadge = euiComponent('EuiBadge', 'eui-badge', BadgeElement);
export const EuiRibbon = euiComponent('EuiRibbon', 'eui-ribbon', RibbonElement);
export const EuiAlert = euiComponent('EuiAlert', 'eui-alert', AlertElement);
export const EuiCard = euiComponent('EuiCard', 'eui-card', CardElement, {
  models: [{ prop: 'collapsed', element: 'collapsed', event: 'collapse', read: (d) => d?.collapsed, tsType: 'boolean' }],
});
export const EuiTabs = euiComponent('EuiTabs', 'eui-tabs', TabsElement, {
  models: [{ prop: 'activeKey', element: 'activeKey', event: 'change', read: (d) => d?.activeKey, tsType: 'string' }],
});
export const EuiInput = euiComponent('EuiInput', 'eui-input', InputElement, { models: [textModel] });
export const EuiInputPassword = euiComponent('EuiInputPassword', 'eui-input-password', InputPasswordElement, { models: [textModel] });
export const EuiInputSearch = euiComponent('EuiInputSearch', 'eui-input-search', InputSearchElement, { models: [textModel] });
export const EuiTextarea = euiComponent('EuiTextarea', 'eui-textarea', TextareaElement, { models: [textModel] });
export const EuiSelect = euiComponent('EuiSelect', 'eui-select', SelectElement, { models: [choiceModel] });
export const EuiDatePicker = euiComponent('EuiDatePicker', 'eui-date-picker', DatePickerElement, { models: [choiceModel] });
export const EuiRangePicker = euiComponent('EuiRangePicker', 'eui-range-picker', RangePickerElement, { models: [choiceModel] });
export const EuiTable = euiComponent('EuiTable', 'eui-table', TableElement, {
  models: [
    { prop: 'selectedRowKeys', element: 'selectedRowKeys', event: 'selection-change', read: (d) => d?.selectedRowKeys, tsType: '(string | number)[]' },
    // v-model:columnWidths keeps the user's column widths (e.g. saved per user)
    { prop: 'columnWidths', element: 'columnWidths', event: 'column-widths-change', read: (d) => d?.columnWidths, tsType: 'Record<string, number>' },
  ],
  // v-model:selectedRowKeys drives rowSelection.selectedRowKeys
  mapProps: ({ selectedRowKeys, ...rest }) =>
    selectedRowKeys === undefined ? rest : { ...rest, rowSelection: { ...((rest.rowSelection as Record<string, unknown> | undefined) ?? {}), selectedRowKeys } },
});
export const EuiAnchor = euiComponent('EuiAnchor', 'eui-anchor', AnchorElement);
export const EuiBackground = euiComponent('EuiBackground', 'eui-background', BackgroundElement);
export const EuiChat = euiComponent('EuiChat', 'eui-chat', ChatElement);
export const EuiCodeBlock = euiComponent('EuiCodeBlock', 'eui-code-block', CodeBlockElement, {
  models: [{ prop: 'activeKey', element: 'activeKey', event: 'change', read: (d) => d?.activeKey, tsType: 'string' }],
});
export const EuiCompare = euiComponent('EuiCompare', 'eui-compare', CompareElement, {
  models: [{ prop: 'modelValue', element: 'value', event: 'change', read: (d) => d?.value, tsType: 'number' }],
});
export const EuiConversations = euiComponent('EuiConversations', 'eui-conversations', ConversationsElement, {
  models: [{ prop: 'activeKey', element: 'activeKey', event: 'change', read: (d) => d?.activeKey, tsType: 'string' }],
});
export const EuiModal = euiComponent('EuiModal', 'eui-modal', ModalElement, {
  models: [{ prop: 'open', element: 'open', event: 'open-change', read: (d) => d?.open, tsType: 'boolean' }],
  handle: closeUnderModel('EuiModal', ['cancel']),
});
export const EuiDrawer = euiComponent('EuiDrawer', 'eui-drawer', DrawerElement, {
  models: [{ prop: 'open', element: 'open', event: 'open-change', read: (d) => d?.open, tsType: 'boolean' }],
  handle: closeUnderModel('EuiDrawer', ['close']),
});
// v-model:open makes the tooltip controlled: hover / focus / click / Esc ask through update:open
export const EuiTooltip = euiComponent('EuiTooltip', 'eui-tooltip', TooltipElement, {
  models: [{ prop: 'open', element: 'open', event: 'open-change', read: (d) => d?.open, tsType: 'boolean' }],
});
// v-model:open makes the popover controlled, like the tooltip
export const EuiPopover = euiComponent('EuiPopover', 'eui-popover', PopoverElement, {
  models: [{ prop: 'open', element: 'open', event: 'open-change', read: (d) => d?.open, tsType: 'boolean' }],
});
// @confirm is the element's onConfirm property (Vue passes it as the onConfirm prop): it gets the click
// event, and a returned promise keeps OK loading until it settles. The confirm event itself is not
// emitted again, or the handler would run twice.
export const EuiPopconfirm = euiComponent('EuiPopconfirm', 'eui-popconfirm', PopconfirmElement, {
  events: ['cancel', 'open-change'],
  models: [{ prop: 'open', element: 'open', event: 'open-change', read: (d) => d?.open, tsType: 'boolean' }],
});
/** v-model:open (controlled) and v-model:selectedKeys on a dropdown: the bound values decide */
const dropdownModels: ModelConfig[] = [
  { prop: 'open', element: 'open', event: 'open-change', read: (d) => d?.open, tsType: 'boolean' },
  { prop: 'selectedKeys', element: 'selectedKeys', event: 'select', read: (d) => d?.selectedKeys, tsType: '(string | number)[]' },
];
export const EuiDropdown = euiComponent('EuiDropdown', 'eui-dropdown', DropdownElement, { models: dropdownModels });
export const EuiDropdownButton = euiComponent('EuiDropdownButton', 'eui-dropdown-button', DropdownButtonElement, { models: dropdownModels });
export const EuiSpin = euiComponent('EuiSpin', 'eui-spin', SpinElement);
export const EuiEmpty = euiComponent('EuiEmpty', 'eui-empty', EmptyElement);
// v-model:current / v-model:pageSize: the bound values alone decide (the element does not move itself)
export const EuiPagination = euiComponent('EuiPagination', 'eui-pagination', PaginationElement, {
  models: [
    { prop: 'current', element: 'current', event: 'change', read: (d) => d?.current, controlled: true, tsType: 'number' },
    { prop: 'pageSize', element: 'pageSize', event: 'change', read: (d) => d?.pageSize, controlled: true, tsType: 'number' },
  ],
});
// v-model:current (controlled, like the pager); steps are clickable when v-model:current or @change is bound
export const EuiSteps = euiComponent('EuiSteps', 'eui-steps', StepsElement, {
  models: [{ prop: 'current', element: 'current', event: 'change', read: (d) => d?.current, controlled: true, tsType: 'number' }],
  mapProps: (props, bound) => (props.clickable === undefined && (bound('update:current') || bound('change')) ? { ...props, clickable: true } : props),
});
// @navigate (cancelable: event.preventDefault() then router.push(detail.href)) and @select (item menus)
export const EuiBreadcrumb = euiComponent('EuiBreadcrumb', 'eui-breadcrumb', BreadcrumbElement);
// v-model: the values object (each change gives all values); @finish / @finish-failed after a submit.
// A template ref also gives the form's methods: validate(), resetFields(), setFieldsValue(), ...
export const EuiForm = euiComponent('EuiForm', 'eui-form', FormElement, {
  models: [{ prop: 'modelValue', element: 'values', event: 'values-change', read: (d) => d?.allValues, tsType: 'Record<string, unknown>' }],
  methods: {
    validate: "(names?: string[]) => Promise<import('./form.js').FormValues>",
    validateFields: "(names?: string[]) => Promise<import('./form.js').FormValues>",
    validateField: '(name: string) => Promise<string[]>',
    getFieldsValue: "() => import('./form.js').FormValues",
    getFieldValue: '(name: string) => unknown',
    getFieldError: '(name: string) => string[]',
    setFieldsValue: "(values: Partial<import('./form.js').FormValues>) => void",
    setFieldValue: '(name: string, value: unknown) => void',
    resetFields: '(names?: string[]) => void',
    submit: '() => Promise<void>',
    isFieldTouched: '(name: string) => boolean',
    isFieldsTouched: '(names?: string[], allTouched?: boolean) => boolean',
    scrollToField: '(name?: string) => void',
  },
});
export const EuiFormItem = euiComponent('EuiFormItem', 'eui-form-item', FormItemElement);

// <eui-config-provider> keeps its settings as plain properties (no static props): declared here
const ConfigProviderClass = ConfigProviderElement as ElementClass;
ConfigProviderClass.props ??= {
  theme: { type: 'json' },
  components: { type: 'json' },
  locale: { type: 'json' },
  componentSize: { type: 'string', attribute: 'component-size' },
};
export const EuiConfigProvider = euiComponent('EuiConfigProvider', 'eui-config-provider', ConfigProviderClass);

/** Every component, by name. */
export const components = {
  EuiTooltip,
  EuiPopover,
  EuiPopconfirm,
  EuiDropdown,
  EuiDropdownButton,
  EuiSpin,
  EuiEmpty,
  EuiPagination,
  EuiSteps,
  EuiBreadcrumb,
  EuiForm,
  EuiFormItem,
  EuiAlert,
  EuiAnchor,
  EuiBadge,
  EuiRibbon,
  EuiButton,
  EuiCard,
  EuiBackground,
  EuiChat,
  EuiCheckbox,
  EuiCheckboxGroup,
  EuiCodeBlock,
  EuiCompare,
  EuiCheckableTag,
  EuiConfigProvider,
  EuiConversations,
  EuiDatePicker,
  EuiDrawer,
  EuiInput,
  EuiInputNumber,
  EuiInputPassword,
  EuiInputSearch,
  EuiModal,
  EuiRadio,
  EuiRadioButton,
  EuiRadioGroup,
  EuiRangePicker,
  EuiSelect,
  EuiSwitch,
  EuiTable,
  EuiTabs,
  EuiTag,
  EuiTextarea,
};

/**
 * Vue plugin: app.use(EssentialUI, options) registers every component and passes `options` to
 * configure() ({ theme, components, locale, componentSize }).
 */
const EssentialUI: Plugin<[EuiOptions?]> = {
  install(app: App, options?: EuiOptions) {
    for (const [name, component] of Object.entries(components)) app.component(name, component);
    if (options) configure(options);
  },
};
export default EssentialUI;
