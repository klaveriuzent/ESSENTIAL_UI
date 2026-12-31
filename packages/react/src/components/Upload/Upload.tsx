import { cloneElement, isValidElement, useEffect, useId, useRef, useState } from 'react';
import { CircleAlert, Eye, FileText, Image as ImageIcon, Loader2, RotateCw, Trash2, X } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { checkFiles, describeAccept, formatBytes } from '@klaveriuzent/essential-ui-core/Upload/uploadUtils.js';
import { useFieldPreset, useFieldProps } from '../Form/context.ts';
import { useComponentLocale, useFormatLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { DragEvent, HTMLAttributes, KeyboardEvent, ReactElement, ReactNode } from 'react';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, Eye, FileText, Image: ImageIcon, Loader2, RotateCw, Trash2, X };

/** Return this from beforeUpload to drop the file completely (Upload.LIST_IGNORE). */
const LIST_IGNORE: unique symbol = Symbol('LIST_IGNORE');

/** Parts of an Upload (classNames / styles keys; data-slot="upload-<part>"). */
export type UploadPart = 'root' | 'trigger' | 'list' | 'item' | 'item-icon' | 'item-name' | 'item-actions' | 'item-action' | 'progress' | 'notice';

/** Status of a file in the list ('removed' only in the onChange that removes it). */
export type UploadFileStatus = 'uploading' | 'done' | 'error' | 'removed';

/** A file in the list. */
export interface UploadFile {
  /** Unique id */
  uid: string;
  /** File name */
  name: string;
  /** Upload status */
  status?: UploadFileStatus;
  /** Progress 0-100 */
  percent?: number;
  /** File link */
  url?: string;
  /** Thumbnail link */
  thumbUrl?: string;
  /** Description of the picture (picture-card thumbnail); without it the thumbnail is decorative and the name is read */
  alt?: string;
  /** Server response */
  response?: unknown;
  /** Upload error */
  error?: Error;
  /** The original browser File */
  originFileObj?: File;
  /** Size in bytes */
  size?: number;
  /** MIME type */
  type?: string;
}

/** What onChange receives: the file that changed and the whole list. */
export interface UploadChangeParam {
  file: UploadFile;
  fileList: UploadFile[];
}

/** Return this from beforeUpload to drop the file completely. */
export type UploadListIgnore = typeof LIST_IGNORE;

/** What beforeUpload may return: false = add without uploading, a Blob = upload that instead, LIST_IGNORE = drop. */
export type UploadBeforeResult = boolean | void | Blob | UploadListIgnore;

/** What customRequest receives; call onProgress / onSuccess / onError. */
export interface UploadRequestOptions {
  /** The Upload's action */
  action: string | undefined;
  /** HTTP method */
  method: string;
  /** Form field name of the file */
  filename: string;
  /** The file (or what beforeUpload returned) */
  file: Blob;
  /** Extra form fields */
  data: Record<string, string | Blob> | undefined;
  /** Request headers (null = not sent) */
  headers: Record<string, string | null> | undefined;
  /** Send cookies cross-origin */
  withCredentials: boolean | undefined;
  /** Progress 0-100 */
  onProgress(event: { percent: number }): void;
  /** Done; response becomes file.response (its url, if any, file.url) */
  onSuccess(response: unknown): void;
  /** Failed; error.message is shown under the file */
  onError(error: Error, response?: unknown): void;
}

/** What customRequest returns: an abort function, used on remove / unmount. */
export interface UploadRequestHandle {
  abort?: () => void;
}

/** Buttons of the built-in rows. */
export interface UploadShowListOptions {
  /** Show the remove button. @default true */
  showRemoveIcon?: boolean;
  /** Show the preview button (picture-card). @default true */
  showPreviewIcon?: boolean;
}

/** actions passed to itemRender. */
export interface UploadItemActions {
  remove: () => void;
  preview: () => void;
  /** Upload a failed file again (does nothing for other files) */
  retry: () => void;
}

export interface UploadProps extends Omit<HTMLAttributes<HTMLDivElement>, 'onChange' | 'className' | 'style' | 'children' | 'defaultValue'>, PartProps<UploadPart> {
  /** Server URL; files are sent as multipart POST with progress */
  action?: string;
  /** HTTP method of the built-in request. @default 'post' */
  method?: string;
  /** Your own upload: call onProgress / onSuccess / onError */
  customRequest?: (options: UploadRequestOptions) => UploadRequestHandle | void;
  /** File list (controlled) */
  fileList?: UploadFile[];
  /** File list at the start (uncontrolled). @default [] */
  defaultFileList?: UploadFile[];
  /** Every add, progress, finish, or removal */
  onChange?: (info: UploadChangeParam) => void;
  /** false = add without uploading; Upload.LIST_IGNORE = drop the file silently; rejected Promise = skip (its message is shown) */
  beforeUpload?: (file: File, fileList: File[]) => UploadBeforeResult | Promise<UploadBeforeResult>;
  /** Allowed file types, e.g. ".pdf,image/*"; other files are refused with a message */
  accept?: string;
  /** Largest file in bytes; larger files are refused with a message */
  maxSize?: number;
  /** Allow several files. @default false */
  multiple?: boolean;
  /** Max files; 1 = a new file replaces the old one, more = extra files are refused with a message */
  maxCount?: number;
  /** File list style. @default 'text' */
  listType?: 'text' | 'picture' | 'picture-card';
  /** Show the file list. An object hides the remove button (showRemoveIcon) or the preview button (showPreviewIcon, in picture-card). @default true */
  showUploadList?: boolean | UploadShowListOptions;
  /** Your own row per file. originNode is the built-in row (you can place it inside yours), actions.remove / preview / retry run remove / preview / upload again */
  itemRender?: (originNode: ReactNode, file: UploadFile, fileList: UploadFile[], actions: UploadItemActions) => ReactNode;
  /** Return false to keep the file */
  onRemove?: (file: UploadFile) => boolean | void | Promise<boolean | void>;
  /** Name or preview button clicked */
  onPreview?: (file: UploadFile) => void;
  /** Form field name of the file (built-in request). @default 'file' */
  name?: string;
  /** Extra form fields (built-in request) */
  data?: Record<string, string | Blob>;
  /** Request headers (built-in request); null = not sent */
  headers?: Record<string, string | null>;
  /** Send cookies cross-origin (built-in request) */
  withCredentials?: boolean;
  /** Disabled. @default false */
  disabled?: boolean;
  /** This component's texts; can also be set for all of them through ConfigProvider */
  locale?: ComponentLocaleProp<'Upload'>;
  /** Trigger: a button, or the content of the drop area */
  children?: ReactNode;
}

/** Upload.Dragger: the same props as Upload; children are the content of the drop area. */
export type UploadDraggerProps = UploadProps;

/** Inside the module only: Upload.Dragger renders Upload with this flag, so it is not part of the public props. */
type UploadInnerProps = UploadProps & { _dragger?: boolean };

type UploadSlot = Slot<UploadPart>;
type UploadLocale = ComponentLocale<'Upload'>;

/** What isImage / isSvg read of a File or a list item. */
interface FileLike {
  type?: string;
  name?: string;
  url?: string;
}

/** The message shown near the upload area: refused files, or the file just removed (with Undo). */
type Notice = { kind: 'error'; messages: string[] } | { kind: 'removed'; file: UploadFile; index: number };

/** The url in a server response ({ url }), if it has one. */
const urlOf = (response: unknown): string | undefined =>
  response && typeof response === 'object' && 'url' in response && typeof response.url === 'string' ? response.url : undefined;

let uidCounter = 0;
const newUid = () => `essential-upload-${Date.now()}-${++uidCounter}`;
const isSvg = (file: FileLike) => /svg/i.test(file.type ?? '') || /\.svg$/i.test(file.name ?? '');
const isImage = (file: FileLike) => /^image\//.test(file.type ?? '') || /\.(png|jpe?g|gif|webp|svg)$/i.test(file.name ?? file.url ?? '');

/** Errors of the built-in request and their HTTP status (0 = no connection), so they are shown in the locale's words. */
const builtInErrors = new WeakMap<Error, number>();

/** Default request: multipart POST with progress's built-in uploader. */
function xhrRequest({ action, method, filename, file, data, headers, withCredentials, onProgress, onSuccess, onError }: UploadRequestOptions): UploadRequestHandle {
  const xhr = new XMLHttpRequest();
  const form = new FormData();
  Object.entries(data ?? {}).forEach(([k, v]) => form.append(k, v));
  form.append(filename, file);
  const fail = (message: string, status: number, body?: unknown) => {
    const error = new Error(message);
    builtInErrors.set(error, status);
    onError(error, body);
  };
  xhr.upload.onprogress = (e) => e.total > 0 && onProgress({ percent: (e.loaded / e.total) * 100 });
  xhr.onerror = () => fail('Network error', 0);
  xhr.onload = () => {
    let body: unknown = xhr.responseText;
    try {
      body = JSON.parse(xhr.responseText);
    } catch {
      // not JSON; keep the text
    }
    if (xhr.status < 200 || xhr.status >= 300) fail(`Upload failed (${xhr.status})`, xhr.status, body);
    else onSuccess(body);
  };
  // without an action the browser turns undefined into a URL too; String() keeps that
  xhr.open(method, String(action), true);
  xhr.withCredentials = !!withCredentials;
  Object.entries(headers ?? {}).forEach(([k, v]) => v !== null && xhr.setRequestHeader(k, v));
  xhr.send(form);
  return { abort: () => xhr.abort() };
}

/** Why a file failed, in words for people: the locale's text for built-in request errors, else the error's own message. */
function errorText(error: Error | undefined, locale: UploadLocale): string {
  if (!error) return '';
  const status = builtInErrors.get(error);
  if (status !== undefined) return status ? locale.serverError(status) : locale.networkError;
  return typeof error.message === 'string' ? error.message : '';
}

function ProgressBar({ percent, label, slot }: { percent: number | undefined; label: string; slot: UploadSlot }) {
  const value = Math.max(0, Math.min(100, Math.round(percent ?? 0)));
  return (
    <span className="mt-1 flex items-center gap-2">
      <span
        role="progressbar"
        aria-label={label}
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={value}
        {...slot('progress', 'block h-1 min-w-0 flex-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/15')}
      >
        <span className="block h-full rounded-full bg-primary transition-[width] motion-reduce:transition-none" style={{ width: `${value}%` }} />
      </span>
      <span aria-hidden="true" className="shrink-0 text-xs text-ink/65 tabular-nums dark:text-ink-dark/65">
        {value}%
      </span>
    </span>
  );
}

// 24 px buttons, 44 px on touch screens; the ring is solid so it stands out on any background
const focusRing = 'outline-none focus-visible:ring-2 focus-visible:ring-primary';
const iconButton = cx(
  'flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-ink/65 dark:text-ink-dark/65 transition-colors hover:bg-black/5 hover:text-ink dark:hover:text-ink-dark dark:hover:bg-white/10 pointer-coarse:size-11 [&_svg]:size-4',
  focusRing
);
const textButton = cx(
  'inline-flex h-6 shrink-0 cursor-pointer items-center gap-1 rounded px-1.5 text-xs font-medium text-primary-strong transition-colors hover:bg-primary/10 dark:text-primary-light pointer-coarse:h-11 [&_svg]:size-3.5',
  focusRing
);

interface ListItemProps {
  file: UploadFile;
  listType: 'text' | 'picture' | 'picture-card';
  onRemove: (file: UploadFile) => void;
  onPreview: ((file: UploadFile) => void) | undefined;
  /** Set when the file failed and can be sent again */
  onRetry: ((file: UploadFile) => void) | undefined;
  disabled: boolean;
  locale: UploadLocale;
  slot: UploadSlot;
  showRemove?: boolean;
  showPreview?: boolean;
  as?: 'li' | 'div';
}

function ListItem({ file, listType, onRemove, onPreview, onRetry, disabled, locale, slot, showRemove = true, showPreview = true, as: Tag = 'li' }: ListItemProps) {
  const { CircleAlert, Eye, FileText, Image: ImageIcon, Loader2, RotateCw, Trash2 } = useIcons(ICONS);
  const statusId = useId();
  const error = file.status === 'error';
  const uploading = file.status === 'uploading';
  const reason = error ? errorText(file.error, locale) : '';
  const thumb = file.thumbUrl ?? file.url;
  const canRemove = !disabled && showRemove;
  const describedBy = error ? statusId : undefined;
  // the li carries the uid so focus can find the row again after a remove / retry
  const rowAttrs = Tag === 'li' ? { 'data-upload-uid': file.uid } : {};
  // a local (blob:) SVG opened as a page would run its scripts in the app's origin: download it instead
  const localSvg = /^blob:/i.test(file.url ?? '') && isSvg(file);
  // long names wrap on narrow screens and are cut with an ellipsis from sm up; the full name is in the tooltip
  const nameClass = 'min-w-0 [overflow-wrap:anywhere] sm:truncate';
  const name = file.url && !/^\s*javascript:/i.test(file.url) ? (
    <a
      href={file.url}
      target="_blank"
      rel="noreferrer"
      title={file.name}
      aria-describedby={describedBy}
      download={localSvg ? file.name || true : undefined}
      onClick={(e) => onPreview && (e.preventDefault(), onPreview(file))}
      {...slot('item-name', cx(nameClass, 'rounded hover:text-primary dark:hover:text-primary-light', focusRing))}
    >
      {file.name}
    </a>
  ) : (
    <span title={file.name} {...slot('item-name', nameClass)}>
      {file.name}
    </span>
  );
  const retryButton = onRetry && !disabled && (
    <button type="button" aria-label={locale.retryFile(file.name)} aria-describedby={describedBy} onClick={() => onRetry(file)} {...slot('item-action', textButton)}>
      <RotateCw aria-hidden="true" />
      {locale.retry}
    </button>
  );
  const removeButton = canRemove && (
    <button type="button" aria-label={locale.remove(file.name)} aria-describedby={describedBy} onClick={() => onRemove(file)} {...slot('item-action', iconButton)}>
      <Trash2 />
    </button>
  );

  if (listType === 'picture-card') {
    const canPreview = showPreview && !uploading && !error && (file.url || thumb);
    return (
      <Tag {...rowAttrs} className="flex w-26 list-none flex-col gap-1">
        <div
          title={file.name}
          {...slot('item', cx('relative size-26 overflow-hidden rounded-md border p-1.5', error ? 'border-2 border-danger' : 'border-line dark:border-line-dark'))}
        >
          {uploading ? (
            <div className="flex size-full flex-col items-center justify-center gap-1 text-xs text-ink/65 dark:text-ink-dark/65">
              {locale.uploading}
              <span className="w-4/5">
                <ProgressBar percent={file.percent} label={locale.progress(file.name)} slot={slot} />
              </span>
              <span className="sr-only">{file.name}</span>
            </div>
          ) : error ? (
            // not colour alone: an icon and the word "Failed"; the reason is under the tile and read with the buttons
            <div className="flex size-full flex-col items-center justify-center gap-0.5 px-1 text-center text-xs text-danger-strong dark:text-danger-light">
              <CircleAlert aria-hidden="true" {...slot('item-icon', 'size-5 shrink-0')} />
              <span className="font-semibold">{locale.failed}</span>
              <span {...slot('item-name', 'line-clamp-2 break-all')}>{file.name}</span>
              {!reason && (
                <span id={statusId} className="sr-only">
                  {locale.failed}
                </span>
              )}
            </div>
          ) : thumb && isImage(file) ? (
            <>
              <img src={thumb} alt={file.alt ?? ''} {...slot('item-icon', 'size-full rounded object-cover')} />
              {!file.alt && <span className="sr-only">{file.name}</span>}
            </>
          ) : (
            <div className="flex size-full flex-col items-center justify-center gap-1 px-1 text-center text-xs text-ink/65 dark:text-ink-dark/65">
              <FileText aria-hidden="true" {...slot('item-icon', 'size-6')} />
              <span {...slot('item-name', 'line-clamp-2 break-all')}>{file.name}</span>
            </div>
          )}
        </div>
        {error && reason && (
          // the 104 px tile has no room for it, so the reason stands under the tile in full
          <p id={statusId} className="m-0 text-center text-xs [overflow-wrap:anywhere] text-danger-strong dark:text-danger-light">
            <span className="sr-only">{locale.failed}: </span>
            {reason}
          </p>
        )}
        {(canPreview || canRemove || retryButton) && (
          // always visible under the tile (not only on hover), so touch and keyboard users see them too
          <div {...slot('item-actions', 'flex flex-wrap items-center justify-center gap-1')}>
            {canPreview && (
              <button type="button" aria-label={locale.preview(file.name)} onClick={() => onPreview?.(file)} {...slot('item-action', iconButton)}>
                <Eye />
              </button>
            )}
            {retryButton}
            {removeButton}
          </div>
        )}
      </Tag>
    );
  }

  const picture = listType === 'picture';
  return (
    <Tag
      {...rowAttrs}
      {...slot(
        'item',
        cx(
          // every file is a small card: icon tile (or thumbnail), name, progress / error, buttons
          'flex items-center gap-2.5 rounded-md border bg-surface text-sm dark:bg-surface-dark',
          picture ? 'p-2' : 'py-1.5 pr-1.5 pl-2',
          error ? 'border-danger' : 'border-line dark:border-line-dark'
        )
      )}
    >
      {picture ? (
        <span {...slot('item-icon', 'flex size-12 shrink-0 items-center justify-center overflow-hidden rounded bg-page dark:bg-page-dark')}>
          {uploading ? (
            <Loader2 aria-hidden="true" className="size-5 animate-spin text-primary dark:text-primary-light" />
          ) : error ? (
            <CircleAlert aria-hidden="true" className="size-5 text-danger-strong dark:text-danger-light" />
          ) : thumb && isImage(file) ? (
            <img src={thumb} alt={file.alt ?? ''} className="size-full object-cover" />
          ) : (
            <ImageIcon aria-hidden="true" className="size-5 text-ink/65 dark:text-ink-dark/65" />
          )}
        </span>
      ) : (
        <span
          aria-hidden="true"
          {...slot(
            'item-icon',
            cx('flex size-8 shrink-0 items-center justify-center rounded-md [&_svg]:size-4', error ? 'bg-danger/10 text-danger-strong dark:text-danger-light' : 'bg-primary/10 text-primary-strong dark:text-primary-light')
          )}
        >
          {uploading ? <Loader2 className="animate-spin" /> : error ? <CircleAlert /> : <FileText />}
        </span>
      )}
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex min-w-0 items-center gap-1.5">{name}</span>
        {uploading && <ProgressBar percent={file.percent} label={locale.progress(file.name)} slot={slot} />}
        {error && (
          <span id={statusId} className="text-xs text-danger-strong dark:text-danger-light">
            <span className="font-semibold">{locale.failed}</span>
            {reason && `: ${reason}`}
          </span>
        )}
      </span>
      {(retryButton || removeButton) && (
        <span {...slot('item-actions', 'flex shrink-0 items-center gap-1')}>
          {retryButton}
          {removeButton}
        </span>
      )}
    </Tag>
  );
}

const DEFAULT_LOCALE = {
  remove: (name) => `Remove ${name}`,
  preview: (name) => `Preview ${name}`,
  listLabel: 'Attached files',
  uploading: 'Uploading',
  progress: (name) => `Uploading ${name}`,
  done: (name) => `${name} uploaded`,
  failed: 'Failed',
  uploadFailed: (name) => `${name} failed to upload`,
  networkError: 'The connection was lost. Check the network, then try again.',
  serverError: (status) => `The server refused the file (${status}). Try again, or contact the administrator.`,
  retry: 'Try again',
  retryFile: (name) => `Try again ${name}`,
  wrongType: (name, types) => `${name} cannot be added. Only ${types} files are allowed.`,
  tooLarge: (name, max) => `${name} cannot be added: it is larger than ${max}. Choose a smaller file.`,
  limitReached: (name, max) => `${name} was not added: at most ${max} files. Remove a file first.`,
  onlyOne: (name) => `${name} was not added: choose one file only.`,
  rejected: (name, reason) => (reason ? `${name} was not added: ${reason}` : `${name} was not added.`),
  maxFiles: (max) => `Max ${max} files`,
  removed: (name) => `${name} removed.`,
  replaced: (oldName, newName) => `${oldName} was replaced by ${newName}.`,
  undo: 'Undo',
  dismiss: 'Close message',
  kind: (kind) => ({ image: 'image', video: 'video', audio: 'audio' } as Record<string, string | undefined>)[kind] ?? String(kind),
} satisfies UploadLocale;

/** What a rejected beforeUpload Promise says, if anything. */
const reasonOf = (err: unknown): string | undefined => (err instanceof Error ? err.message || undefined : typeof err === 'string' && err ? err : undefined);

/**
 * File upload.
 *
 * @param {string} action                 upload URL (multipart POST); or use customRequest
 * @param {(options) => {abort?}} customRequest   your own upload: call onProgress / onSuccess / onError
 * @param {object[]} fileList / defaultFileList    { uid, name, status, percent, url, thumbUrl, alt, response, error }
 * @param {({file, fileList}) => void} onChange    every add / progress / finish / remove
 * @param {(file, fileList) => boolean|Promise|LIST_IGNORE} beforeUpload   false = add without uploading
 * @param {string} accept                 e.g. ".pdf,image/*"; other files are refused with a message
 * @param {number} maxSize                largest file in bytes; larger files are refused with a message
 * @param {boolean} multiple
 * @param {number} maxCount               1 = new file replaces the old one; more = a hard limit
 * @param {'text'|'picture'|'picture-card'} listType
 * @param {boolean|{showRemoveIcon?, showPreviewIcon?}} showUploadList   false hides the list; the object
 *                                        hides the remove / preview buttons (preview: picture-card)
 * @param {(originNode, file, fileList, actions: { remove, preview, retry }) => ReactNode} itemRender
 *                                        your own row per file; originNode is the built-in row
 * @param {(file) => boolean|void} onRemove   return false to keep the file
 * @param {(file) => void} onPreview
 * @param {string} name                   form field name of the file
 * @param {object} data / headers
 * @param {boolean} withCredentials
 * @param {boolean} disabled
 * @param {object} classNames / styles    class / style per part: root, trigger (the button area or the
 *                                        drop area), list, item, item-icon, item-name, item-actions,
 *                                        item-action (each button), progress, notice (refused files / undo)
 * Other props (aria-*, data-*, ...) reach the root. Defaults for every Upload can come from
 * <ConfigProvider components={{ Upload: {...} }}> (Upload.Dragger: 'Upload.Dragger' on top of it).
 */
function Upload(props: UploadInnerProps) {
  const {
    locale: localeProp,
    action,
    method = 'post',
    name = 'file',
    data,
    headers,
    withCredentials,
    customRequest,
    fileList: fileListProp,
    defaultFileList = [],
    onChange,
    beforeUpload,
    accept,
    maxSize,
    multiple = false,
    maxCount,
    listType = 'text',
    showUploadList = true,
    onRemove,
    onPreview,
    itemRender,
    disabled: _disabled,
    className,
    style,
    classNames,
    styles,
    children,
    _dragger = false,
    ...rest
  } = useComponentProps('Upload', props);
  const locale = useComponentLocale('Upload', DEFAULT_LOCALE, localeProp);
  const { decimalSeparator } = useFormatLocale();
  const { CircleAlert, X } = useIcons(ICONS);
  const preset = useFieldPreset('Upload');
  const { disabled, id } = useFieldProps({ disabled: props.disabled, preset });
  const slot = slots('upload', { className, style, classNames, styles });
  const [innerList, setInnerList] = useState<UploadFile[]>(defaultFileList);
  const list = fileListProp ?? innerList;
  const listRef = useRef(list);
  listRef.current = list; // latest list for async progress updates
  const requests = useRef<Partial<Record<string, UploadRequestHandle | void>>>({});
  const runs = useRef<Partial<Record<string, number>>>({});
  const runCounter = useRef(0);
  // what each file sends (the File, or the Blob beforeUpload returned), so "Try again" needs no new pick
  const sources = useRef<Partial<Record<string, Blob>>>({});
  const inputRef = useRef<HTMLInputElement>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const mounted = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [notice, setNotice] = useState<Notice | null>(null);
  const noticeRef = useRef<Notice | null>(null);
  const [live, setLive] = useState({ polite: '', assertive: '' });
  // where focus goes after the focused row / button disappears (remove, retry, undo, close message)
  const pendingFocus = useRef<{ uid?: string; index?: number } | null>(null);
  const inputId = useId();
  const noticeId = useId();

  /** Frees what a removed file still holds once it can no longer be restored. */
  const forget = (file: UploadFile) => {
    if (listRef.current.some((f) => f.uid === file.uid)) return;
    if (file.thumbUrl?.startsWith('blob:')) URL.revokeObjectURL(file.thumbUrl);
    delete sources.current[file.uid];
  };

  // Abort running uploads when unmounting. Object URLs of the list stay valid: a controlled fileList can be
  // shown again by a new Upload; only a removed file waiting for Undo lets go of its preview.
  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
      Object.values(requests.current).forEach((r) => r?.abort?.());
      requests.current = {};
      const n = noticeRef.current;
      if (n?.kind === 'removed') forget(n.file);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Move focus to the row (or its neighbour, or the trigger) when the focused control went away.
  useEffect(() => {
    const want = pendingFocus.current;
    const root = rootRef.current;
    if (!want || !root || typeof document === 'undefined') return;
    const active = document.activeElement;
    if (active && active !== document.body && active.isConnected) {
      pendingFocus.current = null;
      return;
    }
    pendingFocus.current = null;
    const rows = [...root.querySelectorAll<HTMLElement>('[data-upload-uid]')];
    const row =
      (want.uid !== undefined ? rows.find((r) => r.getAttribute('data-upload-uid') === want.uid) : undefined) ??
      (want.index !== undefined ? (rows[want.index] ?? rows[want.index - 1]) : undefined);
    const focusable = 'button:not([disabled]), a[href], [tabindex="0"]';
    const trigger = root.querySelector<HTMLElement>('[data-slot="upload-trigger"]');
    const target =
      row?.querySelector<HTMLElement>(focusable) ?? (trigger?.matches('[tabindex="0"]') ? trigger : trigger?.querySelector<HTMLElement>(focusable)) ?? null;
    target?.focus();
  });

  const say = (kind: 'polite' | 'assertive', text: string) => {
    if (!mounted.current || !text) return;
    // the same text twice in a row is still read: it differs by a no-break space
    setLive((prev) => ({ ...prev, [kind]: prev[kind] === text ? `${text}\u00a0` : text }));
  };

  const showNotice = (next: Notice | null) => {
    const prev = noticeRef.current;
    if (prev?.kind === 'removed' && !(next?.kind === 'removed' && next.file.uid === prev.file.uid)) forget(prev.file);
    noticeRef.current = next;
    if (mounted.current) setNotice(next);
  };

  /** Stops a file's upload; late calls of its request are ignored. */
  const stop = (uid: string) => {
    requests.current[uid]?.abort?.();
    delete requests.current[uid];
    delete runs.current[uid];
  };

  /** Stops a file's upload and frees its preview URL (a file pushed out by maxCount 1). */
  const release = (file: UploadFile) => {
    stop(file.uid);
    delete sources.current[file.uid];
    if (file.thumbUrl?.startsWith('blob:')) URL.revokeObjectURL(file.thumbUrl);
  };

  const commit = (fileList: UploadFile[], file: UploadFile) => {
    listRef.current = fileList;
    if (fileListProp === undefined) setInnerList(fileList);
    onChange?.({ file, fileList });
  };
  const update = (uid: string, patch: Partial<UploadFile>) => {
    if (!mounted.current) return;
    let changed: UploadFile | undefined;
    const next = listRef.current.map((f) => (f.uid === uid ? (changed = { ...f, ...patch }) : f));
    if (changed) commit(next, changed);
    return changed;
  };

  const upload = (item: UploadFile, file: Blob) => {
    stop(item.uid); // a second "Try again" before the list updated does not leave the first request running
    const request = customRequest ?? xhrRequest;
    const run = ++runCounter.current;
    runs.current[item.uid] = run;
    // only the latest request of a file may change it, and only until it finished
    let finished = false;
    const isLatest = () => !finished && runs.current[item.uid] === run;
    const handle = request({
      action,
      method,
      filename: name,
      file,
      data,
      headers,
      withCredentials,
      onProgress: ({ percent }) => {
        if (isLatest()) update(item.uid, { percent });
      },
      onSuccess: (response) => {
        if (!isLatest()) return;
        finished = true;
        delete requests.current[item.uid];
        if (update(item.uid, { status: 'done', percent: 100, response, error: undefined, url: urlOf(response) ?? item.url })) say('polite', locale.done(item.name));
      },
      onError: (error, response) => {
        if (!isLatest()) return;
        finished = true;
        delete requests.current[item.uid];
        const failed = update(item.uid, { status: 'error', error, response });
        if (failed) {
          const why = errorText(error, locale);
          say('assertive', why ? `${locale.uploadFailed(item.name)}. ${why}` : locale.uploadFailed(item.name));
        }
      },
    });
    // a request that finished at once (synchronously) has nothing to abort later
    if (!finished) requests.current[item.uid] = handle;
  };

  const canRetry = (file: UploadFile) => file.status === 'error' && !!(sources.current[file.uid] ?? file.originFileObj);

  const retry = (file: UploadFile) => {
    if (disabled) return;
    const current = listRef.current.find((f) => f.uid === file.uid);
    const source = current && (sources.current[current.uid] ?? current.originFileObj);
    if (!current || current.status !== 'error' || !source) return;
    pendingFocus.current = { uid: current.uid };
    const item = update(current.uid, { status: 'uploading', percent: 0, error: undefined, response: undefined });
    if (item) upload(item, source);
  };

  const addFiles = async (picked: FileList | null) => {
    if (disabled || !picked?.length) return;
    const all = [...picked];
    const { accepted, rejected } = checkFiles(all, { accept, multiple, maxSize, maxCount, current: listRef.current.length });
    const messages = rejected.map(({ file, reason }) =>
      reason === 'type'
        ? locale.wrongType(file.name, describeAccept(accept, locale.kind))
        : reason === 'size'
          ? locale.tooLarge(file.name, formatBytes(maxSize ?? 0, decimalSeparator ?? '.'))
          : reason === 'count'
            ? locale.limitReached(file.name, maxCount ?? 0)
            : locale.onlyOne(file.name)
    );
    const replaced: string[] = [];
    for (const file of accepted) {
      let toUpload: Blob = file;
      let send = true;
      if (beforeUpload) {
        try {
          const result = await beforeUpload(file, accepted);
          if (result === LIST_IGNORE) continue; // dropped on purpose: the app tells why, if it wants to
          if (result === false) send = false;
          else if (result instanceof Blob) toUpload = result;
        } catch (err) {
          messages.push(locale.rejected(file.name, reasonOf(err)));
          continue;
        }
      }
      if (!mounted.current) return;
      // the list may have grown while beforeUpload ran
      if (maxCount && maxCount > 1 && listRef.current.length >= maxCount) {
        messages.push(locale.limitReached(file.name, maxCount));
        continue;
      }
      const item: UploadFile = {
        uid: newUid(),
        name: file.name,
        size: file.size,
        type: file.type,
        originFileObj: file,
        status: send ? 'uploading' : undefined,
        percent: 0,
        thumbUrl: isImage(file) && listType !== 'text' ? URL.createObjectURL(file) : undefined,
      };
      if (send) sources.current[item.uid] = toUpload;
      let next = [...listRef.current, item];
      if (maxCount && next.length > maxCount) {
        // maxCount 1: the new file replaces the old one, which stops uploading and releases its preview URL
        const out = next.slice(0, next.length - maxCount);
        out.forEach(release);
        replaced.push(locale.replaced(out.map((f) => f.name).join(', '), item.name));
        next = next.slice(next.length - maxCount);
      }
      commit(next, item);
      if (send) upload(item, toUpload);
    }
    if (!mounted.current) return;
    showNotice(messages.length ? { kind: 'error', messages } : null);
    if (messages.length) say('assertive', messages.join(' '));
    if (replaced.length) say('polite', replaced.join(' '));
  };

  const remove = async (file: UploadFile) => {
    let ok: boolean | void = true;
    if (onRemove) {
      try {
        ok = await onRemove(file);
      } catch {
        ok = false; // a failed onRemove keeps the file
      }
    }
    if (ok === false || !mounted.current) return;
    const index = listRef.current.findIndex((f) => f.uid === file.uid);
    if (index < 0) return; // already removed (a second click)
    const current = listRef.current[index];
    const root = rootRef.current;
    const focusInside = !!root && typeof document !== 'undefined' && root.contains(document.activeElement);
    stop(current.uid);
    commit(
      listRef.current.filter((f) => f.uid !== current.uid),
      { ...current, status: 'removed' }
    );
    // the preview URL and the source wait until Undo is no longer offered
    showNotice({ kind: 'removed', file: current, index });
    say('polite', locale.removed(current.name));
    if (focusInside) pendingFocus.current = { index };
  };

  const undo = () => {
    const n = noticeRef.current;
    if (disabled || n?.kind !== 'removed') return;
    noticeRef.current = null;
    setNotice(null);
    if (listRef.current.some((f) => f.uid === n.file.uid)) return;
    const source = sources.current[n.file.uid] ?? n.file.originFileObj;
    // an upload stopped by the remove starts again
    const restart = n.file.status === 'uploading' && !!source;
    const restored: UploadFile = restart ? { ...n.file, status: 'uploading', percent: 0 } : n.file;
    const next = [...listRef.current];
    next.splice(Math.min(n.index, next.length), 0, restored);
    pendingFocus.current = { uid: restored.uid };
    commit(next, restored);
    if (restart && source) upload(restored, source);
  };

  const dismiss = () => {
    pendingFocus.current = {};
    showNotice(null);
  };

  const open = () => !disabled && inputRef.current?.click();
  const reachedMax = !!maxCount && maxCount > 1 && list.length >= maxCount;

  const input = (
    <input
      ref={inputRef}
      id={id ?? inputId}
      type="file"
      className="sr-only"
      tabIndex={-1}
      accept={accept}
      multiple={multiple}
      disabled={disabled}
      aria-describedby={notice?.kind === 'error' ? noticeId : undefined}
      onChange={(e) => {
        addFiles(e.target.files);
        e.target.value = ''; // allow picking the same file again
      }}
    />
  );

  const dropProps = {
    onDragOver: (e: DragEvent<HTMLElement>) => {
      e.preventDefault();
      if (!disabled) setDragging(true);
    },
    onDragLeave: (e: DragEvent<HTMLElement>) => !(e.relatedTarget instanceof Node && e.currentTarget.contains(e.relatedTarget)) && setDragging(false),
    onDrop: (e: DragEvent<HTMLElement>) => {
      e.preventDefault();
      setDragging(false);
      addFiles(e.dataTransfer.files);
    },
  };

  const triggerProps: HTMLAttributes<HTMLElement> = {
    role: 'button',
    tabIndex: disabled ? -1 : 0,
    'aria-disabled': disabled || undefined,
    'aria-describedby': notice?.kind === 'error' ? noticeId : undefined,
    onClick: open,
    onKeyDown: (e: KeyboardEvent<HTMLElement>) => (e.key === 'Enter' || e.key === ' ') && (e.preventDefault(), open()),
  };

  let trigger: ReactNode = null;
  if (_dragger) {
    trigger = (
      <div
        {...triggerProps}
        {...dropProps}
        {...slot(
          'trigger',
          cx(
            'flex w-full flex-col items-center justify-center rounded-lg border border-dashed px-6 py-8 text-center transition-colors motion-reduce:transition-none',
            focusRing,
            disabled
              ? 'cursor-not-allowed border-line bg-page opacity-60 dark:border-line-dark dark:bg-page-dark'
              : dragging
                ? 'cursor-copy border-primary bg-primary/5'
                : 'cursor-pointer border-line bg-page hover:border-primary hover:bg-primary/[0.03] dark:border-line-dark dark:bg-page-dark'
          )
        )}
      >
        {children}
      </div>
    );
  } else if (listType === 'picture-card') {
    trigger =
      children &&
      (reachedMax ? (
        // the add tile gives way to a note, so it does not just vanish
        <li className="flex size-26 list-none items-center justify-center rounded-md border border-dashed border-line px-2 text-center text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65">
          {locale.maxFiles(maxCount ?? 0)}
        </li>
      ) : (
        <li className="list-none">
          <div
            {...triggerProps}
            {...dropProps}
            {...slot(
              'trigger',
              cx(
                'flex size-26 flex-col items-center justify-center gap-1 rounded-md border border-dashed text-sm transition-colors motion-reduce:transition-none',
                focusRing,
                disabled ? 'cursor-not-allowed border-line opacity-60 dark:border-line-dark' : 'cursor-pointer border-line bg-page hover:border-primary dark:border-line-dark dark:bg-page-dark',
                dragging && 'border-primary'
              )
            )}
          >
            {children}
          </div>
        </li>
      ));
  } else if (isValidElement<{ disabled?: boolean }>(children)) {
    // An element such as <Button> is the focusable control itself (its click bubbles up here), so the
    // wrapper is not a second tab stop; a disabled Upload disables the button too.
    trigger = (
      <span onClick={open} {...slot('trigger', cx('inline-flex', disabled && 'cursor-not-allowed'))}>
        {disabled ? cloneElement(children, { disabled: true }) : children}
      </span>
    );
  } else if (children) {
    trigger = (
      <span {...triggerProps} {...slot('trigger', cx('inline-flex rounded', focusRing, disabled && 'cursor-not-allowed opacity-60'))}>
        {children}
      </span>
    );
  }

  const listOptions = typeof showUploadList === 'object' && showUploadList ? showUploadList : {};
  const itemProps = {
    listType,
    onRemove: remove,
    onPreview,
    disabled,
    locale,
    slot,
    showRemove: listOptions.showRemoveIcon ?? true,
    showPreview: listOptions.showPreviewIcon ?? true,
  };
  const items = showUploadList
    ? list.map((f) => {
        const onRetry = canRetry(f) ? retry : undefined;
        if (!itemRender) return <ListItem key={f.uid} file={f} onRetry={onRetry} {...itemProps} />;
        // your own row: the built-in one (as a div, so it can sit inside your markup) is passed along
        const origin = <ListItem file={f} onRetry={onRetry} {...itemProps} as="div" />;
        return (
          <li key={f.uid} data-upload-uid={f.uid} className="list-none">
            {itemRender(origin, f, list, { remove: () => remove(f), preview: () => onPreview?.(f), retry: () => retry(f) })}
          </li>
        );
      })
    : null;

  const noticeNode = notice && (
    <div
      {...slot(
        'notice',
        cx(
          'mt-2 flex items-start gap-2 rounded-md border px-3 py-2 text-sm',
          notice.kind === 'error' ? 'border-danger bg-danger/5 text-danger-strong dark:text-danger-light' : 'border-line bg-page dark:border-line-dark dark:bg-page-dark'
        )
      )}
    >
      {notice.kind === 'error' && <CircleAlert aria-hidden="true" className="mt-0.5 size-4 shrink-0" />}
      <div id={noticeId} className="min-w-0 flex-1 [overflow-wrap:anywhere]">
        {notice.kind === 'removed' ? (
          <p>{locale.removed(notice.file.name)}</p>
        ) : notice.messages.length > 1 ? (
          <ul className="list-disc space-y-0.5 pl-4">
            {notice.messages.map((m, i) => (
              <li key={i}>{m}</li>
            ))}
          </ul>
        ) : (
          <p>{notice.messages[0]}</p>
        )}
      </div>
      {notice.kind === 'removed' && !disabled && (
        <button type="button" onClick={undo} className={textButton}>
          {locale.undo}
        </button>
      )}
      <button type="button" aria-label={locale.dismiss} onClick={dismiss} className={cx(iconButton, 'text-current')}>
        <X />
      </button>
    </div>
  );

  // announcements: done / removed politely, failures and refused files at once
  const liveRegions = (
    <>
      <span role="status" aria-live="polite" className="sr-only">
        {live.polite}
      </span>
      <span role="alert" aria-live="assertive" className="sr-only">
        {live.assertive}
      </span>
    </>
  );

  if (listType === 'picture-card') {
    return (
      <div ref={rootRef} {...rest} {...slot('root', '')}>
        {input}
        <ul aria-label={locale.listLabel} {...slot('list', 'flex flex-wrap items-start gap-2')}>
          {items}
          {trigger}
        </ul>
        {noticeNode}
        {liveRegions}
      </div>
    );
  }

  return (
    <div ref={rootRef} {...rest} {...slot('root', 'w-full')}>
      {input}
      {trigger}
      {noticeNode}
      {(items?.length ?? 0) > 0 && (
        <ul aria-label={locale.listLabel} {...slot('list', 'mt-2 space-y-1.5')}>
          {items}
        </ul>
      )}
      {liveRegions}
    </div>
  );
}

/** Large drag-and-drop area (Upload.Dragger). Preset key: 'Upload.Dragger' (on top of 'Upload'). */
function Dragger(props: UploadDraggerProps) {
  return <Upload {...useComponentProps('Upload.Dragger', props)} _dragger />;
}

Upload.Dragger = Dragger;

/** Upload with its members: Upload.Dragger and Upload.LIST_IGNORE. */
export interface UploadComponent {
  (props: UploadProps): ReactElement;
  /** Large drag-and-drop area */
  Dragger: (props: UploadDraggerProps) => ReactElement;
  /** Return from beforeUpload to drop the file completely */
  LIST_IGNORE: UploadListIgnore;
}

// Object.assign (the same function, one more property): tsc cannot write a unique-symbol property
// added as Upload.LIST_IGNORE = ... into the declarations.
const UploadWithMembers: UploadComponent = Object.assign(Upload, { LIST_IGNORE: LIST_IGNORE as UploadListIgnore });
export default UploadWithMembers;
