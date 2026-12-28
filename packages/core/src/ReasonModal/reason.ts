/*
 * Reason dialog logic shared by the framework layers: how the picked reasons and the note are joined,
 * and what is missing before the reason can be sent.
 */

/** Joins the picked reasons and the trimmed note: "Price too high. Ask for a second quotation". */
export function joinReason(picked: readonly string[], note: string): string {
  return [...picked, note.trim()].filter(Boolean).join('. ');
}

export interface ReasonCheck {
  /** A reason or a note is needed */
  required?: boolean;
  /** The quick reasons picked */
  picked: readonly string[];
  /** The note as typed */
  note: string;
  /** Minimum length of the trimmed note; 0 or undefined for none */
  minLength?: number;
}

/**
 * What stops the reason from being sent: 'required' when nothing was given, 'short' when a typed note
 * is shorter than minLength, or null when it can go. A picked reason alone is enough, so minLength
 * does not ask for a note on top of it.
 */
export function reasonProblem({ required = true, picked, note, minLength = 0 }: ReasonCheck): 'required' | 'short' | null {
  const text = note.trim();
  if (required && !picked.length && !text) return 'required';
  const min = Math.max(0, Math.floor(minLength || 0));
  if (min && text.length > 0 && text.length < min) return 'short';
  return null;
}
