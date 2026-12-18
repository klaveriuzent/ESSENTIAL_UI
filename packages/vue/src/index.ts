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
import { EuiCodeBlock as CodeBlockElement } from '@klaveriuzent/essential-ui-wc/code-block.js';
import { EuiCompare as CompareElement } from '@klaveriuzent/essential-ui-wc/compare.js';
import { EuiConfigProvider as ConfigProviderElement } from '@klaveriuzent/essential-ui-wc/config-provider.js';
import { EuiConversations as ConversationsElement } from '@klaveriuzent/essential-ui-wc/conversations.js';
import { EuiDatePicker as DatePickerElement } from '@klaveriuzent/essential-ui-wc/date-picker.js';
import { EuiDrawer as DrawerElement } from '@klaveriuzent/essential-ui-wc/drawer.js';
import { EuiInput as InputElement, EuiInputPassword as InputPasswordElement, EuiInputSearch as InputSearchElement } from '@klaveriuzent/essential-ui-wc/input.js';
import { EuiModal as ModalElement } from '@klaveriuzent/essential-ui-wc/modal.js';
import { EuiRangePicker as RangePickerElement } from '@klaveriuzent/essential-ui-wc/range-picker.js';
import { EuiSelect as SelectElement } from '@klaveriuzent/essential-ui-wc/select.js';
import { EuiTable as TableElement } from '@klaveriuzent/essential-ui-wc/table.js';
import { EuiTabs as TabsElement } from '@klaveriuzent/essential-ui-wc/tabs.js';
import { EuiCheckableTag as CheckableTagElement, EuiTag as TagElement } from '@klaveriuzent/essential-ui-wc/tag.js';
import { EuiTextarea as TextareaElement } from '@klaveriuzent/essential-ui-wc/textarea.js';
import type { App, Plugin } from 'vue';
import { euiComponent } from './create.ts';
import type { ComponentConfig, ElementClass, HandleContext, ModelConfig } from './create.ts';

export { euiComponent } from './create.ts';
export { configure } from '@klaveriuzent/essential-ui-wc/config.js';
export { confirm, error, info, success, warning } from '@klaveriuzent/essential-ui-wc/modal.js';

/** The plugin options: what configure() takes. */
type EuiOptions = Parameters<typeof configure>[0];

/** v-model on a text field: per keystroke (like v-model on <input>), on commit with .lazy; the field shows the bound text */
const textModel: ModelConfig = { prop: 'modelValue', element: 'value', event: 'input', lazyEvent: 'change', tsType: 'string', hold: true };
/** v-model on a picker / select: when a value is chosen */
// typed like the element's value prop (scripts/component-types.mjs reads it from the element)
const choiceModel: ModelConfig = { prop: 'modelValue', element: 'value', event: 'change' };

/**
 * v-model:open on a modal / drawer: a close request (Cancel, ×, mask, Esc; or OK without an @ok
 * listener) becomes update:open(false) and the element does not close by itself: the bound state does.
 */
function closeUnderModel(closeEvents: string[]): NonNullable<ComponentConfig['handle']> {
  return ({ event, name, emit, bound }: HandleContext) => {
    if (!bound('update:open')) return;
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
  models: [{ prop: 'selectedRowKeys', element: 'selectedRowKeys', event: 'selection-change', read: (d) => d?.selectedRowKeys, tsType: '(string | number)[]' }],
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
  handle: closeUnderModel(['cancel']),
});
export const EuiDrawer = euiComponent('EuiDrawer', 'eui-drawer', DrawerElement, {
  models: [{ prop: 'open', element: 'open', event: 'open-change', read: (d) => d?.open, tsType: 'boolean' }],
  handle: closeUnderModel(['close']),
});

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
  EuiAlert,
  EuiAnchor,
  EuiBadge,
  EuiRibbon,
  EuiButton,
  EuiCard,
  EuiBackground,
  EuiChat,
  EuiCodeBlock,
  EuiCompare,
  EuiCheckableTag,
  EuiConfigProvider,
  EuiConversations,
  EuiDatePicker,
  EuiDrawer,
  EuiInput,
  EuiInputPassword,
  EuiInputSearch,
  EuiModal,
  EuiRangePicker,
  EuiSelect,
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
