/*
 * JavaScript initializer of Klaveriuzent.EssentialUI.Blazor, loaded by Blazor itself (Web App, Server
 * and WebAssembly). It loads the <eui-*> elements and registers their events as Blazor custom events
 * (eui + the event name without dashes: change -> euichange, open-change -> euiopenchange), which the
 * components turn into typed EventCallback parameters.
 *
 * Pages rendered statically (no interactivity) do not run Blazor's script: add
 *   <script type="module" src="_content/Klaveriuzent.EssentialUI.Blazor/essential-ui-wc.js"></script>
 * to App.razor (or the layout) so the elements still come alive.
 *
 * openDialog / closeDialog serve IEuiDialogs (EuiDialogs.cs), openMessage / closeMessage / destroyMessages
 * serve IEuiMessages (EuiMessages.cs); both import this module.
 */
import { message, modal } from './essential-ui-wc.js';

// keep in step with EventHandlers in EuiEvents.cs
const EVENTS = ['change', 'input', 'open-change', 'close', 'after-close', 'search', 'tab-click', 'edit', 'ok', 'cancel', 'selection-change', 'row-click', 'collapse', 'reload', 'after-open-change', 'press-enter', 'send', 'retry', 'load-more', 'copied', 'navigate', 'hold-start', 'hold-cancel', 'hold-progress', 'show-size-change'];

/** The detail as plain JSON data: DOM nodes and functions are left out. */
function plain(detail) {
  if (detail === undefined) return null;
  try {
    return JSON.parse(JSON.stringify(detail, (key, value) => (typeof value === 'function' || (typeof Node !== 'undefined' && value instanceof Node) ? undefined : value)));
  } catch {
    return null;
  }
}

let registered = false;

function register(blazor) {
  if (registered || !blazor?.registerCustomEventType) return;
  registered = true;
  for (const name of EVENTS) {
    blazor.registerCustomEventType(`eui${name.replace(/-/g, '')}`, {
      browserEventName: name,
      createEventArgs: (e) => ({ detail: e instanceof CustomEvent ? plain(e.detail) : null, isCustom: e instanceof CustomEvent }),
    });
  }
}

// open dialogs of IEuiDialogs by id: { handle, done }
const dialogs = new Map();

/** Opens a dialog (type: confirm, info, success, warning, error); resolves true for OK, false otherwise. */
export function openDialog(id, type, json) {
  const config = JSON.parse(json);
  const open = modal[type] ?? modal.confirm;
  return new Promise((resolve) => {
    const done = (ok) => {
      if (dialogs.delete(id)) resolve(ok);
    };
    const handle = open({ ...config, onOk: () => done(true), onCancel: () => done(false) });
    dialogs.set(id, { handle, done });
  });
}

/** Closes a dialog from .NET (cancelled, or the session ended): it resolves false. */
export function closeDialog(id) {
  const dialog = dialogs.get(id);
  if (!dialog) return;
  dialog.handle.destroy();
  dialog.done(false);
}

// open messages of IEuiMessages by id: their close functions
const messages = new Map();

/** Shows a message (type: success, info, warning, error, loading); resolves true when it has closed. */
export function openMessage(id, type, json) {
  const config = JSON.parse(json);
  const show = message[type] ?? message.info;
  const handle = show({ ...config, key: config.key ?? id });
  messages.set(id, handle);
  return Promise.resolve(handle).then((closed) => {
    messages.delete(id);
    return closed;
  });
}

/** Closes a message from .NET (its handle, or the session ended). */
export function closeMessage(id) {
  messages.get(id)?.();
}

/** Closes every message, or the ones with the given key. */
export function destroyMessages(key) {
  message.destroy(key ?? undefined);
}

// Blazor Web App (.NET 8 and later)
export function afterWebStarted(blazor) {
  register(blazor);
}

// Blazor Server / WebAssembly standalone
export function afterStarted(blazor) {
  register(blazor);
}
