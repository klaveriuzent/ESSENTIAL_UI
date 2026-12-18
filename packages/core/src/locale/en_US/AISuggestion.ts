// English texts of AISuggestion: enUS.AISuggestion (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  suggestion: 'Suggestion',
  accept: 'Accept',
  dismiss: 'Dismiss',
  why: 'Why?',
  whyTitle: 'Why this suggestion',
  confidence: 'Confidence',
  source: 'Based on',
  tabHint: 'Tab to accept',
  suggestions: (n) => `${n} ${n === 1 ? 'suggestion' : 'suggestions'}`,
  acceptAll: 'Accept all',
  dismissAll: 'Dismiss all',
  allDone: 'All suggestions handled.',
} satisfies NonNullable<LocalePack['AISuggestion']>;
