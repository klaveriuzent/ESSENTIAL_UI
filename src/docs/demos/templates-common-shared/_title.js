// Names the browser tab on pages without the app frame (the frame does it itself).
import { useEffect } from 'react';
import { COMMON_APP } from './_menu.jsx';

/** useTabTitle('Masuk') → "Masuk · Portal Kantor"; the earlier title comes back when the page is left. */
export function useTabTitle(title) {
  useEffect(() => {
    const before = document.title;
    document.title = `${title} · ${COMMON_APP}`;
    return () => {
      document.title = before;
    };
  }, [title]);
}
