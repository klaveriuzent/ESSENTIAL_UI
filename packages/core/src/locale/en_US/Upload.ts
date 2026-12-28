// English texts of Upload: enUS.Upload (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  remove: (name) => `Remove ${name}`,
  preview: (name) => `Preview ${name}`,
  listLabel: 'Attached files',
  uploading: 'Uploading',
  progress: (name) => `Uploading ${name}`,
  done: (name) => `${name} uploaded`,
  failed: 'Failed',
  uploadFailed: (name) => `${name} failed to upload`,
  networkError: 'The connection was lost. Check the network, then try again.',
  serverError: (status) => `The server refused the file (${status}). Try again, or contact the administrator.`,
  retry: 'Try again',
  retryFile: (name) => `Try again ${name}`,
  wrongType: (name, types) => `${name} cannot be added. Only ${types} files are allowed.`,
  tooLarge: (name, max) => `${name} cannot be added: it is larger than ${max}. Choose a smaller file.`,
  limitReached: (name, max) => `${name} was not added: at most ${max} files. Remove a file first.`,
  onlyOne: (name) => `${name} was not added: choose one file only.`,
  rejected: (name, reason) => (reason ? `${name} was not added: ${reason}` : `${name} was not added.`),
  maxFiles: (max) => `Max ${max} files`,
  removed: (name) => `${name} removed.`,
  replaced: (oldName, newName) => `${oldName} was replaced by ${newName}.`,
  undo: 'Undo',
  dismiss: 'Close message',
  kind: (kind) => ({ image: 'image', video: 'video', audio: 'audio' } as Record<string, string | undefined>)[kind] ?? String(kind),
} satisfies NonNullable<LocalePack['Upload']>;
