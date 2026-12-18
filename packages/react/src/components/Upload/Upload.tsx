import { cloneElement, isValidElement, useEffect, useId, useRef, useState } from 'react';
import { CircleAlert, Eye, FileText, Image as ImageIcon, Loader2, Trash2 } from '../../lib/icons.tsx';
import { useIcons } from '../ConfigProvider/icons.ts';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useFieldPreset, useFieldProps } from '../Form/context.ts';
import { useComponentLocale } from '../ConfigProvider/context.ts';
import { slots, useComponentProps } from '../ConfigProvider/componentProps.ts';
import type { PartProps, Slot } from '../ConfigProvider/componentProps.ts';
import type { ComponentLocale, ComponentLocaleProp } from '../ConfigProvider/context.ts';
import type { DragEvent, HTMLAttributes, KeyboardEvent, ReactElement, ReactNode } from 'react';

// built-in icons; a ConfigProvider `icons` map may replace them
const ICONS = { CircleAlert, Eye, FileText, Image: ImageIcon, Loader2, Trash2 };

/** Return this from beforeUpload to drop the file completely (Upload.LIST_IGNORE). */
const LIST_IGNORE: unique symbol = Symbol('LIST_IGNORE');

/** Parts of an Upload (classNames / styles keys; data-slot="upload-<part>"). */
export type UploadPart = 'root' | 'trigger' | 'list' | 'item' | 'item-icon' | 'item-name' | 'item-actions' | 'item-action' | 'progress';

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
  /** Failed */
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
  /** false = add without uploading; Upload.LIST_IGNORE = drop the file; rejected Promise = skip */
  beforeUpload?: (file: File, fileList: File[]) => UploadBeforeResult | Promise<UploadBeforeResult>;
  /** Allowed file types, e.g. ".pdf,image/*" */
  accept?: string;
  /** Allow several files. @default false */
  multiple?: boolean;
  /** Max files; 1 = a new file replaces the old one */
  maxCount?: number;
  /** File list style. @default 'text' */
  listType?: 'text' | 'picture' | 'picture-card';
  /** Show the file list. An object hides the remove button (showRemoveIcon) or the preview button (showPreviewIcon, in picture-card). @default true */
  showUploadList?: boolean | UploadShowListOptions;
  /** Your own row per file. originNode is the built-in row (you can place it inside yours), actions.remove / actions.preview run remove / preview */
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

/** The url in a server response ({ url }), if it has one. */
const urlOf = (response: unknown): string | undefined =>
  response && typeof response === 'object' && 'url' in response && typeof response.url === 'string' ? response.url : undefined;

let uidCounter = 0;
const newUid = () => `essential-upload-${Date.now()}-${++uidCounter}`;
const isSvg = (file: FileLike) => /svg/i.test(file.type ?? '') || /\.svg$/i.test(file.name ?? '');
const isImage = (file: FileLike) => /^image\//.test(file.type ?? '') || /\.(png|jpe?g|gif|webp|svg)$/i.test(file.name ?? file.url ?? '');

/** Default request: multipart POST with progress's built-in uploader. */
function xhrRequest({ action, method, filename, file, data, headers, withCredentials, onProgress, onSuccess, onError }: UploadRequestOptions): UploadRequestHandle {
  const xhr = new XMLHttpRequest();
  const form = new FormData();
  Object.entries(data ?? {}).forEach(([k, v]) => form.append(k, v));
  form.append(filename, file);
  xhr.upload.onprogress = (e) => e.total > 0 && onProgress({ percent: (e.loaded / e.total) * 100 });
  xhr.onerror = () => onError(new Error('Network error'));
  xhr.onload = () => {
    let body: unknown = xhr.responseText;
    try {
      body = JSON.parse(xhr.responseText);
    } catch {
      // not JSON; keep the text
    }
    if (xhr.status < 200 || xhr.status >= 300) onError(new Error(`Upload failed (${xhr.status})`), body);
    else onSuccess(body);
  };
  // without an action the browser turns undefined into a URL too; String() keeps that
  xhr.open(method, String(action), true);
  xhr.withCredentials = !!withCredentials;
  Object.entries(headers ?? {}).forEach(([k, v]) => v !== null && xhr.setRequestHeader(k, v));
  xhr.send(form);
  return { abort: () => xhr.abort() };
}

function ProgressBar({ percent, slot }: { percent: number | undefined; slot: UploadSlot }) {
  return (
    <span {...slot('progress', 'mt-1 block h-1 overflow-hidden rounded-full bg-black/10 dark:bg-white/15')}>
      <span className="block h-full rounded-full bg-primary transition-[width]" style={{ width: `${Math.round(percent ?? 0)}%` }} />
    </span>
  );
}

const iconButton =
  'flex size-6 shrink-0 cursor-pointer items-center justify-center rounded text-ink/65 dark:text-ink-dark/65 transition-colors hover:bg-black/5 hover:text-ink dark:hover:text-ink-dark dark:hover:bg-white/10 [&_svg]:size-4';

interface ListItemProps {
  file: UploadFile;
  listType: 'text' | 'picture' | 'picture-card';
  onRemove: (file: UploadFile) => void;
  onPreview: ((file: UploadFile) => void) | undefined;
  disabled: boolean;
  locale: UploadLocale;
  slot: UploadSlot;
  showRemove?: boolean;
  showPreview?: boolean;
  as?: 'li' | 'div';
}

function ListItem({ file, listType, onRemove, onPreview, disabled, locale, slot, showRemove = true, showPreview = true, as: Tag = 'li' }: ListItemProps) {
  const { CircleAlert, Eye, FileText, Image: ImageIcon, Loader2, Trash2 } = useIcons(ICONS);
  const error = file.status === 'error';
  const uploading = file.status === 'uploading';
  const thumb = file.thumbUrl ?? file.url;
  const canRemove = !disabled && showRemove;
  // a local (blob:) SVG opened as a page would run its scripts in the app's origin: download it instead
  const localSvg = /^blob:/i.test(file.url ?? '') && isSvg(file);
  const name = file.url && !/^\s*javascript:/i.test(file.url) ? (
    <a
      href={file.url}
      target="_blank"
      rel="noreferrer"
      download={localSvg ? file.name || true : undefined}
      onClick={(e) => onPreview && (e.preventDefault(), onPreview(file))}
      {...slot('item-name', 'truncate hover:text-primary dark:hover:text-primary-light')}
    >
      {file.name}
    </a>
  ) : (
    <span {...slot('item-name', 'truncate')}>{file.name}</span>
  );

  if (listType === 'picture-card') {
    const canPreview = showPreview && !uploading && (file.url || thumb);
    return (
      <Tag {...slot('item', cx('group relative size-26 overflow-hidden rounded-md border p-1.5', error ? 'border-danger' : 'border-line dark:border-line-dark'))}>
        {uploading ? (
          <div className="flex size-full flex-col items-center justify-center gap-1 text-xs text-ink/65 dark:text-ink-dark/65">
            Uploading
            <span className="w-4/5">
              <ProgressBar percent={file.percent} slot={slot} />
            </span>
          </div>
        ) : thumb && isImage(file) ? (
          <img src={thumb} alt={file.name} {...slot('item-icon', 'size-full rounded object-cover')} />
        ) : (
          <div className={cx('flex size-full flex-col items-center justify-center gap-1 px-1 text-center text-xs', error ? 'text-danger dark:text-danger-light' : 'text-ink/65 dark:text-ink-dark/65')}>
            <FileText {...slot('item-icon', 'size-6')} />
            <span {...slot('item-name', 'line-clamp-2 break-all')}>{file.name}</span>
          </div>
        )}
        {(canPreview || canRemove) && (
          <div {...slot('item-actions', 'absolute inset-1.5 flex items-center justify-center gap-1 rounded bg-black/50 opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100')}>
            {canPreview && (
              <button type="button" aria-label={locale.preview(file.name)} onClick={() => onPreview?.(file)} {...slot('item-action', cx(iconButton, 'text-white/85 hover:bg-white/20 hover:text-white'))}>
                <Eye />
              </button>
            )}
            {canRemove && (
              <button type="button" aria-label={locale.remove(file.name)} onClick={() => onRemove(file)} {...slot('item-action', cx(iconButton, 'text-white/85 hover:bg-white/20 hover:text-white'))}>
                <Trash2 />
              </button>
            )}
          </div>
        )}
      </Tag>
    );
  }

  const picture = listType === 'picture';
  return (
    <Tag
      {...slot(
        'item',
        cx(
          // every file is a small card: icon tile (or thumbnail), name, progress / error, remove button
          'group flex items-center gap-2.5 rounded-md border bg-surface text-sm dark:bg-surface-dark',
          picture ? 'p-2' : 'py-1.5 pr-1.5 pl-2',
          error ? 'border-danger/60' : 'border-line dark:border-line-dark'
        )
      )}
    >
      {picture ? (
        <span {...slot('item-icon', 'flex size-12 shrink-0 items-center justify-center overflow-hidden rounded bg-page dark:bg-page-dark')}>
          {uploading ? (
            <Loader2 className="size-5 animate-spin text-primary dark:text-primary-light" />
          ) : thumb && isImage(file) ? (
            <img src={thumb} alt="" className="size-full object-cover" />
          ) : (
            <ImageIcon className={cx('size-5', error ? 'text-danger dark:text-danger-light' : 'text-ink/65 dark:text-ink-dark/65')} />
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
          {uploading ? <Loader2 className="animate-spin" /> : <FileText />}
        </span>
      )}
      <span className={cx('flex min-w-0 flex-1 flex-col', error && 'text-danger dark:text-danger-light')}>
        <span className="flex min-w-0 items-center gap-1.5">
          {name}
          {error && <CircleAlert className="size-3.5 shrink-0" title={file.error?.message} />}
        </span>
        {uploading && <ProgressBar percent={file.percent} slot={slot} />}
        {error && file.error?.message && <span className="text-xs">{file.error.message}</span>}
      </span>
      {canRemove && (
        <button
          type="button"
          aria-label={locale.remove(file.name)}
          onClick={() => onRemove(file)}
          {...slot('item-action', cx(iconButton, !picture && 'opacity-0 group-hover:opacity-100 focus-visible:opacity-100'))}
        >
          <Trash2 />
        </button>
      )}
    </Tag>
  );
}

const DEFAULT_LOCALE = { remove: (name) => `Remove ${name}`, preview: (name) => `Preview ${name}` } satisfies UploadLocale;

/**
 * File upload.
 *
 * @param {string} action                 upload URL (multipart POST); or use customRequest
 * @param {(options) => {abort?}} customRequest   your own upload: call onProgress / onSuccess / onError
 * @param {object[]} fileList / defaultFileList    { uid, name, status, percent, url, thumbUrl, response, error }
 * @param {({file, fileList}) => void} onChange    every add / progress / finish / remove
 * @param {(file, fileList) => boolean|Promise|LIST_IGNORE} beforeUpload   false = add without uploading
 * @param {string} accept                 e.g. ".pdf,image/*"
 * @param {boolean} multiple
 * @param {number} maxCount               1 = new file replaces the old one
 * @param {'text'|'picture'|'picture-card'} listType
 * @param {boolean|{showRemoveIcon?, showPreviewIcon?}} showUploadList   false hides the list; the object
 *                                        hides the remove / preview buttons (preview: picture-card)
 * @param {(originNode, file, fileList, actions: { remove, preview }) => ReactNode} itemRender
 *                                        your own row per file; originNode is the built-in row
 * @param {(file) => boolean|void} onRemove   return false to keep the file
 * @param {(file) => void} onPreview
 * @param {string} name                   form field name of the file
 * @param {object} data / headers
 * @param {boolean} withCredentials
 * @param {boolean} disabled
 * @param {object} classNames / styles    class / style per part: root, trigger (the button area or the
 *                                        drop area), list, item, item-icon, item-name, item-actions
 *                                        (picture-card overlay), item-action (each button), progress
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
  const preset = useFieldPreset('Upload');
  const { disabled, id } = useFieldProps({ disabled: props.disabled, preset });
  const slot = slots('upload', { className, style, classNames, styles });
  const [innerList, setInnerList] = useState<UploadFile[]>(defaultFileList);
  const list = fileListProp ?? innerList;
  const listRef = useRef(list);
  listRef.current = list; // latest list for async progress updates
  const requests = useRef<Partial<Record<string, UploadRequestHandle | void>>>({});
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const inputId = useId();

  // Abort running uploads when unmounting. Object URLs stay valid: a controlled fileList can be shown
  // again by a new Upload.
  useEffect(
    () => () => {
      Object.values(requests.current).forEach((r) => r?.abort?.());
    },
    []
  );

  /** Stops a file's upload and frees its preview URL. */
  const release = (file: UploadFile) => {
    requests.current[file.uid]?.abort?.();
    delete requests.current[file.uid];
    if (file.thumbUrl?.startsWith('blob:')) URL.revokeObjectURL(file.thumbUrl);
  };

  const commit = (fileList: UploadFile[], file: UploadFile) => {
    listRef.current = fileList;
    if (fileListProp === undefined) setInnerList(fileList);
    onChange?.({ file, fileList });
  };
  const update = (uid: string, patch: Partial<UploadFile>) => {
    let changed: UploadFile | undefined;
    const next = listRef.current.map((f) => (f.uid === uid ? (changed = { ...f, ...patch }) : f));
    if (changed) commit(next, changed);
  };

  const upload = (item: UploadFile, file: Blob) => {
    const request = customRequest ?? xhrRequest;
    requests.current[item.uid] = request({
      action,
      method,
      filename: name,
      file,
      data,
      headers,
      withCredentials,
      onProgress: ({ percent }) => update(item.uid, { percent }),
      onSuccess: (response) => {
        delete requests.current[item.uid];
        update(item.uid, { status: 'done', percent: 100, response, url: urlOf(response) ?? item.url });
      },
      onError: (error, response) => {
        delete requests.current[item.uid];
        update(item.uid, { status: 'error', error, response });
      },
    });
  };

  const addFiles = async (picked: FileList | null) => {
    if (disabled || !picked?.length) return;
    // a drop is not limited by the file dialog: without `multiple` only one file is taken there too
    let files = multiple ? [...picked] : [...picked].slice(0, 1);
    if (accept) {
      const rules = accept.split(',').map((r) => r.trim().toLowerCase());
      files = files.filter((f) =>
        rules.some((r) => (r.startsWith('.') ? f.name.toLowerCase().endsWith(r) : r.endsWith('/*') ? f.type.startsWith(r.slice(0, -1)) : f.type === r))
      );
    }
    for (const file of files) {
      let toUpload: Blob = file;
      let send = true;
      if (beforeUpload) {
        try {
          const result = await beforeUpload(file, files);
          if (result === LIST_IGNORE) continue;
          if (result === false) send = false;
          else if (result instanceof Blob) toUpload = result;
        } catch {
          continue; // rejected = skip this file
        }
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
      let next = [...listRef.current, item];
      if (maxCount && next.length > maxCount) {
        // the replaced files stop uploading and release their preview URLs
        next.slice(0, next.length - maxCount).forEach(release);
        next = next.slice(next.length - maxCount);
      }
      commit(next, item);
      if (send) upload(item, toUpload);
    }
  };

  const remove = async (file: UploadFile) => {
    const ok = onRemove ? await onRemove(file) : true;
    if (ok === false) return;
    release(file);
    commit(
      listRef.current.filter((f) => f.uid !== file.uid),
      { ...file, status: 'removed' }
    );
  };

  const open = () => !disabled && inputRef.current?.click();
  const reachedMax = maxCount && maxCount > 1 && list.length >= maxCount;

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
            'flex w-full flex-col items-center justify-center rounded-lg border border-dashed px-6 py-8 text-center transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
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
    trigger = !reachedMax && children && (
      <li
        {...triggerProps}
        {...dropProps}
        {...slot(
          'trigger',
          cx(
            'flex size-26 flex-col items-center justify-center gap-1 rounded-md border border-dashed text-sm transition-colors outline-none focus-visible:ring-2 focus-visible:ring-primary/30',
            disabled ? 'cursor-not-allowed border-line opacity-60 dark:border-line-dark' : 'cursor-pointer border-line bg-page hover:border-primary dark:border-line-dark dark:bg-page-dark',
            dragging && 'border-primary'
          )
        )}
      >
        {children}
      </li>
    );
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
      <span {...triggerProps} {...slot('trigger', cx('inline-flex rounded outline-none focus-visible:ring-2 focus-visible:ring-primary/30', disabled && 'cursor-not-allowed opacity-60'))}>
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
        if (!itemRender) return <ListItem key={f.uid} file={f} {...itemProps} />;
        // your own row: the built-in one (as a div, so it can sit inside your markup) is passed along
        const origin = <ListItem file={f} {...itemProps} as="div" />;
        return (
          <li key={f.uid} className="list-none">
            {itemRender(origin, f, list, { remove: () => remove(f), preview: () => onPreview?.(f) })}
          </li>
        );
      })
    : null;

  if (listType === 'picture-card') {
    return (
      <div {...rest} {...slot('root', '')}>
        {input}
        <ul {...slot('list', 'flex flex-wrap gap-2')}>
          {items}
          {trigger}
        </ul>
      </div>
    );
  }

  return (
    <div {...rest} {...slot('root', 'w-full')}>
      {input}
      {trigger}
      {(items?.length ?? 0) > 0 && <ul {...slot('list', 'mt-2 space-y-1.5')}>{items}</ul>}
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
