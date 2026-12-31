// English texts of ReasonModal: enUS.ReasonModal (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  quickReasons: 'Common reasons',
  note: 'Note',
  reason: 'Reason',
  placeholder: 'Explain the reason',
  required: 'Please give a reason',
  requiredPick: 'Pick at least one reason or write a note',
  requiredHint: 'Required: write a reason',
  requiredPickHint: 'Required: pick a reason or write a note',
  minLength: (n: number) => `At least ${n} characters`,
  tooShort: (n: number) => `Write at least ${n} characters`,
  failed: 'Could not save. Your input is still here, please try again.',
  cancel: 'Cancel',
  busy: 'Still saving. Please wait.',
} satisfies NonNullable<LocalePack['ReasonModal']>;
