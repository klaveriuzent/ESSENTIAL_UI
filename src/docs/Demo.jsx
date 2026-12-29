import { useEffect, useRef, useState } from 'react';
import { Button, CheckIcon, CodeBlock, CodeIcon, CopyIcon, ExternalLinkIcon, MonitorIcon, Radio, RotateCcwIcon, SmartphoneIcon, Switch } from '@/components';
import { cx } from '@klaveriuzent/essential-ui-core/cx.js';
import { useLang } from './i18n.jsx';
import WhenNear from './WhenNear.jsx';

const UI = {
  exampleActions: { id: 'Aksi contoh', en: 'Example actions' },
  reload: { id: 'Muat ulang', en: 'Reload' },
  newTab: { id: 'Buka di tab baru', en: 'Open in new tab' },
  copy: { id: 'Salin kode', en: 'Copy code' },
  copied: { id: 'Tersalin', en: 'Copied' },
  showCode: { id: 'Lihat kode', en: 'Show code' },
  files: { id: 'File kode', en: 'Source files' },
  hideCode: { id: 'Sembunyikan kode', en: 'Hide code' },
};

/** Language of a demo source file from its name. */
const fileLanguage = (name = '') => (/\.(?:tsx?|jsx?|mjs)$/.test(name) ? name.split('.').pop().replace('mjs', 'js') : /\.css$/.test(name) ? 'css' : /\.json$/.test(name) ? 'json' : 'jsx');

const toolClass = (active) =>
  cx(
    'inline-flex cursor-pointer items-center gap-1.5 rounded px-2 py-1 text-xs transition-colors hover:bg-gray-100 dark:hover:bg-white/10 hover:text-gray-900 dark:hover:text-gray-100',
    active ? 'bg-blue-50 dark:bg-blue-500/15 text-blue-600 dark:text-blue-400' : 'text-gray-500 dark:text-gray-400'
  );

/** Demo action button: icon + text label. */
function ToolButton({ icon: Icon, label, active, onClick }) {
  return (
    <button type="button" onClick={onClick} aria-pressed={active} className={toolClass(active)}>
      <Icon className="size-4" />
      {label}
    </button>
  );
}

// "Desktop" screen width for iframe demos. The docs area is narrower than this,
// so the iframe is rendered 1280px wide and scaled down to fit.
const DESKTOP_WIDTH = 1280;
const MOBILE_WIDTH = 390;

/** Demo iframe with desktop (scaled to fit) and mobile modes. */
function DemoFrame({ src, title, height, mobile }) {
  const boxRef = useRef(null);
  const [boxWidth, setBoxWidth] = useState(0);

  useEffect(() => {
    const ro = new ResizeObserver(([entry]) => setBoxWidth(entry.contentRect.width));
    ro.observe(boxRef.current);
    return () => ro.disconnect();
  }, []);

  const scale = !mobile && boxWidth > 0 && boxWidth < DESKTOP_WIDTH ? boxWidth / DESKTOP_WIDTH : 1;
  const style = mobile
    ? { width: MOBILE_WIDTH, height }
    : { width: scale < 1 ? DESKTOP_WIDTH : '100%', height: height / scale, transform: `scale(${scale})`, transformOrigin: 'top left' };

  return (
    <div ref={boxRef} style={{ height }} className="overflow-hidden">
      <iframe
        src={src}
        title={title}
        style={style}
        className={cx('block rounded border border-gray-200 dark:border-white/10 bg-white dark:bg-surface-dark', mobile && 'mx-auto max-w-full')}
      />
    </div>
  );
}

/** One example box: preview, title + description, action buttons, and source code. */
export default function Demo({ demo }) {
  const { t } = useLang();
  const [showCode, setShowCode] = useState(false);
  const [mobile, setMobile] = useState(false);
  const [copied, setCopied] = useState(false);
  // which source file the code view shows: the demo itself, or a helper file it imports
  const [fileIndex, setFileIndex] = useState(0);
  const file = demo.files[fileIndex] ?? demo.files[0];
  // bumping the key remounts the example (or reloads its iframe), so it starts from its initial state
  const [runKey, setRunKey] = useState(0);
  // current values of the preview controls, starting from each control's initial value
  const [values, setValues] = useState(() => Object.fromEntries(demo.controls.map((c) => [c.name, c.initial])));
  const setValue = (name, value) => setValues((v) => ({ ...v, [name]: value }));
  const src = `./preview.html?demo=${demo.id}`;

  const copy = async () => {
    await navigator.clipboard?.writeText(file.code).catch(() => {});
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <section id={demo.id} className="mb-6 overflow-hidden rounded-lg outline-none border border-gray-200 dark:border-white/10 bg-white dark:bg-surface-dark">
      <div className={cx(demo.iframe ? 'bg-gray-100 dark:bg-white/10 p-3' : 'p-6')}>
        <WhenNear id={demo.id} height={demo.iframe}>
          {demo.iframe ? (
            <DemoFrame key={runKey} src={src} title={t(demo.title)} height={demo.iframe} mobile={mobile} />
          ) : (
            <demo.Component key={runKey} {...values} />
          )}
        </WhenNear>
      </div>

      {/* Actions that act on the running example itself: preview controls (variants declared with
          "control:" in the demo file, passed to it as props) and Reload. A band of its own between
          the preview and the description, apart from the code actions below. */}
      <div
        role="toolbar"
        aria-label={t(UI.exampleActions)}
        className="flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5 px-3 py-1.5"
      >
        {demo.controls.map((c) => (
          <label key={c.name} className="flex items-center gap-2 text-xs text-gray-500 dark:text-gray-400">
            {c.name}
            {c.type === 'boolean' ? (
              <Switch size="small" checked={values[c.name]} onChange={(v) => setValue(c.name, v)} />
            ) : (
              <Radio.Group
                optionType="button"
                size="small"
                options={c.options}
                value={values[c.name]}
                onChange={(e) => setValue(c.name, e.target.value)}
              />
            )}
          </label>
        ))}
        <div className="ml-auto">
          <Button size="small" icon={<RotateCcwIcon />} onClick={() => setRunKey((k) => k + 1)}>
            {t(UI.reload)}
          </Button>
        </div>
      </div>

      <div className="border-t border-dashed border-gray-200 dark:border-white/10 px-6 pt-4 pb-2">
        <h4 className="font-semibold text-gray-900 dark:text-gray-100">{t(demo.title)}</h4>
        {demo.description && <p className="mt-1 text-sm text-gray-600 dark:text-gray-400">{t(demo.description)}</p>}
      </div>

      <div className="flex flex-wrap justify-center gap-1 px-6 pb-3">
        {demo.iframe && (
          <>
            <ToolButton icon={MonitorIcon} label="Desktop" active={!mobile} onClick={() => setMobile(false)} />
            <ToolButton icon={SmartphoneIcon} label="Mobile" active={mobile} onClick={() => setMobile(true)} />
            <a href={src} target="_blank" rel="noreferrer" className={toolClass(false)}>
              <ExternalLinkIcon className="size-4" />
              {t(UI.newTab)}
            </a>
            <span className="mx-1 w-px bg-gray-200 dark:bg-white/15" />
          </>
        )}
        <ToolButton icon={copied ? CheckIcon : CopyIcon} label={t(copied ? UI.copied : UI.copy)} onClick={copy} />
        <ToolButton
          icon={CodeIcon}
          label={t(showCode ? UI.hideCode : UI.showCode)}
          active={showCode}
          onClick={() => setShowCode((s) => !s)}
        />
      </div>

      {showCode && (
        <div className="border-t border-gray-200 dark:border-white/10 bg-gray-50 dark:bg-white/5">
          {/* the toolbar's copy button copies the open file, so the block has none of its own */}
          <CodeBlock
            variant="light"
            copyable={false}
            className="rounded-none border-0 bg-transparent dark:bg-transparent"
            items={demo.files.length > 1 ? demo.files.map((f, i) => ({ key: String(i), label: f.name, language: fileLanguage(f.name), code: f.code })) : undefined}
            code={file.code}
            language={fileLanguage(file.name)}
            activeKey={String(demo.files.indexOf(file))}
            onChange={(key) => setFileIndex(Number(key))}
            locale={{ tabs: t(UI.files) }}
          />
        </div>
      )}
    </section>
  );
}
