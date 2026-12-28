import { Children, isValidElement, useState } from 'react';
import { announce } from '@klaveriuzent/essential-ui-core/Button/a11y.js';
import { focusAfterRemove } from '@klaveriuzent/essential-ui-core/Tag/remove.js';
import { X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { TAG_PARTS, checkableTagLook, tagDotLook, tagLook } from '@klaveriuzent/essential-ui-core/recipes/tag.js';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { HTMLAttributes, MouseEvent, ReactNode } from 'react';
import type { TAG_COLORS, TagVariant } from '@klaveriuzent/essential-ui-core/recipes/tag.js';

export type { TagVariant };

/** Parts of a Tag (classNames / styles keys; data-slot="tag-<part>"). */
export type TagPart = 'root' | 'dot' | 'icon' | 'label' | 'close';

/** Parts of a Tag.CheckableTag (data-slot="tag-checkable", "tag-checkable-icon"). */
export type TagCheckableTagPart = 'root' | 'icon';

/** Preset color (status, theme or named), or any CSS color. */
export type TagColor = keyof typeof TAG_COLORS | (string & {});

export interface TagProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'className' | 'style' | 'children' | 'color'>, PartProps<TagPart> {
  /** Preset color, or any CSS color (solid background; dark text on light hex colors). @default 'default' */
  color?: TagColor;
  /** Icon before the text */
  icon?: ReactNode;
  /** Look: filled (soft tint) / outlined (soft tint + border) / solid (full color); dot = colored dot + text, no box. @default 'filled' */
  variant?: TagVariant;
  /** Older prop (true = outlined, false = filled); variant wins when both are given */
  bordered?: boolean;
  /** Close button. @default false */
  closable?: boolean;
  /** Icon of the close button (setting it also shows the button) */
  closeIcon?: ReactNode;
  /**
   * On close; e.preventDefault() cancels it. Otherwise focus moves to the next (or previous) tag and screen
   * readers hear "<text> removed"
   */
  onClose?: (e: MouseEvent<HTMLButtonElement>) => void;
  /** Corner shape; round = fully rounded ends, like a pill. @default 'default' */
  shape?: 'default' | 'round';
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Tag'>;
  children?: ReactNode;
}

export interface TagCheckableTagProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'className' | 'style' | 'children' | 'onChange'>, PartProps<TagCheckableTagPart> {
  /** Whether it is checked. @default false */
  checked?: boolean;
  /** Called when clicked */
  onChange?: (checked: boolean) => void;
  /** Icon before the text */
  icon?: ReactNode;
  /** Corner shape; round = fully rounded ends. @default 'default' */
  shape?: 'default' | 'round';
  children?: ReactNode;
}

/** The plain text inside a tag's children (nested elements included), for the close button's name. */
function textOf(node: ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') return String(node);
  if (Array.isArray(node)) return node.map(textOf).join('');
  if (isValidElement<{ children?: ReactNode }>(node)) return Children.toArray(node.props.children).map(textOf).join('');
  return '';
}

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { X };

/**
 * Small label for status, category or keywords.
 *
 * @param {string} color          preset ('success' | 'processing' | 'error' | 'warning' | 'default' | theme color |
 *                                'blue' | 'geekblue' | 'cyan' | 'green' | 'lime' | 'yellow' | 'gold' | 'orange' | 'volcano' |
 *                                'red' | 'magenta' | 'purple' | 'gray')
 *                                or any CSS color (solid background; dark text on light hex colors)
 * @param {React.ReactNode} icon  icon before the text
 * @param {'filled'|'outlined'|'solid'|'dot'} variant   look (default filled); filled / outlined / solid (tinted
 *                                without a border / tinted with one / full color), dot: a colored dot before
 *                                plain text, no box, light enough for busy tables
 * @param {boolean} bordered      older prop (true = outlined, false = filled); variant wins when both are given
 * @param {boolean} closable      show a × button
 * @param {React.ReactNode} closeIcon
 * @param {(e) => void} onClose   call e.preventDefault() to keep the tag visible; otherwise focus moves to the next
 *                                (or previous) tag and "<text> removed" is announced
 * @param {object} locale         texts: remove(text) (the × button, "Remove Urgent"), close (when the tag has no text), removed(text)
 * @param {'default'|'round'} shape  round = pill-shaped corners
 * @param {object} classNames / styles   class / style per part: root, dot, icon, label, close
 *                                       (parts carry data-slot="tag-<part>")
 * Defaults for every Tag can come from <ConfigProvider components={{ Tag: {...} }}>.
 */
const DEFAULT_LOCALE = { close: 'Remove', remove: (tag: string) => `Remove ${tag}`, removed: (tag: string) => `${tag} removed` };

export default function Tag(props: TagProps) {
  const {
    locale: localeProp,
    color = 'default',
    variant: variantProp,
    icon,
    bordered,
    closable = false,
    closeIcon,
    onClose,
    shape = 'default',
    className,
    style,
    classNames,
    styles,
    children,
    ...rest // id, aria-*, data-* reach the root element
  } = useComponentProps('Tag', props);
  const slot = slots('tag', { className, style, classNames, styles });
  const { X } = useIcons(ICONS);
  const locale = useComponentLocale('Tag', DEFAULT_LOCALE, localeProp);
  const [visible, setVisible] = useState(true);
  if (!visible) return null;

  const look = tagLook({ color, variant: variantProp, bordered, shape });
  const variant = look.variant;
  const text = textOf(children).trim();
  const close = (e: MouseEvent<HTMLButtonElement>) => {
    e.stopPropagation();
    const root = e.currentTarget.parentElement;
    onClose?.(e);
    if (e.defaultPrevented) return;
    // before the tag goes: focus to the next / previous tag (never lost to the page), then say what went
    focusAfterRemove(root);
    if (text) announce(locale.removed(text), root);
    setVisible(false);
  };
  const dot = variant === 'dot' ? tagDotLook(color) : null;

  return (
    // Border color and fill are separate classes, so 'border-transparent' never fights a preset border color.
    <span {...rest} {...slot('root', look.className, look.style)}>
      {dot && <span aria-hidden="true" {...slot('dot', dot.className, dot.style)} />}
      {icon && <span {...slot('icon', TAG_PARTS.icon)}>{icon}</span>}
      {children !== undefined && children !== null && <span {...slot('label', TAG_PARTS.label)}>{children}</span>}
      {(closable || closeIcon) && (
        <button type="button" aria-label={!text ? locale.close : localeProp?.close && !localeProp.remove ? `${locale.close} ${text}` : locale.remove(text)} onClick={close} {...slot('close', TAG_PARTS.close)}>
          {closeIcon ?? <X />}
        </button>
      )}
    </span>
  );
}

/**
 * Tag that toggles on click, e.g. for category filters.
 *
 * @param {boolean} checked
 * @param {(checked: boolean) => void} onChange
 * @param {'default'|'round'} shape
 * @param {object} classNames / styles   class / style per part: root, icon (data-slot="tag-checkable", "tag-checkable-icon")
 * Defaults can come from <ConfigProvider components={{ 'Tag.CheckableTag': {...} }}>.
 */
function CheckableTag(props: TagCheckableTagProps) {
  const { checked = false, onChange, icon, shape = 'default', className, style, classNames, styles, children, ...rest } = useComponentProps('Tag.CheckableTag', props);
  const slot = slots('tag-checkable', { className, style, classNames, styles });
  return (
    <span
      {...rest}
      role="checkbox"
      aria-checked={checked}
      tabIndex={0}
      onClick={() => onChange?.(!checked)}
      onKeyDown={(e) => {
        if (e.key === ' ' || e.key === 'Enter') {
          e.preventDefault();
          onChange?.(!checked);
        }
      }}
      {...slot('root', checkableTagLook({ checked, shape }))}
    >
      {icon && <span {...slot('icon', TAG_PARTS.icon)}>{icon}</span>}
      {children}
    </span>
  );
}

Tag.CheckableTag = CheckableTag;
