// English texts of SelectionBar: enUS.SelectionBar (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  selected: (n: number) => `${n} selected`,
  selectedOf: (n: number, total: number) => `${n} of ${total} selected`,
  selectedOnPage: (n: number) => `${n} on this page selected`,
  selectAll: (total: number) => `Select all ${total}`,
  selectAllPages: (total: number) => `Select all ${total} on every page`,
  hidden: (n: number) => `${n} hidden by filters`,
  clear: 'Clear selection',
  cleared: 'Selection cleared',
  undo: 'Undo',
  confirm: (action: string, n: number) => `${action} ${n} ${n === 1 ? 'item' : 'items'}?`,
  affects: (n: number) => `Applies to ${n} selected ${n === 1 ? 'item' : 'items'}.`,
  failed: 'The action failed',
  partial: (ok: number, failed: number) => `${ok} succeeded, ${failed} failed`,
  retry: 'Retry',
  more: 'More',
  label: 'Actions for the selection',
} satisfies NonNullable<LocalePack['SelectionBar']>;
