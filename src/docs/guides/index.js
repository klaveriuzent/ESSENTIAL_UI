// Guide page components by file name, as named in the `guide` field of src/docs/pages.js.
// The introduction is the home page and comes with the first file; the others load when their page opens (the
// changelog alone is a quarter of the text of the whole site).
import Introduction from './Introduction.jsx';
import Pengantar from './Pengantar.jsx';

export const guides = { Introduction, Pengantar };

/** name -> () => import(...) of the guides that load on demand. */
export const guideLoaders = {
  Changelog: () => import('./Changelog.jsx'),
  FrameworkPaket: () => import('./FrameworkPaket.jsx'),
  FrameworksPackages: () => import('./FrameworksPackages.jsx'),
  GettingStarted: () => import('./GettingStarted.jsx'),
  Memulai: () => import('./Memulai.jsx'),
  PakaiDenganAI: () => import('./PakaiDenganAI.jsx'),
  PembuatTema: () => import('./PembuatTema.jsx'),
  ThemeBuilder: () => import('./ThemeBuilder.jsx'),
  UsingWithAI: () => import('./UsingWithAI.jsx'),
};
