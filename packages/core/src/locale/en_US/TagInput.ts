// English texts of TagInput: enUS.TagInput (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  remove: (tag: string) => `Remove tag ${tag}`,
  duplicate: (tag: string) => `"${tag}" is already in the list`,
  invalid: (tag: string) => `"${tag}" is not valid; check how it is written`,
  max: (n: number) => `At most ${n} items; remove one first`,
  duplicates: (n: number) => `${n} entries are already in the list`,
  invalids: (n: number) => `${n} entries are not valid; check how they are written`,
  overflow: (n: number, max: number) => `${n} entries not added: at most ${max} items`,
  full: (n: number) => `At most ${n} items. Remove a tag to add another.`,
  added: (tag: string, count: number, max?: number) => (max ? `Tag ${tag} added, ${count} of ${max}` : `Tag ${tag} added`),
  addedMany: (n: number, count: number, max?: number) => (max ? `${n} tags added, ${count} of ${max}` : `${n} tags added`),
  removed: (tag: string) => `Tag ${tag} removed`,
  restored: (tag: string) => `Tag ${tag} restored`,
  confirmRemove: (tag: string) => `Press Backspace again to remove tag ${tag}`,
  undo: 'Undo',
  count: (n: number, max?: number) => (max ? `${n} of ${max} items` : `${n} items`),
  list: 'Tags',
} satisfies NonNullable<LocalePack['TagInput']>;
