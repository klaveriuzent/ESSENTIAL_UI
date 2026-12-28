/*
 * Helpers for AISuggestion, kept free of React so tests/core/aiSuggestion.test.js can run them.
 */

/** "92%" for 0.92; null without a confidence. */
export const percent = (confidence: unknown): string | null => (confidence == null || Number.isNaN(Number(confidence)) ? null : `${Math.round(Number(confidence) * 100)}%`);

/** Confidence in words: high from 0.8, medium from 0.5, low below; null without a confidence. */
export function confidenceLevel(confidence: unknown): 'high' | 'medium' | 'low' | null {
  if (confidence == null || Number.isNaN(Number(confidence))) return null;
  const c = Number(confidence);
  return c >= 0.8 ? 'high' : c >= 0.5 ? 'medium' : 'low';
}

const text = (v: unknown): string => (v == null ? '' : String(v));

type KeyLike = { key: string; shiftKey?: boolean; ctrlKey?: boolean; altKey?: boolean; metaKey?: boolean; isComposing?: boolean };

/**
 * Whether Tab in the bound field should take the suggestion: plain Tab (no Shift / Ctrl / Alt / Meta),
 * the field already holding the start of the suggestion (typed by the user), and the suggestion not already there.
 * An empty field never takes it: there Tab only moves to the next field.
 */
export function acceptsOnTab(event: KeyLike, fieldValue: unknown, suggestion: unknown): boolean {
  if (event.key !== 'Tab' || event.shiftKey || event.ctrlKey || event.altKey || event.metaKey || event.isComposing) return false;
  const typed = text(fieldValue).trim().toLowerCase();
  const target = text(suggestion).toLowerCase();
  if (!typed || !target || typed === target) return false;
  return target.startsWith(typed);
}

/** Whether the key is the shortcut that takes the suggestion at any time: Alt+Enter (Option+Enter on a Mac). */
export const acceptsOnShortcut = (event: KeyLike): boolean => event.key === 'Enter' && !!event.altKey && !event.shiftKey && !event.ctrlKey && !event.metaKey && !event.isComposing;

/** The part of the suggestion still to type after what is in the field ("PT Al" -> "fa Komputer"). */
export function completionOf(fieldValue: unknown, suggestion: unknown): string {
  const typed = text(fieldValue);
  const target = text(suggestion);
  if (!typed || !target.toLowerCase().startsWith(typed.toLowerCase())) return '';
  return target.slice(typed.length);
}

/** Items of a group not yet accepted or dismissed, in order. */
export const remaining = <T extends { key: string | number }>(items: T[], decided: Record<string | number, unknown>): T[] => items.filter((item) => !decided[item.key]);
