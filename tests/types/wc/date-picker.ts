// Strict usage of <eui-date-picker> and <eui-range-picker>: typed props, events and methods.
import { configure, EuiDatePicker, EuiRangePicker } from '@klaveriuzent/essential-ui-wc';
import '@klaveriuzent/essential-ui-wc/date-picker.js';
import '@klaveriuzent/essential-ui-wc/range-picker.js';

configure({ components: { DatePicker: { size: 'small' }, 'DatePicker.RangePicker': { presets: true } } });

const picker = document.querySelector('eui-date-picker');
if (picker) {
  const typed: EuiDatePicker = picker;
  picker.value = '2026-03-15';
  picker.picker = 'month';
  picker.showTime = false;
  picker.min = '2026-01-01';
  picker.max = '2026-12-31';
  picker.disabledDate = (date) => (date.endsWith('-25') ? 'Holiday' : false);
  picker.allowClear = true;
  picker.size = 'large';
  picker.status = 'error';
  picker.variant = 'filled';
  picker.name = 'deliveryDate';
  picker.required = true;
  picker.popupStyle = { zIndex: 2000 };
  picker.cellRender = (date, info) => (info.today ? `${date.slice(8)}*` : null);
  picker.renderExtraFooter = () => document.createTextNode('Deliveries close on the 25th');
  const value: string | null | undefined = picker.value;
  picker.addEventListener('change', (e) => {
    const { value: next, dateString } = (e as CustomEvent<{ value: string | null; dateString: string }>).detail;
    void next;
    void dateString;
  });
  picker.addEventListener('open-change', (e) => {
    const open: boolean = (e as CustomEvent<{ open: boolean }>).detail.open;
    void open;
  });
  picker.updateComplete.then(() => picker.focus());
  void typed;
  void value;
}

const range = document.createElement('eui-range-picker');
const typedRange: EuiRangePicker = range;
range.value = ['2026-01-01', '2026-01-31'];
range.presets = ['today', 'last7Days', { label: 'First quarter', value: ['2026-01-01', '2026-03-31'] }, { label: 'Next 7 days', value: (today: Date) => [today, new Date(today.getTime() + 6 * 864e5)] }];
range.placeholder = ['From', 'To'];
range.name = 'period';
range.cellRender = (date, info) => (info.inRange ? date : null);
range.addEventListener('change', (e) => {
  const detail = (e as CustomEvent<{ value: [string, string] | null; dateStrings: [string, string] }>).detail;
  const start: string | undefined = detail.value?.[0];
  void start;
});
document.body.append(range);
void typedRange;
