import { createPortal as reactCreatePortal } from 'react-dom';
import type { ReactNode, ReactPortal } from 'react';
import { useThemeVars } from './context.ts';

/**
 * Popups render in a portal on <body>, outside the ConfigProvider's wrapper element, so its theme
 * CSS variables would not reach them. React context does reach portals, so this scope reads the
 * nearest theme and puts its variables back on a display: contents wrapper.
 */
function ThemeScope({ children }: { children: ReactNode }) {
  const vars = useThemeVars();
  if (!vars) return children;
  return (
    <div className="contents" style={vars}>
      {children}
    </div>
  );
}

/**
 * Drop-in for react-dom's createPortal that keeps the ConfigProvider theme. While an element is in full
 * screen, a popup aimed at <body> goes into that element instead: the browser shows only the full-screen
 * element, so a popup on <body> would stay hidden behind it.
 */
export function createPortal(node: ReactNode, container: Element | DocumentFragment, key?: string | null): ReactPortal {
  const doc = typeof document === 'undefined' ? null : document;
  const full = doc && container === doc.body ? doc.fullscreenElement : null;
  return reactCreatePortal(<ThemeScope>{node}</ThemeScope>, full ?? container, key);
}
