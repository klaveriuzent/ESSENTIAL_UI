// English texts of DocumentViewer: enUS.DocumentViewer (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  label: 'Document preview',
  files: 'Files',
  previous: 'Previous file',
  next: 'Next file',
  zoomIn: 'Zoom in',
  zoomOut: 'Zoom out',
  fit: 'Fit to view',
  rotate: 'Rotate',
  download: 'Download',
  open: 'Open in new tab',
  fullscreen: 'Full screen',
  exitFullscreen: 'Exit full screen',
  noPreview: 'No preview for this file type. Download it to open it.',
  loadError: 'The file could not be shown.',
  blocked: 'This address cannot be shown.',
  empty: 'No file',
  position: (n: number, total: number) => `${n} of ${total}`,
} satisfies NonNullable<LocalePack['DocumentViewer']>;
