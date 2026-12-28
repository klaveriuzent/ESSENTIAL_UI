// English texts of AppHeader: enUS.AppHeader (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  toggleSidebar: 'Toggle sidebar',
  toggleFullscreen: 'Toggle fullscreen',
  exitFullscreen: 'Exit fullscreen',
  switchToLight: 'Switch to light mode',
  switchToDark: 'Switch to dark mode',
  badgeNew: 'new',
  userMenu: (name: string) => `Account menu, ${name}`,
  nav: 'Top links',
  moreLinks: 'More links',
} satisfies NonNullable<LocalePack['AppHeader']>;
