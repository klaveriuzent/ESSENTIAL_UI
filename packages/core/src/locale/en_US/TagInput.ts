// English texts of TagInput: enUS.TagInput (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  remove: (tag: string) => `Remove ${tag}`,
  duplicate: (tag: string) => `"${tag}" is already in the list`,
  invalid: (tag: string) => `"${tag}" is not valid`,
  max: (n: number) => `At most ${n} items`,
} satisfies NonNullable<LocalePack['TagInput']>;
