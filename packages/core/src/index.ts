/*
 * ESSENTIAL UI core: everything that does not depend on a UI framework.
 *   import { computeTax, terbilang, tw } from '@klaveriuzent/essential-ui-core';
 * Every module can also be imported on its own, e.g. '@klaveriuzent/essential-ui-core/TaxSummary/tax.js'.
 * The theme: '@klaveriuzent/essential-ui-core/theme.css' (tokens) or '.../tailwind.css' (Tailwind v4 apps).
 */

// classes and customization
export { cx, unless } from './cx.ts';
export type { ClassValue } from './cx.ts';
export { tw } from './tw.ts';
export { mergeProps, slots } from './slots.ts';
export type { PartMap, Slot, SlotHelpers, SlotOptions, SlotProps, StyleObject } from './slots.ts';
export { THEME_VARS, themeVars } from './theme.ts';
export type { Theme, ThemeKey } from './theme.ts';
export { THEME_SWITCHING_CLASS, THEME_TRANSITION_MS, setDarkMode, transitionTheme } from './themeTransition.ts';
export type { ThemeTransitionOptions, ThemeTransitionPoint } from './themeTransition.ts';
export { FIELD_SIZES, addonClass, fieldBox, fullWidthUnless, innerInput } from './recipes/field.ts';
export type { FieldBoxOptions, FieldSize, FieldSizeClasses, FieldStatus, FieldVariant } from './recipes/field.ts';
export { INPUT_PARTS, autoSizeHeight, inputAddon, inputBox, inputGroup, inputRadius, searchButton, textareaLook } from './recipes/input.ts';
export type { InputBoxOptions, TextareaLookOptions } from './recipes/input.ts';
export { SELECT_PARTS, selectCell, selectHeaderCell, selectOption, selectRoot, selectSearch, selectSearchBox } from './recipes/select.ts';
export type { SelectOptionLookOptions, SelectRootOptions } from './recipes/select.ts';
export { cellValue, columnFilter, defaultFilter, flattenOptions, gridColumns, selectPopupPosition, wantedPopupWidth } from './Select/select.ts';
export type { SelectColumn, SelectOption, SelectOptionGroupOf, SelectPopupPosition } from './Select/select.ts';
export { DATE_PICKER_PARTS, RANGE_PICKER_PARTS, dayCell, nativeInput, pickerClear, pickerNav, pickerRoot, pickerSuffix, popupPlacement, rangeBand, rangeCell, rangePanel, rangePreset, viewCell } from './recipes/date-picker.ts';
export { CARD_PARTS, cardActionsClass, cardBodyClass, cardColorVar, cardFocusAway, cardHeaderClass, cardHeadingLevel, cardRootLook, cardTitleClass, cardToolsClass, cardVariant } from './recipes/card.ts';
export type { CardRootLookOptions, CardVariant } from './recipes/card.ts';
export { TABS_PARTS, tabsAddClass, tabsClosable, tabsExtraClass, tabsFadeClass, tabsIndicatorClass, tabsInkStyle, tabsItemClass, tabsKeyTarget, tabsListClass, tabsMode, tabsNavClass, tabsNeighbour, tabsOverflow, tabsOverflowSame, tabsPanelsClass, tabsRootClass, tabsScrollBy, tabsScrollClass, tabsScrollIntoList, tabsStatusClass, tabsTabClass, tabsThumbClass } from './recipes/tabs.ts';
export type { TabKeyItem, TabPosition, TabsIndicator, TabsInkBox, TabsOverflow, TabsSize, TabStatus, TabsType } from './recipes/tabs.ts';
export { TAG_COLORS, TAG_PARTS, checkableTagLook, tagDotLook, tagLook } from './recipes/tag.ts';
export type { TagLookOptions, TagVariant } from './recipes/tag.ts';
export { BADGE_PARTS, badgeCountText, badgeHidden, badgeIndicatorLook } from './recipes/badge.ts';
export { ALERT_PARTS, ALERT_TYPES, alertBoxLook, alertCloseLook, alertDescriptionLook, alertIconLook, alertMessageLook, alertRootLook, alertSetup } from './recipes/alert.ts';
export type { AlertSetup, AlertSetupOptions, AlertTypeLook } from './recipes/alert.ts';
export { CONFIRM_ICONS, CONFIRM_TEXT, CONFIRM_TONES, CONFIRM_WIDTH, MODAL_CLOSE_ICON, MODAL_DURATION, MODAL_Z_INDEX, confirmLook, modalLook } from './recipes/modal.ts';
export type { ConfirmType, ModalLook, ModalLookOptions } from './recipes/modal.ts';
export { DRAWER_DURATION, DRAWER_Z_INDEX, drawerLook } from './recipes/drawer.ts';
export type { DrawerLook, DrawerLookOptions, DrawerPlacement } from './recipes/drawer.ts';
export { TABLE_ALIGN, TABLE_PARTS, TABLE_SIZES, tableBodyCellClass, tableBodyClass, tableClass, tableContainerClass, tableFilterButtonClass, tableFilterIconClass, tableFixedCellLook, tableFooterClass, tableHeadClass, tableHeaderCellClass, tableHeaderContentClass, tableLeadCellClass, tableLook, tableRowClass, tableSortIconClass, tableTitleClass } from './recipes/table.ts';
export type { TableAlign, TableCellOptions, TableLook, TableLookOptions, TableSize } from './recipes/table.ts';
export { PAGINATION_PARTS, paginationLook, paginationRootClass } from './recipes/pagination.ts';
export type { PaginationLookOptions } from './recipes/pagination.ts';
export { SPIN_PARTS, SPIN_RING, SPIN_SIZES, spinLook } from './recipes/spin.ts';
export type { SpinLookOptions, SpinSize } from './recipes/spin.ts';
export { EMPTY_IMAGES, emptyLook } from './recipes/empty.ts';
export type { EmptyImageLook } from './recipes/empty.ts';
export { TOOLTIP_COLORS, TOOLTIP_DISABLED_WRAP, TOOLTIP_PARTS, TOOLTIP_Z_INDEX, resetTooltipWarning, tooltipLook, warnTooltipTrigger } from './recipes/tooltip.ts';
export { POPCONFIRM_PARTS, POPCONFIRM_Z_INDEX, POPOVER_PARTS, POPOVER_Z_INDEX, popconfirmIconClass, popoverTitleClass } from './recipes/popover.ts';
export { DROPDOWN_PARTS, DROPDOWN_Z_INDEX, dropdownItemClass, dropdownSubmenuClass } from './recipes/dropdown.ts';
export { MESSAGE_DEFAULTS, MESSAGE_EXIT_MS, MESSAGE_FOCUS_KEY, MESSAGE_MAX_DURATION, MESSAGE_PARTS, MESSAGE_TYPES, messageDuration, messageLive, messageLook, messageRole } from './recipes/message.ts';
export type { MessageType } from './recipes/message.ts';
export { NOTIFICATION_DEFAULTS, NOTIFICATION_EXIT_MS, NOTIFICATION_NEUTRAL, NOTIFICATION_PARTS, NOTIFICATION_PLACEMENTS, NOTIFICATION_SPOTS, NOTIFICATION_TYPES, notificationDescriptionClass, notificationIconClass, notificationLook, notificationProgressClass, notificationRole, notificationStackClass, notificationStripClass, notificationTitleClass, notificationTone } from './recipes/notification.ts';
export type { NotificationPlacement, NotificationType } from './recipes/notification.ts';
export { STEPS_NARROW_PX, STEPS_PARTS, STEP_CIRCLE, STEP_FADE, STEP_MOVE_MAX_MS, STEP_MOVE_MS, STEP_TITLE, stepActionClass, stepBarFillClass, stepBarLabelClass, stepBarTitleClass, stepBarTrackClass, stepCircleClass, stepConnectorClass, stepCustomIconClass, stepDescriptionClass, stepDotClass, stepIconBoxClass, stepItemClass, stepLineColor, stepMarkClass, stepMoveTiming, stepMoveVars, stepStatusOf, stepTitleClass, stepVerticalTextClass, stepsRootClass } from './recipes/steps.ts';
export type { StepMoveTiming, StepStatus } from './recipes/steps.ts';
export { BREADCRUMB_PARTS, breadcrumbHrefs, breadcrumbMenuClass } from './recipes/breadcrumb.ts';
export { CHOICE_GROUP_CLASS, CHOICE_PARTS, choiceInputClass, choiceRootClass, radioButtonClass, radioGroupClass, radioThumbClass } from './recipes/choice.ts';
export type { RadioButtonLookOptions } from './recipes/choice.ts';
export { SWITCH_PARTS, SWITCH_SEGMENTED_ROOT, SWITCH_SEGMENTED_THUMB, switchLabelClass, switchOptionClass, switchRootClass, switchSegmentedRootClass, switchSpinnerClass, switchThumbClass } from './recipes/switch.ts';
export type { SwitchLookOptions } from './recipes/switch.ts';
export { INPUT_NUMBER_PARTS, inputNumberBox, inputNumberInput, inputNumberSideButton, inputNumberSideIcon } from './recipes/input-number.ts';
export type { InputNumberBoxOptions } from './recipes/input-number.ts';
export { FORM_PARTS, formFeedbackClass, formHelpClass, formItemLook, formRootClass } from './recipes/form.ts';
export type { FormItemLook, FormItemLookOptions, FormItemStatus, FormLayout, FormVarStyle } from './recipes/form.ts';

// texts
export { mergeLocale } from './locale/merge.ts';
export { idID } from './locale/id_ID.ts';
export type { ApprovalIssueText, LocaleLinks, LocalePack, WithLocaleLinks } from './locale/id_ID.ts';
export { enUS } from './locale/en_US.ts';

// URL safety for attributes set from data
export { BLOCKED_URL, URL_ATTRIBUTES, isUnsafeUrl, safeUrl } from './url.ts';
export type { UrlKind } from './url.ts';

// DOM helpers shared by overlays and popups
export { escapeLayer, inNestedPopup, lockScroll, openLayer, openOverlay, unlockScroll } from './overlay.ts';
export type { Layer, OverlayOptions } from './overlay.ts';
export { getFocusable, moveFocus, trapTab } from './focus.ts';
export type { KeyEventLike } from './focus.ts';
export { BREAKPOINTS, getScreens, pickResponsive, subscribeScreens } from './breakpoints.ts';
export type { Breakpoint, Responsive, Screens } from './breakpoints.ts';

// icons: [tag, attributes] shapes on a 24x24 grid, e.g. icons.Check
export * as icons from './icons.ts';

// business logic
export { terbilang } from './AmountInWords/terbilang.ts';
export type { TerbilangCase, TerbilangOptions } from './AmountInWords/terbilang.ts';
export { matchApprovalMatrix, normalizeMatrix, resolveApprovalMatrix, validateApprovalMatrix } from './ApprovalMatrix/approvalMatrix.ts';
export type { ApprovalBand, ApprovalBandInput, ApprovalBandIssue, ApprovalDimension, ApprovalDocument, ApprovalLevel, ApprovalMatch, ApprovalMatrix, ApprovalMatrixInput, ApprovalMatrixIssue, ApprovalRule, ApprovalRuleInput, ApprovalStep, ApprovalStepInput, Approver } from './ApprovalMatrix/approvalMatrix.ts';
export { containsKey, findItem, findParentKeys } from './AppSidebar/menuUtils.ts';
export type { MenuItem } from './AppSidebar/menuUtils.ts';
export { formatAmount, formatPercent } from './BudgetMeter/amount.ts';
export type { AmountFormatOptions } from './BudgetMeter/amount.ts';
export { downloadBytes, readCsv, readXlsx, writeXlsx } from './xlsx/xlsx.ts';
export type { CellValue, ReadCellValue, ReadXlsxOptions, XlsxSheet } from './xlsx/xlsx.ts';
export { xlsxChart } from './xlsx/xlsxChart.ts';
export type { XlsxChartOptions, XlsxChartSeries } from './xlsx/xlsxChart.ts';
export { mergeFilters, parseQuery } from './SmartFilter/smartFilterUtils.ts';
export type { ParsedQuery, ParseQueryOptions, QueryToken, SmartFilterField, SmartFilterOption, SmartFilterPart } from './SmartFilter/smartFilterUtils.ts';
export { validateFlow } from './FlowDiagram/flow.ts';
export type { Box, FlowClip, FlowEdge, FlowGroup, FlowIssue, FlowNode, FlowNote, FlowRoute, Point, Rect } from './FlowDiagram/flow.ts';
export { applyFilters, parseFilters, serializeFilters } from './FilterBar/filters.ts';
export type { Filter, FilterField, FilterFieldType, FilterOperator } from './FilterBar/filters.ts';
export { evalCondition, normalizeSchema, validateSchema } from './SchemaForm/schemaForm.ts';
export type { DisplayContext, FieldCondition, FormSchema, FormValues, NormalizedSchema, NormalizedSchemaField, NormalizedSchemaSection, SchemaCondition, SchemaField, SchemaOption, SchemaProblem, SchemaRule, SchemaSection } from './SchemaForm/schemaForm.ts';
export { computeTax, PPH_PRESETS, roundAmount } from './TaxSummary/tax.ts';
export type { PphInput, PphLine, PphOption, RoundingMode, TaxLine, TaxOptions, TaxResult, TaxRow } from './TaxSummary/tax.ts';
