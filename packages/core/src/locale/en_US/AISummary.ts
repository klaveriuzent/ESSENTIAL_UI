// English texts of AISummary: enUS.AISummary (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  title: 'Summary',
  aiGenerated: 'AI-generated',
  intro: 'Get a short summary of this document: what it is about, the amounts, and what needs attention.',
  generate: 'Summarize',
  regenerate: 'Regenerate',
  stop: 'Stop',
  stopped: 'Stopped before the end.',
  copy: 'Copy',
  copied: 'Copied',
  good: 'Helpful',
  bad: 'Not helpful',
  thanks: 'Thanks for the feedback.',
  error: 'The summary could not be made.',
  retry: 'Try again',
  writing: 'Writing the summary…',
  disclaimer: 'Made by AI and may contain mistakes. Check important figures against the document.',
  sources: 'Sources',
} satisfies NonNullable<LocalePack['AISummary']>;
