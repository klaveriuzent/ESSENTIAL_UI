// English texts of Image: enUS.Image (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  preview: 'Preview',
  dialog: 'Image preview',
  toolbar: 'Image tools',
  close: 'Close',
  previous: 'Previous image',
  next: 'Next image',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  rotateLeft: 'Rotate left',
  rotateRight: 'Rotate right',
  flipHorizontal: 'Flip horizontally',
  flipVertical: 'Flip vertically',
  reset: 'Reset',
  download: 'Download',
  error: 'Image failed to load',
  retry: 'Try again',
  counter: (i, n) => `Image ${i} of ${n}`,
  previewOf: (name) => `View preview of ${name}`,
  panLeft: 'Pan left',
  panRight: 'Pan right',
  panUp: 'Pan up',
  panDown: 'Pan down',
} satisfies NonNullable<LocalePack['Image']>;
