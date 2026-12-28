import { useEffect, useRef } from 'react';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import type { FocusEvent, MouseEvent, PointerEvent } from 'react';
import type { Box, FlowNote as FlowNoteData } from '@klaveriuzent/essential-ui-core/FlowDiagram/flow.js';

/** The fields of a note this component draws. */
export interface FlowNoteNote extends FlowNoteData {
  /** The text; with several lines the first one is the title */
  text?: string;
  /** Theme color name or CSS color. @default 'warning' */
  color?: string;
}

export interface FlowNoteProps {
  /** The note */
  note: FlowNoteNote;
  /** Its place and size now (also while dragged or resized), in diagram units */
  box: Box;
  /** A theme color name or CSS color as a CSS value */
  colorVar: (color: string) => string;
  /** Part of the selection */
  selected: boolean;
  /** Editor mode: focusable, menus, resize grip */
  editable: boolean;
  /** Its text editor is open */
  editing: boolean;
  /** Notes can be dragged */
  draggable: boolean;
  /** Text of an empty note */
  placeholder: string;
  /** Label of the edit action (screen readers) */
  editLabel: string;
  /** A press on the note (drag or select) */
  onPress: (e: PointerEvent<HTMLDivElement>) => void;
  /** A press on the resize grip */
  onResizePress: (e: PointerEvent<HTMLSpanElement>) => void;
  /** Open the text editor */
  onEdit: () => void;
  /** The edited text is done */
  onSave: (text: string) => void;
  /** The edit was cancelled */
  onCancel: () => void;
  /** Right-click (or the Menu key) on the note */
  onContextMenu: (e: MouseEvent<HTMLDivElement>) => void;
  /** The note itself got the focus */
  onFocus: (e: FocusEvent<HTMLDivElement>) => void;
}

/**
 * A note on the diagram canvas (not tied to any step), e.g. "Q1 change: GM approval added". The first
 * line of a note with several lines shows as its title. FlowDiagram owns the data and the dragging;
 * this draws the note, its text editor and its resize grip.
 */
export default function FlowNote({
  note,
  box,
  colorVar,
  selected,
  editable,
  editing,
  draggable,
  placeholder,
  editLabel,
  onPress,
  onResizePress,
  onEdit,
  onSave,
  onCancel,
  onContextMenu,
  onFocus,
}: FlowNoteProps) {
  const color = colorVar(note.color ?? 'warning');
  const done = useRef(false); // Enter / Escape already finished the edit, so the blur that follows does nothing
  useEffect(() => {
    if (editing) done.current = false;
  }, [editing]);
  const [first, ...rest] = String(note.text ?? '').split('\n');
  const finish = (save: boolean, value?: string) => {
    if (done.current) return;
    done.current = true;
    if (save) onSave(value ?? '');
    else onCancel();
  };

  return (
    <div
      role={editable ? 'button' : 'note'}
      tabIndex={editable && !editing ? 0 : undefined}
      aria-label={editable ? `${editLabel}: ${first}` : undefined}
      aria-haspopup={editable ? 'menu' : undefined}
      onPointerDown={(e) => {
        e.stopPropagation();
        if (!editing) onPress(e);
      }}
      onDoubleClick={(e) => {
        e.stopPropagation();
        if (editable) onEdit();
      }}
      onKeyDown={(e) => {
        if (editable && !editing && e.key === 'Enter') {
          e.preventDefault();
          e.stopPropagation();
          onEdit();
        }
      }}
      onFocus={(e) => e.target === e.currentTarget && onFocus(e)}
      onContextMenu={onContextMenu}
      className={cx(
        'absolute touch-none overflow-hidden rounded-lg border bg-surface shadow-sm outline-none focus-visible:ring-2 focus-visible:ring-primary dark:bg-surface-dark',
        selected && 'ring-2 ring-primary/40',
        editable && draggable && !editing ? 'cursor-grab active:cursor-grabbing' : 'cursor-default'
      )}
      style={{ left: box.x, top: box.y, width: box.w, height: box.h, borderColor: `color-mix(in srgb, ${color} 45%, transparent)` }}
    >
      <div aria-hidden="true" className="absolute inset-0" style={{ background: `color-mix(in srgb, ${color} 16%, transparent)` }} />
      {editing ? (
        <textarea
          autoFocus
          defaultValue={note.text ?? ''}
          placeholder={placeholder}
          aria-label={editLabel}
          onPointerDown={(e) => e.stopPropagation()}
          onBlur={(e) => finish(true, e.currentTarget.value)}
          onKeyDown={(e) => {
            if (e.key === 'Escape') {
              e.preventDefault();
              e.stopPropagation();
              finish(false);
            } else if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) {
              e.preventDefault();
              finish(true, e.currentTarget.value);
            }
          }}
          className="relative size-full resize-none bg-transparent px-3 py-2 text-[13px] leading-5 outline-none select-text placeholder:text-ink/65 dark:placeholder:text-ink-dark/65"
        />
      ) : (
        <div className="relative size-full overflow-hidden px-3 py-2 text-[13px] leading-5 break-words whitespace-pre-wrap">
          {rest.length ? (
            <>
              <div className="font-semibold">{first}</div>
              <div className="text-ink/70 dark:text-ink-dark/70">{rest.join('\n')}</div>
            </>
          ) : (
            first || <span className="text-ink/65 dark:text-ink-dark/65">{placeholder}</span>
          )}
        </div>
      )}
      {editable && !editing && (
        // resize grip in the bottom-right corner
        <span
          aria-hidden="true"
          onPointerDown={(e) => {
            e.stopPropagation();
            onResizePress(e);
          }}
          className="absolute right-0 bottom-0 size-4 cursor-nwse-resize"
          style={{ background: `linear-gradient(135deg, transparent 50%, color-mix(in srgb, ${color} 55%, transparent) 50%)` }}
        />
      )}
    </div>
  );
}
