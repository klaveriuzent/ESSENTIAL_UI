/*
 * Documentation pages.
 * - id      : demo folder name in src/docs/demos/<id>/ and the URL (#/<id>)
 * - group   : key of the left-menu group (see `groups` below)
 * - api     : props tables; a page may have several tables
 * - guide   : (guide pages only) file name in src/docs/guides/ per language; its body replaces demos + API
 *
 * Translatable text is written as { id: '...', en: '...' }.
 * Adding a component = add one entry to `entries` + create its demo folder, then put it in `pages`
 * (on its own, or as a section of a combined page).
 *
 * Plain data, no JSX: the docs site and the MCP server (mcp/server.js) both read this file.
 */

export const groups = {
  guides: { id: 'Panduan', en: 'Guides' },
  layout: { id: 'Layout', en: 'Layout' },
  navigation: { id: 'Navigasi', en: 'Navigation' },
  dataEntry: { id: 'Input Data', en: 'Data Entry' },
  dataDisplay: { id: 'Tampilan Data', en: 'Data Display' },
  business: { id: 'Bisnis', en: 'Business' },
  feedback: { id: 'Umpan Balik', en: 'Feedback' },
  templates: { id: 'Template Halaman', en: 'Page Templates' },
};

const THEME_COLORS = "'primary' | 'secondary' | 'success' | 'danger' | 'warning' | 'info'";

/**
 * The customization rows of a component: className / style on the outer element, and classNames /
 * styles per part. `slot` is the data-slot name of the outer element ("card"); each part carries
 * data-slot="<slot>-<part>" ("card-header"). `parts` lists the part names without 'root'.
 *   ...custom('card', ['header', 'title', 'extra', 'body', 'actions'])
 */
const custom = (slot, parts) => {
  const all = ['root', ...parts];
  const union = all.map((p) => `'${p}'`).join(' | ');
  return [
    ['className / style', { id: 'Class / style tambahan di elemen terluar; class Anda menang atas class bawaan untuk properti yang sama', en: 'Extra class / style on the outer element; your classes win over the built-in ones for the same property' }, 'string / React.CSSProperties', '-'],
    [
      'classNames / styles',
      {
        id: `Class / style per bagian: ${all.join(', ')}. Tiap bagian bertanda data-slot="${slot}-<bagian>" (elemen terluar data-slot="${slot}") untuk CSS sendiri; bagian yang digambar komponen lain (mis. Tag atau Button di dalamnya) tetap memakai data-slot komponen itu`,
        en: `Class / style per part: ${all.join(', ')}. Each part carries data-slot="${slot}-<part>" (the outer element data-slot="${slot}") for your own CSS; a part drawn by another component (e.g. a Tag or Button inside) keeps that component's data-slot`,
      },
      `Partial<Record<${union}, string>> / Partial<Record<${union}, React.CSSProperties>>`,
      '-',
    ],
  ];
};

/** Rows shared by Typography.Text / Paragraph / Title / Link. */
const TYPO_COMMON = [
  ['type', { id: 'Warna sesuai arti. Warna saja tidak cukup: tulis artinya di teks, atau pakai typeLabel', en: 'Color by meaning. Color alone is not enough: say the meaning in the text, or use typeLabel' }, "'secondary' | 'success' | 'warning' | 'danger'", '-'],
  [
    'typeLabel',
    {
      id: 'Membacakan arti type success / warning / danger ke pembaca layar sebelum teks: true memakai locale (successLabel, warningLabel, dangerLabel), elemen memakai isinya',
      en: 'Reads the meaning of a success / warning / danger type to screen readers before the text: true uses the locale (successLabel, warningLabel, dangerLabel), a node reads that instead',
    },
    'boolean | ReactNode',
    'false',
  ],
  ['disabled', { id: 'Abu-abu dan tidak bisa dipilih', en: 'Greyed out and not selectable' }, 'boolean', 'false'],
  ['strong / italic / underline / delete', { id: 'Tebal / miring / garis bawah / dicoret', en: 'Bold / italic / underlined / struck through' }, 'boolean', 'false'],
  ['mark', { id: 'Diberi warna stabilo', en: 'Highlighted with a marker' }, 'boolean', 'false'],
  ['code', { id: 'Kode sebaris', en: 'Inline code' }, 'boolean', 'false'],
  ['keyboard', { id: 'Tombol keyboard', en: 'A keyboard key' }, 'boolean', 'false'],
  [
    'copyable',
    {
      id: 'Tombol salin setelah teks; dibacakan "Salin {teks}". "Tersalin" / "Gagal menyalin" tampil 5 detik dan selama tombol disorot atau difokus. Lihat tabel TypographyCopyable',
      en: 'A copy button after the text; read out as "Copy {text}". "Copied" / "Could not copy" shows for 5 seconds and while the button has the pointer or focus. See the TypographyCopyable table',
    },
    'boolean | TypographyCopyable',
    'false',
  ],
  [
    'locale',
    {
      id: 'Teks: copy, copied, copyFailed, expand, collapse, deleted / marked (dibacakan sebelum isi delete / mark), successLabel, warningLabel, dangerLabel',
      en: 'Texts: copy, copied, copyFailed, expand, collapse, deleted / marked (read before delete / mark content), successLabel, warningLabel, dangerLabel',
    },
    'object',
    '-',
  ],
  ...custom('typography', ['content', 'copy', 'expand']),
];

/** The variant row shared by text-like fields. */
const FIELD_VARIANT = [
  'variant',
  {
    id: 'Tampilan: outlined, filled (latar abu, jadi putih saat fokus), underlined (garis bawah saja), borderless. Bisa diatur sekali di Form',
    en: 'Look: outlined, filled (grey background, white when focused), underlined (bottom line only), borderless. Can be set once on Form',
  },
  "'outlined' | 'filled' | 'underlined' | 'borderless'",
  "'outlined'",
];

/** Props shared by Column, Line and Pie. */
const CHART_COMMON = [
  ['height', { id: 'Tinggi grafik (px); lebarnya mengikuti wadah', en: 'Chart height (px); the width follows the container' }, 'number', '300'],
  ['color', { id: 'Warna seri; bawaan palet tema (--color-chart-1..8)', en: 'Series colors; default: the theme palette (--color-chart-1..8)' }, 'string | string[]', '-'],
  [
    'legend',
    { id: 'Posisi legenda, atau false. Klik item legenda untuk menyembunyikan seri', en: 'Legend position, or false. Click a legend item to hide that series' },
    "{ position: 'top' | 'bottom' } | false",
    "{ position: 'top' }",
  ],
  [
    'meta',
    { id: 'Nama tampilan dan format angka per field, mis. { total: { alias: "Total", formatter } }', en: 'Display name and number format per field, e.g. { total: { alias: "Total", formatter } }' },
    '{ [field]: { alias?, formatter? } }',
    '-',
  ],
  [
    'loading',
    {
      id: 'Tampilkan indikator muat di atas grafik terakhir; bila data belum ada, tampil kerangka berbentuk grafik (bukan "Tidak ada data")',
      en: 'Show a loading indicator over the last drawing; with no data yet a chart-shaped placeholder shows (not "No data")',
    },
    'boolean',
    'false',
  ],
  ['error', { id: 'Gagal memuat: pesan ini (true: teks bawaan) dan tombol "Muat ulang" (dengan onRetry) di tempat grafik', en: 'Loading failed: this message (true: the built-in text) and a "Reload" button (with onRetry) in place of the chart' }, 'ReactNode', '-'],
  ['onRetry', { id: 'Dipanggil tombol "Muat ulang" pada keadaan error', en: 'Called by the "Reload" button of the error state' }, '() => void', '-'],
  ['emptyText', { id: 'Teks saat data kosong', en: 'Text when there is no data' }, 'ReactNode', '"Tidak ada data"'],
  ['summary', { id: 'Satu kalimat ringkasan, tampil di atas grafik dan dibacakan bersamanya', en: 'One summary sentence, shown above the chart and read with it' }, 'ReactNode', '-'],
  ['tableToggle', { id: 'Tombol "Tampilkan tabel" di bawah grafik yang menampilkan datanya sebagai tabel', en: 'A "Show table" button under the chart that shows its data as a table' }, 'boolean', 'false'],
  [
    'aria-label',
    {
      id: 'Nama grafik untuk pembaca layar; sebaiknya berupa pertanyaan yang dijawab grafik, mis. "Bulan mana yang paling laris?". Fokus ke grafik lalu tekan panah, Home/End, Esc: nilai aktif dibacakan',
      en: 'Chart name for screen readers; best phrased as the question the chart answers, e.g. "Which month sold most?". Focus the chart and press the arrows, Home/End, Esc: the active value is read out',
    },
    'string',
    '-',
  ],
  ...custom('chart', ['legend', 'legend-item', 'plot', 'axis', 'tooltip']),
];

/** Value axis range of Line / Area (line marks: zero: false is allowed). */
const CHART_Y_AXIS = [
  'yAxis',
  {
    id: 'Rentang sumbu nilai. zero: false menyesuaikan sumbu dengan data (nilai dalam pita sempit tidak lagi tampak datar); min / max menetapkan ujung sumbu; nice membulatkan ujung yang diambil dari data ke tick. Nilai di luar rentang dipotong di tepi area grafik, tooltip dan tabel tetap menampilkan nilai aslinya',
    en: 'Value axis range. zero: false fits the axis to the data (values in a narrow band no longer draw flat); min / max fix the axis ends; nice rounds the ends taken from the data to a tick. Values outside the range are clipped at the edge of the plot; the tooltip and table keep the real value',
  },
  '{ min?, max?, zero?, nice? }',
  '{ zero: true, nice: true }',
];

/** Value axis range of Column / Bar (bar lengths: 0 always stays on the axis). */
const barAxisRow = (name) => [
  name,
  {
    id: 'Rentang sumbu nilai. Sumbu selalu memuat 0 agar panjang batang tetap jujur: min / max hanya bisa memperlebar sumbu (min ≤ 0 ≤ max) dan zero: false diabaikan. Nilai di atas max yang ditetapkan dipotong di tepi area grafik. Untuk nilai dalam pita sempit, pakai Line dengan zero: false',
    en: 'Value axis range. The axis always keeps 0 so bar lengths stay honest: min / max can only widen it (min ≤ 0 ≤ max) and zero: false is ignored. Values past a set max are clipped at the edge of the plot. For values in a narrow band, use Line with zero: false',
  },
  '{ min?, max?, nice? }',
  '-',
];

const DUAL_AXES_ROW = [
  'yAxis',
  {
    id: 'Rentang sumbu [kiri, kanan], sama seperti yField. Sumbu kiri (kolom) selalu memuat 0 dan min / max hanya memperlebarnya. Sumbu kanan (garis) menerima zero: false dan min / max; karena kedua sumbu berbagi garis bantu, ujung atasnya jatuh di garis bantu terakhir, kecuali nice: false bersama min dan max membuat kedua ujung tepat. Nilai garis di luar rentang dipotong',
    en: 'Axis ranges [left, right], like yField. The left (column) axis always keeps 0 and min / max only widen it. The right (line) axis takes zero: false and min / max; as both axes share the gridlines its top lands on the last gridline, unless nice: false with min and max makes both ends exact. Line values outside the range are clipped',
  },
  '[{ min?, max? }, { min?, max?, zero?, nice? }]',
  '-',
];

const TINY_ROW = [
  'yAxis',
  {
    id: 'Rentang nilai tetap, mis. { min: 0, max: 100 } agar beberapa kotak memakai skala yang sama. Tanpa ini Line / Area mengikuti data; Column selalu memuat 0. Nilai di luar rentang dipotong',
    en: 'Fixed value range, e.g. { min: 0, max: 100 } so several tiles share one scale. Without it Line / Area fit their data; Column always keeps 0. Values outside the range are clipped',
  },
  '{ min?, max? }',
  '-',
];

/** One entry per component (or guide). The menu below groups some of them on one page. */
const entries = [
  {
    id: 'introduction',
    group: 'guides',
    title: { id: 'Pengantar', en: 'Introduction' },
    description: {
      id: 'Apa itu ESSENTIAL UI, kenapa dibuat, dan dari mana inspirasinya.',
      en: 'What ESSENTIAL UI is, why it was built, and where its ideas come from.',
    },
    guide: { id: 'Pengantar', en: 'Introduction' },
  },
  {
    id: 'getting-started',
    group: 'guides',
    title: { id: 'Memulai', en: 'Getting Started' },
    description: {
      id: 'Prasyarat yang perlu dipasang, cara menjalankan project, dan struktur folder.',
      en: 'What to install, how to run the project, and the folder structure.',
    },
    guide: { id: 'Memulai', en: 'GettingStarted' },
  },
  {
    id: 'frameworks',
    group: 'guides',
    title: { id: 'Framework & Paket', en: 'Frameworks & Packages' },
    description: {
      id: 'Paket mana untuk framework apa (React, Web Components, Blazor, Angular, Vue, Svelte, ASP.NET, Laravel, Django), cara memasang, contoh, dan status dukungan tiap komponen.',
      en: 'Which package for which framework (React, Web Components, Blazor, Angular, Vue, Svelte, ASP.NET, Laravel, Django), how to install it, examples, and the support status of each component.',
    },
    guide: { id: 'FrameworkPaket', en: 'FrameworksPackages' },
  },
  {
    id: 'changelog',
    group: 'guides',
    title: { id: 'Catatan Perubahan', en: 'Changelog' },
    description: {
      id: 'Semua perubahan penting per versi (ditambahkan, keamanan, diubah, diperbaiki), diambil langsung dari CHANGELOG.md, dengan tautan ke halaman rilis di GitHub. Isi catatannya ditulis dalam bahasa Inggris.',
      en: 'Every notable change per version (added, security, changed, fixed), from CHANGELOG.md, with links to the release pages on GitHub.',
    },
    guide: { id: 'Changelog', en: 'Changelog' },
  },
  {
    id: 'ai-mcp',
    group: 'guides',
    title: { id: 'Pakai dengan AI (MCP)', en: 'Using with AI (MCP)' },
    description: {
      id: 'Hubungkan asisten AI (Claude Code, ChatGPT Codex, VS Code, Cursor) ke dokumentasi ini lewat server MCP lokal.',
      en: 'Connect an AI assistant (Claude Code, ChatGPT Codex, VS Code, Cursor) to these docs through the local MCP server.',
    },
    guide: { id: 'PakaiDenganAI', en: 'UsingWithAI' },
  },
  {
    id: 'button',
    group: 'general',
    title: 'Button',
    description: {
      id: 'Tombol untuk memicu sebuah aksi. Props utama: type, danger, size, icon, loading.',
      en: "A button triggers an action. Main props: type, danger, size, icon, loading.",
    },
    api: [
      {
        name: 'Button',
        props: [
          ['type', { id: 'Jenis tombol', en: 'Button kind' }, "'primary' | 'default' | 'dashed' | 'text' | 'link'", "'default'"],
          ['danger', { id: 'Versi merah dari type', en: 'Red version of the type' }, 'boolean', 'false'],
          [
            'variant',
            {
              id: 'Tampilan; filled = latar pudar tanpa garis ("soft"). Menang atas type bila diisi',
              en: 'Look; filled = soft tinted background without a border. Wins over type when given',
            },
            "'solid' | 'outlined' | 'dashed' | 'filled' | 'text' | 'link'",
            '-',
          ],
          [
            'color',
            {
              id: "Warna untuk variant, atau warna CSS apa saja, mis. '#7c3aed' (cocok untuk semua variant, dan tetap terbaca di mode gelap)",
              en: "Color for variant, or any CSS color, e.g. '#7c3aed' (works with every variant and stays readable in dark mode)",
            },
            "'default' | 'primary' | 'danger' | 'success' | 'warning' | string",
            '-',
          ],
          ['size', { id: 'Ukuran tombol', en: 'Button size' }, "'large' | 'middle' | 'small'", "'middle'"],
          ['icon', { id: 'Ikon di depan teks, mis. icon={<Plus />}', en: 'Icon before the text, e.g. icon={<Plus />}' }, 'ReactNode', '-'],
          ['shape', { id: 'Bentuk tombol', en: 'Button shape' }, "'default' | 'circle' | 'round'", "'default'"],
          ['loading', { id: 'Tampilkan putaran dan tahan klik. Tombol submit di dalam Form menampilkannya sendiri selama Promise onFinish berjalan; false mematikannya', en: "Show a spinner and block clicks. A submit button inside a Form shows it by itself while onFinish's Promise runs; false turns that off" }, 'boolean', 'false'],
          ['disabled', { id: 'Tombol tidak bisa diklik', en: 'Makes the button unclickable' }, 'boolean', 'false'],
          ['disabledReason', { id: 'Alasan tombol nonaktif. Bersama disabled, tombol tetap bisa difokus (aria-disabled), alasannya dibacakan pembaca layar (aria-describedby) dan tampil saat disorot (title). Klik tetap tidak jalan', en: 'Why the button is disabled. With disabled, the button stays focusable (aria-disabled), screen readers read the reason (aria-describedby) and it shows on hover (title). Clicks still do nothing' }, 'string', '-'],
          ['block', { id: 'Lebar penuh; teks yang panjang turun baris', en: 'Full width; a long label wraps' }, 'boolean', 'false'],
          ['htmlType', { id: 'Atribut type pada <button>', en: 'The type attribute of <button>' }, "'button' | 'submit' | 'reset'", "'button'"],
          ['href', { id: 'Jadikan link <a>', en: 'Render as an <a> link' }, 'string', '-'],
          ['hold', { id: 'Tekan tahan sebelum onClick jalan, untuk aksi yang sulit dibatalkan: angka (ms, mis. 1000), true (1000 ms), atau objek ButtonHold (lihat tabel di bawah). Isi tombol terisi selama ditahan; dilepas sebelum penuh tidak menjalankan onClick. Bisa dengan pointer atau menahan Enter / Spasi', en: 'Press and hold before onClick runs, for an action that is hard to undo: a number (ms, e.g. 1000), true (1000 ms), or a ButtonHold object (see the table below). A fill grows while held; letting go before it is full does not run onClick. Works with the pointer or by holding Enter / Space' }, 'number | boolean | ButtonHold', '-'],
          ['onClick', { id: 'Dipanggil saat tombol diklik (dengan hold: saat tahanan selesai, atau klik kedua tanpa menahan dari pembaca layar dalam 5 detik)', en: 'Called when the button is clicked (with hold: once the hold is complete, or on a second click without a press from a screen reader within 5 s)' }, '(event) => void', '-'],
          ['locale', { id: 'Teks untuk pembaca layar: loading (diumumkan saat loading mulai dan tombol sedang difokus), holdHint, holdConfirm, holdCancel, holdDone', en: 'Texts for screen readers: loading (announced when loading starts while the button has focus), holdHint, holdConfirm, holdCancel, holdDone' }, 'object', '-'],
          ...custom('button', ['icon', 'label', 'spinner', 'hold']),
        ],
      },
      {
        name: 'ButtonHold',
        props: [
          ['duration', { id: 'Lama menahan, dalam ms', en: 'How long to hold, in ms' }, 'number', '1000'],
          ['direction', { id: 'Arah isian: ke kanan, ke kiri, ke atas, ke bawah, atau melebar dari tengah', en: 'Which way the fill grows: right, left, up, down, or out from the middle' }, "'right' | 'left' | 'up' | 'down' | 'center'", "'right'"],
          ['color', { id: 'Warna isian, warna CSS apa saja', en: 'Fill color, any CSS color' }, 'string', { id: 'warna teks 25%', en: 'the text color at 25%' }],
          ['release', { id: 'Saat dilepas sebelum penuh: reset = cepat kembali kosong; pause = berhenti, tekan lagi untuk melanjutkan; drain = turun dengan kecepatan yang sama', en: 'Letting go before it is full: reset = quickly back to empty; pause = stays, press again to go on; drain = runs back at the holding speed' }, "'reset' | 'pause' | 'drain'", "'reset'"],
          ['holdingText', { id: 'Teks tombol selama ditahan: teks dengan {percent} dan {seconds}, node apa saja, atau fungsi ({ percent, remaining }) => ReactNode. Hanya untuk tombol yang punya teks', en: 'Button text while held: text with {percent} and {seconds}, any node, or a function ({ percent, remaining }) => ReactNode. Only for buttons with a label' }, 'ReactNode | (state) => ReactNode', '-'],
          ['vibrate', { id: 'Getar singkat saat selesai, bila perangkat mendukung', en: 'A short vibration when done, where the device supports it' }, 'boolean', 'true'],
          ['onStart', { id: 'Mulai ditahan', en: 'Holding started' }, '() => void', '-'],
          ['onCancel', { id: 'Dilepas sebelum penuh, dengan persen yang tercapai', en: 'Let go before it was full, with the percent reached' }, '(percent: number) => void', '-'],
          ['onProgress', { id: 'Persen (0-100) berubah, saat ditahan maupun saat turun kembali', en: 'The percent (0-100) changed, while held or running back' }, '(percent: number) => void', '-'],
        ],
      },
    ],
  },
  {
    id: 'form',
    group: 'dataEntry',
    title: 'Form',
    description: {
      id: 'Form dengan validasi: Form.Item menghubungkan field lewat name, rules memeriksa isian, onFinish menerima semua nilai.',
      en: "A form with validation: Form.Item connects a field through name, rules check the input, onFinish receives all values.",
    },
    api: [
      {
        name: 'Form',
        props: [
          ['form', { id: 'Objek dari Form.useForm(), untuk mengatur form dari kode', en: 'Instance from Form.useForm(), to control the form from code' }, 'FormInstance', '-'],
          ['name', { id: 'Nama form; id field menjadi "<name>_<field>". Tanpa name, id tetap unik per form', en: 'Form name; field ids become "<name>_<field>". Without it, ids are still unique per form' }, 'string', '-'],
          ['initialValues', { id: 'Nilai awal', en: 'Initial values' }, 'object', '-'],
          [
            'onFinish',
            {
              id: 'Dipanggil dengan semua nilai bila validasi lolos. Kembalikan Promise (mis. permintaan simpan) agar form menunggu: submit kedua diabaikan, tombol submit menampilkan loading, Form.useStatus() memberi submitting, dan draf baru dihapus setelah Promise berhasil. Promise yang gagal membiarkan isian dan draf tetap ada',
              en: 'Called with all values when validation passes. Return a Promise (e.g. the save request) and the form waits: a second submit is ignored, the submit button shows its loading, Form.useStatus() gives submitting, and a draft is cleared only once the Promise resolves. A rejected Promise keeps the values and the draft',
            },
            '(values) => void | Promise',
            '-',
          ],
          ['onFinishFailed', { id: 'Dipanggil bila ada field yang salah', en: 'Called when some fields are invalid' }, '({ values, errorFields }) => void', '-'],
          ['onValuesChange', { id: 'Dipanggil setiap nilai berubah', en: 'Called whenever a value changes' }, '(changedValues, allValues) => void', '-'],
          ['layout', { id: 'Posisi label', en: 'Label position' }, "'horizontal' | 'vertical' | 'inline'", "'horizontal'"],
          ['labelCol', { id: 'Lebar label dari 24 kolom (layout horizontal)', en: 'Label width out of 24 columns (horizontal layout)' }, '{ span }', '-'],
          ['wrapperCol', { id: 'Lebar field dari 24 kolom (layout horizontal)', en: 'Field width out of 24 columns (horizontal layout)' }, '{ span }', '-'],
          ['labelAlign', { id: 'Rata label (horizontal)', en: 'Label alignment (horizontal)' }, "'left' | 'right'", "'left'"],
          ['size', { id: 'Ukuran semua field', en: 'Size of every field' }, "'large' | 'middle' | 'small'", '-'],
          ['disabled', { id: 'Nonaktifkan semua field', en: 'Disable every field' }, 'boolean', 'false'],
          ['variant', { id: 'Tampilan semua field di dalam form', en: 'Look of every field in the form' }, "'outlined' | 'filled' | 'underlined' | 'borderless'", "'outlined'"],
          [
            'requiredMark',
            {
              id: "Tanda di label. true: * merah di belakang label field wajib. false: tanpa tanda. 'optional': tanpa *, tulisan \"(opsional)\" di belakang label field yang tidak wajib. Fungsi: Anda menggambar sendiri isi labelnya",
              en: "Label mark. true: a red * after the label of required fields. false: no mark. 'optional': no *, \"(optional)\" after the label of fields that are not required. A function draws the whole label content",
            },
            "boolean | 'optional' | ((label, info) => ReactNode)",
            'true',
          ],
          ['colon', { id: 'Tampilkan ":" setelah label (horizontal)', en: 'Show ":" after labels (horizontal)' }, 'boolean', 'false'],
          ['labelWidth', { id: 'Lebar label tetap di layout horizontal (angka = px, atau ukuran CSS seperti "10rem"); menggantikan labelCol', en: 'Fixed label width in the horizontal layout (number = px, or a CSS length like "10rem"); replaces labelCol' }, 'number | string', '-'],
          ['itemClassNames / itemStyles', { id: 'classNames / styles bawaan untuk semua Form.Item di dalam form; classNames milik item sendiri tetap menang per bagian', en: 'Default classNames / styles for every Form.Item inside; an item\'s own classNames still win per part' }, "Partial<Record<'root' | 'label-col' | 'label' | 'required' | 'optional' | 'wrapper' | 'control' | 'help' | 'extra', string>> / Partial<Record<'root' | 'label-col' | 'label' | 'required' | 'optional' | 'wrapper' | 'control' | 'help' | 'extra', React.CSSProperties>>", '-'],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ field, required, email, url, number, len, min, max, pattern, optional, summary, requiredHint, resetDone, undo, unsaved }', '-'],
          [
            'draft',
            {
              id: 'Simpan isian yang belum dikirim di browser: nama draft, atau pengaturan (lihat tabel FormDraftConfig). Disimpan sebentar setelah tiap perubahan, ditawarkan kembali saat form dibuka lagi, dan dihapus setelah submit berhasil atau reset. Teks pemberitahuannya diatur lewat locale FormDraft di ConfigProvider',
              en: 'Keep unsent values in the browser: the name of the draft, or settings (see the FormDraftConfig table). Saved a short while after each change, offered back when the form opens again, and cleared after a successful submit or a reset. The notice texts are set through the FormDraft locale on ConfigProvider',
            },
            'string | FormDraftConfig',
            '-',
          ],
          [
            'validateTrigger',
            {
              id: "Kapan field diperiksa (tiap Form.Item boleh punya sendiri). Bawaan: saat meninggalkan field yang sudah diubah dan saat submit; selama mengetik hanya error yang sudah tampil diperiksa ulang, jadi hilang begitu isian benar. 'onChange': tiap perubahan. false / 'submit': hanya saat submit",
              en: "When fields validate (each Form.Item may set its own). Default: on leaving a changed field and on submit; while typing only an error already shown is checked again, so it goes once the value is right. 'onChange': every change. false / 'submit': only on submit",
            },
            "'onChange' | 'onBlur' | ('onChange' | 'onBlur')[] | false | 'submit'",
            '-',
          ],
          ['errorSummary', { id: 'Setelah submit gagal, kotak di atas form mendaftar isian yang salah sebagai tautan ke field-nya, dan fokus pindah ke kotak itu. false: fokus pindah ke field salah yang pertama', en: 'After a failed submit, a box above the form lists the fields to fix as links to them, and focus moves to it. false: focus moves to the first field with an error' }, 'boolean', 'true'],
          ['requiredHint', { id: 'Baris "Isian bertanda * wajib diisi" di atas field (dengan requiredMark bawaan, bila ada field wajib); bawaannya mati di layout inline', en: 'The line "Fields marked * are required" above the fields (with the default requiredMark, when a field is required); off by default in the inline layout' }, 'boolean', 'true'],
          ['dirtyGuard', { id: 'Peringatkan sebelum meninggalkan halaman dengan perubahan yang belum disimpan; Form.DraftStatus lalu menampilkan "Perubahan belum disimpan"', en: 'Warn before leaving the page with unsaved changes; Form.DraftStatus then shows "Unsaved changes"' }, 'boolean', 'false'],
          ...custom('form', []),
        ],
      },
      {
        name: 'FormDraftConfig',
        props: [
          ['key', { id: 'Nama draft, unik per form (dan per data saat mengubah: "po-edit-1023")', en: 'Name of the draft, unique per form (and per record when editing: "po-edit-1023")' }, 'string', '-'],
          ['debounce', { id: 'Jeda (ms) setelah perubahan terakhir sebelum menyimpan', en: 'Wait (ms) after the last change before saving' }, 'number', '800'],
          ['storage', { id: 'Tempat menyimpan draft', en: 'Where drafts are kept' }, 'Storage', 'localStorage'],
          ['maxAgeDays', { id: 'Draft yang lebih tua dari ini (hari) dibuang; 0 = disimpan terus', en: 'Drafts older than this many days are dropped; 0 = keep' }, 'number', '7'],
          ['restore', { id: "ask: pemberitahuan menawarkan untuk melanjutkan atau membuang draft; auto: draft langsung diisi", en: 'ask: a notice offers to continue or discard the draft; auto: the draft is filled in right away' }, "'ask' | 'auto'", "'ask'"],
          ['exclude', { id: 'Field yang tidak pernah disimpan (mis. lampiran). Field kata sandi (input type=password), file, dan fungsi memang tidak pernah disimpan', en: 'Fields never saved (e.g. attachments). Password fields (input type=password), files and functions are never saved anyway' }, 'string[]', '-'],
          ['onRestore / onDiscard / onSave', { id: 'Draft diisi ke form / dibuang dari pemberitahuan / disimpan', en: 'The draft was filled into the form / thrown away from the notice / saved' }, '(values) => void / () => void / (savedAt) => void', '-'],
        ],
      },
      {
        name: 'Form.DraftStatus',
        props: [
          [
            'className / style',
            {
              id: 'Baris singkat "Menyimpan draf..." lalu "Draf tersimpan 10.32" (atau "Draf tidak bisa disimpan di browser ini") untuk form yang punya draf; tanpa draf, "Perubahan belum disimpan" bila form memakai dirtyGuard. Pembaca layar hanya mendengar "Draf tersimpan" dan kegagalan. Taruh mis. di samping tombol submit',
              en: 'A short line "Saving draft..." then "Draft saved 10:32" (or "The draft cannot be saved in this browser") for a form with a draft; without a draft, "Unsaved changes" when the form has dirtyGuard. Screen readers hear only "Draft saved" and the failure. Put it e.g. next to the submit button',
            },
            'string / React.CSSProperties',
            '-',
          ],
        ],
      },
      {
        name: 'Form.Item',
        props: [
          ['name', { id: 'Nama field di nilai form', en: 'Field name in the form values' }, 'string', '-'],
          ['label', { id: 'Label field', en: 'Field label' }, 'ReactNode', '-'],
          ['rules', { id: 'Aturan validasi', en: 'Validation rules' }, 'Rule[]', '-'],
          [
            'dependencies',
            {
              id: "Nama field lain yang dibaca rules field ini, mis. ['start'] untuk jam selesai. Bila pengguna mengubahnya, field ini diperiksa ulang: error yang sudah tampil langsung, selain itu saat meninggalkan field tersebut (mengikuti validateTrigger). Field kosong yang belum disentuh tidak diperiksa",
              en: "Names of the other fields this field's rules read, e.g. ['start'] for an end time. When the user changes one, this field is checked again: a shown error at once, otherwise on leaving that field (follows validateTrigger). An empty field the user has not touched is left alone",
            },
            'string[]',
            '-',
          ],
          ['required', { id: 'Tampilkan * tanpa rule required', en: 'Show * without a required rule' }, 'boolean', '-'],
          ['valuePropName', { id: "Nama prop nilai anak; 'checked' untuk Checkbox/Switch", en: "Child's value prop; 'checked' for Checkbox/Switch" }, 'string', "'value'"],
          ['trigger', { id: 'Nama event perubahan nilai pada anak', en: "Child's change event prop" }, 'string', "'onChange'"],
          ['getValueFromEvent', { id: 'Cara sendiri membaca nilai dari argumen event perubahan', en: "Your own way to read the value from the change event's arguments" }, '(...args) => any', '-'],
          ['extra', { id: 'Petunjuk di bawah field', en: 'Hint below the field' }, 'ReactNode', '-'],
          ['help', { id: 'Teks di bawah field; pesan error tampil di bawahnya. Keduanya terhubung ke field lewat aria-describedby', en: 'Text below the field; error messages show under it. Both describe the field through aria-describedby' }, 'ReactNode', '-'],
          ['messageLabel', { id: 'Nama field di pesan validasi bila label bukan teks biasa (bawaan: label, atau "Kolom ini")', en: 'The field\'s name in validation messages when the label is not plain text (default: the label, or "This field")' }, 'string', '-'],
          ['validateTrigger', { id: 'Kapan field ini diperiksa; menggantikan validateTrigger milik Form', en: "When this field validates; over the Form's validateTrigger" }, "'onChange' | 'onBlur' | ('onChange' | 'onBlur')[] | false | 'submit'", '-'],
          ['validateStatus', { id: 'Paksa status tampilan', en: 'Force a status' }, "'error' | 'warning'", '-'],
          ['labelCol / wrapperCol', { id: 'Ganti lebar kolom untuk item ini', en: 'Override the column widths for this item' }, '{ span }', '-'],
          ['labelWidth / requiredMark', { id: 'Ganti lebar label / tanda label milik Form untuk item ini saja', en: "Override the Form's label width / label mark for this item only" }, "number | string / boolean | 'optional' | ((label, info) => ReactNode)", '-'],
          ['noStyle', { id: 'Hanya hubungkan field, tanpa label & jarak', en: 'Only connect the field, no label or spacing' }, 'boolean', 'false'],
          ...custom('form-item', ['label-col', 'label', 'required', 'optional', 'wrapper', 'control', 'help', 'extra']),
        ],
      },
      {
        name: 'Rule',
        props: [
          ['required', { id: 'Wajib diisi', en: 'Must be filled' }, 'boolean', '-'],
          ['message', { id: 'Pesan error kustom', en: 'Custom error message' }, 'string', '-'],
          ['type', { id: 'Jenis isian', en: 'Value type' }, "'email' | 'url' | 'number'", '-'],
          ['min / max / len', { id: 'Batas panjang teks atau nilai angka', en: 'Text length or number value limits' }, 'number', '-'],
          ['pattern', { id: 'Harus cocok dengan regex', en: 'Must match a regex' }, 'RegExp', '-'],
          ['whitespace', { id: 'Spasi saja dianggap kosong', en: 'Whitespace only counts as empty' }, 'boolean', '-'],
          ['validator', { id: 'Validasi sendiri; reject = error', en: 'Custom check; reject = error' }, '(rule, value) => Promise', '-'],
        ],
      },
      {
        name: 'FormInstance (Form.useForm)',
        props: [
          ['getFieldValue / getFieldsValue', { id: 'Baca nilai', en: 'Read values' }, '(name?) => any', '-'],
          ['setFieldValue / setFieldsValue', { id: 'Ubah nilai', en: 'Change values' }, '(name, value) / (values) => void', '-'],
          ['resetFields', { id: 'Kembalikan ke initialValues', en: 'Back to initialValues' }, '(names?) => void', '-'],
          ['validateFields', { id: 'Validasi; resolve nilai atau reject { errorFields }', en: 'Validate; resolves values or rejects { errorFields }' }, '(names?) => Promise', '-'],
          ['validateField', { id: 'Validasi satu field; resolve dengan pesan error-nya', en: 'Validate one field; resolves with its error messages' }, '(name) => Promise<string[]>', '-'],
          ['getFieldError', { id: 'Pesan error sebuah field', en: "A field's error messages" }, '(name) => string[]', '-'],
          ['submit', { id: 'Kirim form (validasi lalu onFinish); diabaikan selama Promise onFinish berjalan', en: 'Submit (validate, then onFinish); ignored while the onFinish Promise runs' }, '() => Promise<void>', '-'],
          ['isFieldTouched / isFieldsTouched', { id: 'Apakah pengguna sudah mengubah field ini / salah satu field (allTouched: semuanya). Reset menghapus tanda ini', en: 'Whether the user changed this field / any field (allTouched: every one). A reset clears it' }, '(name) => boolean / (names?, allTouched?) => boolean', '-'],
          ['Form.useStatus()', { id: 'Dipakai di dalam Form: { submitting } bernilai true selama Promise onFinish berjalan, mis. untuk mengganti teks tombol submit (loading-nya tampil sendiri)', en: 'Used inside the Form: { submitting } is true while the onFinish Promise runs, e.g. to change the submit button\'s text (its loading shows by itself)' }, '() => { submitting: boolean }', '-'],
        ],
      },
    ],
  },
  {
    id: 'input',
    group: 'dataEntry',
    title: 'Input',
    description: {
      id: 'Kotak isian teks, termasuk Input.Password, Input.TextArea, dan Input.Search. Input tidak membuat label sendiri: pakai Form.Item label, <label htmlFor>, atau aria-label; placeholder bukan label.',
      en: "A text field, including Input.Password, Input.TextArea, and Input.Search. Input makes no label of its own: use a Form.Item label, <label htmlFor>, or aria-label; a placeholder is not a label.",
    },
    api: [
      {
        name: 'Input',
        props: [
          ['value / defaultValue', { id: 'Isi (controlled / awal)', en: 'Content (controlled / initial)' }, 'string', '-'],
          ['onChange', { id: 'Dipanggil saat isi berubah', en: 'Called when the content changes' }, '(e) => void', '-'],
          ['onPressEnter', { id: 'Dipanggil saat Enter ditekan', en: 'Called when Enter is pressed' }, '(e) => void', '-'],
          ['placeholder', { id: 'Teks petunjuk', en: 'Placeholder text' }, 'string', '-'],
          [
            'size',
            {
              id: 'Ukuran. Urutan yang dipakai: prop di field ini > size di Form > ConfigProvider components.Input > ConfigProvider componentSize',
              en: 'Size. Order used: the prop on this field > Form size > ConfigProvider components.Input > ConfigProvider componentSize',
            },
            "'large' | 'middle' | 'small'",
            "'middle'",
          ],
          [
            'status',
            {
              id: 'Status validasi: warna garis, plus ikon dan kata ("Ada kesalahan" / "Peringatan") untuk pembaca layar. Warna saja tidak cukup: tulis pesannya di dekat isian dan hubungkan dengan aria-describedby (ikon lalu disembunyikan). Di dalam Form.Item status dan pesan datang dari validasi. error juga memasang aria-invalid',
              en: 'Validation status: border color, plus an icon and a word ("Error" / "Warning") for screen readers. Color alone is not enough: write the message near the field and link it with aria-describedby (the icon then hides). Inside a Form.Item the status and message come from validation. error also sets aria-invalid',
            },
            "'error' | 'warning'",
            '-',
          ],
          [
            'variant',
            {
              id: 'Tampilan: outlined, filled (latar abu dengan garis bawah, jadi putih saat fokus), underlined (garis bawah saja), borderless (tanpa garis; cincin saat fokus). Bisa diatur sekali di Form',
              en: 'Look: outlined, filled (grey background with a bottom line, white when focused), underlined (bottom line only), borderless (no line; a ring on focus). Can be set once on Form',
            },
            "'outlined' | 'filled' | 'underlined' | 'borderless'",
            "'outlined'",
          ],
          ['prefix / suffix', { id: 'Ikon/teks di dalam kotak', en: 'Icon/text inside the box' }, 'ReactNode', '-'],
          ['addonBefore / addonAfter', { id: 'Kotak abu-abu di luar', en: 'Grey boxes outside' }, 'ReactNode', '-'],
          ['allowClear', { id: 'Tombol hapus isi; { clearIcon } mengganti ikonnya. Tidak muncul saat readOnly atau disabled', en: 'Clear button; { clearIcon } replaces its icon. Not shown while readOnly or disabled' }, 'boolean | { clearIcon: ReactNode }', 'false'],
          [
            'maxLength / showCount',
            {
              id: 'Batas & hitungan karakter. Pembaca layar mendengar "4 dari 20 karakter"; sisa karakter diumumkan saat jeda mengetik di dekat batas (tanpa showCount: saat batas tercapai). Tanpa maxLength, emoji dihitung satu; dengan maxLength, hitungan mengikuti batas bawaan browser',
              en: 'Character limit & count. Screen readers hear "4 of 20 characters"; the characters left are announced when typing pauses near the limit (without showCount: when the limit is reached). Without maxLength an emoji counts once; with maxLength the count follows the browser\'s own limit',
            },
            'number / boolean',
            '-',
          ],
          ['disabled', { id: 'Nonaktif', en: 'Disabled' }, 'boolean', 'false'],
          [
            'locale',
            { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" },
            '{ clear, search, searching, showPassword, hidePassword, error, warning, count(n, max), remaining(n) }',
            '-',
          ],
          ['name / autoComplete / aria-* / ...', { id: 'Prop lain diteruskan ke elemen <input>. Pasang autoComplete untuk data pribadi (name, email, tel, current-password, new-password, ...)', en: 'Other props go to the <input> element. Set autoComplete for personal data (name, email, tel, current-password, new-password, ...)' }, '-', '-'],
          ...custom('input', ['box', 'input', 'prefix', 'suffix', 'clear', 'count', 'status', 'addon-before', 'addon-after']),
          ['classNames.box', { id: 'Kotak bergaris. Tanpa addon, kotak ini adalah elemen terluar, jadi box dan root jatuh di elemen yang sama', en: 'The bordered box. Without addons it is the outer element, so box and root land on the same element' }, 'string', '-'],
        ],
      },
      {
        name: 'Input.TextArea',
        props: [
          ['rows', { id: 'Jumlah baris', en: 'Number of rows' }, 'number', '4'],
          ['autoSize', { id: 'Tinggi mengikuti isi; { minRows, maxRows } membatasi jumlah baris (lebih dari maxRows bisa di-scroll)', en: 'Height follows the content; { minRows, maxRows } limits the rows (beyond maxRows it scrolls)' }, 'boolean | { minRows?, maxRows? }', 'false'],
          ['maxLength / showCount', { id: 'Batas & hitungan karakter', en: 'Character limit & count' }, 'number / boolean', '-'],
          ...custom('textarea', ['textarea', 'count', 'status']),
          ['...', { id: 'Props lain sama seperti Input (value / defaultValue, onChange, size, status, variant, disabled, locale)', en: 'Other props same as Input (value / defaultValue, onChange, size, status, variant, disabled, locale)' }, '-', '-'],
        ],
      },
      {
        name: 'Input.Search',
        props: [
          ['onSearch', { id: 'Dipanggil saat Enter atau tombol cari diklik', en: 'Called on Enter or search button click' }, '(value, e) => void', '-'],
          ['enterButton', { id: 'Tombol biru di kanan; isi teks untuk labelnya. true: hanya ikon, bernama "Cari" dari locale', en: 'Blue button on the right; pass text for its label. true: icon only, named "Search" from the locale' }, 'boolean | ReactNode', 'false'],
          ['loading', { id: 'Ikon putar; tombol diberi aria-busy dan nama "Mencari…", dan Enter / klik tidak mencari lagi selama loading', en: 'Spinner icon; the button gets aria-busy and the name "Searching…", and Enter / clicks do not search again while loading' }, 'boolean', 'false'],
          ['type / enterKeyHint', { id: 'Bawaan type="search" dan enterKeyHint="search" (tombol Cari di papan ketik ponsel); bisa diganti', en: 'Default type="search" and enterKeyHint="search" (a Search key on phone keyboards); can be changed' }, 'string', "'search'"],
          ['classNames / styles', { id: 'Bagian yang sama dengan Input, ditambah search (tombol cari, data-slot="input-search")', en: 'Same parts as Input, plus search (the search button, data-slot="input-search")' }, 'object', '-'],
          ['...', { id: 'Props lain sama seperti Input, kecuali suffix, addonAfter, dan onPressEnter', en: 'Other props same as Input, except suffix, addonAfter and onPressEnter' }, '-', '-'],
        ],
      },
      {
        name: 'Input.Password',
        props: [
          ['visibilityToggle', { id: 'Tombol lihat/sembunyikan', en: 'Show/hide toggle' }, 'boolean', 'true'],
          ['iconRender', { id: 'Ganti ikon tombol lihat/sembunyikan; visible = true saat sandi sedang terlihat', en: 'Replace the show/hide icon; visible is true while the password is shown' }, '(visible) => ReactNode', '-'],
          ['classNames / styles', { id: 'Bagian yang sama dengan Input, ditambah toggle (tombol lihat/sembunyikan, data-slot="input-toggle")', en: 'Same parts as Input, plus toggle (the show/hide button, data-slot="input-toggle")' }, 'object', '-'],
          ['...', { id: 'Props lain sama seperti Input', en: 'Other props same as Input' }, '-', '-'],
          ['ConfigProvider components', { id: "Preset per jenis: components['Input.Password'], components['Input.TextArea'], components['Input.Search']. Password dan Search juga ikut preset Input", en: "A preset per member: components['Input.Password'], components['Input.TextArea'], components['Input.Search']. Password and Search also follow the Input preset" }, 'object', '-'],
        ],
      },
    ],
  },
  {
    id: 'inputnumber',
    group: 'dataEntry',
    title: 'InputNumber',
    description: {
      id: 'Kotak isian angka dengan tombol − / + di kedua sisi.',
      en: "A number field with − / + buttons at both ends.",
    },
    api: [
      {
        name: 'InputNumber',
        props: [
          [
            'variant',
            {
              id: 'Tampilan: outlined, filled (latar abu, jadi putih saat fokus), underlined (garis bawah saja), borderless. Bisa diatur sekali di Form',
              en: 'Look: outlined, filled (grey background, white when focused), underlined (bottom line only), borderless. Can be set once on Form',
            },
            "'outlined' | 'filled' | 'underlined' | 'borderless'",
            "'outlined'",
          ],
          ['value / defaultValue', { id: 'Nilai (controlled / awal)', en: 'Value (controlled / initial)' }, 'number | null', '-'],
          ['onChange', { id: 'Menerima angka, atau null bila kosong', en: 'Receives a number, or null when empty' }, '(value) => void', '-'],
          [
            'min / max',
            {
              id: 'Batas nilai. Angka di luar batas yang diketik tidak dipakai: kotak ditandai salah dengan pesan "Maksimal 100"; saat kotak ditinggalkan atau Enter, angka diubah ke batasnya dengan pemberitahuan',
              en: 'Value limits. A typed number out of range is not taken: the field is marked invalid with a message "Maximum 100"; on blur or Enter it is changed to the bound, with a notice',
            },
            'number',
            '-',
          ],
          [
            'step',
            {
              id: 'Kenaikan tombol & panah keyboard. PageUp / PageDown = 10 langkah, Home / End = min / max (bila ada), Escape membatalkan ketikan',
              en: 'Increment of buttons & arrow keys. PageUp / PageDown = 10 steps, Home / End = min / max (when set), Escape undoes the typing',
            },
            'number',
            '1',
          ],
          ['precision', { id: 'Jumlah desimal', en: 'Decimal places' }, 'number', '-'],
          ['controls', { id: 'Tampilkan tombol langkah', en: 'Show the step buttons' }, 'boolean', 'true'],
          [
            'controlsLayout',
            {
              id: 'sides: tombol − / + di kedua sisi, angka di tengah; stacked: sepasang tombol ▲ / ▼ di kanan, selalu terlihat. Keduanya nonaktif di batas min / max',
              en: 'sides: − / + buttons at both ends, the number centered; stacked: a ▲ / ▼ pair at the right, always shown. Both are disabled at min / max',
            },
            "'sides' | 'stacked'",
            "'sides'",
          ],
          ['prefix', { id: 'Teks/ikon di dalam kotak', en: 'Text/icon inside the box' }, 'ReactNode', '-'],
          ['addonBefore / addonAfter', { id: 'Kotak abu-abu di luar', en: 'Grey boxes outside' }, 'ReactNode', '-'],
          ['size / status / disabled', { id: 'Sama seperti Input', en: 'Same as Input' }, '-', '-'],
          ['formatter', { id: 'Teks yang tampil saat kotak tidak sedang diketik, mis. titik ribuan atau satuan; saat diketik angka polos yang tampil', en: 'Text shown while the field is not being typed in, e.g. thousands dots or a unit; while typing the plain number shows' }, '(text: string) => string', '-'],
          ['parser', { id: 'Membaca teks ketikan kembali menjadi angka; pasangkan dengan formatter bila teksnya berisi selain angka', en: 'Reads typed text back into a number; pair it with formatter when the text holds more than digits' }, '(text: string) => string | number', '-'],
          [
            'format',
            {
              id: 'thousands: angka dikelompokkan saat kotak tidak sedang diketik ("1.250.000,5")',
              en: 'thousands: digits grouped while the field is not being typed in ("1.250.000,5")',
            },
            "'thousands'",
            '-',
          ],
          [
            'groupSeparator / decimalSeparator',
            {
              id: 'Pemisah ribuan dan desimal untuk tampilan, ketikan, dan tempelan. Bawaan: format global locale (id_ID: "." dan ","), jadi "1.000" dibaca 1000 dan "2,5" tampil "2,5"; tanpa locale desimalnya "."',
              en: 'Thousands and decimal separators for the shown, typed and pasted text. Default: the locale\'s global format (id_ID: "." and ","), so "1.000" reads as 1000 and "2,5" shows as "2,5"; without a locale the decimal is "."',
            },
            'string',
            '-',
          ],
          [
            'onPaste',
            {
              id: 'Teks tempelan dibersihkan dulu ("Rp 1.250.000" menjadi 1250000); tempelan tanpa angka memunculkan pesan',
              en: 'Pasted text is cleaned first ("Rp 1.250.000" becomes 1250000); a paste with no number shows a message',
            },
            '(e) => void',
            '-',
          ],
          [
            'locale',
            { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" },
            '{ increase, decrease, max, min, clampedMax, clampedMin, invalid, pasteInvalid }',
            '-',
          ],
          ...custom('input-number', ['box', 'input', 'prefix', 'decrease', 'increase', 'controls', 'addon-before', 'addon-after', 'message']),
        ],
      },
    ],
  },
  {
    id: 'slider',
    group: 'dataEntry',
    title: 'Slider',
    description: {
      id: 'Pilih angka atau rentang angka dengan menggeser kenop di sepanjang jalur, mis. rentang harga atau persentase.',
      en: 'Pick a number or a range of numbers by dragging a handle along a rail, e.g. a price range or a percentage.',
    },
    api: [
      {
        name: 'Slider',
        props: [
          ['value / defaultValue', { id: 'Nilai (controlled / awal); [awal, akhir] bila range', en: 'Value (controlled / initial); [start, end] with range' }, 'number | [number, number]', { id: 'min / [min, min]', en: 'min / [min, min]' }],
          ['onChange', { id: 'Dipanggil setiap kali nilai bergeser', en: 'Called on every move' }, '(value) => void', '-'],
          ['onChangeComplete', { id: 'Dipanggil sekali saat selesai menggeser atau setelah tombol keyboard; cocok untuk memuat ulang data', en: 'Called once when the drag ends or after a key press; good for reloading data' }, '(value) => void', '-'],
          ['range', { id: 'Dua kenop untuk rentang awal–akhir', en: 'Two handles for a start–end range' }, 'boolean', 'false'],
          ['min / max', { id: 'Batas nilai', en: 'Value limits' }, 'number', '0 / 100'],
          ['step', { id: 'Kenaikan nilai; null = hanya titik marks yang bisa dipilih', en: 'Value increment; null = only the marks can be picked' }, 'number | null', '1'],
          [
            'marks',
            { id: 'Label di bawah jalur pada nilai tertentu; nilainya juga jadi titik tujuan geser', en: 'Labels under the rail at given values; the drag also snaps to them' },
            '{ [value]: ReactNode | { label, style } }',
            '-',
          ],
          ['included', { id: 'Isi warna jalur sampai nilai; false = hanya kenop', en: 'Fill the rail up to the value; false = the handle only' }, 'boolean', 'true'],
          [
            'tooltip',
            {
              id: 'Gelembung nilai di atas kenop saat disorot, difokus, atau digeser. formatter mengatur teksnya (null = tanpa gelembung), open: true = selalu tampil. false = tanpa gelembung',
              en: 'Value bubble above the handle while hovered, focused or dragged. formatter sets its text (null = no bubble), open: true = always shown. false = no bubble',
            },
            '{ formatter?: (value) => ReactNode | null, open?: boolean } | false',
            '-',
          ],
          ['size', { id: 'Ukuran', en: 'Size' }, "'default' | 'small'", "'default'"],
          [
            'vertical',
            {
              id: 'Jalur tegak dari bawah (min) ke atas (max); beri tinggi pada slider (bawaan 10rem)',
              en: 'A rail from bottom (min) to top (max); give the slider a height (default 10rem)',
            },
            'boolean',
            'false',
          ],
          ['disabled', { id: 'Nonaktif; bisa diatur sekali di Form', en: 'Disabled; can be set once on Form' }, 'boolean', 'false'],
          [
            'aria-label',
            {
              id: 'Nama untuk pembaca layar; range: satu teks atau [awal, akhir]. Tanpa nama, kenop range bernama dari locale ("Nilai awal" / "Nilai akhir")',
              en: 'Name for screen readers; range: one text or [start, end]. Without one, range handles are named from the locale ("Minimum" / "Maximum")',
            },
            'string | [string, string]',
            '-',
          ],
          [
            'ariaValueText',
            {
              id: 'Nilai seperti yang dibacakan pembaca layar, mis. (v) => `Rp ${v}`; bawaan: teks tooltip bila berupa teks',
              en: 'The value as screen readers say it, e.g. (v) => `Rp ${v}`; default: the tooltip text when it is plain text',
            },
            '(value: number, index: number) => string',
            '-',
          ],
          [
            'locale',
            { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" },
            '{ start, end, startOf, endOf }',
            '-',
          ],
          ...custom('slider', ['rail', 'track', 'dot', 'handle', 'tooltip', 'mark']),
        ],
      },
    ],
  },
  {
    id: 'select',
    group: 'dataEntry',
    title: 'Select',
    description: {
      id: 'Pilihan dropdown dengan pencarian, pilihan ganda, dan daftar berkolom untuk memilih dari master data. Keyboard: panah/Enter/Spasi membuka; Home/End dan mengetik huruf melompat (tanpa pencarian); Enter memilih; Esc/Tab menutup; Backspace menghapus tag terakhir; Ctrl+Z mengurungkan hapus.',
      en: "A dropdown with search, multiple selection, and a column list for picking from master data. Keyboard: arrows/Enter/Space open; Home/End and typing a letter jump (without search); Enter chooses; Esc/Tab close; Backspace removes the last tag; Ctrl+Z undoes a removal.",
    },
    api: [
      {
        name: 'Select',
        props: [
          [
            'variant',
            {
              id: 'Tampilan: outlined, filled (latar abu, jadi putih saat fokus), underlined (garis bawah saja), borderless. Bisa diatur sekali di Form',
              en: 'Look: outlined, filled (grey background, white when focused), underlined (bottom line only), borderless. Can be set once on Form',
            },
            "'outlined' | 'filled' | 'underlined' | 'borderless'",
            "'outlined'",
          ],
          [
            'options',
            { id: 'Daftar pilihan; item berbentuk { label, options } menjadi kelompok dengan judul', en: 'Options; an item shaped { label, options } becomes a group with a title' },
            '({ label, value, disabled? } | { label, options })[]',
            '[]',
          ],
          ['value / defaultValue', { id: 'Nilai terpilih; array pada mode multiple', en: 'Selected value; an array in multiple mode' }, 'any', '-'],
          ['onChange', { id: 'Dipanggil saat pilihan berubah', en: 'Called when the selection changes' }, '(value, option) => void', '-'],
          ['mode', { id: 'Pilihan ganda', en: 'Multiple selection' }, "'multiple'", '-'],
          ['showSearch', { id: 'Ketik untuk menyaring (selalu aktif di multiple)', en: 'Type to filter (always on in multiple)' }, 'boolean', 'false'],
          ['filterOption', { id: 'false = tanpa saring, atau fungsi sendiri', en: 'false = no filtering, or your own function' }, 'boolean | (input, option) => boolean', 'true'],
          [
            'allowClear',
            {
              id: 'Tombol "Kosongkan pilihan" di samping panah, tampil selama ada nilai; Ctrl+Z mengembalikan pilihan',
              en: 'A "Clear selection" button next to the arrow, shown while there is a value; Ctrl+Z puts the selection back',
            },
            'boolean',
            'false',
          ],
          ['placeholder', { id: 'Teks petunjuk', en: 'Placeholder text' }, 'ReactNode', '-'],
          [
            'loading',
            { id: 'Sedang memuat: ikon putar, baris "Memuat…" yang dibacakan, dan aria-busy', en: 'Loading: a spinner, a "Loading…" row that is read out, and aria-busy' },
            'boolean',
            'false',
          ],
          [
            'loadError',
            {
              id: 'Gagal memuat pilihan: true memakai teks bawaan, atau isi sendiri; teks pencarian tetap ada',
              en: 'Loading the options failed: true uses the built-in text, or give your own; the search text stays',
            },
            'ReactNode',
            '-',
          ],
          ['onRetry', { id: 'Menampilkan tombol "Coba lagi" di samping loadError (Enter di daftar kosong juga)', en: 'Shows a "Try again" button next to loadError (Enter in an empty list too)' }, '() => void', '-'],
          ['onSearch', { id: 'Dipanggil dengan teks pencarian saat mengetik, mis. untuk mengambil pilihan dari server', en: 'Called with the search text while typing, e.g. to load options from a server' }, '(text: string) => void', '-'],
          ['onOpenChange', { id: 'Dipanggil saat daftar terbuka atau tertutup', en: 'Called when the list opens or closes' }, '(open: boolean) => void', '-'],
          [
            'maxTagCount',
            { id: 'Mode multiple: jumlah tag yang tampil sebelum tag "+n" (nama sisanya dibacakan)', en: 'Multiple mode: tags shown before a "+n" tag (the rest is read out by name)' },
            'number',
            '-',
          ],
          [
            'notFoundContent',
            { id: 'Teks saat tidak ada pilihan', en: 'Text when nothing matches' },
            'ReactNode',
            { id: "'No data'; saat mencari: 'Nothing matches \"…\"'", en: "'No data'; while searching: 'Nothing matches \"…\"'" },
          ],
          ['listHeight', { id: 'Tinggi maksimum daftar', en: 'Max list height' }, 'number', '256'],
          [
            'columns',
            {
              id: 'Tampilkan pilihan sebagai baris tabel dengan kolom ini (daftar pencarian master data); pencarian mencakup semua kolom',
              en: 'Show the options as table rows with these columns (a master-data lookup); search covers every column',
            },
            '{ title, dataIndex, width?, align?, render? }[]',
            '-',
          ],
          ['popupWidth', { id: 'Lebar daftar dalam px', en: 'List width in px' }, 'number', { id: 'lebar field; dengan columns: jumlah lebar kolom', en: "the field's width; with columns: the columns' widths" }],
          ['optionRender', { id: 'Isi tiap baris pilihan (tanpa columns), mis. nama + kota + rating', en: 'Content of each option row (without columns), e.g. name + city + rating' }, '(option, { selected, index }) => ReactNode', '-'],
          [
            'popupRender',
            { id: 'Bungkus daftar dengan isi tambahan, mis. tombol "Tambah vendor" di bawahnya', en: 'Wrap the list with extra content, e.g. an "Add vendor" button under it' },
            '(menu: ReactNode) => ReactNode',
            '-',
          ],
          [
            'tagRender',
            { id: 'Gambar sendiri pilihan yang sudah dipilih di mode multiple; onClose menghapusnya', en: 'Draw the chosen values yourself in multiple mode; onClose removes one' },
            '({ label, value, option, closable, onClose }) => ReactNode',
            '-',
          ],
          ['popupClassName / popupStyle', { id: 'Sama seperti classNames.popup / styles.popup', en: 'Same as classNames.popup / styles.popup' }, 'string / React.CSSProperties', '-'],
          ...custom('select', ['value', 'placeholder', 'tag', 'more', 'search', 'arrow', 'clear', 'popup', 'header', 'list', 'group', 'option', 'empty', 'loading', 'error']),
          ['size / status / disabled', { id: 'Sama seperti Input', en: 'Same as Input' }, '-', '-'],
          [
            'locale',
            { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" },
            '{ notFound, noMatch, clear, remove, loading, loadFailed, retry, results, added, removed, cleared, undoHint, restored, more, moreLabel }',
            '-',
          ],
          ['aria-label', { id: 'Nama untuk pembaca layar bila tidak ada label (di dalam Form.Item label dipakai otomatis)', en: 'Name for screen readers when there is no label (inside a Form.Item its label is used)' }, 'string', '-'],
          ['aria-labelledby', { id: 'Id elemen yang menamai field', en: 'Id of the element that names the field' }, 'string', '-'],
          [
            'aria-describedby / aria-required / aria-invalid',
            {
              id: 'Diteruskan ke combobox (juga input pencarian); di dalam Form.Item id bantuan/galat dan required ditambahkan otomatis; status="error" juga menandai aria-invalid',
              en: 'Passed to the combobox (the search input too); inside a Form.Item the help / error ids and required are added for you; status="error" also sets aria-invalid',
            },
            'string / boolean / boolean',
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'checkbox',
    group: 'dataEntry',
    title: 'Checkbox',
    description: {
      id: 'Kotak centang tunggal atau grup.',
      en: "A single checkbox or a group.",
    },
    api: [
      {
        name: 'Checkbox',
        props: [
          ['checked / defaultChecked', { id: 'Status centang', en: 'Checked state' }, 'boolean', 'false'],
          ['onChange', { id: 'Dipanggil saat berubah; e.target.checked', en: 'Called on change; e.target.checked' }, '(e) => void', '-'],
          ['indeterminate', { id: 'Tampilan "sebagian"', en: '"Partly checked" look' }, 'boolean', 'false'],
          ['value', { id: 'Nilai checkbox ini di dalam Checkbox.Group', en: 'Value of this checkbox inside a Checkbox.Group' }, 'any', '-'],
          ['disabled', { id: 'Nonaktif', en: 'Disabled' }, 'boolean', 'false'],
          ['status', { id: "Status validasi; 'error' menandai input aria-invalid (di dalam Form.Item mengikuti item)", en: "Validation status; 'error' marks the input aria-invalid (inside a Form.Item it follows the item)" }, "'error' | 'warning'", '-'],
          ['description', { id: 'Teks pendek di bawah label, ditautkan lewat aria-describedby', en: 'Short text under the label, linked with aria-describedby' }, 'ReactNode', '-'],
          ['disabledReason', { id: 'Alasan nonaktif: tampil di bawah label selama nonaktif, ditautkan lewat aria-describedby', en: 'Why it is disabled: shown under the label while disabled, linked with aria-describedby' }, 'ReactNode', '-'],
          ['children', { id: 'Label', en: 'Label' }, 'ReactNode', '-'],
          ...custom('checkbox', ['control', 'indicator', 'label']),
        ],
      },
      {
        name: 'Checkbox.Group',
        props: [
          ['options', { id: 'Daftar pilihan', en: 'Options' }, '(string | { label, value, disabled?, description?, disabledReason? })[]', '[]'],
          ['value / defaultValue', { id: 'Nilai yang dicentang', en: 'Checked values' }, 'any[]', '[]'],
          ['onChange', { id: 'Menerima array nilai', en: 'Receives the array of values' }, '(checkedValues) => void', '-'],
          ['disabled', { id: 'Nonaktifkan semua', en: 'Disable all' }, 'boolean', 'false'],
          [
            'status',
            {
              id: "Status validasi; 'error' menandai grup dan setiap checkbox aria-invalid. Di dalam Form.Item grup mengikuti item dan menautkan teks galatnya lewat aria-describedby",
              en: "Validation status; 'error' marks the group and every checkbox aria-invalid. Inside a Form.Item the group follows the item and links its error text with aria-describedby",
            },
            "'error' | 'warning'",
            '-',
          ],
          ['className / style', { id: 'Class / style tambahan di elemen terluar; class Anda menang atas class bawaan untuk properti yang sama', en: 'Extra class / style on the outer element; your classes win over the built-in ones for the same property' }, 'string / React.CSSProperties', '-'],
          [
            'classNames / styles',
            {
              id: 'Class / style per bagian: root (data-slot="checkbox-group") dan item, yaitu setiap checkbox di dalam grup (data-slot="checkbox")',
              en: 'Class / style per part: root (data-slot="checkbox-group") and item, every checkbox in the group (data-slot="checkbox")',
            },
            "Partial<Record<'root' | 'item', string>> / Partial<Record<'root' | 'item', React.CSSProperties>>",
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'radio',
    group: 'dataEntry',
    title: 'Radio',
    description: {
      id: 'Pilih satu dari beberapa pilihan, sebagai radio biasa atau segmen dalam satu jalur.',
      en: "Pick one of several options, as plain radios or segments of one track.",
    },
    api: [
      {
        name: 'Radio.Group',
        props: [
          ['options', { id: 'Daftar pilihan', en: 'Options' }, '(string | { label, value, disabled?, description?, disabledReason? })[]', '-'],
          ['value / defaultValue', { id: 'Nilai terpilih', en: 'Selected value' }, 'any', '-'],
          ['onChange', { id: 'e.target.value berisi nilai terpilih', en: 'e.target.value holds the selected value' }, '(e) => void', '-'],
          ['optionType', { id: "'button' = segmen dalam satu jalur abu", en: "'button' = segments of one grey track" }, "'default' | 'button'", "'default'"],
          ['buttonStyle', { id: 'Segmen terpilih: putih terangkat (outline) atau primary (solid)', en: 'Chosen segment: raised white (outline) or primary (solid)' }, "'outline' | 'solid'", "'outline'"],
          ['size', { id: 'Ukuran (gaya tombol)', en: 'Size (button style)' }, "'large' | 'middle' | 'small'", "'middle'"],
          ['disabled', { id: 'Nonaktifkan semua', en: 'Disable all' }, 'boolean', 'false'],
          [
            'status',
            {
              id: "Status validasi; 'error' menandai grup dan setiap radio aria-invalid. Di dalam Form.Item grup mengikuti item, menautkan teks galatnya lewat aria-describedby dan mendapat aria-required bila wajib",
              en: "Validation status; 'error' marks the group and every radio aria-invalid. Inside a Form.Item the group follows the item, links its error text with aria-describedby and gets aria-required when required",
            },
            "'error' | 'warning'",
            '-',
          ],
          ['name', { id: 'Nama radio bawaan; dibuat otomatis bila tidak diisi', en: 'Name of the native radios; generated when not set' }, 'string', '-'],
          ['className / style', { id: 'Class / style tambahan di elemen terluar; class Anda menang atas class bawaan untuk properti yang sama', en: 'Extra class / style on the outer element; your classes win over the built-in ones for the same property' }, 'string / React.CSSProperties', '-'],
          [
            'classNames / styles',
            {
              id: 'Class / style per bagian: root (data-slot="radio-group"), item, yaitu setiap radio di dalam grup (data-slot="radio"), dan thumb, latar yang bergeser ke segmen terpilih (gaya tombol)',
              en: 'Class / style per part: root (data-slot="radio-group"), item, every radio in the group (data-slot="radio"), and thumb, the background that slides to the chosen segment (button style)',
            },
            "Partial<Record<'root' | 'item' | 'thumb', string>> / Partial<Record<'root' | 'item' | 'thumb', React.CSSProperties>>",
            '-',
          ],
        ],
      },
      {
        name: 'Radio / Radio.Button',
        props: [
          ['value', { id: 'Nilai pilihan', en: 'Option value' }, 'any', '-'],
          ['checked', { id: 'Terpilih (controlled), hanya untuk Radio di luar Group', en: 'Checked (controlled), only for a Radio outside a Group' }, 'boolean', '-'],
          ['defaultChecked', { id: 'Terpilih di awal, hanya untuk Radio di luar Group', en: 'Initially checked, only for a Radio outside a Group' }, 'boolean', 'false'],
          ['onChange', { id: 'Dipanggil saat radio ini dipilih (event bawaan)', en: 'Called when this radio is chosen (native event)' }, '(e) => void', '-'],
          ['disabled', { id: 'Nonaktif', en: 'Disabled' }, 'boolean', 'false'],
          ['status', { id: "Status validasi; 'error' menandai input aria-invalid (di dalam grup mengikuti grup)", en: "Validation status; 'error' marks the input aria-invalid (inside a group it follows the group)" }, "'error' | 'warning'", '-'],
          ['description', { id: 'Teks pendek di bawah label, ditautkan lewat aria-describedby (gaya tombol: tooltip)', en: 'Short text under the label, linked with aria-describedby (button style: a tooltip)' }, 'ReactNode', '-'],
          ['disabledReason', { id: 'Alasan nonaktif: tampil di bawah label selama nonaktif (gaya tombol: tooltip)', en: 'Why it is disabled: shown under the label while disabled (button style: a tooltip)' }, 'ReactNode', '-'],
          ['children', { id: 'Label', en: 'Label' }, 'ReactNode', '-'],
          ...custom('radio', ['control', 'indicator', 'label']),
        ],
      },
    ],
  },
  {
    id: 'switch',
    group: 'dataEntry',
    title: 'Switch',
    description: {
      id: 'Tombol geser untuk nilai hidup/mati.',
      en: "A toggle for on/off values.",
    },
    api: [
      {
        name: 'Switch',
        props: [
          ['checked / defaultChecked', { id: 'Status hidup', en: 'On state' }, 'boolean', 'false'],
          [
            'onChange',
            {
              id: 'Dipanggil saat berubah. Boleh mengembalikan Promise (mis. menyimpan ke server): loading sampai selesai, dan saat gagal switch kembali ke keadaan semula (tanpa checked) dan pembaca layar mendengar pesan gagal. Web Components: event.detail.waitUntil(promise)',
              en: 'Called on change. May return a Promise (e.g. saving to the server): loading until it settles, and when it rejects the switch goes back to its previous state (without checked) and screen readers hear that saving failed. Web Components: event.detail.waitUntil(promise)',
            },
            '(checked, e) => void | Promise',
            '-',
          ],
          ['size', { id: 'Ukuran; small tetap punya area klik 24 px', en: 'Size; small still has a 24 px click area' }, "'default' | 'small'", "'default'"],
          ['loading', { id: 'Ikon putar; switch tetap bisa difokus tapi tidak berubah (aria-disabled), dan dibacakan "Menyimpan…" bila sedang fokus', en: 'Spinner; the switch keeps focus but does not change (aria-disabled), and "Saving…" is read when it has focus' }, 'boolean', 'false'],
          ['checkedChildren / unCheckedChildren', { id: 'Teks di dalam switch (segmented: label kanan / kiri)', en: 'Text inside the switch (segmented: right / left label)' }, 'ReactNode', { id: "- (segmented: 'On' / 'Off')", en: "- (segmented: 'On' / 'Off')" }],
          [
            'variant',
            {
              id: 'pill: kenop yang bergeser; segmented: kedua label berdampingan, sisi aktif terisi warna primary (mis. ID / EN)',
              en: 'pill: a sliding knob; segmented: both labels side by side, the active side filled in the primary color (e.g. ID / EN)',
            },
            "'pill' | 'segmented'",
            "'pill'",
          ],
          ['disabled', { id: 'Nonaktif', en: 'Disabled' }, 'boolean', 'false'],
          ['disabledReason', { id: 'Bersama disabled: alasannya. Switch tetap bisa difokus (aria-disabled) dan alasannya dibacakan', en: 'With disabled: why. The switch stays focusable (aria-disabled) and the reason is read out' }, 'string', '-'],
          [
            'locale',
            {
              id: "Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider. Tanpa ConfigProvider teksnya bahasa Inggris ('On' / 'Off'); dengan locale idID menjadi 'Aktif' / 'Nonaktif'",
              en: "This component's texts; can also be set for all of them through ConfigProvider. Without ConfigProvider they are English ('On' / 'Off'); with the idID locale 'Aktif' / 'Nonaktif'",
            },
            '{ on, off, loading, failed }',
            '-',
          ],
          ...custom('switch', ['label', 'thumb', 'option']),
          [
            'aria-label',
            {
              id: 'Wajib bila tidak ada <label for> atau Form.Item: nama yang menyebut efeknya (segmented: sebut sisi kanan, mis. "Bahasa Inggris"). Dengan nama, teks di dalam switch tidak dibacakan; tanpa nama, teks yang berganti itu menjadi namanya',
              en: 'Required without a <label for> or Form.Item: a name that says what it does (segmented: name the right side, e.g. "English"). With a name the text inside is not read out; without one that changing text becomes its name',
            },
            'string',
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'datepicker',
    group: 'dataEntry',
    title: 'DatePicker',
    description: {
      id: "Pilih tanggal, minggu, bulan, atau jam. Tanggal dan bulan memakai panel kalender sendiri; minggu dan jam memakai input bawaan browser. Field menampilkan tanggal sesuai locale (id_ID: 25/12/2026) dan menerima ketikan longgar (25-12-26, 25.12.2026, 2026-12-25); nilainya tetap teks 'YYYY-MM-DD'. Ketikan yang salah tetap di field dengan pesan di bawahnya. Tombol: panah, Home/End (awal/akhir minggu), PageUp/PageDown (bulan, + Shift: tahun), Enter, Esc. Judul kalender membuka tampilan bulan dan tahun.",
      en: "Pick a date, week, month, or time. Dates and months use their own calendar panel; week and time use the browser's input. The field shows the date in the locale's format (id_ID: 25/12/2026) and reads loose typing (25-12-26, 25.12.2026, 2026-12-25); the value stays a 'YYYY-MM-DD' string. Wrong typing stays in the field with a message under it. Keys: arrows, Home/End (start/end of week), PageUp/PageDown (month, + Shift: year), Enter, Esc. The calendar title opens a month and a year view.",
    },
    api: [
      {
        name: 'DatePicker',
        props: [
          [
            'variant',
            {
              id: 'Tampilan: outlined, filled (latar abu, jadi putih saat fokus), underlined (garis bawah saja), borderless. Bisa diatur sekali di Form',
              en: 'Look: outlined, filled (grey background, white when focused), underlined (bottom line only), borderless. Can be set once on Form',
            },
            "'outlined' | 'filled' | 'underlined' | 'borderless'",
            "'outlined'",
          ],
          ['value / defaultValue', { id: 'Nilai teks sesuai picker', en: 'String value matching the picker' }, 'string | null', '-'],
          ['onChange', { id: 'Menerima teks, atau null bila dihapus', en: 'Receives the string, or null when cleared' }, '(value, dateString) => void', '-'],
          ['picker', { id: 'Jenis pilihan', en: 'Picker type' }, "'date' | 'week' | 'month' | 'time'", "'date'"],
          ['showTime', { id: 'Tanggal + jam (YYYY-MM-DDTHH:mm)', en: 'Date + time (YYYY-MM-DDTHH:mm)' }, 'boolean', 'false'],
          ['min / max', { id: 'Batas nilai yang bisa dipilih; ketikan di luar batas mendapat pesan yang menyebut batasnya', en: 'Selectable range; typing outside it gets a message that names the limit' }, 'string', '-'],
          [
            'disabledDate',
            {
              id: "Hari yang tidak bisa dipilih: kembalikan true, atau teks alasan (ditampilkan dan dibacakan saat hari itu dipilih atau diketik). date berupa 'YYYY-MM-DD'",
              en: "Days that may not be picked: return true, or a reason text (shown and read out when that day is chosen or typed). date is 'YYYY-MM-DD'",
            },
            '(date: string) => boolean | string',
            '-',
          ],
          ['allowClear', { id: 'Tombol hapus', en: 'Clear button' }, 'boolean', 'true'],
          ['placeholder', { id: 'Teks saat kosong', en: 'Text when empty' }, 'string', "'Select date'"],
          [
            'locale',
            {
              id: "Teks panel kalender: placeholder, today, months, weekdays (Minggu dulu), format (format tampilan, mis. 'DD/MM/YYYY'), weekStart (0 Minggu, 1 Senin), weekdaysLong, monthsLong, pesan (invalid, minDate, maxDate, unavailable), ...",
              en: "Calendar panel texts: placeholder, today, months, weekdays (Sunday first), format (display format, e.g. 'DD/MM/YYYY'), weekStart (0 Sunday, 1 Monday), weekdaysLong, monthsLong, messages (invalid, minDate, maxDate, unavailable), ...",
            },
            'object',
            "{ placeholder: 'Select date', today: 'Today', ... }",
          ],
          [
            'cellRender',
            {
              id: "Isi tiap tanggal di kalender, mis. tanda hari libur atau batas waktu. date berupa teks 'YYYY-MM-DD'",
              en: "Content of each day in the calendar, e.g. a mark for holidays or deadlines. date is a 'YYYY-MM-DD' string",
            },
            "(date: string, info: { date: Date, type: 'date', today, selected, disabled, outside }) => ReactNode",
            '-',
          ],
          ['renderExtraFooter', { id: 'Isi tambahan di bawah kalender, mis. keterangan tanda', en: 'Extra content under the calendar, e.g. a legend for the marks' }, '() => ReactNode', '-'],
          ['popupClassName / popupStyle', { id: 'Sama seperti classNames.popup / styles.popup', en: 'Same as classNames.popup / styles.popup' }, 'string / React.CSSProperties', '-'],
          ...custom('date-picker', ['input', 'suffix', 'clear', 'popup', 'header', 'body', 'weekday', 'cell', 'extra', 'footer', 'message']),
          ['size / status / disabled', { id: 'Sama seperti Input', en: 'Same as Input' }, '-', '-'],
        ],
      },
      {
        name: 'DatePicker.RangePicker',
        props: [
          ['value / defaultValue', { id: 'Tanggal awal dan akhir', en: 'Start and end date' }, "[string, string] | null", '-'],
          ['onChange', { id: 'Menerima rentang yang urut, atau null bila dihapus', en: 'Receives the ordered range, or null when cleared' }, '(value, dateStrings) => void', '-'],
          [
            'presets',
            {
              id: "Pilihan cepat di kiri panel. true = Hari ini, 7 & 30 hari terakhir, Bulan ini, Bulan lalu, Kuartal ini, Tahun ini. Atau daftar nama bawaan ('today', 'yesterday', 'last7Days', 'last30Days', 'thisWeek', 'lastWeek', 'thisMonth', 'lastMonth', 'thisQuarter', 'lastQuarter', 'thisYear', 'lastYear') dan { label, value }; awal minggu ikut locale (weekStart: id_ID Senin, en_US Minggu), sama dengan kalender",
              en: "Quick ranges on the panel's left. true = Today, Last 7 & 30 days, This month, Last month, This quarter, This year. Or a list of built-in names ('today', 'yesterday', 'last7Days', 'last30Days', 'thisWeek', 'lastWeek', 'thisMonth', 'lastMonth', 'thisQuarter', 'lastQuarter', 'thisYear', 'lastYear') and { label, value }; weeks start on the locale's weekStart (id_ID Monday, en_US Sunday), like the calendar",
            },
            'true | (string | { label, value: [start, end] | (today: Date) => [start, end] })[]',
            '-',
          ],
          ['placeholder', { id: 'Teks kosong kedua input', en: 'Empty texts of both inputs' }, '[string, string]', "['Start date', 'End date']"],
          ['min / max / disabledDate / allowClear', { id: 'Sama seperti DatePicker', en: 'Same as DatePicker' }, '-', '-'],
          [
            'locale',
            {
              id: 'Teks: placeholder, months, weekdays, presets (label per nama), days(n), pickEnd, rangeLabel (nama grup dan dialog), plus format, weekStart, dan pesan seperti DatePicker',
              en: 'Texts: placeholders, months, weekdays, presets (label per name), days(n), pickEnd, rangeLabel (name of the group and dialog), plus format, weekStart and messages as in DatePicker',
            },
            'object',
            '-',
          ],
          [
            'cellRender',
            {
              id: 'Seperti DatePicker; info juga berisi inRange (di dalam rentang), start, dan end',
              en: 'Like DatePicker; info also holds inRange (inside the range), start, and end',
            },
            "(date: string, info: { date: Date, type: 'date', today, selected, disabled, inRange, start, end }) => ReactNode",
            '-',
          ],
          ['renderExtraFooter / popupClassName / popupStyle', { id: 'Sama seperti DatePicker', en: 'Same as DatePicker' }, '() => ReactNode / string / React.CSSProperties', '-'],
          ...custom('range-picker', ['input', 'separator', 'suffix', 'clear', 'popup', 'presets', 'preset', 'panel', 'header', 'body', 'weekday', 'cell', 'extra', 'footer', 'message']),
          ['size / status / disabled / variant', { id: 'Sama seperti Input', en: 'Same as Input' }, '-', '-'],
        ],
      },
    ],
  },
  {
    id: 'avatar',
    group: 'dataDisplay',
    title: 'Avatar',
    description: {
      id: 'Foto, ikon, atau inisial user.',
      en: "A user's photo, icon, or initials.",
    },
    api: [
      {
        name: 'Avatar',
        props: [
          ['src', { id: 'URL gambar', en: 'Image URL' }, 'string', '-'],
          ['icon', { id: 'Ikon bila tidak ada gambar', en: 'Icon when there is no image' }, 'ReactNode', '-'],
          ['children', { id: 'Teks bila tidak ada gambar & ikon, mis. inisial', en: 'Text when there is no image or icon, e.g. initials' }, 'ReactNode', '-'],
          ['size', { id: 'Ukuran', en: 'Size' }, "'large' | 'default' | 'small' | number", "'default'"],
          ['shape', { id: 'Bentuk', en: 'Shape' }, "'circle' | 'square'", "'circle'"],
          [
            'variant',
            {
              id: 'gradient (tambahan): latar dua warna diagonal yang dipilih dari teks, jadi orang yang sama selalu berwarna sama',
              en: 'gradient (extra): a diagonal two-color background picked from the text, so the same person always gets the same colors',
            },
            "'solid' | 'gradient'",
            "'solid'",
          ],
          [
            'gradient',
            { id: 'Paksa satu gradien: nama preset atau dua warna CSS', en: 'Force one gradient: a preset name or two CSS colors' },
            "'ocean' | 'sunset' | 'forest' | 'grape' | 'fire' | 'lagoon' | 'berry' | 'slate' | [string, string]",
            '-',
          ],
          ['seed', { id: 'Teks penentu gradien bila children bukan teks', en: 'Text that picks the gradient when children is not plain text' }, 'string', '-'],
          ['alt', { id: 'Teks alternatif gambar; jadi nama avatar saat gambar gagal dimuat', en: "Image alt text; the avatar's name once the image fails to load" }, 'string', "''"],
          [
            'name',
            {
              id: 'Nama orang: dibacakan pembaca layar sebagai ganti inisial (role="img"); tanpa src, icon, dan children inisialnya dibuat dari nama ini',
              en: "The person's name: read by screen readers instead of the initials (role=\"img\"); with no src, icon or children the initials come from it",
            },
            'string',
            '-',
          ],
          ['onError', { id: 'Saat gambar gagal dimuat; icon/children tampil sebagai gantinya, kecuali fungsi ini mengembalikan false', en: 'When the image fails to load; icon / children show instead unless this returns false' }, '() => boolean | void', '-'],
          ['color', { id: 'Warna latar: warna tema atau warna CSS apa saja', en: 'Background color: a theme color or any CSS color' }, THEME_COLORS + ' | string', "'secondary'"],
          ...custom('avatar', ['image', 'text']),
        ],
      },
      {
        name: 'Avatar.Group',
        props: [
          [
            'max',
            {
              id: 'count = jumlah yang tampil, sisanya jadi "+N"; style untuk avatar "+N"; popover: false mematikan daftar, atau props Popover; render(jumlah, sisa) = isi sendiri untuk avatar "+N"',
              en: 'count = how many show, the rest become "+N"; style for the "+N" avatar; popover: false turns the list off, or Popover props; render(count, hidden) = own content for the "+N" avatar',
            },
            '{ count?: number, style?: React.CSSProperties, popover?: object | false, render?: ((count: number, hidden: React.ReactElement[]) => ReactNode) }',
            '-',
          ],
          ['size', { id: 'Ukuran untuk avatar yang tidak mengatur sendiri', en: "Size for avatars that don't set their own" }, "'large' | 'default' | 'small' | number", "'default'"],
          ['shape', { id: 'Bentuk untuk avatar yang tidak mengatur sendiri', en: "Shape for avatars that don't set their own" }, "'circle' | 'square'", "'circle'"],
          [
            'locale',
            {
              id: 'Teks: more(n), nama tombol "+N" ("3 orang lainnya"). Tombol itu bisa dicapai dengan Tab, Enter/Spasi membuka daftar, Esc menutupnya',
              en: 'Texts: more(n), the name of the "+N" button ("3 more people"). The button is reached with Tab, Enter / Space opens the list, Esc closes it',
            },
            '{ more }',
            '-',
          ],
          ...custom('avatar-group', ['item', 'more']),
        ],
      },
      {
        name: 'initialsOf(name)',
        props: [['name', { id: 'Mengembalikan maksimal 2 inisial, mis. "AD"', en: 'Returns up to 2 initials, e.g. "AD"' }, 'string', '-']],
      },
    ],
  },
  {
    id: 'ribbon',
    group: 'dataDisplay',
    title: 'Badge.Ribbon',
    description: {
      id: 'Pita di pojok atas kartu yang menjorok keluar dengan lipatan kecil: "Baru", "Promo", nomor versi, atau status. Juga tersedia sebagai Ribbon.',
      en: 'A ribbon on the top corner of a card that sticks out with a small fold: "New", "Promo", a version number, or a status. Also available as Ribbon.',
    },
    api: [
      {
        name: 'Badge.Ribbon',
        props: [
          ['text', { id: 'Teks pita', en: 'Ribbon text' }, 'ReactNode', '-'],
          ['color', { id: 'Nama tema, nama preset, atau warna CSS biasa; nilai lain kembali ke primary', en: 'Theme name, preset name, or a plain CSS color; other values fall back to primary' }, 'string', "'primary'"],
          ['placement', { id: 'Pojok tempat pita: end (kanan) atau start (kiri)', en: 'Corner of the ribbon: end (right) or start (left)' }, "'start' | 'end'", "'end'"],
          ['children', { id: 'Yang ditempeli pita, biasanya Card', en: 'What the ribbon sits on, usually a Card' }, 'ReactNode', '-'],
          ...custom('ribbon', ['ribbon', 'text', 'corner']),
        ],
      },
    ],
  },
  {
    id: 'badge',
    group: 'dataDisplay',
    title: 'Badge',
    description: {
      id: 'Angka atau titik kecil di pojok elemen, atau label kecil yang berdiri sendiri.',
      en: "A small number or dot on an element's corner, or a standalone small label.",
    },
    api: [
      {
        name: 'Badge',
        props: [
          ['count', { id: 'Angka atau teks pendek', en: 'Number or short text' }, 'ReactNode', '-'],
          ['dot', { id: 'Tampilkan titik saja', en: 'Show only a dot' }, 'boolean', 'false'],
          ['color', { id: 'Warna tema, nama warna preset, atau warna CSS apa saja', en: 'Theme color, preset color name, or any CSS color' }, THEME_COLORS + " | 'blue' | 'green' | 'gold' | 'orange' | 'volcano' | ... | string", "'danger'"],
          ['overflowCount', { id: 'Angka di atas ini tampil "99+"', en: 'Numbers above this show as "99+"' }, 'number', '99'],
          ['showZero', { id: 'Tetap tampil saat count 0', en: 'Show when count is 0' }, 'boolean', 'false'],
          ['title', { id: 'Teks tooltip', en: 'Tooltip text' }, 'string', 'count'],
          [
            'label',
            {
              id: 'Yang didengar pembaca layar sebagai ganti angka atau titik, mis. "5 pesan belum dibaca". Angka yang terlihat disembunyikan dari pembaca layar, dan teks ini menjadi deskripsi (aria-describedby) elemen yang dibungkus, jadi tombol "Notifikasi" dibacakan "Notifikasi, 5 pesan belum dibaca"',
              en: 'What screen readers hear instead of the number or dot, e.g. "5 unread messages". The visible number is hidden from them, and this text describes the wrapped element (aria-describedby), so a "Notifications" button reads "Notifications, 5 unread messages"',
            },
            'string',
            'locale',
          ],
          ['locale', { id: 'Teks: count(n) ("5 baru"), dot ("Ada yang baru")', en: 'Texts: count(n) ("5 new"), dot ("New items")' }, '{ count, dot }', '-'],
          ['children', { id: 'Elemen yang diberi badge; tanpa ini badge berdiri sendiri', en: 'Element that gets the badge; without it the badge stands alone' }, 'ReactNode', '-'],
          ...custom('badge', ['indicator', 'count', 'dot']),
        ],
      },
    ],
  },
  {
    id: 'tag',
    group: 'dataDisplay',
    title: 'Tag',
    description: {
      id: 'Label kecil untuk status, kategori, atau kata kunci, mis. status PO di kolom tabel.',
      en: "A small label for a status, category, or keyword, e.g. a PO status in a table column.",
    },
    api: [
      {
        name: 'Tag',
        props: [
          [
            'color',
            { id: 'Warna preset, atau warna CSS apa saja (latar solid; teks gelap untuk warna hex yang terang)', en: 'Preset color, or any CSS color (solid background; dark text on light hex colors)' },
            "'success' | 'processing' | 'error' | 'warning' | 'default' | " + THEME_COLORS + " | 'blue' | 'geekblue' | 'cyan' | 'green' | 'lime' | 'yellow' | 'gold' | 'orange' | 'volcano' | 'red' | 'magenta' | 'purple' | 'gray' | string",
            "'default'",
          ],
          ['icon', { id: 'Ikon di depan teks', en: 'Icon before the text' }, 'ReactNode', '-'],
          [
            'variant',
            {
              id: 'Tampilan: filled (latar lembut) / outlined (latar lembut + garis) / solid (warna penuh); dot = titik warna + teks tanpa kotak',
              en: 'Look: filled (soft tint) / outlined (soft tint + border) / solid (full color); dot = colored dot + text, no box',
            },
            "'filled' | 'outlined' | 'solid' | 'dot'",
            "'filled'",
          ],
          ['bordered', { id: 'Prop lama (true = outlined, false = filled); variant menang bila keduanya diisi', en: 'Older prop (true = outlined, false = filled); variant wins when both are given' }, 'boolean', '-'],
          ['closable / closeIcon', { id: 'Tombol tutup', en: 'Close button' }, 'boolean / ReactNode', 'false'],
          [
            'onClose',
            {
              id: 'Saat ditutup; e.preventDefault() membatalkan. Bila tidak dibatalkan, fokus pindah ke tag berikutnya (atau sebelumnya) dan pembaca layar mendengar "<teks> dihapus"',
              en: 'On close; e.preventDefault() cancels it. Otherwise focus moves to the next (or previous) tag and screen readers hear "<text> removed"',
            },
            '(e) => void',
            '-',
          ],
          ['shape', { id: 'Bentuk sudut; round = ujung membulat penuh seperti kapsul', en: 'Corner shape; round = fully rounded ends, like a pill' }, "'default' | 'round'", "'default'"],
          [
            'locale',
            {
              id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider. remove(teks) = nama tombol × ("Hapus Mendesak"), close = nama tombol bila tag tanpa teks, removed(teks) = pengumuman setelah ditutup',
              en: "This component's texts; can also be set for all of them through ConfigProvider. remove(text) = name of the × button (\"Remove Urgent\"), close = its name when the tag has no text, removed(text) = the announcement after closing",
            },
            '{ remove, close, removed }',
            '-',
          ],
          ...custom('tag', ['dot', 'icon', 'label', 'close']),
        ],
      },
      {
        name: 'Tag.CheckableTag',
        props: [
          ['checked', { id: 'Sedang aktif', en: 'Whether it is checked' }, 'boolean', 'false'],
          ['onChange', { id: 'Dipanggil saat diklik', en: 'Called when clicked' }, '(checked) => void', '-'],
          ['icon', { id: 'Ikon di depan teks', en: 'Icon before the text' }, 'ReactNode', '-'],
          ['shape', { id: 'Bentuk sudut; round = ujung membulat penuh', en: 'Corner shape; round = fully rounded ends' }, "'default' | 'round'", "'default'"],
          ...custom('tag-checkable', ['icon']),
        ],
      },
    ],
  },
  {
    id: 'card',
    group: 'dataDisplay',
    title: 'Card',
    description: {
      id: 'Wadah konten dengan judul, isi di kanan judul (extra), dan baris aksi di bawah.',
      en: "A content container with a title, content on the right of the title (extra), and a bottom action bar.",
    },
    api: [
      {
        name: 'Card',
        props: [
          ['title', { id: 'Judul kartu', en: 'Card title' }, 'ReactNode', '-'],
          [
            'headingLevel',
            {
              id: 'Level heading judul untuk pembaca layar (role="heading", tampilan tetap); false bila judul sudah berisi heading sendiri',
              en: 'Heading level of the title for screen readers (role="heading", the look stays the same); false when the title already holds its own heading',
            },
            '1 | 2 | 3 | 4 | 5 | 6 | false',
            '3',
          ],
          [
            'href / target',
            {
              id: 'Seluruh kartu menjadi link: judul jadi link yang membentang ke seluruh kartu (extra, tools, actions tetap bisa diklik) dan kartu terangkat saat kursor di atasnya',
              en: 'The whole card becomes a link: the title becomes a link stretched over the card (extra, tools and actions stay clickable) and the card lifts on hover',
            },
            'string',
            '-',
          ],
          ['extra', { id: 'Isi di kanan judul, mis. link atau tombol', en: 'Content on the right of the title, e.g. a link or button' }, 'ReactNode', '-'],
          ['actions', { id: 'Baris aksi di bawah, dibagi rata', en: 'Bottom action bar, split evenly' }, 'ReactNode[]', '-'],
          [
            'variant',
            {
              id: 'Tampilan: elevated (bayangan), outlined (garis tipis), borderless (bayangan ringan), filled (latar abu, tanpa garis), accent (strip warna di kiri)',
              en: 'Look: elevated (shadow), outlined (thin border), borderless (light shadow), filled (grey background, no border), accent (colored strip on the left)',
            },
            "'elevated' | 'outlined' | 'borderless' | 'filled' | 'accent'",
            "'elevated'",
          ],
          ['color', { id: 'Warna strip accent: warna tema atau warna CSS', en: 'Accent strip color: a theme color or any CSS color' }, THEME_COLORS + ' | string', "'primary'"],
          ['bordered', { id: 'Prop lama (true = outlined, false = borderless); variant menang bila keduanya diisi', en: 'Older prop (true = outlined, false = borderless); variant wins when both are given' }, 'boolean', '-'],
          ['size', { id: 'Kerapatan', en: 'Density' }, "'default' | 'small'", "'default'"],
          ['loading', { id: 'Tampilkan placeholder', en: 'Show a placeholder' }, 'boolean', 'false'],
          ['hoverable', { id: 'Efek saat kursor di atas kartu; pakai hanya untuk kartu yang bisa diklik (lihat href)', en: 'Effect when the pointer is over the card; use it only for cards that can be clicked (see href)' }, 'boolean', 'false'],
          [
            'tools',
            {
              id: "Tombol kecil di kanan judul: 'collapse' melipat isi, 'maximize' memenuhi layar (Esc untuk kembali), 'reload' memanggil onReload, 'close' menghapus kartu; elemen lain tampil apa adanya",
              en: "Small buttons at the right of the header: 'collapse' folds the body, 'maximize' fills the window (Esc goes back), 'reload' calls onReload, 'close' removes the card; other elements show as is",
            },
            "('collapse' | 'maximize' | 'reload' | 'close' | ReactNode)[]",
            '-',
          ],
          ['collapsed / defaultCollapsed', { id: 'Isi terlipat (terkontrol / awal)', en: 'Body folded (controlled / initial)' }, 'boolean', 'false'],
          ['onCollapse', { id: 'Saat dilipat / dibuka', en: 'When folded / unfolded' }, '(collapsed) => void', '-'],
          [
            'onReload',
            {
              id: 'Tombol reload; bila mengembalikan Promise, isi menampilkan placeholder sampai selesai, dan Promise yang ditolak menampilkan pesan dengan tombol Coba lagi',
              en: 'Reload button; when it returns a Promise, the body shows the placeholder until it settles, and a rejected Promise shows a message with a Try again button',
            },
            '() => void | Promise',
            '-',
          ],
          [
            'onClose',
            {
              id: 'Tombol close; e.preventDefault() membatalkan (mis. untuk menghapus kartu sendiri dan menawarkan Urungkan). Fokus pindah ke elemen berikutnya',
              en: 'Close button; e.preventDefault() cancels it (e.g. to remove the card yourself and offer Undo). Focus moves to the next element',
            },
            '(e) => void',
            '-',
          ],
          [
            'toolLabels',
            { id: 'Nama tombol untuk pembaca layar, serta teks memuat dan gagal memuat ulang', en: 'Screen reader names of the buttons, and the loading / reload error texts' },
            '{ collapse, expand, maximize, restore, reload, close, loading, reloadFailed, retry }',
            '-',
          ],
          ...custom('card', ['header', 'title', 'extra', 'tools', 'body', 'actions', 'action']),
          ['children', { id: 'Isi kartu', en: 'Card content' }, 'ReactNode', '-'],
        ],
      },
    ],
  },
  {
    id: 'statistic',
    group: 'dataDisplay',
    title: 'Statistic',
    description: {
      id: 'Menampilkan angka penting beserta judulnya. Untuk kotak dashboard, taruh di dalam Card.',
      en: "Shows a key number with its title. For dashboard tiles, put it inside a Card.",
    },
    api: [
      {
        name: 'Statistic',
        props: [
          ['title', { id: 'Judul di atas angka', en: 'Title above the value' }, 'ReactNode', '-'],
          ['value', { id: 'Nilai yang ditampilkan', en: 'Value to display' }, 'number | string', '-'],
          ['prefix', { id: 'Sebelum angka, mis. "Rp" atau ikon', en: 'Before the value, e.g. "Rp" or an icon' }, 'ReactNode', '-'],
          ['suffix', { id: 'Sesudah angka, mis. "%"', en: 'After the value, e.g. "%"' }, 'ReactNode', '-'],
          ['precision', { id: 'Jumlah angka desimal', en: 'Decimal places' }, 'number', '-'],
          ['groupSeparator', { id: 'Pemisah ribuan', en: 'Thousands separator' }, 'string', { id: "dari locale, tanpa itu ','", en: "from the locale, else ','" }],
          ['decimalSeparator', { id: 'Pemisah desimal', en: 'Decimal separator' }, 'string', { id: "dari locale, tanpa itu '.'", en: "from the locale, else '.'" }],
          ['valueStyle', { id: 'Style angka, mis. warna', en: 'Value style, e.g. color' }, 'CSSProperties', '-'],
          ['formatter', { id: 'Tampilan angka kustom', en: 'Custom value rendering' }, '(value) => ReactNode', '-'],
          ['loading', { id: 'Tampilkan placeholder', en: 'Show a placeholder' }, 'boolean', 'false'],
          [
            'variant',
            { id: 'tile (tambahan): icon dalam kotak berwarna di kiri angka, untuk kotak KPI', en: 'tile (extra): icon in a colored square left of the number, for KPI cards' },
            "'default' | 'tile'",
            "'default'",
          ],
          ['icon', { id: 'Ikon untuk variant tile', en: 'Icon for the tile variant' }, 'ReactNode', '-'],
          ['color', { id: 'Warna kotak ikon tile: warna tema atau warna CSS', en: 'Tile icon square color: a theme color or any CSS color' }, THEME_COLORS + ' | string', "'primary'"],
          [
            'trend',
            {
              id: "Perubahan dibanding periode lalu (tambahan): hijau bila bergerak ke arah baik, merah bila tidak; good: 'down' untuk angka yang lebih baik bila turun",
              en: "Change against an earlier period (extra): green when it moves the good way, red when not; good: 'down' for numbers that are better when lower",
            },
            "{ value: number, suffix?: string, label?: ReactNode, good?: 'up' | 'down' }",
            '-',
          ],
          ['period', { id: 'Periode angka, mis. "November 2026"; tampil di bawah angka', en: 'The period the number covers, e.g. "November 2026"; shown under the value' }, 'ReactNode', '-'],
          [
            'asOf',
            { id: 'Waktu data diambil: Date diformat sesuai locale ("Per 9 Nov, 10.42"), node lain tampil setelah "Per"', en: 'When the data was taken: a Date is formatted in the locale ("As of 9 Nov, 10.42"), other nodes follow "As of"' },
            'Date | ReactNode',
            '-',
          ],
          ['error', { id: 'Angka gagal dimuat: tampil "–" dan teks ini (true: teks dari locale)', en: 'The number could not be loaded: shows "–" and this text (true: the locale text)' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks (up, down, better, worse, loading, empty, error, asOf, finished)', en: 'Texts (up, down, better, worse, loading, empty, error, asOf, finished)' }, 'object', '-'],
          ...custom('statistic', ['icon', 'body', 'title', 'value', 'prefix', 'suffix', 'trend', 'meta', 'error']),
        ],
      },
      {
        name: 'Statistic.Countdown',
        props: [
          ['value', { id: 'Deadline', en: 'The deadline' }, 'Date | string | number', '-'],
          ['format', { id: 'D (hari), H/HH, m/mm, s/ss, SSS dan [teks]; satuan yang tidak ada ikut ke satuan di bawahnya', en: 'D (days), H/HH, m/mm, s/ss, SSS and [text]; a missing unit folds into the next smaller one' }, 'string', "'HH:mm:ss'"],
          [
            'onFinish',
            { id: 'Sekali, saat mencapai nol; juga sekali saat tampil bila tenggat sudah lewat', en: 'Once, at zero; also once at mount when the deadline has already passed' },
            '() => void',
            '-',
          ],
          ['finishedText', { id: 'Tampil di nol menggantikan waktu dan diumumkan sekali; null: tetap tampil waktu nol', en: 'Shown at zero instead of the time and announced once; null keeps the zero time' }, 'ReactNode', 'locale: "Waktu habis"'],
          ['paused', { id: 'Hentikan tampilan (tenggat tidak bergeser)', en: 'Stops the display (the deadline does not move)' }, 'boolean', 'false'],
          ['onChange', { id: 'Setiap detik, dengan sisa ms', en: 'Every tick, with the ms left' }, '(remaining) => void', '-'],
          ['title / prefix / suffix / valueStyle / variant / icon / color / trend / loading / period / asOf / error / locale', { id: 'Sama seperti Statistic', en: 'Same as Statistic' }, '-', '-'],
        ],
      },
    ],
  },
  {
    id: 'column',
    group: 'dataDisplay',
    title: 'Column',
    description: {
      id: 'Grafik batang tegak untuk membandingkan nilai antar kategori, mis. jumlah PR per bulan. Bisa beberapa seri berdampingan atau ditumpuk (stack).',
      en: "A vertical bar chart for comparing values across categories, e.g. requests per month. Several series can sit side by side or be stacked.",
    },
    api: [
      {
        name: 'Column',
        props: [
          ['data', { id: 'Baris data', en: 'Data rows' }, 'object[]', '[]'],
          ['xField', { id: 'Field kategori (sumbu x). Di layar sempit hanya setiap label ke-n yang ditulis agar tidak bertumpuk; tooltip dan tabel tetap memuat semuanya', en: 'Category field (x axis). On a narrow screen only every n-th label is written so they do not overlap; the tooltip and table still name them all' }, 'string', '-'],
          ['yField', { id: 'Field nilai (sumbu y)', en: 'Value field (y axis)' }, 'string', '-'],
          ['colorField', { id: 'Field pemisah seri; seriesField juga diterima', en: 'Field that splits rows into series; seriesField is accepted too' }, 'string', '-'],
          ['stack', { id: 'Tumpuk seri; tanpa ini seri berdampingan', en: 'Stack the series; otherwise they sit side by side' }, 'boolean', 'false'],
          ['label', { id: 'Angka di atas batang (atau total tumpukan) bila muat', en: 'Value above each column (or stack total) when it fits' }, 'boolean', 'false'],
          ['maxColumnWidth', { id: 'Lebar batang maksimum (px)', en: 'Maximum column width (px)' }, 'number', '24'],
          ['pattern', { id: 'Isi tiap seri dengan arsiran sendiri (juga di legenda), agar seri terbedakan tanpa warna', en: 'Fill each series with its own hatch (also in the legend), so series differ without color' }, 'boolean', 'false'],
          barAxisRow('yAxis'),
          [
            'referenceLine',
            {
              id: "Garis putus-putus di nilai tetap, mis. target atau anggaran. label bawaan 'Target'; sumbu melebar agar garisnya terlihat. Ikut tampil di tooltip dan judul tabel",
              en: "Dashed line at a fixed value, e.g. a target or a budget. label defaults to 'Target'; the axis grows to keep the line in view. Also in the tooltip and the table caption",
            },
            '{ value, label?, color? } | {...}[]',
            '-',
          ],
          ...CHART_COMMON,
        ],
      },
    ],
  },
  {
    id: 'bar',
    group: 'dataDisplay',
    title: 'Bar',
    description: {
      id: 'Grafik batang mendatar, cocok untuk peringkat dan nama kategori yang panjang, mis. belanja per vendor. xField berisi nilai, yField berisi kategori.',
      en: "A horizontal bar chart, good for rankings and long category names, e.g. spend per vendor. xField holds the value, yField the category.",
    },
    api: [
      {
        name: 'Bar',
        props: [
          ['data', { id: 'Baris data', en: 'Data rows' }, 'object[]', '[]'],
          ['xField', { id: 'Field nilai (sumbu x)', en: 'Value field (x axis)' }, 'string', '-'],
          ['yField', { id: 'Field kategori (sumbu y), urut dari atas sesuai data', en: 'Category field (y axis), top to bottom in data order' }, 'string', '-'],
          ['colorField', { id: 'Field pemisah seri; seriesField juga diterima', en: 'Field that splits rows into series; seriesField is accepted too' }, 'string', '-'],
          ['stack', { id: 'Tumpuk seri; tanpa ini seri berdampingan', en: 'Stack the series; otherwise they sit side by side' }, 'boolean', 'false'],
          ['label', { id: 'Angka di ujung batang (atau total tumpukan)', en: 'Value at the end of each bar (or stack total)' }, 'boolean', 'false'],
          ['maxBarWidth', { id: 'Tebal batang maksimum (px)', en: 'Maximum bar thickness (px)' }, 'number', '24'],
          ['pattern', { id: 'Isi tiap seri dengan arsiran sendiri (juga di legenda), agar seri terbedakan tanpa warna. Keyboard: panah atas/bawah pindah kategori', en: 'Fill each series with its own hatch (also in the legend), so series differ without color. Keyboard: Up/Down move between categories' }, 'boolean', 'false'],
          barAxisRow('xAxis'),
          [
            'referenceLine',
            {
              id: "Garis putus-putus di nilai tetap, mis. target atau anggaran. label bawaan 'Target'; sumbu melebar agar garisnya terlihat. Ikut tampil di tooltip dan judul tabel",
              en: "Dashed line at a fixed value, e.g. a target or a budget. label defaults to 'Target'; the axis grows to keep the line in view. Also in the tooltip and the table caption",
            },
            '{ value, label?, color? } | {...}[]',
            '-',
          ],
          ...CHART_COMMON.map((row) =>
            row[0] === 'height' ? ['height', { id: 'Tinggi grafik (px); bawaan menyesuaikan jumlah kategori', en: 'Chart height (px); by default it grows with the number of categories' }, 'number', '-'] : row
          ),
        ],
      },
    ],
  },
  {
    id: 'line',
    group: 'dataDisplay',
    title: 'Line',
    description: {
      id: 'Grafik garis untuk tren dari waktu ke waktu, mis. nilai PO per bulan. Nilai yang kosong memutus garis.',
      en: "A line chart for trends over time, e.g. PO value per month. A missing value breaks the line.",
    },
    api: [
      {
        name: 'Line',
        props: [
          ['data', { id: 'Baris data', en: 'Data rows' }, 'object[]', '[]'],
          ['xField', { id: 'Field sumbu x (mis. bulan), urut sesuai data', en: 'x axis field (e.g. month), in data order' }, 'string', '-'],
          ['yField', { id: 'Field nilai', en: 'Value field' }, 'string', '-'],
          ['colorField', { id: 'Satu garis per nilai field ini; seriesField juga diterima', en: 'One line per value of this field; seriesField is accepted too' }, 'string', '-'],
          ['smooth', { id: 'Garis melengkung yang tidak melewati data', en: 'Curved line that never overshoots the data' }, 'boolean', 'false'],
          ['point', { id: 'Titik di setiap data (titik yang disorot selalu tampil)', en: 'Dot on every data point (the hovered one always shows)' }, 'boolean', 'false'],
          ['area', { id: 'Arsiran tipis di bawah garis', en: 'Light fill under the line ' }, 'boolean', 'false'],
          ['stack', { id: 'Tumpuk seri; tiap garis duduk di atas garis di bawahnya. Nilai kosong menambah 0, ditandai lingkaran kosong dan "Tidak ada data" di tooltip', en: 'Stack the series; each line sits on the one below. A missing value adds 0 and gets a hollow marker and "No data" in the tooltip' }, 'boolean', 'false'],
          ['areaOpacity', { id: 'Kepekatan arsiran (dengan area)', en: 'Fill opacity (with area)' }, 'number', '0.2 / 0.12'],
          ['patterns', { id: 'Dengan 2+ seri, tiap garis juga punya pola putus-putus dan bentuk titik sendiri (legenda ikut), jadi tetap terbedakan tanpa warna', en: 'With 2+ series, each line also gets its own dash pattern and marker shape (legend too), so they stay apart without color' }, 'boolean', 'true'],
          ['timeUnit', { id: "Nilai x berupa tanggal ('2026-03', '2026-03-15', Date): diurutkan, periode yang hilang menjadi jeda (garis putus), label tampil sebagai tanggal", en: "x values are dates ('2026-03', '2026-03-15', Date): sorted, missing periods become gaps (the line breaks), labels show as dates" }, "'day' | 'month' | 'year'", '-'],
          ['locale', { id: 'Teks: noData', en: 'Texts: noData' }, '{ noData? }', 'locale: "Tidak ada data"'],
          CHART_Y_AXIS,
          ...CHART_COMMON,
        ],
      },
    ],
  },
  {
    id: 'area',
    group: 'dataDisplay',
    title: 'Area',
    description: {
      id: 'Grafik area: garis dengan bidang di bawahnya terisi. Dengan colorField dan stack, seri ditumpuk sehingga tepi atasnya menunjukkan total. Menerima semua props Line.',
      en: "An area chart: a line with the space below it filled. With colorField and stack, the series pile up so the top edge shows the total. Takes every Line prop.",
    },
    api: [
      {
        name: 'Area',
        props: [
          ['data / xField / yField / colorField', { id: 'Sama seperti Line; seriesField juga diterima', en: 'Same as Line; seriesField is accepted too' }, '-', '-'],
          ['stack', { id: 'Tumpuk seri; nilai kosong menambah 0, ditandai lingkaran kosong dan "Tidak ada data" di tooltip. Tooltip diakhiri totalnya', en: 'Stack the series; a missing value adds 0 and gets a hollow marker and "No data" in the tooltip. The tooltip ends with the total' }, 'boolean', 'false'],
          ['patterns / timeUnit / locale', { id: 'Sama seperti Line', en: 'Same as Line' }, '-', '-'],
          ['yAxis', { id: 'Seperti Line, tetapi arsiran selalu mulai dari 0: zero: false diabaikan, dan bila min / max membuang 0 arsiran tidak digambar', en: 'Like Line, but the fill always starts at 0: zero: false is ignored, and when min / max leave 0 out no fill is drawn' }, '{ min?, max?, nice? }', '{ zero: true, nice: true }'],
          ['smooth', { id: 'Tepi melengkung yang tidak melewati data', en: 'Curved edge that never overshoots the data' }, 'boolean', 'false'],
          ['point', { id: 'Titik di setiap data', en: 'Dot on every data point' }, 'boolean', 'false'],
          ['areaOpacity', { id: 'Kepekatan bidang (0.2 bila ditumpuk, selain itu 0.12)', en: 'Fill opacity (0.2 when stacked, else 0.12)' }, 'number', '0.2 / 0.12'],
          CHART_Y_AXIS,
          ...CHART_COMMON,
        ],
      },
    ],
  },
  {
    id: 'radar',
    group: 'dataDisplay',
    title: 'Radar',
    description: {
      id: 'Grafik radar (jaring laba-laba) untuk membandingkan beberapa ukuran sekaligus, mis. skor vendor untuk harga, mutu, ketepatan kirim, dan layanan, atau kinerja beberapa tim. Satu jari-jari per kategori, satu bentuk per seri.',
      en: 'A radar (spider) chart for comparing several measures at once, e.g. vendor scores for price, quality, on-time delivery and service, or the performance of several teams. One spoke per category, one shape per series.',
    },
    api: [
      {
        name: 'Radar',
        props: [
          ['data', { id: 'Baris data', en: 'Data rows' }, 'object[]', '[]'],
          ['xField', { id: 'Field kategori: satu jari-jari per nilai, searah jarum jam dari atas', en: 'Category field: one spoke per value, clockwise from the top' }, 'string', '-'],
          ['yField', { id: 'Field nilai', en: 'Value field' }, 'string', '-'],
          ['colorField', { id: 'Satu bentuk per nilai field ini (mis. vendor); seriesField juga diterima', en: 'One shape per value of this field (e.g. vendor); seriesField is accepted too' }, 'string', '-'],
          ['smooth', { id: 'Kurva tertutup yang halus, bukan sisi lurus', en: 'Smooth closed curves instead of straight edges' }, 'boolean', 'false'],
          ['area', { id: 'Isi warna di dalam bentuk', en: 'Fill inside each shape' }, 'boolean', 'true'],
          ['areaOpacity', { id: 'Kepekatan isi', en: 'Fill opacity' }, 'number', '0.25'],
          ['point', { id: 'Titik di setiap nilai (jari-jari yang disorot selalu menampilkannya)', en: 'Dot on every value (the hovered spoke always shows them)' }, 'boolean', 'true'],
          ['locale', { id: 'Teks: ariaLabel, noData (nilai kosong di tooltip dan tabel). Nilai kosong tidak digambar di tengah: garisnya terputus. Tiap seri punya pola garis sendiri', en: 'Texts: ariaLabel, noData (a missing value in the tooltip and table). A missing value is not drawn at the center: the outline breaks there. Each series has its own dash pattern' }, '{ ariaLabel?, noData? }', '-'],
          ['gridShape', { id: 'Bentuk cincin grid: poligon atau lingkaran', en: 'Grid ring shape: polygon or circle' }, "'polygon' | 'circle'", "'polygon'"],
          ['yAxis', { id: 'Rentang nilai dari tengah (min) ke tepi (max); nilai di luar digambar di tepi', en: 'Value range from the center (min) to the edge (max); values outside are drawn at the edge' }, '{ min?, max?, zero?, nice? }', '{ zero: true, nice: true }'],
          ...CHART_COMMON.map((row) => (row[0] === 'height' ? [row[0], row[1], row[2], '360'] : row)),
        ],
      },
    ],
  },
  {
    id: 'scatter',
    group: 'dataDisplay',
    title: 'Scatter',
    description: {
      id: 'Grafik sebar (dan gelembung) untuk melihat hubungan dua nilai: satu titik per baris, mis. vendor menurut harga dan lama pengiriman. sizeField menjadikan titik gelembung yang luasnya mengikuti nilai ketiga; quadrant membagi bidang menjadi empat kuadran.',
      en: 'A scatter (and bubble) chart for the relation between two values: one point per row, e.g. vendors by price and delivery time. sizeField turns the points into bubbles whose area follows a third value; quadrant splits the plot into four quadrants.',
    },
    api: [
      {
        name: 'Scatter',
        props: [
          ['data', { id: 'Baris data, satu titik per baris', en: 'Data rows, one point each' }, 'object[]', '[]'],
          ['xField', { id: 'Field nilai mendatar', en: 'Field of the horizontal value' }, 'string', '-'],
          ['yField', { id: 'Field nilai tegak', en: 'Field of the vertical value' }, 'string', '-'],
          ['colorField', { id: 'Satu warna (dan item legenda) per nilai field ini', en: 'One color (and legend item) per value of this field' }, 'string', '-'],
          ['sizeField', { id: 'Ukuran gelembung dari field ini; luasnya mengikuti nilai', en: 'Bubble size from this field; the area follows the value' }, 'string', '-'],
          ['labelField', { id: 'Field nama titik di tooltip (mis. vendor)', en: 'Field naming each point in the tooltip (e.g. the vendor)' }, 'string', '-'],
          ['size', { id: 'Jari-jari titik, atau [terkecil, terbesar] dengan sizeField', en: 'Dot radius, or [smallest, largest] with sizeField' }, 'number | [number, number]', '5 / [4, 24]'],
          ['xAxis / yAxis', { id: 'Rentang sumbu; bawaannya mengikuti data (tidak harus dari 0)', en: 'Axis ranges; by default they fit the data (not from 0)' }, '{ min?, max?, zero?, nice? }', '{ zero: false, nice: true }'],
          ['quadrant', { id: 'Garis putus-putus pembagi empat kuadran, mis. di nilai rata-rata', en: 'Dashed lines splitting the plot into four quadrants, e.g. at the averages' }, '{ x?: number; y?: number }', '-'],
          [
            'trend',
            {
              id: "Garis lurus yang paling cocok dengan titik-titiknya: true = satu untuk semua titik yang tampil, 'series' = satu per seri dengan warnanya. Pembaca layar mendapat kalimat arah dan kecocokannya (R²)",
              en: "Straight line that fits the points best: true = one through all shown points, 'series' = one per series in its color. Screen readers get a sentence with the direction and the fit (R²)",
            },
            "boolean | 'series'",
            'false',
          ],
          ['axisTitle', { id: "Judul sumbu dari alias meta (atau nama field): x di bawah, y di atas bidang. Tulis satuannya di alias, mis. 'Harga (Rp juta)'", en: "Axis titles from the meta alias (or the field name): x below, y above the plot. Put the unit in the alias, e.g. 'Price (Rp million)'" }, 'boolean', 'true'],
          ['patterns', { id: 'Dengan 2+ seri, tiap seri juga punya bentuk titik sendiri (lingkaran, kotak, segitiga, ...; legenda ikut)', en: 'With 2+ series, each series also gets its own marker shape (circle, square, triangle, ...; legend too)' }, 'boolean', 'true'],
          ['locale', { id: 'Teks: morePoints (titik bertumpuk di tooltip), trend(arah, x, y, kecocokan)', en: 'Texts: morePoints (overlapping points in the tooltip), trend(direction, x, y, fit)' }, '{ morePoints?, trend? }', 'locale: "+N titik lain di sini"'],
          ...CHART_COMMON.map((row) => (row[0] === 'height' ? [row[0], row[1], row[2], '320'] : row)),
        ],
      },
    ],
  },
  {
    id: 'treemap',
    group: 'dataDisplay',
    title: 'Treemap',
    description: {
      id: 'Peta petak: bagian dari satu keseluruhan sebagai persegi yang luasnya mengikuti nilai, bisa berkelompok, mis. belanja per kategori dan barang. Cocok untuk banyak bagian, saat Pie sudah tidak terbaca.',
      en: 'A treemap: the parts of a whole as rectangles whose areas follow the values, optionally in groups, e.g. spending per category and item. Good for many parts, where a Pie can no longer be read.',
    },
    api: [
      {
        name: 'Treemap',
        props: [
          ['data', { id: 'Item { name, value }, atau kelompok { name, children } yang petaknya memuat anak-anaknya. Satu akar { name, children } juga diterima', en: 'Items { name, value }, or groups { name, children } whose tiles hold their children. A single root { name, children } is accepted too' }, 'TreemapNode[] | TreemapNode', '-'],
          ['label', { id: 'Nama dan nilai di dalam petak yang cukup besar', en: 'Name and value inside tiles that are big enough' }, 'boolean', 'true'],
          ['meta', { id: 'meta.value: nama dan format nilai, mis. { value: { alias: "Belanja", formatter } }', en: 'meta.value: name and format of the values, e.g. { value: { alias: "Spend", formatter } }' }, '{ value: { alias?, formatter? } }', '-'],
          ['legend', { id: 'Legenda kelompok (tampil bila data berkelompok); klik item untuk menyembunyikan kelompok. false menyembunyikan legenda', en: 'Group legend (shown when the data has groups); click an item to hide a group. false hides it' }, "false | { position: 'top' | 'bottom' }", "{ position: 'top' }"],
          ['locale', { id: 'Teks: ariaLabel, value, item, groupItem, subtotal, all, levels. Enter (atau klik) membuka kelompok, Backspace atau breadcrumb kembali; tabel memuat subtotal tiap kelompok', en: 'Texts: ariaLabel, value, item, groupItem, subtotal, all, levels. Enter (or a click) opens a group, Backspace or the breadcrumb goes back; the table holds a subtotal per group' }, 'object', '-'],
          ...CHART_COMMON.filter((row) => row[0] !== 'legend' && row[0] !== 'meta').map((row) => (row[0] === 'height' ? [row[0], row[1], row[2], '320'] : row)),
        ],
      },
    ],
  },
  {
    id: 'sankey',
    group: 'dataDisplay',
    title: 'Sankey',
    description: {
      id: 'Diagram Sankey: aliran suatu jumlah melewati beberapa tahap, sebagai pita yang tebalnya mengikuti jumlah, mis. anggaran ke departemen ke jenis biaya, atau PR ke PO ke penerimaan beserta yang gugur di tengah jalan. Aliran yang kembali ke simpul sebelumnya (siklus) diabaikan.',
      en: 'A Sankey diagram: how an amount flows through stages, as bands whose thickness follows the amount, e.g. budget to departments to cost types, or requests to orders to receipts with what drops out on the way. Flows back to an earlier node (a cycle) are left out.',
    },
    api: [
      {
        name: 'Sankey',
        props: [
          ['data', { id: 'Aliran, satu per baris: dari source ke target dengan bobotnya', en: 'Flows, one row each: from source to target with a weight' }, 'object[]', '[]'],
          ['sourceField', { id: 'Field simpul awal aliran', en: 'Field of the node a flow starts at' }, 'string', "'source'"],
          ['targetField', { id: 'Field simpul tujuan aliran', en: 'Field of the node a flow goes to' }, 'string', "'target'"],
          ['weightField', { id: 'Field jumlah aliran (tebal pita)', en: "Field of the flow's amount (band thickness)" }, 'string', "'value'"],
          ['nodeWidth', { id: 'Lebar batang simpul (px)', en: 'Width of a node bar (px)' }, 'number', '12'],
          ['nodePadding', { id: 'Jarak antar simpul dalam satu kolom (px)', en: 'Space between nodes of a column (px)' }, 'number', '12'],
          ['nodeAlign', { id: 'justify: simpul akhir berjajar di kolom terakhir; left: setiap simpul sekiri mungkin', en: 'justify: end nodes line up in the last column; left: every node as far left as it can' }, "'justify' | 'left'", "'justify'"],
          ['locale', { id: 'Teks: name (nama bawaan), roleDescription, node, nodes (judul tabel total per simpul)', en: 'Texts: name (default name), roleDescription, node, nodes (caption of the node totals table)' }, 'object', '-'],
          ...CHART_COMMON.filter((row) => row[0] !== 'legend').map((row) => (row[0] === 'height' ? [row[0], row[1], row[2], '360'] : row)),
        ],
      },
    ],
  },
  {
    id: 'scurve',
    group: 'dataDisplay',
    title: 'SCurve',
    description: {
      id: 'Kurva S: jumlah kumulatif rencana dibandingkan jumlah kumulatif realisasi dari waktu ke waktu, sebagai persen dari keseluruhan pekerjaan, mis. progres proyek atau penyerapan anggaran. Garis hari ini dan ringkasan di atas grafik menunjukkan seberapa cepat atau terlambat. sCurveFromTasks() membuat datanya dari task Gantt.',
      en: 'An S-curve: the running total of the plan against the running total of the actual over time, as a share of the whole job, e.g. project progress or budget spent. A today line and the summary above the chart tell how far ahead or behind. sCurveFromTasks() makes the data from Gantt tasks.',
    },
    api: [
      {
        name: 'SCurve',
        props: [
          ['data', { id: 'Baris per periode, berurutan: rencana dan realisasi periode itu (atau total berjalan dengan cumulative)', en: 'Rows in period order: the plan and the actual of each period (or running totals with cumulative)' }, 'object[]', '[]'],
          ['xField', { id: 'Field periode (sumbu x)', en: 'Field of the period (x axis)' }, 'string', "'period'"],
          ['planField', { id: 'Field rencana', en: 'Field of the plan' }, 'string', "'plan'"],
          ['actualField', { id: 'Field realisasi; kosongkan untuk periode yang belum berjalan', en: 'Field of the actual; leave it empty for the periods still to come' }, 'string', "'actual'"],
          ['cumulative', { id: 'Nilainya sudah berupa total berjalan', en: 'The values are already running totals' }, 'boolean', 'false'],
          ['total', { id: '100% kurva, mis. nilai kontrak atau anggaran', en: '100% of the curve, e.g. the contract value or budget' }, 'number', { id: 'total akhir rencana', en: "the plan's end total" }],
          ['unit', { id: 'Sumbu tegak: persen dari total atau nominal', en: 'Vertical axis: share of the total or the amounts' }, "'percent' | 'value'", "'percent'"],
          ['today', { id: 'Periode garis "Hari ini", atau false. Tanpa today garisnya menandai periode terakhir yang ada realisasinya dan berlabel "Data s.d. {periode}" (juga di ringkasan)', en: 'Period of the "Today" line, or false. Without it the line marks the last period with an actual and reads "Data to {period}" (also in the summary)' }, 'string | false', { id: 'periode terakhir yang ada realisasinya', en: 'the last period with an actual' }],
          ['tolerance', { id: 'Selisih sekecil ini (0.01 = 1%) masih dianggap sesuai rencana', en: 'A gap this small (0.01 = 1%) still counts as on track' }, 'number', '0.01'],
          ['summary', { id: 'Baris ringkasan di atas grafik: realisasi, rencana, dan status', en: 'Summary line above the chart: actual, plan and status' }, 'boolean', 'true'],
          ['locale', { id: 'Teks: plan, actual, today, dataUntil(period), gap, ahead(gap), behind(gap), onTrack', en: 'Texts: plan, actual, today, dataUntil(period), gap, ahead(gap), behind(gap), onTrack' }, 'object', '-'],
          ...CHART_COMMON.map((row) => (row[0] === 'height' ? [row[0], row[1], row[2], '320'] : row[0] === 'color' ? [row[0], { id: 'Warna [rencana, realisasi]; satu warna = warna realisasi', en: 'Colors [plan, actual]; one color = the actual color' }, row[2], '-'] : row)),
        ],
      },
      {
        name: 'sCurveFromTasks(tasks, options)',
        props: [
          ['tasks', { id: 'Task Gantt (start, end, progress) dengan weight opsional: bagian dari keseluruhan pekerjaan (biaya, jam kerja). Bawaannya lama hari; milestone dihitung hanya bila ada weight', en: "Gantt tasks (start, end, progress) with an optional weight: share of the whole job (cost, man-hours). By default the task's length in days; milestones count only with a weight" }, 'SCurveTask[]', '-'],
          ['options.step', { id: 'Panjang satu periode', en: 'Length of a period' }, "'day' | 'week' | 'month'", "'week'"],
          ['options.today', { id: 'Hari progres diukur; tidak ada realisasi setelah periodenya', en: 'The day the progress was measured; no actual after its period' }, "Date | 'YYYY-MM-DD'", { id: 'hari ini', en: 'today' }],
          ['options.label', { id: 'Teks periode dari hari pertamanya', en: 'Text of a period from its first day' }, '(start: Date) => string', "'YYYY-MM-DD'"],
          ['return', { id: 'Baris { period, start, plan, actual } per periode, siap untuk SCurve. Realisasi sebelum hari ini adalah perkiraan (progress task hanya diketahui sekarang); titik terakhir tepat', en: 'Rows { period, start, plan, actual } per period, ready for SCurve. The actual before today is an estimate (tasks only hold their progress now); the last point is exact' }, 'SCurveTaskRow[]', '-'],
        ],
      },
    ],
  },
  {
    id: 'scurveschedule',
    group: 'dataDisplay',
    title: 'SCurveSchedule',
    description: {
      id: 'Time schedule dengan kurva S, format laporan proyek konstruksi: tabel uraian pekerjaan bertingkat dengan bobot dan durasi, bobot per minggu atau per bulan, kurva S rencana dan realisasi digambar di atas tabel, serta baris bobot, kumulatif, dan deviasi di bawahnya. Minggu libur dikosongkan, kolom kiri tetap di tempat saat digeser ke samping, bisa dicetak, dan bisa diunduh ke Excel.',
      en: 'A time schedule with an S-curve, the format of construction project reports: a table of nested work items with weight and duration, the weight per week or month, the planned and actual S-curves drawn over the table, and the weight, cumulative and deviation rows below. Holiday weeks stay empty, the left columns stay in place while scrolling sideways, and it prints and downloads to Excel.',
    },
    api: [
      {
        name: 'SCurveSchedule',
        props: [
          ['items', { id: 'Uraian pekerjaan: { name, weight atau value, start, end }, atau judul kelompok { name, children }', en: 'Work items: { name, weight or value, start, end }, or group headings { name, children }' }, 'ScheduleItem[]', '[]'],
          ['start', { id: 'Hari pertama; minggu dihitung mulai hari ini', en: 'First day; the weeks start on it' }, "Date | 'YYYY-MM-DD'", { id: 'start paling awal', en: 'the earliest item start' }],
          ['end', { id: 'Hari terakhir', en: 'Last day' }, "Date | 'YYYY-MM-DD'", { id: 'end paling akhir', en: 'the latest item end' }],
          ['step', { id: 'Panjang satu kolom periode', en: 'Length of a period column' }, "'week' | 'month'", "'week'"],
          ['holidays', { id: 'Periode tanpa pekerjaan (mis. libur Lebaran): kolomnya kuning dengan labelnya, tidak ada rencana di sana, dan kurvanya datar', en: 'Periods without work (e.g. a long holiday): the column turns yellow with its label, no plan falls there and the curve stays flat' }, 'ScheduleHoliday[]', '[]'],
          ['actual', { id: 'Bobot realisasi (%) per periode dari laporan mingguan; periode yang belum berjalan tidak diisi', en: 'Actual weight (%) per period from the weekly reports; leave out the periods still to come' }, '(number | null)[]', '[]'],
          ['today', { id: 'Garis tanggal laporan', en: 'A line at the report date' }, "Date | 'YYYY-MM-DD'", '-'],
          ['title', { id: 'Judul di atas tabel', en: 'Title above the table' }, 'ReactNode', '-'],
          ['precision', { id: 'Jumlah desimal bobot', en: 'Decimals of the weights' }, 'number', '3'],
          ['columnWidth', { id: 'Lebar satu kolom periode (px)', en: 'Width of a period column (px)' }, 'number', '56'],
          ['nameWidth', { id: 'Lebar kolom uraian pekerjaan (px)', en: 'Width of the work item column (px)' }, 'number', '260'],
          ['valueFormatter', { id: 'Format kolom Nilai (kolom ini tampil bila item punya value)', en: 'Format of the Value column (it shows when items have a value)' }, '(value: number) => ReactNode', '-'],
          ['curve', { id: 'Gambar kurva S di atas tabel', en: 'Draw the S-curve over the table' }, 'boolean', 'true'],
          ['maxHeight', { id: 'Tinggi area gulir; kepala tabel tetap terlihat. Saat dicetak semua baris ikut', en: 'Height of the scroll area; the header stays in view. Printing shows every row' }, 'number | string', '-'],
          [
            'exportable',
            {
              id: 'Tombol Unduh Excel. File-nya berisi judul, tabel berwarna (rencana biru, realisasi oranye, libur kuning, deviasi menurut level), total dan kumulatif sebagai rumus (ikut berubah bila angkanya diubah di Excel), ringkasan di bawah tabel, kepala dan kolom kiri yang dibekukan, serta siap cetak A3 mendatar. Di bawahnya ada grafik kurva S asli Excel: batang bobot rencana dan realisasi per periode, garis kumulatifnya (dan rencana awal, putus-putus) pada skala 0–100 % di kanan, yang ikut berubah bila angkanya diubah; chart: false menghilangkan grafiknya. title / subtitle mengganti dua baris teratas',
              en: 'A Download Excel button. The file has the title, the colored table (plan blue, actual orange, holidays yellow, deviation by level), totals and running totals as formulas (they follow edits made in the spreadsheet), the summary below the table, frozen header and left columns, and prints on A3 landscape. Under it is a native Excel S-curve chart: planned and actual weight per period as columns, their running totals (and the original plan, dashed) as lines on a 0–100 % axis on the right, following edits to the numbers; chart: false leaves it out. title / subtitle replace the top two lines',
            },
            'boolean | { fileName?, title?, subtitle?, chart? }',
            'false',
          ],
          [
            'fit',
            {
              id: 'Perkecil seluruh jadwal (tabel dan kurva) supaya muat selebar wadahnya, sebagai ganti menggulir; mis. di lembar A3 PrintLayout atau kartu dashboard',
              en: 'Scale the whole schedule (table and curve) down to the width of its container instead of scrolling, e.g. on an A3 sheet in PrintLayout or a dashboard card',
            },
            'boolean',
            'false',
          ],
          [
            'editable',
            {
              id: 'Ubah jadwal langsung di tabel: klik sel periode suatu pekerjaan (atau sel Progres-nya, juga dengan keyboard) untuk dialog berisi bobot, periode mulai dan selesai, serta progresnya di akhir suatu periode; geser sel birunya untuk memindah pekerjaan, atau tarik ujungnya untuk mengubah tanggal mulai / selesai. Pekerjaan dengan plan sendiri tidak bisa digeser. Tanpa onItemsChange perubahan hanya tersimpan di dalam komponen',
              en: "Edit the schedule in the table: click an item's period cell (or its Progress cell, also with the keyboard) for a dialog with its weight, start and end period, and its progress at the end of a period; drag its blue cells to move the work, or their ends to change the start / end date. Items with their own plan cannot be dragged. Without onItemsChange the changes stay inside the component",
            },
            'boolean',
            'false',
          ],
          ['onItemsChange', { id: 'Dipanggil dengan items yang sudah diubah setelah tiap perubahan (berikan kembali sebagai items untuk menyimpannya). Setelah tiap perubahan muncul "Urungkan"; tombol itu atau Ctrl+Z (fokus di jadwal) memanggilnya lagi dengan items sebelumnya', en: 'Called with the changed items after each edit (pass them back as items to keep them). Each change shows "Undo"; it, or Ctrl+Z with the focus in the schedule, calls it again with the items before' }, '(items: ScheduleItem[]) => void', '-'],
          ['loading', { id: 'Sedang memuat: tanpa data tampil kerangka berbentuk tabel (setinggi maxHeight, atau sekitar delapan baris); dengan data tabel tetap tampil, diredupkan. Diumumkan pelan ke pembaca layar', en: 'Loading: without data a table-shaped placeholder (as tall as maxHeight, else about eight rows); with data the table stays, dimmed. Read out politely' }, 'boolean', 'false'],
          ['error', { id: 'Gagal memuat: true memakai pesan bawaan, node memakai pesan itu, di tempat jadwal', en: 'Loading failed: true shows the default message, a node shows that message, in place of the schedule' }, 'boolean | ReactNode', '-'],
          ['onRetry', { id: 'Dengan error: tombol "Muat ulang" yang memanggil fungsi ini', en: 'With error: a "Reload" button that calls this' }, '() => void', '-'],
          ['empty', { id: 'Isi saat tidak ada uraian pekerjaan', en: 'What shows without work items' }, 'ReactNode', { id: 'kalimat bahwa belum ada uraian pekerjaan dan cara menambahkannya', en: 'a line that there are no work items yet and how to add them' }],
          [
            'zoom',
            {
              id: 'Perbesaran lini waktu (dikendalikan): kolom periode selebar columnWidth × zoom (1 = 100%); kolom kiri tetap. Tombol − dan + di atas tabel melangkah antar level (nonaktif di ujungnya), angka % mengembalikan ke 100%, dan tombol ⇔ menyesuaikan lebar kolom supaya semua periode muat di wadahnya (tetap mengikuti saat wadahnya berubah ukuran). Ctrl/⌘ + + / - / 0 saat fokus di dalam jadwal, dan Ctrl/⌘ + roda tetikus di atas tabel memperbesar di sekitar kursor. Kolom yang sempit menyingkat tanggalnya dan menyembunyikan angka sel (tetap ada untuk pembaca layar, title, dan tooltip). Kurva, garis hari ini, milestone, tooltip, dan geser sel (editable) tetap sejajar di setiap level. Tidak berlaku dengan fit, saat dicetak, maupun di file Excel',
              en: 'Zoom of the timeline (controlled): period columns are columnWidth × zoom wide (1 = 100%); the left columns stay. The − and + buttons above the table step through the levels (disabled at the ends), the % resets to 100%, and the ⇔ button fits the columns so every period fits the container (and keeps fitting as it resizes). Ctrl/⌘ + + / - / 0 while the focus is inside the schedule, and Ctrl/⌘ + mouse wheel over the table zooms around the pointer. Narrow columns shorten their dates and hide the cell numbers (kept for screen readers, the title and the tooltip). The curve, today line, milestones, tooltip and cell dragging (editable) stay aligned at every level. Not used with fit, when printing or in the Excel file',
            },
            'number',
            '-',
          ],
          ['defaultZoom', { id: 'Perbesaran awal (tidak dikendalikan)', en: 'The zoom at first (uncontrolled)' }, 'number', '1'],
          ['onZoomChange', { id: 'Dipanggil dengan perbesaran baru dari tombol, pintasan Ctrl/⌘, roda tetikus, atau sesuaikan lebar', en: 'Called with the new zoom from the buttons, the Ctrl/⌘ shortcuts, the wheel, or fit to width' }, '(zoom: number) => void', '-'],
          ['zoomable', { id: 'Tombol perbesaran dan pintasannya; mati dengan fit, yang sudah memperkecil seluruh jadwal', en: 'The zoom buttons and shortcuts; off with fit, which already scales the whole schedule' }, 'boolean', 'true'],
          ['zoomLevels', { id: 'Langkah perbesaran tombol − dan +', en: 'The zoom steps of − and +' }, 'number[]', '[0.5, 0.75, 1, 1.25, 1.5, 2]'],
          [
            'expandedRowKeys',
            {
              id: 'Kunci kategori yang terbuka (dikendalikan). Klik nama kategori untuk menutup / membukanya; kategori tertutup menampilkan jumlah bobot pekerjaannya per periode. Kuncinya ScheduleItem.key atau posisinya, mis. "1" atau "3.2". Satu tombol ikon di atas tabel menutup semua kategori (atau membuka semuanya bila semua tertutup)',
              en: 'Keys of the open groups (controlled). Click a group name to close / open it; a closed group shows the sum of its items per period. Keys are ScheduleItem.key or the position, e.g. "1" or "3.2". One icon button above the table closes every group (or opens them all when all are closed)',
            },
            'string[]',
            '-',
          ],
          ['defaultExpandedRowKeys', { id: 'Kategori yang terbuka di awal', en: 'Groups open at first' }, 'string[]', { id: 'semua kategori', en: 'every group' }],
          ['onExpandedRowsChange', { id: 'Dipanggil dengan kunci kategori yang terbuka saat kategori dibuka atau ditutup', en: 'Called with the open group keys when a group opens or closes' }, '(keys: string[]) => void', '-'],
          [
            'deviationAlert',
            {
              id: 'Kapan deviasi menjadi Waspada atau Kritis: batas { warning, critical } (poin persen terlambat), fungsi (deviasi, rencana) => level, atau false tanpa warna. Bawaannya aturan kontrak kritis: terlambat lebih dari 10% saat rencana sampai 70%, atau lebih dari 5% sesudahnya, adalah Kritis; separuh batas itu Waspada. Warnanya tampil di baris deviasi, ringkasan, dan kolom Progres',
              en: 'When a deviation turns Watch or Critical: { warning, critical } limits (percentage points behind), a function (deviation, plan) => level, or false for no colors. By default the critical-contract rule: behind by more than 10% while the plan is at most 70%, or more than 5% after that, is Critical; half of that is Watch. The colors show in the deviation row, the summary and the Progress column',
            },
            "{ warning?, critical? } | ((deviation, plan) => 'ok' | 'warning' | 'critical') | false",
            { id: 'aturan kontrak kritis', en: 'the critical-contract rule' },
          ],
          [
            'baseline',
            {
              id: 'Rencana sebelumnya sebagai pembanding, mis. rencana kontrak sebelum addendum: item-nya (bentuk ScheduleItem) atau bobot per periode. Tampil sebagai garis samar dan baris kumulatifnya; deviasi tetap dihitung terhadap rencana sekarang',
              en: 'An earlier plan to compare with, e.g. the contract plan before an addendum: its items (ScheduleItem shape) or its weight per period. It shows as a faint line and a row of its running total; the deviation stays against the current plan',
            },
            'ScheduleItem[] | (number | null)[]',
            '-',
          ],
          [
            'milestones',
            {
              id: 'Termin pembayaran atau milestone: { label, value } = garis datar di skala kurva (mis. Termin 1 di 30%, dengan ✓ bila realisasinya sudah sampai dan bulatan di titik rencananya), { label, date } = garis tegak di hari itu',
              en: 'Payment stages or milestones: { label, value } = a level line on the curve scale (e.g. Termin 1 at 30%, with ✓ once the actual gets there and a ring where the plan does), { label, date } = an upright line on that day',
            },
            '{ label, value?, date? }[]',
            '-',
          ],
          [
            'actualCost',
            {
              id: 'Biaya yang sudah keluar per periode. Menambah baris nilai uang di ringkasan: nilai rencana, nilai hasil, biaya aktual, SPI (kinerja waktu), CPI (kinerja biaya; di bawah 1 = boros), dan perkiraan biaya akhir. Tanpa actualCost hanya nilai rencana, nilai hasil, dan SPI',
              en: 'Money spent per period. Adds the earned value line to the summary: planned and earned value, actual cost, SPI (schedule performance), CPI (cost performance; below 1 = over spending) and the estimate at completion. Without actualCost only the planned and earned value and SPI',
            },
            '(number | null)[]',
            '-',
          ],
          ['budget', { id: 'Nilai seluruh pekerjaan untuk nilai uang', en: "The whole job's amount for the earned value" }, 'number', { id: 'total value item', en: "the items' total value" }],
          [
            'forecast',
            {
              id: 'Prakiraan dengan laju sekarang: garis putus-putus yang mengikuti bentuk rencana sampai selesai, dan tanggal perkiraan selesai (terlambat / lebih cepat) di ringkasan',
              en: 'A forecast at the current pace: a dashed line along the shape of the plan up to the end, and the expected finish date (late / early) in the summary',
            },
            'boolean',
            'true',
          ],
          [
            'legend',
            {
              id: 'Keterangan kurva (Rencana, Rencana awal, Realisasi, Prakiraan). false menyembunyikannya. position: top-end di baris judul sebelah tombol (bawaan), top baris sendiri di atas tabel, bottom di bawah tabel, overlay kotak kecil di atas area kurva dengan corner top-start (bawaan), top-end, bottom-start, atau bottom-end; kotaknya tidak menutupi kepala tabel, kolom kiri, dan baris total, dan di layar sempit pindah ke baris di atas tabel. Klik satu keterangan untuk menyembunyikan / menampilkan kurvanya (aria-pressed); interactive: false membuatnya teks biasa. Kurva yang disembunyikan juga tidak ikut dicetak dan tidak tampil di tooltip; tabel dan file Excel tetap berisi semua angka',
              en: 'The curve legend (Plan, Original plan, Actual, Forecast). false hides it. position: top-end in the title bar next to the buttons (default), top its own row above the table, bottom below the table, overlay a small box over the curve area with corner top-start (default), top-end, bottom-start or bottom-end; the box stays clear of the header, the left columns and the total rows, and on a narrow screen moves to a row above the table. Click an entry to hide / show its curve (aria-pressed); interactive: false makes it plain text. A hidden curve is left out of the printout and the tooltip too; the table and the Excel file keep every number',
            },
            "boolean | { position?: 'top-end' | 'top' | 'bottom' | 'overlay', corner?: 'top-start' | 'top-end' | 'bottom-start' | 'bottom-end', interactive?: boolean }",
            "{ position: 'top-end', interactive: true }",
          ],
          ['hiddenCurves', { id: 'Kurva yang tidak digambar dan tidak tampil di tooltip (dikendalikan); keterangannya tampil redup dan dicoret', en: 'The curves left out of the drawing and the tooltip (controlled); their legend entries show dimmed and struck through' }, "('plan' | 'baseline' | 'actual' | 'forecast')[]", '-'],
          ['defaultHiddenCurves', { id: 'Kurva yang tersembunyi di awal (tidak dikendalikan)', en: 'The curves hidden at first (uncontrolled)' }, "('plan' | 'baseline' | 'actual' | 'forecast')[]", '[]'],
          ['onHiddenCurvesChange', { id: 'Dipanggil dengan daftar kurva tersembunyi saat keterangan diklik', en: 'Called with the hidden curves when a legend entry is clicked' }, '(curves: string[]) => void', '-'],
          [
            'summary',
            {
              id: 'Ringkasan progres: realisasi dan rencana dengan selisihnya, level deviasi, perkiraan selesai, dan baris nilai uang. false menyembunyikannya. position: top di baris judul (bawaan) atau bottom di bawah tabel (juga saat dicetak); items memilih bagian yang tampil: progress, level, finish, earnedValue. render(info, node) menggambar sendiri dari angkanya (actual, plan, gap, level, reported, finishDate, delay, delayText, earnedValue) dengan node = isi bawaan; kembalikan null untuk tidak menampilkan apa pun. Ringkasan adalah wilayah status (role="status"), jadi perubahan karena pengeditan dibacakan pembaca layar. File Excel tetap berisi ringkasan lengkap',
              en: 'The progress summary: actual and plan with their gap, the deviation level, the expected finish, and the earned value line. false hides it. position: top in the title bar (default) or bottom below the table (also when printed); items picks the pieces to show: progress, level, finish, earnedValue. render(info, node) draws it yourself from the numbers (actual, plan, gap, level, reported, finishDate, delay, delayText, earnedValue) with node = the default content; return null to show nothing. The summary is a status region (role="status"), so a change from editing is read out by screen readers. The Excel file always has the full summary',
            },
            "boolean | { position?: 'top' | 'bottom', items?: ('progress' | 'level' | 'finish' | 'earnedValue')[], render?: (info, node) => ReactNode }",
            "{ position: 'top' }",
          ],
          [
            'locale',
            { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" },
            '{ no, name, weight, value, duration, durationUnit, period(n), planPerPeriod, planCumulative, actualPerPeriod, actualCumulative, deviation, plan, actual, today, export, sheet, chartTitle, expandAll, collapseAll, progress, level: { ok, warning, critical }, forecast, finish(date), late(amount), early(amount), baseline, baselineCumulative, weightTotal(total), plannedValue, earnedValue, actualCost, spiHint, cpiHint, estimate, overBudget, underBudget, edit(name), startPeriod, endPeriod, progressAt, save, cancel, editHint, legend, summary, zoom, zoomIn, zoomOut, zoomReset(percent), zoomFit, endBeforeStart, progressBelow(min), progressAbove(max), changed, undone, undo, loading, loadFailed, retry, empty, emptyHint }',
            '-',
          ],
          ...custom('s-curve-schedule', ['bar', 'summary', 'legend', 'legend-item', 'scroll', 'table', 'head', 'row', 'cell', 'foot', 'curve', 'tooltip', 'state']),
        ],
      },
      {
        name: 'ScheduleItem',
        props: [
          ['name', { id: 'Uraian pekerjaan', en: 'Work description' }, 'string', '-'],
          ['code', { id: 'Nomor di kolom No', en: 'Number in the No column' }, 'string', { id: 'I, II… / A, B… / 1, 2… / a, b… menurut tingkat', en: 'I, II… / A, B… / 1, 2… / a, b… by level' }],
          ['weight', { id: 'Bobot, % dari seluruh proyek', en: 'Weight, % of the whole project' }, 'number', { id: 'dari value, atau jumlah sel plan', en: 'from value, else the sum of its plan cells' }],
          ['value', { id: 'Nilai (mis. Rupiah dari RAB); bila item punya value, bobot = value / total value', en: 'Amount (e.g. from the cost estimate); with values, weight = value / total value' }, 'number', '-'],
          ['start / end', { id: 'Hari pertama dan terakhir (termasuk); bobotnya dibagi rata ke periode kerja di antaranya', en: 'First and last day (inclusive); the weight spreads evenly over the working periods between them' }, "Date | 'YYYY-MM-DD'", '-'],
          ['plan', { id: 'Bobot sendiri per periode (indeks 0 = periode pertama), mis. disalin dari spreadsheet, sebagai ganti pembagian rata', en: 'Own weight per period (index 0 = the first period), e.g. copied from a spreadsheet, instead of spreading it evenly' }, '(number | null)[]', '-'],
          [
            'progress',
            {
              id: '% pekerjaan ini yang sudah selesai (0–100, kumulatif) di akhir tiap periode dari laporan mingguan, mis. [0, 20, 45]. Realisasi proyek lalu dihitung dari bobot × progres (kecuali actual diisi), dan tampil kolom Progres serta sel realisasi oranye di bawah sel rencana. Periode setelah angka terakhirnya memakai angka itu',
              en: '% of this item done (0–100, running total) at the end of each period from the weekly reports, e.g. [0, 20, 45]. The project actual then comes from weight × progress (unless actual is set), and a Progress column and orange actual cells under the planned ones show. Periods after its last number keep it',
            },
            '(number | null)[]',
            '-',
          ],
          ['children', { id: 'Sub-pekerjaan; bobot dan nilai kelompok adalah jumlahnya', en: "Sub-items; the group's weight and value are their sum" }, 'ScheduleItem[]', '-'],
          ['key', { id: 'Kunci unik', en: 'Unique key' }, 'string', { id: 'posisinya, mis. "1.2"', en: 'its position, e.g. "1.2"' }],
        ],
      },
      {
        name: 'ScheduleHoliday',
        props: [
          ['start / end', { id: 'Hari pertama dan terakhir libur; periode yang seluruhnya jatuh di sini menjadi kolom libur', en: 'First and last day of the holiday; periods wholly inside it become holiday columns' }, "Date | 'YYYY-MM-DD'", '-'],
          ['label', { id: 'Teks tegak di kolom libur', en: 'Upright text in the holiday columns' }, 'string', '-'],
        ],
      },
      {
        name: 'scheduleLayout(items, options)',
        props: [
          ['items / options', { id: 'Sama dengan props items, start, end, step, holidays, actual', en: 'Same as the props items, start, end, step, holidays, actual' }, 'ScheduleItem[] / object', '-'],
          ['return', { id: 'Angka yang digambar komponen: periods, rows (dengan cells, actualCells, progress, planProgress), planPerPeriod, planCumulative, actualPerPeriod, actualCumulative, deviation; berguna untuk laporan sendiri atau mengisi actual', en: 'The numbers the component draws: periods, rows (with cells, actualCells, progress, planProgress), planPerPeriod, planCumulative, actualPerPeriod, actualCumulative, deviation; handy for own reports or to fill actual' }, 'ScheduleLayout', '-'],
        ],
      },
      {
        name: 'scheduleForecast(layout) / deviationLevel(deviation, plan, rule?)',
        props: [
          [
            'scheduleForecast',
            {
              id: 'Prakiraan dengan earned schedule dari hasil scheduleLayout: spi (laju realisasi dibanding rencana; di bawah 1 = lebih lambat), finish / finishDate (perkiraan selesai), plannedFinish / plannedFinishDate, delay (periode; di atas 0 = terlambat), values (kumulatif yang diperkirakan per periode). null sebelum ada realisasi',
              en: 'Earned-schedule forecast from a scheduleLayout result: spi (actual pace against the plan; below 1 = slower), finish / finishDate (expected finish), plannedFinish / plannedFinishDate, delay (periods; above 0 = late), values (expected running total per period). null before any actual',
            },
            'ScheduleForecast | null',
            '-',
          ],
          [
            'deviationLevel',
            { id: "Level satu deviasi: 'ok', 'warning', atau 'critical', dengan aturan seperti deviationAlert. criticalContractLevel adalah aturan bawaannya", en: "The level of one deviation: 'ok', 'warning' or 'critical', by a rule like deviationAlert. criticalContractLevel is the default rule" },
            "'ok' | 'warning' | 'critical' | null",
            '-',
          ],
        ],
      },
      {
        name: 'scheduleEarnedValue / scheduleXlsxSheet / updateScheduleItem / …',
        props: [
          [
            'baselineCumulative(layout, baseline, { step, holidays })',
            { id: 'Kumulatif rencana lain (mis. kontrak sebelum addendum) di periode-periode layout, seperti prop baseline', en: "Another plan's running total (e.g. the contract before an addendum) over the layout's periods, like the baseline prop" },
            '(number | null)[]',
            '-',
          ],
          [
            'milestoneReach(layout, value)',
            { id: 'Kapan kurva rencana dan realisasi mencapai suatu persen: { plan, actual } dalam posisi periode (pecahan), null bila belum', en: 'When the planned and actual curves reach a percentage: { plan, actual } as period positions (fractions), null when not yet' },
            '{ plan, actual }',
            '-',
          ],
          [
            'scheduleEarnedValue(layout, { actualCost, budget })',
            { id: 'Nilai hasil seperti baris ringkasan actualCost: budget, planned, earned, cost, spi, cpi, estimate (perkiraan biaya akhir), variance', en: 'Earned value like the actualCost summary line: budget, planned, earned, cost, spi, cpi, estimate (cost at completion), variance' },
            'ScheduleEarnedValue | null',
            '-',
          ],
          [
            'scheduleXlsxSheet(layout, options)',
            { id: 'Lembar Excel berwarna seperti tombol Unduh (berikan ke writeXlsx); scheduleSheet adalah versi polosnya', en: 'The styled spreadsheet sheet of the Download button (pass it to writeXlsx); scheduleSheet is the plain one' },
            'XlsxSheet',
            '-',
          ],
          [
            'updateScheduleItem(items, key, change)',
            { id: 'Salinan items dengan satu pekerjaan (menurut key atau posisinya, mis. "3.2") diganti hasil change(item); yang lain tetap objek yang sama', en: 'A copy of items with one item (by key or position, e.g. "3.2") replaced by change(item); the rest stay the same objects' },
            'ScheduleItem[]',
            '-',
          ],
          [
            'setProgressAt(progress, index, percent)',
            { id: 'Salinan progress dengan persen di satu periode (null menghapusnya)', en: 'A copy of progress with the percentage at one period (null removes it)' },
            '(number | null)[]',
            '-',
          ],
          [
            'shiftScheduleDate(date, periods, step)',
            { id: 'Tanggal yang digeser sejumlah minggu / bulan, seperti saat sel biru digeser', en: 'A date moved by a number of weeks / months, as when the blue cells are dragged' },
            'string',
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'pie',
    group: 'dataDisplay',
    title: 'Pie',
    description: {
      id: 'Grafik lingkaran atau donat untuk komposisi satu keseluruhan, mis. PR per status. Cocok untuk sedikit bagian (sekitar 6).',
      en: "A pie or donut chart for the parts of one whole, e.g. requests per status. Best with a few parts (about 6).",
    },
    api: [
      {
        name: 'Pie',
        props: [
          ['data', { id: 'Baris data', en: 'Data rows' }, 'object[]', '[]'],
          ['angleField', { id: 'Field nilai (besar irisan)', en: 'Value field (slice size)' }, 'string', '-'],
          ['colorField', { id: 'Field nama (satu irisan per nilai)', en: 'Name field (one slice per value)' }, 'string', '-'],
          ['innerRadius', { id: '0..1; di atas 0 menjadi donat dengan total di tengah', en: '0..1; above 0 makes a donut with the total in the middle' }, 'number', '0'],
          ['radius', { id: 'Besar lingkaran, 0..1 dari ruang yang ada', en: 'Circle size, 0..1 of the available space' }, 'number', '1'],
          [
            'statistic',
            { id: 'Isi tengah donat; bawaan: total, atau irisan yang disorot. false menyembunyikan', en: 'Donut center; default: the total, or the hovered slice. false hides it' },
            '{ title?, content? } | false',
            '-',
          ],
          ['label', { id: 'Persentase di dalam irisan yang cukup lebar (warna teks dipilih agar kontras 4,5:1; warna yang tak bisa diukur tanpa label)', en: 'Percentage inside slices wide enough for it (text color picked for 4.5:1 contrast; colors that cannot be measured get no label)' }, 'boolean', 'true'],
          ['maxSlices', { id: 'Irisan terbanyak; kategori terkecil di luarnya digabung jadi "Lainnya" (tabel tetap memuat semua). Tidak pernah lebih dari jumlah warna. false menggambar semua', en: 'Most slices drawn; the smallest categories beyond it are summed into "Other" (the table keeps all). Never more than the number of colors. false draws all' }, 'number | false', '6'],
          [
            'onSliceClick',
            {
              id: 'Saat irisan diklik, atau Enter / Spasi ditekan pada irisan yang dipilih dengan panah, mis. untuk membuka daftar yang tersaring. names berisi kategori di baliknya (beberapa untuk "Lainnya")',
              en: 'When a slice is clicked, or Enter / Space is pressed on the slice picked with the arrow keys, e.g. to open a filtered list. names holds the categories behind it (several for "Other")',
            },
            '({ name, names, value, percent, other }, e) => void',
            '-',
          ],
          ['locale', { id: 'Teks: ariaLabel, total, totalShown (setelah irisan disembunyikan), other, clickHint (petunjuk pembaca layar)', en: 'Texts: ariaLabel, total, totalShown (after a slice is hidden), other, clickHint (screen reader hint)' }, '{ ariaLabel?, total?, totalShown?, other?, clickHint? }', '-'],
          ...CHART_COMMON,
        ],
      },
    ],
  },
  {
    id: 'tiny',
    group: 'dataDisplay',
    title: 'Tiny',
    description: {
      id: 'Grafik mini tanpa sumbu dan legenda (sparkline) untuk kotak Statistic atau sel tabel: Tiny.Line, Tiny.Area, Tiny.Column. Data cukup berupa array angka.',
      en: "Tiny charts without axes or legend (sparklines) for Statistic tiles or table cells: Tiny.Line, Tiny.Area, Tiny.Column. Data is just an array of numbers.",
    },
    api: [
      {
        name: 'Tiny.Line / Tiny.Area / Tiny.Column',
        props: [
          ['data', { id: 'Nilai berurutan', en: 'Values in order' }, 'number[]', '[]'],
          ['height', { id: 'Tinggi (px); lebarnya mengikuti wadah', en: 'Height (px); the width follows the container' }, 'number', '48'],
          ['color', { id: 'Warna; bawaan warna grafik pertama', en: 'Color; default: the first chart color' }, 'string', '-'],
          ['smooth', { id: 'Line / Area: garis melengkung', en: 'Line / Area: curved line' }, 'boolean', 'false'],
          ['tooltip', { id: 'Nilai saat disorot; formatter mengatur formatnya, false menyembunyikan', en: 'Value on hover; formatter sets its format, false hides it' }, '{ formatter? } | false', '-'],
          TINY_ROW,
          ['period', { id: "Periode data untuk nama bawaan, mis. '12 minggu' -> \"Tren naik 21% dalam 12 minggu, terakhir 52\"", en: "Period of the data for the default name, e.g. '12 weeks' -> \"Trend up 21% over 12 weeks, last 52\"" }, 'string', '-'],
          ['labels', { id: 'Nama tiap titik untuk pengumuman tombol panah dan tabel tersembunyi', en: 'Name of each point for the arrow-key readout and the hidden table' }, 'string[]', "'Titik 1', 'Titik 2', ..."],
          ['aria-label', { id: 'Nama untuk pembaca layar; bawaan ringkasan arah, besar perubahan, periode, dan nilai terakhir', en: 'Name for screen readers; default: a summary of direction, change, period and last value' }, 'string', '-'],
          ['decorative', { id: 'Angka di sebelahnya sudah cukup: disembunyikan dari pembaca layar dan dilewati tombol Tab (sorot kursor tetap berfungsi)', en: 'The number next to it says it all: hidden from screen readers and skipped by the Tab key (hover still works)' }, 'boolean', 'false'],
          ['locale', { id: 'Teks: roleDescription, up, down, flat, trend, lastValue, point, value, empty', en: 'Texts: roleDescription, up, down, flat, trend, lastValue, point, value, empty' }, 'object', '-'],
          ...custom('chart', ['tooltip']),
        ],
      },
    ],
  },
  {
    id: 'currencyinput',
    group: 'dataEntry',
    title: 'CurrencyInput',
    description: {
      id: 'Isian uang yang langsung terformat saat diketik (Rp 1.250.000) dan mengembalikan angka mentah. Bawaan mengikuti Rupiah; pemisah dan desimal bisa diatur. Saat ini hanya ada untuk React; di Web Components, Vue, dan Blazor pakai InputNumber dengan format ribuan (formatter / Format).',
      en: 'A money field that formats as you type (Rp 1.250.000) and hands back the plain number. Defaults follow rupiah; separators and decimals can be changed. React only for now; in Web Components, Vue and Blazor use InputNumber with thousands grouping (formatter / Format).',
    },
    api: [
      {
        name: 'CurrencyInput',
        props: [
          ['value / defaultValue', { id: 'Nilai angka (controlled / awal)', en: 'Number value (controlled / initial)' }, 'number | null', '-'],
          ['onChange', { id: 'Menerima angka, atau null bila kosong', en: 'Receives the number, or null when empty' }, '(value) => void', '-'],
          ['prefix', { id: 'Teks di depan angka; null menyembunyikan', en: 'Text before the number; null hides it' }, 'ReactNode', "'Rp'"],
          ['precision', { id: 'Jumlah desimal', en: 'Decimal places' }, 'number', '0'],
          ['groupSeparator / decimalSeparator', { id: 'Pemisah ribuan / desimal', en: 'Thousands / decimal separator' }, 'string', "'.' / ','"],
          [
            'min / max',
            {
              id: 'Batas nilai, diperiksa saat isian ditinggalkan atau Enter ditekan. Nilai tidak dipotong: muncul pesan ("Maksimal Rp 50.000.000") dan Enter tidak mengirim form. Di Form, tambahkan juga rule { type: \'number\', min, max } agar tombol Kirim ikut menolak',
              en: 'Value limits, checked when the field is left or Enter is pressed. The value is not cut: a message shows ("At most Rp 50.000.000") and Enter does not submit the form. In a Form, also add a rule { type: \'number\', min, max } so the Submit button refuses it too',
            },
            'number',
            '-',
          ],
          ['allowNegative', { id: 'Boleh bernilai minus; keyboard ponsel lalu menampilkan tombol minus', en: 'Allow negative values; a phone then shows a keyboard with a minus key' }, 'boolean', 'false'],
          [
            'locale',
            {
              id: 'Teks pesan: min, max, unclear (tempelan tidak dikenali), negative, tooLong (lebih dari 15 digit), dan teks Input',
              en: 'Message texts: min, max, unclear (paste not recognized), negative, tooLong (more than 15 digits), and the Input texts',
            },
            'object',
            '-',
          ],
          ['size / status / variant / disabled / placeholder', { id: 'Sama seperti Input', en: 'Same as Input' }, '-', '-'],
          ['...', { id: 'Props lain sama seperti Input (allowClear, suffix, addonBefore / addonAfter, onPressEnter, ...)', en: 'Other props same as Input (allowClear, suffix, addonBefore / addonAfter, onPressEnter, ...)' }, '-', '-'],
          ...custom('input', ['box', 'input', 'prefix', 'suffix', 'clear', 'addon-before', 'addon-after']),
        ],
      },
    ],
  },
  {
    id: 'diffviewer',
    group: 'dataDisplay',
    title: 'DiffViewer',
    description: {
      id: 'Menunjukkan apa yang berubah antara dua versi: dua record per field (mis. PO dan revisinya) atau dua teks per baris dengan kata yang berubah disorot.',
      en: 'Shows what changed between two versions: two records field by field (e.g. a PO and its revision) or two texts line by line with the changed words marked.',
    },
    api: [
      {
        name: 'DiffViewer',
        props: [
          [
            'oldValue / newValue',
            { id: 'Versi lama dan baru. Teks = dibandingkan per baris; objek = dibandingkan per field', en: 'Old and new version. Text = compared line by line; object = compared field by field' },
            'string | object',
            '-',
          ],
          [
            'fields',
            {
              id: 'Mode record: field yang dibandingkan, berurutan. render memformat nilai (mis. Rupiah); tanpa render angka dan tanggal memakai format locale.global.numberLocale (bawaan id-ID). isEqual untuk cara banding sendiri. Tanpa ini semua key dipakai',
              en: 'Record mode: the fields to compare, in order. render formats a value (e.g. currency); without it numbers and dates use locale.global.numberLocale (id-ID by default). isEqual compares your own way. Without it every key is used',
            },
            '{ key, label?, render?, isEqual? }[]',
            '-',
          ],
          ['hideUnchanged', { id: 'Mode record: tampilkan hanya field yang berubah', en: 'Record mode: list only the changed fields' }, 'boolean', 'false'],
          ['splitView', { id: 'Mode teks: lama dan baru berdampingan; false = satu kolom', en: 'Text mode: old and new side by side; false = one column' }, 'boolean', 'true'],
          [
            'responsive',
            { id: 'Mode teks: tampilan berdampingan pindah ke satu kolom bila lebarnya di bawah 640 px (atau angka ini); false = selalu berdampingan', en: 'Text mode: a split view shows in one column when narrower than 640 px (or this number); false = always side by side' },
            'boolean | number',
            'true',
          ],
          [
            'showNavigation',
            { id: 'Mode teks: tombol perubahan sebelumnya / berikutnya di judul, dengan tombol keyboard P / N saat fokus di dalam; posisinya diumumkan ("Perubahan 2 dari 5")', en: 'Text mode: previous / next change buttons in the header, with keys P / N while focus is inside; the position is announced ("Change 2 of 5")' },
            'boolean',
            'true',
          ],
          [
            'context',
            { id: 'Mode teks: jumlah baris sama yang tetap tampil di sekitar perubahan; sisanya dilipat dan bisa dibuka. Infinity = tampil semua', en: 'Text mode: unchanged lines kept around each change; the rest fold away and can be opened. Infinity = show all' },
            'number',
            '3',
          ],
          ['ignoreWhitespace', { id: 'Abaikan beda spasi', en: 'Ignore whitespace differences' }, 'boolean', 'false'],
          ['wordDiff', { id: 'Sorot kata yang berubah di dalam baris / field', en: 'Mark the changed words inside a line / field' }, 'boolean', 'true'],
          ['showLineNumbers', { id: 'Nomor baris', en: 'Line numbers' }, 'boolean', 'true'],
          ['oldTitle / newTitle', { id: 'Judul kolom lama / baru', en: 'Old / new column heading' }, 'ReactNode', "'Before' / 'After'"],
          ['locale', { id: 'Teks: before, after, field, noChanges, unchanged(n), unchangedFields(n), added, removed, changed, tooLarge (catatan bila teks terlalu besar untuk dibandingkan per baris), prevChange, nextChange, changeOf(i, n)', en: 'Texts: before, after, field, noChanges, unchanged(n), unchangedFields(n), added, removed, changed, tooLarge (note shown when the texts are too large to compare line by line), prevChange, nextChange, changeOf(i, n)' }, 'object', '-'],
          ['aria-label', { id: 'Nama tabel untuk pembaca layar', en: 'Table name for screen readers' }, 'string', '-'],
          ...custom('diff-viewer', ['header', 'table', 'line', 'line-number', 'sign', 'content', 'added', 'removed', 'fold', 'empty', 'label', 'footer']),
          [
            'classNames.added / removed / content',
            { id: 'Sel teks baris yang tidak berubah bertanda "content"; yang berubah bertanda "added" / "removed" dan tetap memakai classNames.content di bawahnya. Di mode record: baris = line, nama field = label', en: 'The text cell of an unchanged line is "content"; a changed one is "added" / "removed" and still takes classNames.content under it. In record mode: a row = line, the field name = label' },
            'string',
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'flowdiagram',
    group: 'dataDisplay',
    title: 'FlowDiagram',
    description: {
      id: 'Diagram langkah yang dihubungkan panah lengkung, mis. rute approval yang bercabang menurut nilai PR, atau proses PR → PO → penerimaan → tagihan beserta status tiap langkah. Tata letak dihitung otomatis; bisa digeser, di-zoom, dan langkahnya bisa diseret. Langkah bisa dikelompokkan dalam grup berjudul, punya menu klik kanan, panel detail, dan validasi rute; ada catatan bebas, salin-tempel, mini-map, jumlah data di garis, dan sorotan jalur satu dokumen. Dengan editable menjadi editor untuk menyusun alur sendiri.',
      en: 'Steps joined by curved arrows, e.g. an approval route that branches on the request amount, or a request → order → receipt → invoice process with the state of every step. Laid out for you; it pans, zooms, and its steps can be dragged. Steps can sit in titled groups and have a right-click menu, a detail panel, and route validation; there are free notes, copy and paste, a minimap, amounts on links, and the highlighted path of one document. With editable it becomes an editor for building your own route.',
    },
    api: [
      {
        name: 'FlowDiagram',
        props: [
          [
            'nodes',
            {
              id: 'Langkah. status: done | running | error | waiting. outputs: nama beberapa titik keluar (mis. cabang ya / tidak). x / y: posisi tetap, menggantikan tata letak otomatis',
              en: 'Steps. status: done | running | error | waiting. outputs: names of several exits (e.g. yes / no branches). x / y: a fixed place instead of the automatic layout',
            },
            '{ key, title, description?, icon?, color?, status?, outputs?, x?, y? }[]',
            '[]',
          ],
          [
            'edges',
            {
              id: 'Sambungan; fromPort memilih salah satu outputs langkah asal; count menampilkan jumlah di tengah garis, mis. 12 atau "3 PR"',
              en: "Links; fromPort picks one of the source step's outputs; count shows an amount in the middle of the line, e.g. 12 or '3 PR'",
            },
            '{ from, to, fromPort?, label?, count? }[]',
            '[]',
          ],
          [
            'notes',
            {
              id: 'Catatan bebas di kanvas, tidak terikat langkah. Bila teksnya lebih dari satu baris, baris pertama menjadi judul. Di editor: seret untuk memindah, sudut kanan bawah untuk mengubah ukuran, klik dua kali untuk menulis (Ctrl+Enter menyimpan)',
              en: 'Free notes on the canvas, not tied to any step. With several lines, the first one is the title. In the editor: drag to move, the bottom-right corner to resize, double-click to write (Ctrl+Enter saves)',
            },
            '{ key, x, y, w?, h?, text, color? }[]',
            '[]',
          ],
          [
            'path',
            {
              id: 'Urutan langkah yang dilalui satu dokumen: langkah itu diberi nomor, sambungan di antaranya disorot, sisanya dipudarkan',
              en: 'The steps one document went through, in order: those steps are numbered, the links between them highlighted, the rest faded',
            },
            'string[]',
            '-',
          ],
          ['minimap', { id: 'Peta kecil seluruh diagram di pojok kiri bawah; klik atau seret di peta untuk berpindah', en: 'A small map of the whole diagram in the bottom-left corner; click or drag on it to move there' }, 'boolean', 'false'],
          [
            'groups',
            {
              id: 'Kotak berwarna dengan judul dan deskripsi di belakang beberapa langkah; mengikuti langkahnya, seret judulnya untuk memindahkan semuanya. Satu langkah masuk satu grup saja. Di editor diatur lewat menu klik kanan dan klik dua kali judul',
              en: 'Tinted boxes with a title and description behind some steps; they follow their steps, drag a title to move them all. A step is in one group at most. In the editor they are managed from the right-click menu and a double-click on the title',
            },
            "{ key, title, description?, color?, nodes: string[] }[]",
            '[]',
          ],
          ['height', { id: 'Tinggi area diagram', en: 'Height of the diagram area' }, 'number | string', '360'],
          [
            'editable',
            {
              id: 'Mode editor: tarik dari titik keluar ke langkah lain untuk menyambung, + untuk menambah langkah, Delete untuk menghapus pilihan, Ctrl+Z / Ctrl+Y untuk undo / redo. Shift+klik atau Shift+seret di kanvas memilih beberapa langkah dan catatan (Ctrl+A semua); Ctrl+C / X / V / D menyalin, memotong, menempel, menduplikat, termasuk grup yang semua langkahnya ikut tersalin; Rapikan menata ulang posisi dan menjaga setiap grup tetap berkumpul; klik kanan kanvas untuk menambah langkah atau catatan di situ',
              en: 'Editor mode: drag from an output dot to another step to link, + to add a step, Delete to remove the selection, Ctrl+Z / Ctrl+Y to undo / redo. Shift+click or Shift+drag on the canvas selects several steps and notes (Ctrl+A all); Ctrl+C / X / V / D copy, cut, paste, duplicate, groups whose steps are all copied included; Tidy up lays the steps out again and keeps every group together; right-click the canvas to add a step or a note there',
            },
            'boolean',
            'false',
          ],
          [
            'onChange',
            {
              id: "Setiap perubahan di editor; setelah perubahan pertama setiap langkah membawa x / y. action.type: 'connect' | 'add' | 'duplicate' | 'disconnect' | 'delete' | 'move' | 'update' | 'label' | 'group' | 'note' | 'paste' | 'cut' | 'arrange' | 'undo' | 'redo' (group / note: action.change says what changed)",
              en: "Every change in the editor; after the first one every step carries its x / y. action.type: 'connect' | 'add' | 'duplicate' | 'disconnect' | 'delete' | 'move' | 'update' | 'label' | 'group' | 'note' | 'paste' | 'cut' | 'arrange' | 'undo' | 'redo' (group / note: action.change says what changed)",
            },
            '({ nodes, edges }, action) => void',
            '-',
          ],
          ['nodeTemplates', { id: 'Jenis langkah yang ditawarkan tombol + (field node tanpa key / x / y; type menjadi awalan key)', en: 'Steps offered by + (node fields without key / x / y; type becomes the key prefix)' }, 'object[]', { id: 'satu "New step"', en: 'one "New step"' }],
          ['canConnect', { id: 'Kembalikan false untuk menolak sambungan baru', en: 'Return false to refuse a new link' }, '(edge, { nodes, edges }) => boolean', '-'],
          ['onNodeDoubleClick', { id: 'Saat langkah diklik dua kali, mis. membuka Drawer untuk mengeditnya', en: 'When a step is double-clicked, e.g. to open a Drawer that edits it' }, '(node) => void', '-'],
          [
            'nodeMenu',
            {
              id: 'Menu klik kanan sebuah langkah (juga tekan lama di layar sentuh, Shift+F10, atau tombol Menu), dalam bentuk menu Dropdown. defaultItems berisi menu bawaan editor (Tambah langkah setelahnya, Duplikat, Hapus semua sambungan, grup, Hapus; kosong bila tidak editable), sebarkan di tempat yang pas. menu.onClick menerima { key, node, ... } hanya untuk item Anda. null: langkah itu tanpa menu; false: tanpa menu sama sekali',
              en: "A step's right-click menu (also a long press on touch screens, Shift+F10, or the Menu key), in Dropdown's menu shape. defaultItems are the editor's own items (Add a step after, Duplicate, Remove links, groups, Delete; empty when not editable), to spread where they fit. menu.onClick gets { key, node, ... } for your items only. null: no menu for that step; false: no menus at all",
            },
            'false | (node, defaultItems) => menu | items | null',
            { id: 'menu bawaan saat editable', en: 'the editor items when editable' },
          ],
          [
            'inspector',
            {
              id: 'Panel di samping untuk langkah yang dipilih, mis. form untuk mengeditnya. update(fields) mengubah langkah (mengetik tanpa jeda dihitung satu langkah undo); issues berisi masalah validasi langkah itu. Juga bekerja tanpa editable sebagai panel detail',
              en: 'A side panel for the selected step, e.g. a form that edits it. update(fields) changes the step (typing without a pause is one undo step); issues holds the validation problems of that step. Also works without editable as a detail panel',
            },
            '(node, { update, close, issues, editable }) => ReactNode',
            '-',
          ],
          ['inspectorWidth', { id: 'Lebar panel samping', en: 'Width of the side panel' }, 'number', '300'],
          [
            'validate',
            {
              id: 'Periksa rute: langkah tanpa sambungan, output yang belum diarahkan, langkah yang tidak terjangkau, rute tanpa akhir. Langkah bermasalah diberi tanda merah dan jumlahnya tampil di pojok. Fungsi menambah aturan Anda sendiri',
              en: 'Check the route: steps with no links, outputs that lead nowhere, unreachable steps, a route with no end. Steps with problems get a red mark and the count shows in the corner. A function adds your own rules',
            },
            'boolean | ({ nodes, edges, groups }) => { key?, message }[]',
            '-',
          ],
          ['onValidate', { id: 'Daftar masalah berubah, mis. untuk menonaktifkan tombol Simpan', en: 'The list of problems changed, e.g. to disable a Save button' }, '(issues: { type?, key?, port?, message }[]) => void', '-'],
          [
            'edgeMenu',
            {
              id: 'Menu klik kanan sebuah sambungan, seperti nodeMenu. Bawaan editor: Edit label, Hapus (klik dua kali sambungan juga mengedit labelnya). onClick menerima { key, edge, index }',
              en: "A link's right-click menu, like nodeMenu. Editor items: Edit label, Delete (a double-click on a link also edits its label). onClick gets { key, edge, index }",
            },
            'false | (edge, defaultItems) => menu | items | null',
            { id: 'menu bawaan saat editable', en: 'the editor items when editable' },
          ],
          ['onNodeContextMenu', { id: 'Menu sebuah langkah diminta; untuk popup buatan sendiri (event null bila dari tekan lama)', en: "A step's menu was asked for; for an own popup (event is null after a long press)" }, '(node, event) => void', '-'],
          ['draggable', { id: 'Langkah bisa diseret untuk dipindah', en: 'Steps can be dragged to a new place' }, 'boolean', 'true'],
          ['onNodeMove', { id: 'Setelah langkah diseret ke posisi baru', en: 'After a step was dragged to a new place' }, '(key, { x, y }) => void', '-'],
          ['onNodeClick', { id: 'Saat langkah diklik (bukan diseret)', en: 'When a step is clicked (not dragged)' }, '(node) => void', '-'],
          ['selectedKey', { id: 'Langkah yang disorot', en: 'The highlighted step' }, 'string', '-'],
          ['controls', { id: 'Tombol zoom, fit, dan bantuan Pintasan di pojok', en: 'Zoom, fit and Shortcuts help buttons in the corner' }, 'boolean', 'true'],
          ['aria-label', { id: 'Nama diagram untuk pembaca layar (langkah juga dibacakan sebagai daftar)', en: 'Diagram name for screen readers (the steps are also read as a list)' }, 'string', "'Steps'"],
          ['locale', { id: 'Teks tombol', en: 'Button texts' }, '{ zoomIn, zoomOut, fit, steps, addStep, addAfter, undo, redo, remove, newStep, duplicate, disconnect, addToGroup, newGroup, removeFromGroup, editGroup, groupColor, ungroup, groupTitle, groupDescription, colors, close, editLabel, label, issueCount, noIssues, issueUnlinked, issueOpenOutput, issueUnreachable, issueNoEnd, copy, cut, paste, selectAll, tidy, addHere, addNote, editNote, notePlaceholder, minimap, copyItems, duplicateItems, deleteItems, status, leadsTo, connectTo, outgoing, select, noTargets, loading, empty, shortcuts, moreActions, hint, keys }', '-'],
          ['loading', { id: 'Langkah masih dimuat: pemutar dengan pesan menutupi kanvas', en: 'The steps are still loading: a spinner with a message covers the canvas' }, 'boolean', 'false'],
          [
            'empty',
            {
              id: 'Tampil bila belum ada langkah (di editor dengan tombol Tambah langkah); false menyembunyikannya',
              en: 'Shown when there are no steps (with an Add step button in the editor); false hides it',
            },
            'ReactNode | false',
            "'No steps yet'",
          ],
          ['error', { id: 'Langkah gagal dimuat: pesan ini (mis. dengan tombol coba lagi) menutupi kanvas dan dibacakan sebagai peringatan', en: 'The steps could not be loaded: this message (e.g. with a retry button) covers the canvas, read out as an alert' }, 'ReactNode', '-'],
          [
            'nodeRender',
            { id: 'Keterangan sendiri di bawah langkah (menggantikan judul dan deskripsi), mis. nama penyetuju dan batas waktu. Kartu langkah, garis, klik, seret dan tombol keyboard tetap jalan', en: 'Own caption under a step (in place of its title and description), e.g. the approver and a deadline. The step card, links, clicks, dragging and keys keep working' },
            '(node, info: { selected: boolean, order?: number, status?: string, issues: string[] }) => ReactNode',
            '-',
          ],
          ...custom('flow-diagram', ['canvas', 'group', 'edge', 'label', 'count', 'node', 'card', 'caption', 'toolbar', 'issues', 'inspector', 'controls']),
        ],
      },
      {
        name: 'validateFlow',
        props: [
          [
            'validateFlow({ nodes, edges })',
            {
              id: "Masalah rute untuk diperiksa sebelum disimpan: { type: 'unlinked' | 'openOutput' | 'unreachable' | 'noEnd', key?, port? }[]; array kosong berarti rute lengkap",
              en: "Problems of a route, to check before saving: { type: 'unlinked' | 'openOutput' | 'unreachable' | 'noEnd', key?, port? }[]; an empty array means the route is complete",
            },
            'object[]',
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'kanbanboard',
    group: 'dataDisplay',
    title: 'KanbanBoard',
    description: {
      id: 'Papan berkolom dengan kartu yang bisa diseret antar kolom dan diurutkan, mis. PR yang bergerak dari Draft ke Submitted, Approved, lalu Ordered. Gaya kolom dan kartu dipilih terpisah, bisa memakai swimlane atau tata letak daftar, dan bisa dipakai dengan mouse, layar sentuh, maupun keyboard. Setiap kartu juga punya menu "Pindahkan ke" untuk memindah tanpa menyeret, dan di layar sentuh kartu diseret setelah ditahan sebentar sehingga halaman tetap bisa digulir.',
      en: 'A board of columns with cards that can be dragged between columns and reordered, e.g. requests moving from Draft to Submitted, Approved, and Ordered. Column and card styles are chosen apart, it can use swimlanes or a list layout, and it works with a mouse, touch, and the keyboard. Every card also has a "Move to" menu for moving without dragging, and on touch screens a card is dragged after resting a finger on it briefly, so the page still scrolls.',
    },
    api: [
      {
        name: 'KanbanBoard',
        props: [
          ['columns', { id: 'Kolom papan; limit = batas kerja (bar di bawah judul, merah bila terlewati)', en: 'Board columns; limit = work-in-progress limit (a bar under the title, red when exceeded)' }, '{ key, title, color?, limit? }[]', '[]'],
          [
            'items / defaultItems',
            {
              id: 'Kartu dalam satu array; tiap kartu menyebut kolomnya di columnField. Field kartu bawaan: title, description, tags, assignees, due, progress, cover, color',
              en: 'Cards in one array; each names its column in columnField. Built-in card fields: title, description, tags, assignees, due, progress, cover, color',
            },
            'object[]',
            '[]',
          ],
          [
            'onChange',
            {
              id: 'Sekali setelah kartu dipindah (dengan keyboard: saat diletakkan), dengan array baru; previous = array sebelumnya, untuk Urungkan atau mengembalikan kartu bila simpan ke server gagal',
              en: 'Once after a card moved (with the keyboard: when it is dropped), with the new array; previous = the array before, for Undo or to put the card back when saving fails',
            },
            '(items, { item, from, to, fromLane?, toLane?, index, previous }) => void',
            '-',
          ],
          [
            'canMove',
            {
              id: 'Kembalikan false, atau teks alasan, untuk menolak perpindahan; papan menampilkan dan mengumumkan alasannya. from = kolom asal saat kartu diambil. Saat dipindah dengan panah, canMove ditanya untuk tiap kolom yang dilewati (kolom yang ditolak dilompati), jadi jangan beri efek samping',
              en: 'Return false, or a reason text, to refuse a move; the board shows and announces the reason. from = the column the card was picked up in. While a card moves with the arrow keys canMove is asked for each column on the way (refused columns are passed over), so keep it free of side effects',
            },
            '(item, from, to, { fromLane, toLane }) => boolean | string',
            '-',
          ],
          ['rowKey / columnField', { id: 'Nama field kunci dan kolom', en: 'Key and column field names' }, 'string', "'key' / 'column'"],
          ['lanes / laneField', { id: 'Swimlane: satu baris per lane; kartu menyimpan lane-nya di laneField', en: 'Swimlanes: one row per lane; cards keep their lane in laneField' }, "{ key, title, color? }[] / string", "- / 'lane'"],
          [
            'layout',
            {
              id: 'board = kolom berdampingan, list = kolom bertumpuk sebagai kelompok (layar sempit), auto = list selama papan lebih sempit dari 576 px',
              en: 'board = columns side by side, list = columns stacked as groups (narrow screens), auto = list while the board is narrower than 576px',
            },
            "'board' | 'list' | 'auto'",
            "'board'",
          ],
          [
            'cardMenu',
            {
              id: 'Tombol aksi (⋯) di setiap kartu dengan menu "Pindahkan ke" (kolom, baris swimlane) dan Naikkan/Turunkan, untuk memindah tanpa menyeret',
              en: 'An actions button (⋯) on every card with a "Move to" menu (columns, swimlane rows) and Move up / down, for moving without dragging',
            },
            'boolean',
            'true',
          ],
          ['variant', { id: 'Gaya kolom: filled, outlined, colored, minimal', en: 'Column style: filled, outlined, colored, minimal' }, "'filled' | 'outlined' | 'colored' | 'minimal'", "'filled'"],
          ['cardVariant', { id: 'Gaya kartu, dipilih terpisah dari kolom: elevated, outlined, filled, accent (strip tebal berwarna)', en: 'Card style, chosen apart from the columns: elevated, outlined, filled, accent (thick colored stripe)' }, "'elevated' | 'outlined' | 'filled' | 'accent'", "'elevated'"],
          ['size', { id: 'small = kartu dan teks lebih rapat', en: 'small = tighter cards and text' }, "'default' | 'small'", "'default'"],
          ['colorField', { id: 'Field item berisi warna untuk strip di kiri kartu (mis. prioritas)', en: "Item field holding a color for a stripe on the card's left (e.g. priority)" }, 'string', "'color'"],
          ['collapsible', { id: 'Kolom (dan baris swimlane) bisa dilipat; kolom terlipat tetap menerima kartu', en: 'Columns (and swimlane rows) fold; a folded column still takes cards' }, 'boolean', 'false'],
          ['collapsedColumns / defaultCollapsedColumns / onCollapse', { id: 'Kolom yang terlipat (terkontrol / awal) dan event-nya', en: 'Folded columns (controlled / initial) and its event' }, 'string[] / (keys) => void', '[]'],
          ['onAddItem', { id: 'Menampilkan "+ Add card" di bawah setiap kolom / sel', en: 'Shows "+ Add card" at the bottom of every column / cell' }, '(column, lane) => void', '-'],
          [
            'itemRender',
            {
              id: 'Isi kartu sendiri (menggantikan field bawaan). Seret, tombol keyboard dan klik tetap jalan di kartunya; tekanan pada tombol dan tautan di dalamnya tetap milik tombol itu',
              en: 'Own card content (replaces the built-in fields). Dragging, keys and clicks keep working on the card; presses on its own buttons and links stay with them',
            },
            '(item, info: { column, lane }) => ReactNode',
            '-',
          ],
          ['columnHeaderRender', { id: 'Judul kolom sendiri (menggantikan judul, titik warna dan jumlah); columnExtra dan tombol lipat tetap ada', en: 'Own column title (replaces the title, color dot and count); columnExtra and the fold button stay' }, '(column, count, items) => ReactNode', '-'],
          ['onItemClick', { id: 'Saat kartu diklik atau disentuh (bukan diseret), atau Enter ditekan pada kartu yang terfokus. Spasi tetap mengangkat kartu untuk dipindah dengan panah', en: 'When a card is clicked or tapped (not dragged), or Enter is pressed on a focused card. Space still picks the card up to move it with the arrow keys' }, '(item) => void', '-'],
          ['columnExtra', { id: 'Isi di kanan judul kolom, mis. total', en: 'Content at the right of a column title, e.g. a total' }, '(column, items) => ReactNode', '-'],
          ['columnWidth', { id: "'auto' = kolom berbagi lebar papan (minimal 12rem, lalu di-scroll); atau lebar tetap", en: "'auto' = columns share the board's width (at least 12rem, then it scrolls); or a fixed width" }, "'auto' | number | string", "'auto'"],
          ['height', { id: 'Tinggi maksimum daftar kartu (lalu di-scroll)', en: 'Max height of the card lists (they scroll beyond it)' }, 'number | string', '-'],
          ['disabled', { id: 'Tidak bisa diseret', en: 'No dragging' }, 'boolean', 'false'],
          ['locale', { id: 'Teks, termasuk pengumuman untuk pembaca layar', en: 'Texts, incl. screen reader announcements' }, 'object', '-'],
          ...custom('kanban-board', ['column', 'column-header', 'column-title', 'count', 'wip', 'list', 'card', 'card-menu', 'add', 'empty', 'lane', 'lane-header', 'folded', 'notice']),
        ],
      },
    ],
  },
  {
    id: 'signature',
    group: 'dataEntry',
    title: 'Signature',
    description: {
      id: 'Tanda tangan digital dengan mouse, jari, atau pena, mis. saat menyetujui PR atau menerima barang. Nilainya gambar PNG (data URL) sehingga bisa langsung dikirim ke server, dan bisa dipakai di dalam Form.Item. Latarnya selalu putih dengan tinta gelap, juga di mode gelap, supaya hasilnya rapi saat dicetak. Yang tidak bisa menggambar memilih Ketik dan mengetik namanya. Di layar sentuh, area tanda tangan tidak ikut menggulir halaman; sisakan ruang di sampingnya untuk menggulir.',
      en: 'A digital signature drawn with a mouse, finger, or pen, e.g. when approving a request or receiving goods. The value is a PNG image (data URL) that can go to the server as is, and it works inside Form.Item. The pad is always white with dark ink, also in dark mode, so the result prints well. Anyone who cannot draw picks Type and types their name. On touch screens the pad does not scroll the page; leave room beside it to scroll.',
    },
    api: [
      {
        name: 'Signature',
        props: [
          ['value / defaultValue', { id: 'Gambar PNG (data URL); tanda tangan lama tampil sebagai gambar', en: 'PNG image (data URL); an earlier signature shows as an image' }, 'string | null', 'null'],
          ['onChange', { id: 'Setelah setiap goresan atau ketikan; null setelah dihapus', en: 'After every stroke or typed change; null after clearing' }, '(dataUrl) => void', '-'],
          ['height', { id: 'Tinggi dalam px (lebar mengikuti wadah)', en: 'Height in px (the width follows the container)' }, 'number', '160'],
          [
            'penColor / strokeWidth',
            { id: 'Warna dan tebal tinta; pilih warna dengan kontras minimal 4,5:1 terhadap putih', en: 'Ink color and width; pick a color with at least 4.5:1 contrast against white' },
            'string / number',
            "'#1f2937' / 2.5",
          ],
          ['placeholder', { id: 'Teks di area kosong', en: 'Text on the empty pad' }, 'ReactNode', "'Sign here'"],
          ['allowClear', { id: 'Tombol Hapus; setelah menghapus, tombol "Urungkan hapus" tampil sampai pengguna menandatangani lagi', en: 'Clear button; after clearing, an "Undo clear" button shows until the user signs again' }, 'boolean', 'true'],
          [
            'allowType',
            {
              id: 'Pilihan Gambar / Ketik: nama yang diketik digambar dengan huruf tulisan tangan ke PNG yang sama, untuk pengguna keyboard, pembaca layar, atau yang sulit menggambar',
              en: 'Draw / Type switch: the typed name is drawn in a handwriting font into the same PNG, for keyboard and screen reader users or anyone who finds drawing hard',
            },
            'boolean',
            'true',
          ],
          ['alt', { id: 'Deskripsi pembaca layar saat sudah ditandatangani, mis. "Tanda tangan Budi Santoso"', en: 'Screen reader description of a signed pad, e.g. "Signature of Budi Santoso"' }, 'string', "'<label>: signed'"],
          ['disabled / readOnly', { id: 'Tidak bisa digambari', en: 'Cannot be drawn on' }, 'boolean', 'false'],
          ['status', { id: 'Garis merah / kuning (otomatis di dalam Form.Item)', en: 'Red / yellow border (set automatically inside Form.Item)' }, "'error' | 'warning'", '-'],
          [
            'locale',
            { id: 'Teks tombol, label pembaca layar, dan pengumuman', en: 'Button texts, screen reader label, and announcements' },
            '{ clear, undo, label, placeholder, undoClear, mode, draw, type, typeLabel, empty, signed, added, cleared, restored }',
            '-',
          ],
          ...custom('signature', ['canvas', 'line', 'placeholder', 'toolbar', 'undo', 'clear', 'undo-clear', 'switch', 'input']),
        ],
      },
    ],
  },
  {
    id: 'lineitems',
    group: 'dataEntry',
    title: 'LineItems',
    description: {
      id: 'Tabel baris barang untuk PR/PO yang bisa diedit: nama barang, qty, satuan, harga satuan, dan jumlah per baris, dengan subtotal, diskon, pajak (mis. PPN 11%), dan total otomatis.',
      en: 'Editable item lines for a purchase request / order: item, quantity, unit, unit price, and amount per line, with subtotal, discount, tax (e.g. PPN 11%), and total worked out for you.',
    },
    api: [
      {
        name: 'LineItems',
        props: [
          [
            'value / defaultValue',
            { id: 'Baris barang; beri setiap baris key tetap agar isian tidak kehilangan fokus', en: 'The lines; give each a stable key so inputs keep focus' },
            '{ key?, item?, qty?, unit?, price? }[]',
            '[{}]',
          ],
          ['onChange', { id: 'Dipanggil di setiap perubahan dengan semua baris', en: 'Called on every edit with all lines' }, '(rows) => void', '-'],
          ['units', { id: 'Pilihan satuan; tanpa ini kolom satuan tidak tampil', en: 'Unit choices; without it there is no unit column' }, 'string[] | { label, value }[]', '-'],
          ['itemOptions', { id: 'Pilihan barang (Select dengan pencarian); tanpa ini nama barang diketik bebas', en: 'Item choices (searchable Select); without it the item name is free text' }, '{ label, value }[]', '-'],
          ['taxRate / taxLabel', { id: 'Tarif pajak, mis. 0.11 untuk PPN 11%; 0 menyembunyikan baris pajak', en: 'Tax rate, e.g. 0.11 for PPN 11%; 0 hides the tax row' }, 'number / ReactNode', '0'],
          ['discount / discountType', { id: "Diskon: nominal, atau 'percent' (0.05 = 5%); diambil sebelum pajak", en: "Discount: an amount, or 'percent' (0.05 = 5%); taken off before tax" }, "number / 'amount' | 'percent'", "0 / 'amount'"],
          ['currency / precision', { id: 'Awalan uang dan jumlah desimal', en: 'Money prefix and decimal places' }, 'string / number', "'Rp' / 0"],
          ['readOnly', { id: 'Tampilkan sebagai teks tanpa isian dan tombol tambah', en: 'Show as text, without inputs or the add button' }, 'boolean', 'false'],
          ['disabled', { id: 'Nonaktifkan semua isian dan tombol', en: 'Disable every field and button' }, 'boolean', 'false'],
          ['summary', { id: 'false menyembunyikan baris subtotal, pajak, dan total (mis. bila TaxSummary yang menampilkannya)', en: 'false hides the subtotal, tax and total rows (e.g. when a TaxSummary shows them)' }, 'boolean', 'true'],
          ['layout', { id: 'auto: bertumpuk (satu blok per baris) bila lebar wadah di bawah 560px, selain itu tabel; table / stacked memaksa salah satunya. Di tabel kolom barang minimal 240px dan nama panjang turun baris; table di ponsel menggulung ke samping, jadi pakai auto', en: 'auto: stacked (one block per line) when the container is under 560px wide, else a table; table / stacked force one of them. In the table the item column keeps at least 240px and long names wrap; table on a phone scrolls sideways, so keep auto' }, "'auto' | 'table' | 'stacked'", "'auto'"],
          ['onTotalsChange', { id: 'Dipanggil saat angka total berubah', en: 'Called when the totals change' }, '({ subtotal, discount, tax, total }) => void', '-'],
          [
            'columns',
            {
              id: 'Kolom tambahan per baris, tampil sebelum kolom jumlah (bertumpuk: di bawah harga). Tanpa render: kotak isian teks saat bisa diedit, selain itu nilainya. render menggambar isi sendiri dan bisa mengubah baris lewat update',
              en: 'Extra fields per line, shown before the amount (stacked: under the price). Without render: a text input while editable, else the value. render draws your own content and can change the line through update',
            },
            '{ key?: string; dataIndex: string; title: ReactNode; ariaLabel?: string; width?: number; align?: string; render?: ((value, line, info: { update, editable, index, id, errorId }) => ReactNode) }[]',
            '-',
          ],
          [
            'summaryRender',
            { id: 'Ringkasan sendiri di bawah baris barang, menggantikan baris subtotal, pajak, dan total bawaan', en: 'Your own summary under the lines, in place of the built-in subtotal, tax and total rows' },
            '(totals: { subtotal, discount, tax, total }, info: { lines, money }) => ReactNode',
            '-',
          ],
          ['errors', { id: 'Pesan per baris dan field, kuncinya key baris: { [key]: { qty: \'Isi kuantitas lebih dari 0\' } }. Tampil di bawah field (aria-invalid, aria-describedby); bila lebih dari satu, daftar di atas baris menautkan tiap pesan ke field-nya', en: 'Messages per line and field, keyed by the line key: { [key]: { qty: \'Enter a quantity above 0\' } }. Shown under the field (aria-invalid, aria-describedby); with more than one, a list above the lines links each message to its field' }, '{ [key]: { item?, qty?, unit?, price?, [dataIndex]? } }', '-'],
          ['validate', { id: 'Pemeriksaan bawaan: kuantitas yang diisi harus lebih dari 0, harga tidak boleh di bawah 0. errors menang atas pesannya. Sebelum menyimpan, buang baris kosong dengan isBlankLine dari core', en: 'Built-in checks: a filled-in quantity must be above 0, a price not below 0. errors win over them. Before saving, drop blank lines with isBlankLine from core' }, 'boolean', 'true'],
          ['onRemove', { id: 'Dipanggil sebelum baris dihapus; kembalikan false untuk membatalkan (mis. setelah konfirmasi sendiri)', en: 'Called before a line is removed; return false to keep it (e.g. after your own confirm)' }, '(line, index) => boolean | void', '-'],
          ['undoable', { id: 'Setelah hapus tampil "Baris 2 dihapus" dengan Urungkan, sampai dipakai atau ditutup', en: 'After a remove, show "Row 2 removed" with Undo until it is used or closed' }, 'boolean', 'true'],
          ['locale', { id: 'Ganti teks bawaan (judul kolom, tombol, label total)', en: 'Override built-in texts (column titles, buttons, total labels)' }, 'object', '-'],
          ...custom('line-items', ['table', 'row', 'cell', 'summary', 'summary-row', 'total', 'add', 'empty', 'errors', 'error', 'notice']),
        ],
      },
    ],
  },
  {
    id: 'approvalflow',
    group: 'dataDisplay',
    title: 'ApprovalFlow',
    description: {
      id: 'Rantai approver sebuah dokumen (supervisor, manager, direktur, ...) dengan keputusan, waktu, dan catatan tiap level. Status yang tidak diisi dihitung otomatis.',
      en: "A document's chain of approvers (supervisor, manager, director, ...) with each level's decision, time, and note. Missing statuses are worked out for you.",
    },
    api: [
      {
        name: 'ApprovalFlow',
        props: [
          ['items', { id: 'Level approval', en: 'Approval levels' }, 'ApprovalItem[]', '[]'],
          [
            'orientation',
            { id: 'Arah susunan; horizontal tersusun vertikal di layar sempit (di bawah sm)', en: 'Layout direction; horizontal stacks vertically on narrow screens (below sm)' },
            "'vertical' | 'horizontal'",
            "'vertical'",
          ],
          [
            'locale',
            { id: 'Label status dan teks lain', en: 'Status labels and other texts' },
            '{ approved, rejected, revision, pending, waiting, skipped, stopped, all, any, position, onBehalfOf, waitingFor, units, empty, emptyHint, lang }',
            '-',
          ],
          ['empty', { id: 'Tampil bila items kosong; bawaan: teks singkat dengan langkah berikutnya', en: 'Shown when items is empty; default: a short text with the next step' }, 'ReactNode', '-'],
          [
            'statusMap',
            {
              id: 'Ganti nama, warna, atau ikon status, atau tambah status sendiri. color: warna Tag atau warna CSS; icon: ikon di lencana avatar; done: garis sesudahnya jadi hijau',
              en: 'Rename, recolor or change the icon of a status, or add your own. color: a Tag color or CSS color; icon: the icon on the avatar badge; done: the line after it turns green',
            },
            'Record<string, { label?: ReactNode; color?: string; icon?: ReactNode; done?: boolean }>',
            '-',
          ],
          [
            'stepRender',
            {
              id: 'Gambar isi satu level sendiri; status tetap dihitung otomatis dan garis penghubung tetap ada. info berisi avatar dan statusTag bawaan untuk dipakai ulang',
              en: 'Draw the content of one level yourself; statuses are still worked out and the connecting line stays. info holds the built-in avatar and statusTag to reuse',
            },
            '(step, info: { index, status, label, color, last, avatar, statusTag, stepNumber, stepCount, parallel, current }) => ReactNode',
            '-',
          ],
          ...custom('approval-flow', ['step', 'connector', 'avatar', 'badge', 'title', 'position', 'mode', 'members', 'member', 'time', 'waiting', 'name', 'description', 'status', 'note', 'empty']),
        ],
      },
      {
        name: 'ApprovalItem',
        props: [
          ['title', { id: 'Nama level, mis. "Department head"', en: 'Level name, e.g. "Department head"' }, 'ReactNode', '-'],
          [
            'approver',
            {
              id: 'Yang memutuskan; avatar = URL gambar (tanpa itu: inisial bergradien); onBehalfOf = nama yang diwakili ("Sari Dewi a.n. Budi Santoso")',
              en: 'Who decides; avatar = image URL (otherwise initials on a gradient); onBehalfOf = the person decided for ("Sari Dewi on behalf of Budi Santoso")',
            },
            '{ name, avatar?, description?, onBehalfOf? }',
            '-',
          ],
          [
            'status',
            {
              id: 'Keputusan. Kosong: level sebelum yang pertama belum diputuskan dianggap approved, level itu pending, sisanya waiting (stopped setelah ditolak)',
              en: 'The decision. Left out: levels before the first undecided one count as approved, that one as pending, the rest as waiting (stopped after a rejection)',
            },
            "'approved' | 'rejected' | 'revision' | 'pending' | 'waiting' | 'skipped' | 'stopped'",
            '-',
          ],
          [
            'time',
            { id: 'Waktu keputusan; Date atau teks ISO diformat sesuai bahasa (tahun tampil bila beda tahun), nilai lain tampil apa adanya', en: 'When it was decided; a Date or ISO string is formatted in the locale language (the year shows when it differs), other values show as they are' },
            'ReactNode | Date',
            '-',
          ],
          ['comment', { id: 'Catatan approver; tampil utuh di kedua susunan', en: "The approver's note; shown in full in both layouts" }, 'ReactNode', '-'],
          ['waitingSince', { id: 'Sejak kapan level pending menunggu; tampil "menunggu 3 hari"', en: 'Since when a pending level waits; shows "waiting 3d"' }, 'Date | number | string', '-'],
          [
            'step / parallel / mode',
            {
              id: "Level bersebelahan dengan step sama dan parallel: true tampil sebagai satu langkah: mode 'all' (semua harus setuju, bawaan) atau 'any' (cukup salah satu). Bentuk keluaran resolveApprovalMatrix()",
              en: "Neighbouring levels with the same step and parallel: true show as one step: mode 'all' (all must approve, default) or 'any' (one is enough). The shape resolveApprovalMatrix() returns",
            },
            "number / boolean / 'all' | 'any'",
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'reasonmodal',
    group: 'feedback',
    title: 'ReasonModal',
    description: {
      id: 'Dialog konfirmasi yang menanyakan alasan, mis. saat menolak atau mengembalikan dokumen untuk revisi: pilihan alasan cepat plus catatan bebas, dengan validasi wajib isi. Dibangun dari Modal.',
      en: 'A confirmation dialog that asks why, e.g. when rejecting a document or sending it back for revision: quick reasons plus a free note, with a required check. Built on Modal.',
    },
    api: [
      {
        name: 'ReasonModal',
        props: [
          ['open', { id: 'Tampil atau tidak', en: 'Whether it is shown' }, 'boolean', 'false'],
          ['title / description', { id: 'Judul dan teks di atas pilihan alasan', en: 'Title and text above the reasons' }, 'ReactNode', '-'],
          ['reasons', { id: 'Alasan cepat, bisa dipilih lebih dari satu', en: 'Quick reasons; several can be picked' }, 'string[]', '[]'],
          ['required', { id: 'Wajib memilih alasan atau mengisi catatan', en: 'A reason or a note is needed' }, 'boolean', 'true'],
          [
            'onOk',
            {
              id: 'Menerima gabungan alasan dan catatan; mengembalikan Promise membuat tombol OK loading sampai selesai. Bila Promise ditolak (atau onOk melempar galat), dialog tetap terbuka, isian tetap ada, dan pesan galatnya tampil di dialog',
              en: 'Receives the reasons and note joined; returning a Promise keeps the OK button loading until it settles. When the Promise rejects (or onOk throws), the dialog stays open, the input is kept and the error message shows in the dialog',
            },
            '(reason, { reasons, note }) => void | Promise',
            '-',
          ],
          [
            'onCancel',
            {
              id: 'Saat dibatalkan. Setelah ada isian, klik di luar tidak menutup dialog, dan Batal / × / Esc bertanya dulu sebelum isian dibuang',
              en: 'On cancel. Once something is filled in, a click outside does not close the dialog, and Cancel / × / Esc ask before the input is thrown away',
            },
            '() => void',
            '-',
          ],
          [
            'okText / danger',
            {
              id: 'Teks tombol OK, sebaiknya menyebut aksinya (mis. "Tolak permintaan"); danger = tombol merah (tolak)',
              en: 'OK button text, best naming the action (e.g. "Reject request"); danger = red button (reject)',
            },
            'ReactNode / boolean',
            "'OK' (locale) / false",
          ],
          ['maxLength', { id: 'Batas panjang catatan', en: 'Note length limit' }, 'number', '500'],
          [
            'minLength',
            {
              id: 'Panjang minimum catatan yang diketik, tampil sebagai petunjuk dan diperiksa saat OK. Alasan cepat saja tetap cukup',
              en: 'Minimum length of a typed note, shown as a hint and checked on OK. A quick reason alone is still enough',
            },
            'number',
            '-',
          ],
          [
            'locale',
            { id: 'Ganti teks bawaan', en: 'Override built-in texts' },
            '{ quickReasons, note, reason, placeholder, required, requiredPick, requiredHint, requiredPickHint, minLength, tooShort, failed, cancel }',
            '-',
          ],
          ['...', { id: 'Props lain sama seperti Modal (width, centered, closable, footer, zIndex, ...)', en: 'Other props same as Modal (width, centered, closable, footer, zIndex, ...)' }, '-', '-'],
          ['className / style', { id: 'Class / style tambahan di panel dialog; class Anda menang atas class bawaan untuk properti yang sama', en: 'Extra class / style on the dialog panel; your classes win over the built-in ones for the same property' }, 'string / React.CSSProperties', '-'],
          [
            'classNames / styles',
            {
              id: 'Class / style per bagian. Bagian dialog diteruskan ke Modal: root (panel), mask, wrapper, header, title, close, body, footer (data-slot="modal-<bagian>"). Bagian sendiri: description, reasons, reasons-label, reason (tombol alasan), label, hint (petunjuk wajib isi / panjang minimum), note (kotak catatan), error (data-slot="reason-modal-<bagian>")',
              en: 'Class / style per part. Dialog parts are passed to the Modal: root (the panel), mask, wrapper, header, title, close, body, footer (data-slot="modal-<part>"). Own parts: description, reasons, reasons-label, reason (a reason button), label, hint (the required / minimum length hint), note (the note box), error (data-slot="reason-modal-<part>")',
            },
            "Partial<Record<'root' | 'mask' | 'wrapper' | 'header' | 'title' | 'close' | 'body' | 'footer' | 'description' | 'reasons' | 'reasons-label' | 'reason' | 'label' | 'hint' | 'note' | 'error', string>> / Partial<Record<'root' | 'mask' | 'wrapper' | 'header' | 'title' | 'close' | 'body' | 'footer' | 'description' | 'reasons' | 'reasons-label' | 'reason' | 'label' | 'hint' | 'note' | 'error', React.CSSProperties>>",
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'table',
    group: 'dataDisplay',
    title: 'Table',
    description: {
      id: 'Tabel data: urutkan, filter, paging, pilih baris, baris yang bisa dibuka, dan baris total, ditambah baris filter di bawah judul kolom. Semua diproses di browser dari dataSource.',
      en: 'A data table: sorting, filters, paging, row selection, expandable rows, and summary rows, plus a filter row below the column titles. Everything is processed in the browser from dataSource.',
    },
    api: [
      {
        name: 'Table',
        props: [
          ['dataSource', { id: 'Data yang ditampilkan', en: 'Rows to display' }, 'object[]', '[]'],
          ['columns', { id: 'Daftar kolom', en: 'Column definitions' }, 'Column[]', '[]'],
          [
            'rowKey',
            { id: 'Field unik tiap baris, atau fungsi yang mengembalikan kunci', en: 'Unique field of each row, or a function returning the key' },
            'string | (record) => key',
            "'key'",
          ],
          ['pagination', { id: 'Pengaturan paging; false untuk mematikan', en: 'Paging settings; false turns it off' }, 'Pagination | false', '{}'],
          ['rowSelection', { id: 'Aktifkan pilih baris', en: 'Enables row selection' }, 'RowSelection', '-'],
          [
            'scroll',
            { id: 'x = lebar minimum tabel (scroll ke samping), y = tinggi maksimum (judul tetap terlihat)', en: 'x = minimum table width (horizontal scroll), y = maximum height (titles stay visible)' },
            "{ x?: number | 'max-content', y?: number }",
            '-',
          ],
          ['virtual', { id: 'Gambar hanya baris yang terlihat (ditambah overscan di atas dan bawah), untuk puluhan ribu baris. Perlu scroll.y (480 bila kosong). Tinggi baris diukur saat pertama tampil, jadi baris expand dan judul grup boleh lebih tinggi; rowHeight memberi perkiraan awal', en: 'Draw only the rows in view (plus overscan above and below), for tens of thousands of rows. Needs scroll.y (480 when missing). Row heights are measured when first shown, so expanded rows and group headers may be taller; rowHeight gives the first guess' }, 'boolean | { rowHeight?: number, overscan?: number }', 'false'],
          ['size', { id: 'Kerapatan baris', en: 'Row density' }, "'large' | 'middle' | 'small'", "'large'"],
          ['bordered', { id: 'Garis di semua sisi sel; selalu aktif bila ada kolom resizable', en: 'Borders around every cell; always on when a column is resizable' }, 'boolean', 'false'],
          ['striped', { id: 'Baris selang-seling berwarna', en: 'Every other row shaded' }, 'boolean', 'false'],
          [
            'groupBy',
            {
              id: 'Kelompokkan baris di bawah baris judul grup yang bisa dibuka-tutup (dataIndex atau fungsi); kolom dengan aggregate mendapat baris subtotal',
              en: 'Group rows under header rows that open and close (dataIndex or function); columns with aggregate get a subtotal row',
            },
            'string | string[] | (record) => any',
            '-',
          ],
          ['groupRender', { id: 'Teks judul grup', en: 'Group header text' }, '(key, rows) => ReactNode', { id: 'nilai grup', en: 'the group value' }],
          ['columnChooser', { id: 'Tombol untuk menyembunyikan / menampilkan kolom', en: 'Button to hide / show columns' }, 'boolean', 'false'],
          ['hiddenColumns', { id: 'Kunci kolom yang disembunyikan (controlled), mis. dipulihkan dari pengaturan yang disimpan per pengguna', en: "Keys of the hidden columns (controlled), e.g. restored from the user's saved settings" }, 'string[]', '-'],
          ['defaultHiddenColumns', { id: 'Kolom yang tersembunyi saat awal', en: 'Hidden columns at the start' }, 'string[]', { id: 'kolom dengan hidden: true', en: 'the columns with hidden: true' }],
          ['onHiddenColumnsChange', { id: 'Saat kolom disembunyikan / ditampilkan', en: 'When columns are hidden / shown' }, '(hiddenKeys) => void', '-'],
          ['columnWidths', { id: 'Lebar kolom dalam px per kunci kolom (controlled), mis. dipulihkan dari pengaturan yang disimpan per pengguna; pasangkan dengan onColumnWidthsChange', en: "Column widths in px by column key (controlled), e.g. restored from the user's saved settings; pair with onColumnWidthsChange" }, 'Record<string, number>', '-'],
          ['onColumnWidthsChange', { id: 'Semua lebar yang diubah per kunci kolom, setelah pengguna mengubah lebar kolom (atau mengembalikannya dengan klik dua kali)', en: 'Every resized width by column key, after the user resized a column (or reset one by double-click)' }, '(widths) => void', '-'],
          ['filterTags', { id: 'Filter aktif sebagai tag yang bisa dihapus di atas tabel, dengan jumlahnya dan "Hapus semua filter"', en: 'Active filters as removable tags above the table, with their count and "Clear all filters"' }, 'boolean', 'true'],
          ['exportable', { id: "Tombol unduh semua baris yang tersaring dan terurut. formats: ['csv'] (bawaan), ['xlsx'], atau keduanya (jadi menu). Excel menyimpan angka dan tanggal sebagai angka dan tanggal sungguhan, header tebal dan dibekukan; sheetName memberi nama sheet. separator ';' untuk CSV di Excel berbahasa Indonesia", en: "Button that downloads every filtered, sorted row. formats: ['csv'] (default), ['xlsx'], or both (a menu). Excel keeps numbers and dates as real numbers and dates, with a bold, frozen header; sheetName names the sheet. separator ';' for CSV in Excel set to Indonesian" }, "boolean | { filename?, formats?: ('csv' | 'xlsx')[], sheetName?, separator? }", 'false'],
          ['printable', { id: 'Tombol cetak baris yang sama sebagai tabel polos', en: 'Button that prints the same rows as a plain table' }, 'boolean | { title? }', 'false'],
          [
            'variant',
            { id: 'filled: header berlatar abu lembut; clean: header tanpa latar. Keduanya memakai judul kecil kapital dengan garis bawah tegas', en: 'filled: a soft grey header band; clean: a header without a fill. Both use small uppercase titles with a firm line under them' },
            "'filled' | 'clean'",
            "'filled'",
          ],
          ['loading', { id: 'Tampilkan indikator muat: baris kerangka selama belum ada data, spinner di atas baris bila data sudah ada', en: 'Show a loading indicator: placeholder rows while there is no data yet, a spinner over the rows otherwise' }, 'boolean', 'false'],
          [
            'error',
            {
              id: 'Data gagal dimuat: true, atau alasannya (teks atau elemen). Badan tabel menampilkan pesan dan tombol "Muat ulang" (bila ada onRetry); filter dan urutan tetap',
              en: 'The data could not be loaded: true, or the reason to show (text or element). The body shows the message and a "Reload" button (with onRetry); filters and sorting stay',
            },
            'boolean | ReactNode',
            'false',
          ],
          ['onRetry', { id: 'Dipanggil tombol "Muat ulang" di keadaan gagal; tanpa ini tombolnya tidak tampil', en: 'Called by the "Reload" button of the error state; without it the button is left out' }, '() => void', '-'],
          [
            'filterRow',
            {
              id: "Baris filter di bawah judul kolom. 'menu' menambah tombol menu operator di tiap sel",
              en: "Filter row below the column titles. 'menu' adds an operator menu button to every cell",
            },
            "boolean | 'menu'",
            'false',
          ],
          ['title', { id: 'Isi di atas tabel, mis. tombol aksi', en: 'Content above the table, e.g. action buttons' }, '(pageData) => ReactNode', '-'],
          ['footer', { id: 'Isi di bawah tabel', en: 'Content below the table' }, '(pageData) => ReactNode', '-'],
          ['onRow', { id: 'Props tambahan untuk tiap baris, mis. onClick, onDoubleClick, className, style. Baris dengan onClick bisa dipakai dengan keyboard: satu baris masuk urutan Tab, panah / Home / End pindah baris, Enter / Spasi mengklik. Untuk membuka halaman detail, lebih baik pakai tautan di sel pertama', en: 'Extra props for each row, e.g. onClick, onDoubleClick, className, style. A row with onClick works from the keyboard: one row is in the Tab order, arrows / Home / End move between rows, Enter / Space click. To open a detail page, a link in the first cell is better' }, '(record, index) => object', '-'],
          ['onHeaderRow', { id: 'Props tambahan untuk baris judul (index 0) dan baris filter (index 1)', en: 'Extra props for the title row (index 0) and the filter row (index 1)' }, '(columns, index) => object', '-'],
          ['rowClassName', { id: "Kelas untuk satu baris, mis. 'bg-warning/[0.07]' untuk stok rendah. Latar baris ikut tampil di kolom fixed dan tetap terlihat di bawah warna belang, hover, dan baris terpilih. Pakai warna tipis agar teks tetap lolos kontras", en: "Classes for a row, e.g. 'bg-warning/[0.07]' for low stock. The row background also shows on fixed columns and stays visible under the stripe, hover and selected tints. Use light tints so text keeps its contrast" }, 'string | (record, index) => string', '-'],
          [
            'onChange',
            { id: 'Dipanggil saat halaman, filter, atau urutan berubah', en: 'Called when the page, filters, or sorting change' },
            '(pagination, filters, sorter) => void',
            '-',
          ],
          [
            'resizable',
            {
              id: 'Lebar kolom bisa diubah dengan menyeret tepi kanan judul kolom. Kolom lain tidak ikut berubah dan tabel bisa di-scroll ke samping; { fit: true } menjaga tabel tetap selebar wadahnya sehingga kolom lain menyesuaikan. Klik dua kali tepi itu untuk kembali ke lebar awal',
              en: 'Columns can be resized by dragging the right edge of their title. The other columns keep their width and the table may scroll sideways; { fit: true } keeps the table as wide as its container, so the other columns adjust. Double-click that edge to go back to the starting width',
            },
            'boolean | { fit?: boolean }',
            'false',
          ],
          ['onColumnResize', { id: 'Dipanggil setelah pengguna mengubah lebar kolom', en: 'Called after the user resizes a column' }, '(column, width) => void', '-'],
          ['locale', { id: 'Ganti teks bawaan, mis. untuk terjemahan', en: 'Override built-in texts, e.g. for translation' }, 'Locale', '-'],
          ['expandable', { id: 'Baris yang bisa dibuka untuk menampilkan detail', en: 'Rows that expand to show details' }, 'Expandable', '-'],
          [
            'summary',
            { id: 'Baris total di bawah tabel, dari Table.Summary.Row / Cell', en: 'Total rows at the bottom of the table, made of Table.Summary.Row / Cell' },
            '(pageData) => ReactNode',
            '-',
          ],
          ['aria-label', { id: 'Nama tabel untuk pembaca layar', en: 'Table name for screen readers' }, 'string', '-'],
          ...custom('table', ['title', 'toolbar', 'selection-bar', 'filter-tags', 'container', 'scroll', 'table', 'thead', 'header-row', 'header-cell', 'filter-row', 'filter-cell', 'sorter', 'filter', 'tbody', 'row', 'cell', 'selection', 'expand', 'expanded-row', 'expanded-cell', 'group-row', 'subtotal-row', 'empty', 'skeleton', 'error', 'summary', 'footer', 'pagination', 'loading']),
        ],
      },
      {
        name: 'Column',
        props: [
          ['title', { id: 'Judul kolom', en: 'Column title' }, 'ReactNode', '-'],
          ['exportTitle', { id: 'Judul kolom di header CSV / Excel / cetak (bawaan: teks title)', en: 'Column title in the CSV / Excel / print header (default: the title text)' }, 'string', '-'],
          [
            'dataIndex',
            { id: "Field data; pakai array untuk field bertingkat, mis. ['vendor', 'name']", en: "Data field; use an array for nested fields, e.g. ['vendor', 'name']" },
            'string | string[]',
            '-',
          ],
          ['key', { id: 'Kunci unik kolom; wajib bila tidak ada dataIndex', en: 'Unique column key; required without dataIndex' }, 'string', 'dataIndex'],
          ['render', { id: 'Ubah isi sel', en: 'Customizes the cell content' }, '(value, record, index) => ReactNode', '-'],
          ['className', { id: 'Class tambahan untuk judul dan semua sel kolom ini; menang atas class bawaan untuk properti yang sama', en: 'Extra class for the title and every cell of this column; wins over the built-in ones for the same property' }, 'string', '-'],
          [
            'onCell',
            {
              id: 'Props tambahan untuk tiap sel kolom ini, mis. className / style untuk mewarnai sel sesuai isinya, atau onClick. colSpan / rowSpan menggabungkan sel; nilai 0 menyembunyikan sel yang tertutup gabungan. rowSpan tidak cocok dipakai bersama virtual',
              en: 'Extra props for each cell of this column, e.g. className / style to color a cell by its value, or onClick. colSpan / rowSpan merge cells; 0 hides a cell covered by the merge. rowSpan does not suit virtual',
            },
            '(record, index) => object',
            '-',
          ],
          ['onHeaderCell', { id: 'Props tambahan untuk judul kolom ini, mis. className, style, title', en: 'Extra props for this column title, e.g. className, style, title' }, '(column) => object', '-'],
          ['width', { id: 'Lebar kolom', en: 'Column width' }, 'number | string', '-'],
          ['minWidth', { id: 'Lebar terkecil saat kolom diubah ukurannya', en: 'Narrowest width when the column is resized' }, 'number', '48'],
          ['resizable', { id: 'Menimpa resizable milik Table untuk kolom ini', en: "Overrides the Table's resizable for this column" }, 'boolean', '-'],
          ['align', { id: 'Rata teks', en: 'Text alignment' }, "'left' | 'center' | 'right'", "'left'"],
          ['ellipsis', { id: 'Potong teks panjang dengan …', en: 'Truncates long text with …' }, 'boolean', 'false'],
          ['hidden', { id: 'Tersembunyi sejak awal (bisa ditampilkan lewat columnChooser)', en: 'Starts hidden (can be shown through columnChooser)' }, 'boolean', 'false'],
          [
            'aggregate',
            { id: 'Nilai di baris subtotal grup', en: 'Value in the group subtotal row' },
            "'sum' | 'count' | 'avg' | 'min' | 'max' | (rows) => any",
            '-',
          ],
          ['aggregateRender', { id: 'Format nilai subtotal', en: 'Formats the subtotal value' }, '(value, rows) => ReactNode', '-'],
          ['exportValue', { id: 'Nilai polos untuk CSV / Excel / cetak (bawaan: nilai mentah dataIndex). Angka, tanggal, dan boolean tetap bertipe di Excel', en: 'Plain value for CSV / Excel / print (default: the raw dataIndex value). Numbers, dates and booleans keep their type in Excel' }, '(value, record, index) => string | number | boolean | Date', '-'],
          ['exportNumFmt', { id: "Format angka kolom ini di file Excel, mis. '#,##0' atau '0.00%'", en: "Number format of this column in the Excel file, e.g. '#,##0' or '0.00%'" }, 'string', '-'],
          ['exportable', { id: 'false = tidak ikut diekspor / dicetak', en: 'false = left out of export / print' }, 'boolean', 'true'],
          [
            'sorter',
            { id: 'true = urut otomatis, atau fungsi pembanding sendiri', en: 'true = automatic sorting, or your own compare function' },
            'boolean | (a, b) => number',
            '-',
          ],
          ['defaultSortOrder', { id: 'Urutan awal', en: 'Initial sort order' }, "'ascend' | 'descend'", '-'],
          ['filters', { id: 'Pilihan di menu filter kolom', en: 'Options of the column filter menu' }, '{ text, value }[]', '-'],
          [
            'onFilter',
            { id: 'Tentukan baris yang lolos filter; default membandingkan nilai dataIndex', en: 'Decides which rows pass; defaults to comparing the dataIndex value' },
            '(value, record) => boolean',
            '-',
          ],
          ['defaultFilteredValue', { id: 'Filter yang aktif saat awal', en: 'Filters active at the start' }, 'any[]', '-'],
          [
            'fixed',
            { id: 'Kolom tetap terlihat saat scroll ke samping (atur scroll.x)', en: 'Keeps the column visible when scrolling sideways (set scroll.x)' },
            "'left' | 'right' | true",
            '-',
          ],
          [
            'filterType',
            { id: 'Jenis input di filterRow; false untuk mematikan', en: 'Input type in filterRow; false turns it off' },
            "'text' | 'number' | 'date' | 'boolean' | false",
            "'text'",
          ],
          ['responsive', { id: "Layar tempat kolom tampil: mis. ['md'] tampil mulai 768 px, ['lg'] mulai 992 px. Kolom tanpa ini selalu tampil; kolom yang tersembunyi tetap ikut filter, urutan, dan ekspor", en: "Screens the column shows on: e.g. ['md'] shows it from 768 px up, ['lg'] from 992 px up. Columns without it always show; hidden columns still filter, sort and export" }, "('xs' | 'sm' | 'md' | 'lg' | 'xl' | 'xxl')[]", '-'],
        ],
      },
      {
        name: 'Pagination',
        props: [
          ['pageSize', { id: 'Jumlah baris per halaman', en: 'Rows per page' }, 'number', '10'],
          ['current', { id: 'Halaman aktif (controlled)', en: 'Current page (controlled)' }, 'number', '-'],
          ['defaultCurrent', { id: 'Halaman awal', en: 'Initial page' }, 'number', '1'],
          ['pageSizeOptions', { id: 'Pilihan jumlah baris', en: 'Page size options' }, 'number[]', '[10, 20, 50, 100]'],
          ['showSizeChanger', { id: 'Tampilkan pilihan jumlah baris', en: 'Show the page size select' }, 'boolean', 'total > 50'],
          ['showTotal', { id: 'Teks jumlah data di sebelah paging; false menyembunyikannya', en: 'Item count text next to the pager; false hides it' }, '(total, [from, to]) => ReactNode | false', '"1–10 of 125" (locale.rangeTotal)'],
          ['onChange', { id: 'Dipanggil saat halaman berubah', en: 'Called when the page changes' }, '(page, pageSize) => void', '-'],
          ['...', { id: 'Props lain sama seperti Pagination (showQuickJumper, simple, size, align, ...)', en: 'Other props same as Pagination (showQuickJumper, simple, size, align, ...)' }, '-', '-'],
        ],
      },
      {
        name: 'RowSelection',
        props: [
          ['type', { id: 'Jenis pilihan', en: 'Selection type' }, "'checkbox' | 'radio'", "'checkbox'"],
          ['selectedRowKeys', { id: 'Kunci baris terpilih (controlled)', en: 'Selected row keys (controlled)' }, 'key[]', '-'],
          ['defaultSelectedRowKeys', { id: 'Pilihan awal', en: 'Initial selection' }, 'key[]', '[]'],
          ['onChange', { id: 'Dipanggil saat pilihan berubah', en: 'Called when the selection changes' }, '(selectedRowKeys, selectedRows) => void', '-'],
          ['getCheckboxProps', { id: 'Mis. nonaktifkan baris tertentu; disabledReason menjelaskan alasannya (tooltip di kotak, juga dibaca pembaca layar)', en: 'E.g. disable some rows; disabledReason says why (a tooltip on the box, read by screen readers too)' }, '(record) => { disabled?, disabledReason? }', '-'],
          ['getRowLabel', { id: 'Nama baris di label checkbox-nya, mis. record.no memberi "Pilih PO-1042"', en: 'Name of a row in its checkbox label, e.g. record.no gives "Select PO-1042"' }, '(record) => string', { id: 'nilai kolom pertama berupa teks atau angka', en: 'the first column value that is text or a number' }],
          [
            'actions',
            {
              id: 'Aksi massal: selama ada baris terpilih, SelectionBar tampil dengan jumlahnya, "Pilih semua", dan "Batal". Tiap aksi { key, label, icon, danger, type, disabled, confirm, onClick(keys, rows) }; onClick yang mengembalikan Promise memberi spinner',
              en: 'Bulk actions: while rows are selected a SelectionBar shows them with the count, "Select all" and "Clear". Each action { key, label, icon, danger, type, disabled, confirm, onClick(keys, rows) }; an onClick that returns a Promise shows a spinner',
            },
            'TableSelectionAction[]',
            '-',
          ],
          ['barPlacement', { id: 'Posisi bilah: di atas tabel, atau melayang di bawah layar', en: 'Where the bar sits: above the table, or floating at the bottom of the screen' }, "'top' | 'bottom'", "'top'"],
          ['selectAll', { id: '"Pilih semua N" di bilah memilih semua baris yang lolos filter di semua halaman (baris yang checkbox-nya nonaktif tidak ikut). Baris terpilih yang tersembunyi oleh filter disebut "N tersembunyi oleh filter"; "Batalkan pilihan" bisa diurungkan', en: '"Select all N" in the bar picks every row the filters let through, on every page (rows with a disabled checkbox stay out). Selected rows hidden by filters show as "N hidden by filters"; "Clear selection" can be undone' }, 'boolean', 'true'],
          ['barExtra', { id: 'Isi tambahan di bilah, mis. total nominal baris terpilih', en: 'Extra content in the bar, e.g. the total amount of the selected rows' }, '(selectedRows) => ReactNode', '-'],
        ],
      },
      {
        name: 'Expandable',
        props: [
          ['expandedRowRender', { id: 'Isi detail di bawah baris', en: 'Detail content below the row' }, '(record, index, indent, expanded) => ReactNode', '-'],
          ['rowExpandable', { id: 'Baris mana yang bisa dibuka', en: 'Which rows can be expanded' }, '(record) => boolean', '-'],
          ['expandedRowKeys', { id: 'Kunci baris terbuka (controlled)', en: 'Expanded row keys (controlled)' }, 'key[]', '-'],
          ['defaultExpandedRowKeys', { id: 'Baris yang terbuka saat awal', en: 'Rows expanded at the start' }, 'key[]', '[]'],
          ['defaultExpandAllRows', { id: 'Buka semua baris saat awal', en: 'Expand every row at the start' }, 'boolean', 'false'],
          ['expandRowByClick', { id: 'Klik di mana saja pada baris untuk membuka', en: 'Click anywhere on the row to expand it' }, 'boolean', 'false'],
          ['onExpand', { id: 'Dipanggil saat satu baris dibuka/ditutup', en: 'Called when a row expands or collapses' }, '(expanded, record) => void', '-'],
          ['onExpandedRowsChange', { id: 'Dipanggil dengan semua kunci baris terbuka', en: 'Called with every expanded row key' }, '(expandedKeys) => void', '-'],
          ['columnTitle / columnWidth', { id: 'Judul dan lebar kolom tombol buka', en: 'Title and width of the expand column' }, 'ReactNode / number', '- / 48'],
          ['showExpandColumn', { id: 'Tampilkan kolom tombol buka', en: 'Show the expand column' }, 'boolean', 'true'],
        ],
      },
      {
        name: 'Table.Summary',
        props: [
          ['fixed', { id: 'Tetap terlihat di bawah saat tabel di-scroll (scroll.y)', en: 'Stays visible at the bottom while the table scrolls (scroll.y)' }, 'boolean', 'false'],
          [
            'Table.Summary.Cell colSpan / rowSpan / align',
            { id: 'Sel baris total; hitung juga kolom pilih / buka bila ada', en: 'Summary cell; count the selection / expand columns too when present' },
            "number / number / 'left' | 'center' | 'right'",
            "- / - / 'left'",
          ],
        ],
      },
      {
        name: 'Locale',
        props: [
          ['emptyText', { id: 'Teks saat data kosong', en: 'Text when there is no data' }, 'string', "'No data'"],
          ['noResults / clearFilters', { id: 'Teks saat filter menyembunyikan semua baris, dan tombol yang menghapus filter', en: 'Text when the filters hide every row, and the button that clears them' }, 'string', "'No rows match the filters' / 'Clear filters'"],
          ['loading', { id: 'Teks untuk pembaca layar selama baris kerangka tampil', en: 'Text for screen readers while the placeholder rows show' }, 'string', "'Loading data'"],
          ['loadError / retry', { id: 'Judul keadaan gagal dimuat dan tombol muat ulangnya', en: 'Title of the could-not-load state and its reload button' }, 'string', "'The data could not be loaded' / 'Reload'"],
          ['filterConfirm / filterReset', { id: 'Tombol menu filter', en: 'Filter menu buttons' }, 'string', "'Apply' / 'Reset'"],
          ['filterTitle / filterOperator', { id: 'Nama tombol filter (kolom tanpa judul teks) dan pilihan operator untuk pembaca layar', en: 'Name of the filter button (a column without a text title) and the operator select for screen readers' }, 'string', "'Filter' / 'Operator'"],
          ['filterColumn', { id: 'Nama tombol filter sebuah kolom, dengan jumlah nilai yang aktif', en: "Name of a column's filter button, with how many values are active" }, '(title, active) => string', '"Filter Status (2 active)"'],
          ['rangeTotal', { id: 'Teks jumlah data di sebelah paging', en: 'Item count text next to the pager' }, '(from, to, total) => string', '"1–10 of 125"'],
          ['resultCount', { id: 'Jumlah hasil yang diumumkan ke pembaca layar setelah filter berubah', en: 'Result count announced to screen readers after a filter change' }, '(count) => string', '"12 results"'],
          ['activeFilters / removeFilter / clearAllFilters', { id: 'Jumlah filter aktif, nama tombol × di tag filter, dan tombol hapus semua', en: 'Count of active filters, name of the × button on a filter tag, and the clear-all button' }, '(count) => string / (label) => string / string', '"2 filters active" / "Remove filter …" / "Clear all filters"'],
          ['sortAscend / sortDescend / sortCancel', { id: 'Tooltip tombol urut: apa yang terjadi pada klik berikutnya', en: 'Tooltip of the sort button: what the next click does' }, 'string', "'Click to sort ascending' / 'Click to sort descending' / 'Click to cancel sorting'"],
          ['itemsPerPage', { id: 'Teks di pilihan jumlah baris', en: 'Page size select text' }, 'string', "'/ page'"],
          ['prevPage / nextPage', { id: 'Label tombol halaman', en: 'Page button labels' }, 'string', '-'],
          ['expand / collapse', { id: 'Label tombol buka/tutup baris', en: 'Expand / collapse button labels' }, 'string', "'Expand row' / 'Collapse row'"],
          ['selectAll / selectRow', { id: 'Nama checkbox pilih semua / pilih baris (bila baris tidak punya nama) untuk pembaca layar', en: 'Name of the select-all / select-row checkbox (when a row has no name) for screen readers' }, 'string', "'Select all rows on this page' / 'Select row'"],
          ['selectRowNamed', { id: 'Nama checkbox sebuah baris, dari getRowLabel atau nilai kolom pertama', en: "Name of a row's checkbox, from getRowLabel or the first column value" }, '(name) => string', '"Select PO-1042"'],
          ['resizeColumn', { id: 'Nama pegangan pengubah lebar kolom', en: 'Name of the column resize handle' }, 'string', "'Resize column'"],
          ['columns', { id: 'Tombol pilih kolom (columnChooser)', en: 'Column chooser button (columnChooser)' }, 'string', "'Columns'"],
          ['exportCsv / exportFormatCsv / exportFormatXlsx', { id: 'Tombol ekspor dan pilihan formatnya', en: 'Export button and its format items' }, 'string', "'Export' / 'CSV (.csv)' / 'Excel (.xlsx)'"],
          ['print', { id: 'Tombol cetak', en: 'Print button' }, 'string', "'Print'"],
          ['subtotal / expandGroup / collapseGroup', { id: 'Label baris subtotal grup, dan nama tombol tampilkan / sembunyikan grup', en: 'Label of the group subtotal row, and the name of the show / hide group button' }, 'string', "'Subtotal' / 'Show group' / 'Hide group'"],
          ['all / yes / no', { id: 'Teks filter boolean di filterRow', en: 'Boolean filter texts in filterRow' }, 'string', "'All' / 'Yes' / 'No'"],
          [
            'filterOperators',
            {
              id: "Nama operator di menu filterRow=\"menu\"; cukup isi yang ingin diganti, mis. { contains: 'Mengandung' }",
              en: "Operator names in the filterRow=\"menu\" menu; set only the ones to change, e.g. { contains: 'Mengandung' }",
            },
            'Record<operator, string>',
            "{ contains: 'Contains', ... }",
          ],
          ['filterClear', { id: 'Pilihan hapus filter di menu filterRow="menu"', en: 'Clear item in the filterRow="menu" menu' }, 'string', "'Clear'"],
        ],
      },
    ],
  },
  {
    id: 'modal',
    group: 'feedback',
    title: 'Modal',
    description: {
      id: 'Jendela dialog di atas halaman, untuk konfirmasi atau form singkat. Termasuk Modal.confirm.',
      en: "A dialog window above the page, for confirmations or short forms. Includes Modal.confirm.",
    },
    api: [
      {
        name: 'Modal',
        props: [
          ['open', { id: 'Tampilkan modal', en: 'Show the modal' }, 'boolean', 'false'],
          ['title', { id: 'Judul', en: 'Title' }, 'ReactNode', '-'],
          ['onOk', { id: 'Tombol OK diklik', en: 'OK button clicked' }, '(e) => void', '-'],
          [
            'onCancel',
            { id: 'Tombol Cancel, ×, klik di luar, atau Esc; trigger menyebut yang mana', en: 'Cancel, ×, outside click, or Esc; trigger says which one' },
            "(e, trigger: 'cancel' | 'close' | 'mask' | 'escape') => void",
            '-',
          ],
          [
            'okText / cancelText',
            {
              id: 'Teks tombol. Pakai kata kerja + benda yang menyebut hasilnya, mis. "Simpan barang" atau "Hapus PO", bukan "OK"',
              en: 'Button texts. Use a verb + noun that names the result, e.g. "Save item" or "Delete order", not "OK"',
            },
            'ReactNode',
            "'OK' / 'Cancel'",
          ],
          ['okType', { id: 'Jenis tombol OK', en: 'OK button type' }, 'ButtonType', "'primary'"],
          ['confirmLoading', { id: 'Putaran di tombol OK', en: 'Spinner on the OK button' }, 'boolean', 'false'],
          [
            'footer',
            {
              id: 'Footer kustom; null untuk menyembunyikan. Bisa juga fungsi yang menerima tombol bawaan, sebagai satu isi (originNode) dan sebagai komponen (OkBtn, CancelBtn), untuk ditata ulang atau ditambah',
              en: 'Custom footer; null hides it. Can also be a function that gets the built-in buttons, as one node (originNode) and as components (OkBtn, CancelBtn), to rearrange or extend them',
            },
            'ReactNode | null | ((originNode, { OkBtn, CancelBtn }) => ReactNode)',
            '-',
          ],
          ['width', { id: 'Lebar', en: 'Width' }, 'number | string', '520'],
          ['centered', { id: 'Di tengah layar secara vertikal', en: 'Vertically centered' }, 'boolean', 'false'],
          ['closable', { id: 'Tampilkan tombol ×', en: 'Show the × button' }, 'boolean', 'true'],
          ['closeIcon', { id: 'Ganti ikon ×; false atau null menyembunyikan tombolnya', en: 'Replaces the × icon; false or null hides the button' }, 'ReactNode | false', '-'],
          ['maskClosable', { id: 'Klik di luar menutup modal', en: 'Clicking outside closes it' }, 'boolean', 'true'],
          ['keyboard', { id: 'Esc menutup modal', en: 'Esc closes it' }, 'boolean', 'true'],
          [
            'dirty',
            {
              id: 'Isi punya perubahan yang belum disimpan (mis. form yang sudah diubah): klik di luar tidak menutup, dan Cancel, ×, serta Esc menanyakan "Buang perubahan?" dulu; onCancel baru jalan bila pengguna memilih membuang',
              en: 'The content holds unsaved changes (e.g. an edited form): a click outside does not close it, and Cancel, × and Esc first ask "Discard changes?"; onCancel runs only when the person discards',
            },
            'boolean',
            'false',
          ],
          [
            'initialFocus',
            {
              id: "Ke mana fokus saat terbuka: 'auto' field pertama di isi (field autofocus tetap; bila field pertama Select atau DatePicker, fokus di dialog), 'panel' dialognya, atau fungsi yang mengembalikan elemennya",
              en: "Where focus goes when it opens: 'auto' the first field of the content (an autofocus field keeps it; a Select or DatePicker as the first field leaves focus on the dialog), 'panel' the dialog itself, or a function that returns the element",
            },
            "'auto' | 'panel' | (() => HTMLElement | null)",
            "'auto'",
          ],
          [
            'fullScreenOnMobile',
            {
              id: 'Di bawah breakpoint sm (ponsel, zoom 200%) panel memenuhi layar: isi bergulir, judul dan footer tetap terlihat',
              en: 'Below the sm breakpoint (phones, 200% zoom) the panel fills the screen: the body scrolls, the title and the footer stay in view',
            },
            'boolean',
            'true',
          ],
          [
            'role / aria-describedby',
            {
              id: "Diteruskan ke panel dialog: role=\"alertdialog\" untuk pertanyaan yang harus dijawab, aria-describedby ke id teks penjelasnya",
              en: 'Passed to the dialog panel: role="alertdialog" for a question that needs an answer, aria-describedby to the id of the text that explains it',
            },
            "'dialog' | 'alertdialog' / string",
            "'dialog' / -",
          ],
          ['destroyOnHidden', { id: 'Hapus isi saat tertutup (destroyOnClose juga bisa)', en: 'Unmount content when closed (destroyOnClose works too)' }, 'boolean', 'false'],
          ['okButtonProps / cancelButtonProps', { id: 'Props tambahan untuk tombol', en: 'Extra props for the buttons' }, 'ButtonProps', '-'],
          ['afterClose', { id: 'Setelah animasi tutup selesai', en: 'After the close animation' }, '() => void', '-'],
          ['modalRender', { id: 'Membungkus panel dialog, misalnya agar bisa digeser', en: 'Wraps the dialog panel, e.g. to make it draggable' }, '(node) => ReactNode', '-'],
          ['zIndex', { id: 'Lapisan tampilan', en: 'Stacking order' }, 'number', '1000'],
          [
            'variant',
            {
              id: 'sectioned: judul dengan garis di bawahnya dan tombol di footer berlatar abu; classic: satu panel putih polos',
              en: 'sectioned: a title row with a line under it and the buttons in a grey footer band; classic: one plain white panel',
            },
            "'sectioned' | 'classic'",
            "'sectioned'",
          ],
          [
            'locale',
            { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" },
            '{ okText, cancelText, close, discardTitle, discardContent, discardOk, discardCancel, failed, busy }',
            '-',
          ],
          ...custom('modal', ['mask', 'wrapper', 'header', 'title', 'close', 'body', 'footer']),
          ['(root)', { id: 'Untuk Modal, root dan className / style mengenai panel dialog (role="dialog"); wrapper adalah kotak gulir di sekeliling panel', en: 'For Modal, root and className / style target the dialog panel (role="dialog"); wrapper is the scroll box around the panel' }, '-', '-'],
        ],
      },
      {
        name: 'Modal.confirm / info / success / warning / error',
        props: [
          ['title / content', { id: 'Judul dan isi', en: 'Title and content' }, 'ReactNode', '-'],
          [
            'onOk',
            {
              id: 'Bila mengembalikan Promise, tombol OK berputar sampai selesai. Bila Promise gagal, dialog tetap terbuka dan menampilkan pesan error-nya (atau "Gagal, coba lagi.") di dalam dialog. Selama menunggu, Cancel dan Esc tidak menutup tetapi memberi kabar "Masih diproses"',
              en: 'If it returns a Promise, OK spins until it settles. When it rejects, the dialog stays open and shows the error\'s message (or "Something went wrong. Please try again.") inside. While it waits, Cancel and Esc do not close but say it is still working',
            },
            '() => void | Promise',
            '-',
          ],
          ['onCancel', { id: 'Tombol Cancel (hanya confirm)', en: 'Cancel button (confirm only)' }, '() => void', '-'],
          ['okText / cancelText', { id: 'Teks tombol', en: 'Button texts' }, 'ReactNode', '-'],
          ['okType', { id: 'Jenis tombol OK', en: 'OK button type' }, 'ButtonType', "'primary'"],
          ['okButtonProps', { id: 'Props tambahan untuk tombol OK', en: 'Extra props for the OK button' }, 'ButtonProps', '-'],
          ['okButtonDanger', { id: 'Tombol OK merah', en: 'Red OK button' }, 'boolean', 'false'],
          ['okCancel', { id: 'Tampilkan tombol Cancel juga di info / success / warning / error', en: 'Show a Cancel button also on info / success / warning / error' }, 'boolean', 'false'],
          ['icon', { id: 'Ganti ikon (tampil di kotak berwarna lembut)', en: 'Replace the icon (shown in a tinted square)' }, 'ReactNode', '-'],
          ['width', { id: 'Lebar', en: 'Width' }, 'number | string', '416'],
          ['variant', { id: 'Sama seperti Modal', en: 'Same as Modal' }, "'sectioned' | 'classic'", "'sectioned'"],
          ['afterClose', { id: 'Setelah animasi tutup selesai', en: 'After the close animation' }, '() => void', '-'],
          ['className / style / classNames / styles', { id: 'Sama seperti Modal (pengaturan ConfigProvider tidak berlaku di sini karena dialog ini dibuat di luar aplikasi)', en: 'Same as Modal (ConfigProvider presets do not apply here, since the dialog is created outside the app)' }, "string / React.CSSProperties / Partial<Record<'root' | 'mask' | 'wrapper' | 'header' | 'title' | 'close' | 'body' | 'footer', string>> / Partial<Record<'root' | 'mask' | 'wrapper' | 'header' | 'title' | 'close' | 'body' | 'footer', React.CSSProperties>>", '-'],
          ['(return)', { id: 'Objek untuk menutup / mengubah dialog', en: 'Object to close / update the dialog' }, '{ destroy(), update(config) }', '-'],
          [
            '(a11y)',
            {
              id: 'Dialog ini role="alertdialog", diberi nama dari judul dan dijelaskan oleh isi; fokus awal di Cancel (atau OK bila tidak ada Cancel). Teks tombol bawaan ikut locale Modal',
              en: 'The dialog is role="alertdialog", named by its title and described by its content; focus starts on Cancel (or OK without one). The default button texts follow the Modal locale',
            },
            '-',
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'drawer',
    group: 'feedback',
    title: 'Drawer',
    description: {
      id: 'Panel yang muncul dari tepi layar, cocok untuk form panjang atau detail data tanpa meninggalkan halaman.',
      en: "A panel that slides in from a screen edge, good for long forms or record details without leaving the page.",
    },
    api: [
      {
        name: 'Drawer',
        props: [
          ['open', { id: 'Tampilkan drawer', en: 'Show the drawer' }, 'boolean', 'false'],
          ['title', { id: 'Judul', en: 'Title' }, 'ReactNode', '-'],
          [
            'onClose',
            { id: 'Tombol ×, klik di luar, Esc, atau tombol footer yang memakai requestClose; trigger menyebut yang mana', en: '×, outside click, Esc, or a footer button that uses requestClose; trigger says which one' },
            "(e, trigger: 'close' | 'mask' | 'escape' | 'cancel') => void",
            '-',
          ],
          ['placement', { id: 'Sisi munculnya', en: 'Edge it slides in from' }, "'right' | 'left' | 'top' | 'bottom'", "'right'"],
          ['size', { id: 'default 378px, large 736px', en: 'default 378px, large 736px' }, "'default' | 'large'", "'default'"],
          ['width / height', { id: 'Ukuran sendiri (kiri/kanan pakai width, atas/bawah pakai height). Tanpa ini, drawer atas/bawah menyisakan sedikit halaman di layar pendek', en: 'Custom size (left/right use width, top/bottom use height). Without one, a top/bottom drawer leaves a strip of the page in view on a short screen' }, 'number | string', '-'],
          ['extra', { id: 'Tombol di kanan judul', en: 'Buttons on the right of the title' }, 'ReactNode', '-'],
          ['footer', { id: 'Bagian bawah. Sebagai fungsi (React) ia menerima requestClose untuk tombol Batal: menutup seperti ×, jadi dengan dirty bertanya dulu', en: 'Bottom section. As a function (React) it gets requestClose for a Cancel button: it closes like ×, so with dirty it asks first' }, 'ReactNode | (requestClose) => ReactNode', '-'],
          ['closable', { id: 'Tampilkan tombol ×', en: 'Show the × button' }, 'boolean', 'true'],
          ['closeIcon', { id: 'Ganti ikon ×; false atau null menyembunyikan tombolnya', en: 'Replaces the × icon; false or null hides the button' }, 'ReactNode | false', '-'],
          [
            'mask / maskClosable',
            {
              id: 'Lapisan gelap & klik di luar menutup. Tanpa mask halaman tetap bisa dipakai: fokus tidak dipindah ke drawer dan panelnya role="complementary"',
              en: 'Dark mask & outside click closes. Without a mask the page stays usable: focus is not moved into the drawer and the panel is role="complementary"',
            },
            'boolean',
            'true',
          ],
          ['keyboard', { id: 'Esc menutup drawer', en: 'Esc closes it' }, 'boolean', 'true'],
          [
            'dirty',
            {
              id: 'Isi punya perubahan yang belum disimpan (mis. form yang sudah diubah): klik di luar tidak menutup, dan × serta Esc menanyakan "Buang perubahan?" dulu; onClose baru jalan bila perubahan dibuang. Tombol Batal di footer ikut bertanya bila memakai requestClose (lihat footer)',
              en: 'The content holds unsaved changes (e.g. an edited form): a click outside does not close it, and × and Esc first ask "Discard changes?"; onClose runs only when the changes are discarded. A Cancel button in the footer asks too when it uses requestClose (see footer)',
            },
            'boolean',
            'false',
          ],
          [
            'initialFocus',
            {
              id: "Ke mana fokus saat terbuka (dengan mask): 'auto' field pertama di isi, 'panel' panelnya, atau fungsi yang mengembalikan elemennya. Tanpa mask fokus tidak dipindah",
              en: "Where focus goes when it opens (with a mask): 'auto' the first field of the content, 'panel' the panel, or a function that returns the element. Without a mask focus is not moved",
            },
            "'auto' | 'panel' | () => HTMLElement",
            "'auto'",
          ],
          [
            'aria-label',
            {
              id: 'Wajib bila tanpa title, agar pembaca layar menyebut nama panelnya (bila kosong dipakai locale.label)',
              en: 'Required without a title, so screen readers announce a name for the panel (locale.label is used when it is missing)',
            },
            'string',
            '-',
          ],
          ['destroyOnHidden', { id: 'Hapus isi saat tertutup (destroyOnClose juga bisa)', en: 'Unmount content when closed (destroyOnClose works too)' }, 'boolean', 'false'],
          ['afterOpenChange', { id: 'Setelah animasi buka/tutup selesai', en: 'After the open/close animation' }, '(open) => void', '-'],
          ['drawerRender', { id: 'Membungkus panel drawer', en: 'Wraps the drawer panel' }, '(node) => ReactNode', '-'],
          ['zIndex', { id: 'Lapisan tampilan', en: 'Stacking order' }, 'number', '1000'],
          [
            'locale',
            {
              id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider. Teks pertanyaan "Buang perubahan?" diambil dari locale Modal',
              en: 'This component\'s texts; can also be set for all of them through ConfigProvider. The "Discard changes?" texts come from the Modal locale',
            },
            '{ close, label }',
            '-',
          ],
          ...custom('drawer', ['mask', 'header', 'close', 'title', 'extra', 'body', 'footer']),
          [
            '(root)',
            {
              id: 'Untuk Drawer, root dan className / style mengenai panel drawer (role="dialog"; tanpa mask role="complementary")',
              en: 'For Drawer, root and className / style target the drawer panel (role="dialog"; without a mask role="complementary")',
            },
            '-',
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'adminlayout',
    group: 'layout',
    title: 'AdminLayout',
    description: {
      id: 'Kerangka halaman admin: sider kiri, header atas, judul + breadcrumb, konten, dan footer. Mengatur buka/tutup sidebar di desktop maupun mobile. Coba tombol Desktop/Mobile di bawah tiap contoh.',
      en: 'The admin page shell: left sider, top header, title + breadcrumb, content, and footer. Handles opening/closing the sidebar on both desktop and mobile. Try the Desktop/Mobile buttons below each example.',
    },
    api: [
      {
        name: 'AdminLayout',
        props: [
          ['header', { id: 'Header halaman, biasanya <AppHeader />', en: 'Page header, usually <AppHeader />' }, 'ReactNode', '-'],
          ['sider', { id: 'Sidebar, biasanya <AppSidebar />', en: 'Sidebar, usually <AppSidebar />' }, 'ReactNode', '-'],
          ['footer', { id: 'Footer, biasanya <AppFooter />', en: 'Footer, usually <AppFooter />' }, 'ReactNode', '-'],
          ['title', { id: 'Judul halaman di atas konten', en: 'Page title above the content' }, 'ReactNode', '-'],
          ['breadcrumb', { id: 'Jejak navigasi di kanan judul (bentuk item Breadcrumb)', en: "Breadcrumb trail on the right of the title (Breadcrumb item shape)" }, '{ title, href? }[]', '[]'],
          ['theme', { id: 'Tema warna seluruh halaman (class "dark" di <html>). Kosongkan jika aplikasi mengatur class itu sendiri', en: 'Color theme for the whole page ("dark" class on <html>). Leave it out when the app sets that class itself' }, "'light' | 'dark'", '-'],
          ['collapsed', { id: 'Sidebar desktop tertutup (controlled)', en: 'Desktop sidebar collapsed (controlled)' }, 'boolean', '-'],
          ['defaultCollapsed', { id: 'Sidebar desktop tertutup saat awal', en: 'Desktop sidebar starts collapsed' }, 'boolean', 'false'],
          ['onCollapse', { id: 'Dipanggil saat sidebar desktop dibuka/ditutup', en: 'Called when the desktop sidebar collapses/expands' }, '(collapsed) => void', '-'],
          [
            'skipLink',
            {
              id: 'Teks link "lompat ke konten" yang muncul saat Tab pertama, untuk melewati menu sidebar; false menghapusnya',
              en: 'Text of the "skip to content" link shown on the first Tab press, to jump past the sidebar menu; false removes it',
            },
            'string | false',
            "'Skip to main content'",
          ],
          [
            'loading',
            {
              id: 'Tampilkan LoadingBar di paling atas jendela, mis. selama data halaman dimuat setelah pindah menu (tampilkan Skeleton di isi halaman). Selama itu `main` diberi aria-busy, dan pembaca layar diberi tahu saat selesai',
              en: "Shows a LoadingBar along the top of the window, e.g. while a page's data loads after navigation (show Skeleton in the content). `main` gets aria-busy meanwhile, and screen readers hear when it is done",
            },
            'boolean',
            'false',
          ],
          ['children', { id: 'Isi halaman', en: 'Page content' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ skipLink, menu, loading, loaded }', '-'],
          ...custom('admin-layout', ['skip-link', 'body', 'main', 'page-header', 'title', 'breadcrumb', 'content', 'backdrop']),
        ],
      },
      {
        name: 'AppFooter',
        props: [
          ['children', { id: 'Isi kiri, mis. copyright', en: 'Left content, e.g. copyright' }, 'ReactNode', '-'],
          ['extra', { id: 'Isi kanan; turun ke baris bawah bila tempatnya tidak cukup', en: 'Right content; moves below the left content when the row is too narrow' }, 'ReactNode', '-'],
          ...custom('app-footer', ['content', 'extra']),
        ],
      },
      {
        name: 'useAdminLayout()',
        props: [
          ['isMobile', { id: 'Layar di bawah 1024px', en: 'Screen is narrower than 1024px' }, 'boolean', '-'],
          ['collapsed', { id: 'Sidebar desktop sedang tertutup', en: 'Desktop sidebar is collapsed' }, 'boolean', '-'],
          ['mobileOpen', { id: 'Sidebar sedang terbuka di mobile', en: 'Sidebar is open on mobile' }, 'boolean', '-'],
          ['toggle', { id: 'Buka/tutup sidebar (desktop atau mobile)', en: 'Open/close the sidebar (desktop or mobile)' }, '() => void', '-'],
          ['open', { id: 'Buka sidebar', en: 'Open the sidebar' }, '() => void', '-'],
          ['closeMobile', { id: 'Tutup sidebar di mobile', en: 'Close the sidebar on mobile' }, '() => void', '-'],
          ['setCollapsed', { id: 'Atur status tertutup di desktop', en: 'Set the desktop collapsed state' }, '(collapsed) => void', '-'],
          ['animate', { id: 'false tepat setelah dipasang, agar render pertama tidak beranimasi', en: 'false right after mount, so nothing animates on the first render' }, 'boolean', '-'],
          ['siderId', { id: 'id pembungkus sidebar, untuk aria-controls pada tombol menu', en: "id of the element around the sidebar, for the menu button's aria-controls" }, 'string', '-'],
        ],
      },
    ],
  },
  {
    id: 'appsidebar',
    group: 'layout',
    title: 'AppSidebar',
    description: {
      id: 'Sidebar berisi logo, judul aplikasi, dan menu bertingkat. Props menu: items, selectedKeys, openKeys, onClick. Harus dipakai di dalam AdminLayout.',
      en: "A sidebar with a logo, app title, and nested menu. Menu props: items, selectedKeys, openKeys, onClick. Must be used inside AdminLayout.",
    },
    api: [
      {
        name: 'AppSidebar',
        props: [
          ['title', { id: 'Nama aplikasi di atas', en: 'App name at the top' }, 'ReactNode', '-'],
          ['logo', { id: 'URL gambar atau elemen; tanpa logo tampil huruf pertama title', en: 'Image URL or element; without it, the first letter of title is shown' }, 'string | ReactNode', '-'],
          ['href', { id: 'Link logo & judul', en: 'Link of the logo & title' }, 'string', "'#'"],
          ['items', { id: 'Isi menu', en: 'Menu items' }, 'MenuItem[]', '[]'],
          ['selectedKeys', { id: 'Menu terpilih (controlled)', en: 'Selected item (controlled)' }, 'string[]', '-'],
          ['defaultSelectedKeys', { id: 'Menu terpilih saat awal', en: 'Initially selected item' }, 'string[]', '[]'],
          ['openKeys', { id: 'Sub-menu terbuka (controlled)', en: 'Open submenus (controlled)' }, 'string[]', '-'],
          ['defaultOpenKeys', { id: 'Sub-menu terbuka saat awal; default induk menu terpilih', en: 'Initially open submenus; defaults to the parents of the selected item' }, 'string[]', '-'],
          ['onOpenChange', { id: 'Dipanggil saat sub-menu dibuka/ditutup', en: 'Called when a submenu opens/closes' }, '(openKeys) => void', '-'],
          ['onClick', { id: 'Dipanggil saat menu diklik', en: 'Called when an item is clicked' }, '({ key, keyPath, item, domEvent }) => void', '-'],
          ['onSelect', { id: 'Dipanggil saat menu lain terpilih', en: 'Called when another item gets selected' }, '({ key, keyPath, item, selectedKeys }) => void', '-'],
          ['theme', { id: 'dark = selalu gelap, light = ikut tema halaman', en: 'dark = always dark, light = follows the page theme' }, "'dark' | 'light'", "'dark'"],
          ['width', { id: 'Lebar sidebar', en: 'Sidebar width' }, 'number | string', '250'],
          ['collapsedWidth', { id: 'Lebar saat tertutup di desktop; 0 = hilang sepenuhnya', en: 'Width when collapsed on desktop; 0 = fully hidden' }, 'number | string', '72'],
          [
            'menuItemRender',
            {
              id: 'Isi tiap menu di samping ikonnya, mis. teks dengan angka. Link, tombol keyboard, dan klik tetap berjalan seperti biasa',
              en: 'Content of each menu item next to its icon, e.g. text with a count. The link, keyboard keys and clicks keep working as usual',
            },
            '(item: MenuItem, info: { active: boolean; open: boolean; collapsed: boolean; level: number }) => ReactNode',
            '-',
          ],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ menu, loading, empty }', '-'],
          ['loading', { id: 'Tampilkan baris kerangka sebagai ganti menu, mis. selagi menu dimuat dari server', en: 'Shows placeholder rows instead of the menu, e.g. while the menu loads from a server' }, 'boolean', 'false'],
          ...custom('app-sidebar', ['brand', 'logo', 'title', 'menu', 'menu-item', 'icon', 'label', 'extra', 'arrow', 'submenu', 'group', 'group-title', 'divider', 'skeleton', 'empty']),
        ],
      },
      {
        name: 'MenuItem',
        props: [
          ['key', { id: 'Penanda unik', en: 'Unique key' }, 'string', '-'],
          ['label', { id: 'Teks menu', en: 'Item text' }, 'ReactNode', '-'],
          ['icon', { id: 'Ikon, mis. icon: <Gauge />', en: 'Icon, e.g. icon: <Gauge />' }, 'ReactNode', '-'],
          ['children', { id: 'Sub-menu', en: 'Submenu' }, 'MenuItem[]', '-'],
          ['extra', { id: 'Isi di kanan, mis. <Badge count={3} />', en: 'Content on the right, e.g. <Badge count={3} />' }, 'ReactNode', '-'],
          ['disabled', { id: 'Menu tidak bisa diklik', en: 'Item cannot be clicked' }, 'boolean', 'false'],
          [
            'disabledReason',
            {
              id: 'Alasan menu nonaktif: tampil di tooltip saat hover / fokus dan dibacakan pembaca layar. Menu nonaktif dengan alasan tetap bisa dicapai keyboard',
              en: 'Why the item is disabled: shown in a tooltip on hover / focus and read by screen readers. A disabled item with a reason stays reachable by keyboard',
            },
            'ReactNode',
            '-',
          ],
          ['href', { id: 'Alamat link; tanpa href, menu berupa tombol dan klik tidak berpindah halaman', en: 'Link URL; without it, the item is a button and clicking does not navigate' }, 'string', '-'],
          ['type', { id: "'group' = grup berjudul berisi children, 'divider' = garis", en: "'group' = titled group with children, 'divider' = line" }, "'group' | 'divider'", '-'],
        ],
      },
    ],
  },
  {
    id: 'appheader',
    group: 'layout',
    title: 'AppHeader',
    description: {
      id: 'Navbar atas berisi tombol sidebar, menu link, tombol aksi (mis. notifikasi), tombol layar penuh, dan menu user. Harus dipakai di dalam AdminLayout.',
      en: 'The top navbar with the sidebar toggle, menu links, action buttons (e.g. notifications), a fullscreen button, and the user menu. Must be used inside AdminLayout.',
    },
    api: [
      {
        name: 'AppHeader',
        props: [
          [
            'menuItems',
            {
              id: 'Link di kiri. Di bawah md pindah ke tombol "Link lainnya"; di sana onClick menerima event item menu, dan e.preventDefault() mencegah pindah ke href (mis. untuk router)',
              en: 'Links on the left. Below md they move into a "More links" button; there onClick gets the menu item\'s event, and e.preventDefault() stops the jump to href (e.g. for a router)',
            },
            '{ key, label, href?, onClick? }[]',
            '[]',
          ],
          ['selectedKeys', { id: 'menuItems yang ditandai aktif', en: 'menuItems marked as current' }, 'string[]', '[]'],
          ['actions', { id: 'Tombol ikon di kanan, mis. notifikasi', en: 'Icon buttons on the right, e.g. notifications' }, 'HeaderAction[]', '[]'],
          ['user', { id: 'Data user; tanpa user, menu user tidak tampil', en: 'User data; without it there is no user menu' }, '{ name, src?, description? }', '-'],
          ['userMenu', { id: 'Isi dropdown user, bentuk menu Dropdown', en: "User dropdown content, Dropdown menu shape" }, '{ items, onClick? }', '-'],
          ['showFullscreen', { id: 'Tampilkan tombol layar penuh', en: 'Show the fullscreen button' }, 'boolean', 'true'],
          ['theme', { id: 'Tema sekarang, untuk tombol terang / gelap', en: 'Current theme, for the light / dark button' }, "'light' | 'dark'", "'light'"],
          [
            'onThemeChange',
            {
              id: 'Menampilkan tombol bulan / matahari di samping layar penuh; teruskan nilainya ke theme milik AdminLayout (dan simpan bila perlu)',
              en: "Shows a moon / sun button next to fullscreen; pass the value on to AdminLayout's theme (and save it if needed)",
            },
            "(theme: 'light' | 'dark') => void",
            '-',
          ],
          [
            'themeTransition',
            {
              id: 'Animasi tombol terang / gelap: tampilan baru menyebar berbentuk lingkaran dari tombol (butuh onThemeChange yang mengubah state React; browser tanpa View Transitions atau "kurangi gerakan" langsung berganti)',
              en: 'Animate the light / dark button: the new look spreads in a circle from it (needs onThemeChange to update React state; browsers without View Transitions, or "reduce motion", switch at once)',
            },
            'boolean',
            'true',
          ],
          ['children', { id: 'Isi bebas di kanan sebelum actions, mis. kotak pencarian', en: 'Free content on the right before the actions, e.g. a search box' }, 'ReactNode', '-'],
          [
            'subHeader',
            {
              id: 'Baris kedua di bawah header untuk isi apa saja, mis. Breadcrumb, judul halaman, Tabs, atau filter; ikut menempel di atas bersama header saat halaman digulir. Baris utama tetap setinggi semula',
              en: 'A second row under the header for anything, e.g. a Breadcrumb, the page title, Tabs or filters; it stays in view with the header while the page scrolls. The main row keeps its height',
            },
            'ReactNode',
            '-',
          ],
          ['menuItemRender', { id: 'Isi tiap link menuItems; link dan kliknya tetap berjalan', en: 'Content of each menuItems link; the link and its click keep working' }, '(item: { key: string; label: ReactNode }, info: { active: boolean }) => ReactNode', '-'],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ toggleSidebar, toggleFullscreen, exitFullscreen, switchToLight, switchToDark, badgeNew, userMenu: (name) => string, nav, moreLinks }', '-'],
          ...custom('app-header', ['bar', 'toggle', 'menu', 'menu-item', 'more', 'actions', 'action', 'user', 'sub']),
          [
            '(parts)',
            { id: 'bar dan sub hanya ada bila subHeader diisi: bar = baris utama, sub = baris kedua', en: 'bar and sub exist only with a subHeader: bar = the main row, sub = the second row' },
            '-',
            '-',
          ],
        ],
      },
      {
        name: 'HeaderAction',
        props: [
          ['key', { id: 'Penanda unik', en: 'Unique key' }, 'string', '-'],
          ['icon', { id: 'Ikon, mis. <Bell />', en: 'Icon, e.g. <Bell />' }, 'ReactNode', '-'],
          ['title', { id: 'Nama tombol, tampil sebagai tooltip', en: 'Button name, shown as a tooltip' }, 'string', '-'],
          [
            'badge',
            {
              id: 'Props Badge, mis. { count: 5 } atau { dot: true }. Ikut dibacakan bersama nama tombol: "Notifikasi, 5" atau "Notifikasi, ada yang baru"',
              en: 'Badge props, e.g. { count: 5 } or { dot: true }. Read together with the button name: "Notifications, 5" or "Notifications, new"',
            },
            'BadgeProps',
            '-',
          ],
          ['onClick', { id: 'Dipanggil saat diklik', en: 'Called when clicked' }, '() => void', '-'],
          ['href', { id: 'Jadikan link', en: 'Turns it into a link' }, 'string', '-'],
        ],
      },
      {
        name: 'userMenu.items[]',
        props: [
          ['key', { id: 'Penanda unik, dikirim ke onClick', en: 'Unique key, passed to onClick' }, 'string', '-'],
          ['label', { id: 'Teks menu', en: 'Item text' }, 'ReactNode', '-'],
          ['icon', { id: 'Ikon', en: 'Icon' }, 'ReactNode', '-'],
          ['extra', { id: 'Teks kecil di kanan, mis. shortcut', en: 'Small text on the right, e.g. a shortcut' }, 'ReactNode', '-'],
          ['danger', { id: 'Warna merah, hanya untuk aksi yang menghapus data, mis. Hapus akun (bukan Keluar)', en: 'Red color, only for actions that delete data, e.g. Delete account (not Sign out)' }, 'boolean', 'false'],
          ['disabled', { id: 'Tidak bisa diklik', en: 'Cannot be clicked' }, 'boolean', 'false'],
          ['disabledReason', { id: 'Alasan item nonaktif: teks kecil di bawah item, juga dibacakan pembaca layar', en: 'Why the item is disabled: small text under it, also read by screen readers' }, 'ReactNode', '-'],
          ['type', { id: "'divider' untuk garis pemisah, 'group' untuk grup berjudul", en: "'divider' for a separator line, 'group' for a titled group" }, "'divider' | 'group'", '-'],
          ['onClick', { id: 'Dipanggil saat item ini diklik', en: 'Called when this item is clicked' }, '({ key, keyPath, domEvent }) => void', '-'],
        ],
      },
    ],
  },
  {
    id: 'anchor',
    group: 'navigation',
    title: 'Anchor',
    description: {
      id: 'Daftar link ke bagian-bagian halaman yang panjang ("Di halaman ini"): bagian yang sedang dibaca ditandai saat halaman digulir, dan klik link menggulir ke bagiannya dengan halus. Untuk form panjang, halaman detail, kebijakan, atau halaman bantuan. Vertikal di samping isi atau horizontal di atasnya. Setelah link dipakai, fokus pindah ke bagian tujuan, jadi Tab berikutnya lanjut di bagian itu dan pembaca layar menyebut isinya. Tanpa link, Anchor tidak menampilkan apa pun. Link ke id yang tidak ada di halaman memberi peringatan di konsol. Bila header menempel di atas halaman, beri juga scroll-padding-top setinggi header pada halaman agar field yang difokus tidak tertutup.',
      en: 'Links to the sections of a long page ("On this page"): the section being read is marked while the page scrolls, and a click scrolls smoothly to its section. For long forms, detail pages, policies, or help pages. Vertical beside the content or horizontal above it. After a link is used, focus moves to its section, so the next Tab goes on inside it and screen readers read it out. With no links, Anchor shows nothing. A link to an id that is not on the page warns in the console. With a sticky header at the top of the page, also give the page a scroll-padding-top of the header height so a focused field is not hidden.',
    },
    api: [
      {
        name: 'Anchor',
        props: [
          ['items', { id: 'Link: href "#id" bagian di halaman ini, title, children untuk sub-link. Href lain (mis. "/bantuan") tetap jadi link biasa', en: 'Links: href "#id" of a section on this page, title, children for sub-links. Other hrefs (e.g. "/help") stay plain links' }, '{ key?, href, title, children? }[]', '-'],
          ['direction', { id: 'vertical = daftar dengan garis di kiri, di samping isi; horizontal = satu baris di atas isi (tanpa sub-link)', en: 'vertical = a list with a rail on the left, beside the content; horizontal = one row above the content (no sub-links)' }, "'vertical' | 'horizontal'", "'vertical'"],
          ['affix', { id: 'Tetap terlihat saat halaman digulir (position: sticky). Daftar vertikal yang panjang setinggi layar paling banyak dan bergulir sendiri, jadi tetap terjangkau saat di-zoom', en: 'Stays in view while the page scrolls (position: sticky). A long vertical list is at most as tall as the screen and scrolls by itself, so it stays reachable when zoomed in' }, 'boolean', 'true'],
          [
            'offsetTop',
            {
              id: 'Jarak dari atas saat menempel, mis. tinggi header yang menempel (px). Di Web Components, Vue, dan Blazor namanya affixTop / affix-top, karena offsetTop adalah properti bawaan elemen',
              en: 'Distance from the top while affixed, e.g. the height of a sticky header (px). In Web Components, Vue and Blazor it is affixTop / affix-top, because offsetTop is a built-in element property',
            },
            'number',
            '0',
          ],
          ['targetOffset', { id: 'Ruang di atas bagian setelah diklik, dan batas sebuah bagian dianggap sudah dibaca (px)', en: 'Room above a section after a click, and where a section counts as reached (px)' }, 'number', 'offsetTop'],
          ['bounds', { id: 'Kelonggaran tambahan untuk batas itu (px)', en: 'Extra margin for that line (px)' }, 'number', '5'],
          ['getContainer', { id: 'Area gulir yang berisi bagian-bagiannya. Di Web Components, Vue, dan Blazor: container berisi selector CSS', en: 'The scroll area holding the sections. In Web Components, Vue and Blazor: container holds a CSS selector' }, '() => HTMLElement | Window', '() => window'],
          ['getCurrentAnchor', { id: 'Mengubah link yang aktif, mis. agar selalu ada yang ditandai', en: 'Change the active link, e.g. so one is always marked' }, '(activeHref) => string', '-'],
          ['onClick', { id: 'Link diklik; e.preventDefault() membatalkan guliran (Web Components: event navigate yang bisa dibatalkan)', en: 'A link was clicked; e.preventDefault() stops the scroll (Web Components: the cancelable navigate event)' }, '(e, { href, title }) => void', '-'],
          ['onChange', { id: 'Link yang aktif berubah', en: 'The active link changed' }, '(activeHref) => void', '-'],
          ['replace', { id: 'Mengganti entri riwayat browser, bukan menambah. Klik link yang sudah ada di alamat tidak menambah entri', en: 'Replace the browser history entry instead of adding one. Clicking the link already in the address adds no entry' }, 'boolean', 'false'],
          ['updateHash', { id: 'Menulis link ke alamat halaman, dan mengikutinya: bagian di alamat saat halaman dibuka, serta setelah Back / Forward, digulir ke sana (dengan targetOffset). Matikan untuk aplikasi yang router-nya memakai hash (#/halaman)', en: 'Write the link to the address bar, and follow it: the section in the address on page load and after Back / Forward is scrolled to (with targetOffset). Turn off for apps whose router uses the hash (#/page)' }, 'boolean', 'true'],
          ['locale', { id: 'Teks: label (nama navigasi untuk pembaca layar)', en: 'Texts: label (the navigation name for screen readers)' }, 'object', '-'],
          ...custom('anchor', ['list', 'item', 'link']),
        ],
      },
    ],
  },
  {
    id: 'tabs',
    group: 'navigation',
    title: 'Tabs',
    description: {
      id: 'Membagi isi menjadi beberapa tab. Saat tab berganti, garis (line) atau latar tab aktif (pills, segmented) bergeser ke tab yang dipilih.',
      en: "Splits content into tabs. When the tab changes, the line (line) or the active background (pills, segmented) slides to the chosen tab.",
    },
    api: [
      {
        name: 'Tabs',
        props: [
          ['items', { id: 'Daftar tab', en: 'Tab list' }, 'TabItem[]', '[]'],
          ['activeKey / defaultActiveKey', { id: 'Tab aktif (controlled / awal)', en: 'Active tab (controlled / initial)' }, 'string', 'first tab'],
          ['onChange', { id: 'Dipanggil saat tab berganti', en: 'Called when the tab changes' }, '(key) => void', '-'],
          [
            'type',
            {
              id: 'Gaya tab: pills (latar membulat di tab aktif), line (garis bawah di tab aktif), card, editable-card, segmented (tab dalam satu jalur abu, tab aktif terangkat)',
              en: 'Tab style: pills (rounded background on the active tab), line (underline under the active tab), card, editable-card, segmented (tabs in one grey track, the active one raised)',
            },
            "'pills' | 'line' | 'card' | 'editable-card' | 'segmented'",
            "'pills'",
          ],
          ['size', { id: 'Ukuran', en: 'Size' }, "'large' | 'middle' | 'small'", "'middle'"],
          ['tabPosition', { id: 'Posisi bar tab', en: 'Tab bar position' }, "'top' | 'bottom' | 'left' | 'right'", "'top'"],
          ['centered', { id: 'Tab di tengah', en: 'Center the tabs' }, 'boolean', 'false'],
          ['tabBarExtraContent', { id: 'Isi di ujung bar', en: 'Content at the end of the bar' }, 'ReactNode | { left?, right? }', '-'],
          [
            'onEdit',
            {
              id: 'editable-card: tombol + atau × diklik, atau tombol Delete ditekan pada tab yang difokus. Kembalikan false pada remove untuk membatalkan penutupan. Menutup tab aktif pindah ke tab berikutnya; fokus pindah ke tab yang kini aktif (atau tombol + bila tak ada tab tersisa)',
              en: 'editable-card: + or × clicked, or Delete pressed on the focused tab. Return false on remove to cancel the close. Closing the active tab moves to the next one; focus moves to the tab now active (or the + button when no tab is left)',
            },
            "(key, 'add' | 'remove') => void | boolean",
            '-',
          ],
          ['hideAdd', { id: 'Sembunyikan tombol +', en: 'Hide the + button' }, 'boolean', 'false'],
          [
            'destroyOnHidden',
            {
              id: 'Hapus isi tab yang tidak aktif (default: tab yang pernah dibuka tetap tersimpan); destroyInactiveTabPane juga bisa. Perhatian: di React isian di tab yang dihapus hilang kecuali disimpan di state aplikasi; <eui-tabs> menyimpan isinya dan mengembalikannya',
              en: 'Unmount inactive panes (default: visited panes stay mounted); destroyInactiveTabPane works too. Note: in React what was typed in an unmounted pane is lost unless kept in app state; <eui-tabs> keeps the content and puts it back',
            },
            'boolean',
            'false',
          ],
          [
            'tabRender',
            {
              id: 'Isi tombol tab, menggantikan ikon + label (tombolnya sendiri, keyboard, dan aksesibilitas tetap)',
              en: 'Content of a tab button in place of icon + label (the button itself, keyboard and accessibility stay)',
            },
            '(item, { active, disabled }) => ReactNode',
            '-',
          ],
          [
            'indicator',
            {
              id: 'Garis tab aktif (type line): false menyembunyikannya; size memendekkannya (angka px, atau fungsi dari panjang penuh), align menaruhnya di awal, tengah, atau akhir tab. Type pills / segmented: false mematikan latar yang bergeser (tab aktif memakai latarnya sendiri)',
              en: 'Active line (line type): false hides it; size shortens it (px, or a function of the full length), align puts it at the start, center or end of the tab. Pills / segmented type: false turns off the sliding background (the active tab gets its own)',
            },
            "false | { size?: number | ((full) => number), align?: 'start' | 'center' | 'end' }",
            '-',
          ],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ close, tab, add, scrollBack, scrollForward, error, dirty }', '-'],
          ...custom('tabs', ['nav', 'list', 'item', 'tab', 'indicator', 'extra', 'add', 'remove', 'scroll', 'status', 'panels', 'panel']),
          [
            '(parts)',
            {
              id: 'nav = seluruh bar tab, list = deretan tab (role="tablist"), item = kotak satu tab beserta tombol ×, tab = tombol tab, scroll = tombol panah saat tab tidak muat, status = titik tanda status, panels = wadah semua panel. Tab aktif dan kotaknya bertanda aria-selected / data-active, jadi class seperti aria-selected:text-danger atau data-active:bg-page langsung berlaku',
              en: 'nav = the whole tab bar, list = the row of tabs (role="tablist"), item = the box of one tab with its × button, tab = the tab button, scroll = the arrow buttons when the tabs do not fit, status = the status dot, panels = the holder of all panels. The active tab and its box carry aria-selected / data-active, so classes like aria-selected:text-danger or data-active:bg-page just work',
            },
            '-',
            '-',
          ],
        ],
      },
      {
        name: 'TabItem',
        props: [
          ['key', { id: 'Penanda unik', en: 'Unique key' }, 'string', '-'],
          ['label', { id: 'Judul tab', en: 'Tab title' }, 'ReactNode', '-'],
          ['children', { id: 'Isi tab', en: 'Tab content' }, 'ReactNode', '-'],
          ['icon', { id: 'Ikon', en: 'Icon' }, 'ReactNode', '-'],
          ['disabled', { id: 'Tab tidak bisa dipilih (tetap terbaca pembaca layar)', en: 'Tab cannot be selected (screen readers still read it)' }, 'boolean', 'false'],
          ['disabledReason', { id: 'Alasan tab nonaktif: muncul saat kursor di atas tab dan dibacakan pembaca layar', en: 'Why the tab is disabled: shown on hover and read by screen readers' }, 'string', '-'],
          ['status', { id: "Tanda isi panel: 'error' (titik merah, ada kesalahan) atau 'dirty' (titik kuning, ada perubahan belum disimpan); ikut dibacakan pembaca layar", en: "Mark for the panel's content: 'error' (red dot, has errors) or 'dirty' (amber dot, unsaved changes); read by screen readers too" }, "'error' | 'dirty'", '-'],
          ['labelText', { id: 'Teks polos label, untuk nama tombol × bila label bukan teks', en: 'Plain text of the label, for the × name when label is not text' }, 'string', '-'],
          ['closable', { id: 'editable-card: tampilkan × (tombol Delete juga menutup tab yang difokus)', en: 'editable-card: show × (the Delete key closes the focused tab too)' }, 'boolean', 'true'],
          ['className / style', { id: 'Class / style tambahan untuk tombol tab ini saja', en: 'Extra class / style for this tab button only' }, 'string / React.CSSProperties', '-'],
          ['classNames / styles', { id: 'Class / style untuk tab dan panel milik tab ini saja', en: 'Class / style for this tab and its panel only' }, "Partial<Record<'tab' | 'panel', string>> / Partial<Record<'tab' | 'panel', React.CSSProperties>>", '-'],
        ],
      },
    ],
  },
  {
    id: 'dropdown',
    group: 'navigation',
    title: 'Dropdown',
    description: {
      id: 'Menu yang muncul dari sebuah tombol atau area, untuk daftar aksi.',
      en: "A menu that pops out of a button or area, for lists of actions.",
    },
    api: [
      {
        name: 'Dropdown',
        props: [
          ['menu', { id: 'Isi menu', en: 'Menu content' }, '{ items, onClick?, selectable?, selectedKeys?, defaultSelectedKeys?, onSelect? }', '-'],
          ['trigger', { id: "Cara membuka. Untuk menu aksi pakai ['click']: hover sulit di layar sentuh dan mudah terbuka tanpa sengaja. Keyboard selalu bisa (Enter / Spasi / panah bawah)", en: "How it opens. Use ['click'] for action menus: hover is hard on touch screens and opens by accident. The keyboard always works (Enter / Space / ArrowDown)" }, "('hover' | 'click' | 'contextMenu')[]", "['hover']"],
          ['placement', { id: 'Posisi menu; pindah otomatis bila tidak muat', en: 'Menu position; flips when it does not fit' }, "'bottomLeft' | 'bottom' | 'bottomRight' | 'topLeft' | 'top' | 'topRight'", "'bottomLeft'"],
          ['arrow', { id: 'Panah kecil ke arah tombol', en: 'Small pointer to the trigger' }, 'boolean', 'false'],
          ['open / onOpenChange', { id: 'Status terbuka (controlled)', en: 'Open state (controlled)' }, 'boolean / (open) => void', '-'],
          ['popupRender', { id: 'Bungkus atau ganti isi menu (dropdownRender juga bisa)', en: 'Wrap or replace the menu (dropdownRender works too)' }, '(menuNode) => ReactNode', '-'],
          ['disabled', { id: 'Nonaktif', en: 'Disabled' }, 'boolean', 'false'],
          ['popupClassName', { id: 'Class untuk kotak menu yang muncul (sama dengan classNames.popup)', en: 'Class for the popup box (same as classNames.popup)' }, 'string', '-'],
          ...custom('dropdown', ['popup', 'arrow', 'menu', 'item', 'label', 'extra', 'divider', 'group', 'group-title', 'disabled-reason']),
          ['children', { id: 'Elemen pemicu', en: 'Trigger element' }, 'ReactNode', '-'],
        ],
      },
      {
        name: 'menu.items[]',
        props: [
          ['key', { id: 'Penanda unik', en: 'Unique key' }, 'string', '-'],
          ['label', { id: 'Teks', en: 'Text' }, 'ReactNode', '-'],
          ['icon', { id: 'Ikon', en: 'Icon' }, 'ReactNode', '-'],
          ['extra', { id: 'Teks kecil di kanan, mis. shortcut', en: 'Small text on the right, e.g. a shortcut' }, 'ReactNode', '-'],
          ['danger / disabled', { id: 'Merah / tidak bisa diklik. Taruh item berbahaya (hapus, batalkan) paling bawah setelah divider; konfirmasi atau "urungkan" dibuat oleh pemanggil di onClick', en: 'Red / not clickable. Put dangerous items (delete, cancel) last, after a divider; the caller adds a confirmation or undo in onClick' }, 'boolean', 'false'],
          ['disabledReason', { id: 'Alasan item nonaktif: teks kecil di bawah item, juga dibacakan pembaca layar (aria-describedby)', en: 'Why the item is disabled: small text under it, also read by screen readers (aria-describedby)' }, 'ReactNode', '-'],
          ['children', { id: 'Sub-menu', en: 'Submenu' }, 'MenuItem[]', '-'],
          ['type', { id: "'divider' = garis, 'group' = grup berjudul", en: "'divider' = line, 'group' = titled group" }, "'divider' | 'group'", '-'],
          ['onClick', { id: 'Dipanggil saat item ini diklik', en: 'Called when this item is clicked' }, '({ key, keyPath, domEvent }) => void', '-'],
        ],
      },
      {
        name: 'Dropdown.Button',
        props: [
          ['onClick', { id: 'Tombol utama diklik', en: 'Main button clicked' }, '(e) => void', '-'],
          ['menu / trigger / placement', { id: 'Sama seperti Dropdown', en: 'Same as Dropdown' }, '-', "trigger ['click'], placement 'bottomRight'"],
          ['type / danger / size / disabled / loading', { id: 'Sama seperti Button', en: 'Same as Button' }, '-', '-'],
          ['icon', { id: 'Ikon tombol panah', en: 'Arrow button icon' }, 'ReactNode', '<ChevronDown />'],
          ['locale', { id: 'Teks: more (nama tombol panah untuk pembaca layar)', en: 'Texts: more (name of the arrow button for screen readers)' }, 'object', "{ more: 'More actions' }"],
          ['...', { id: 'Props lain sama seperti Dropdown (arrow, open / onOpenChange, popupRender, popupClassName, ...)', en: 'Other props same as Dropdown (arrow, open / onOpenChange, popupRender, popupClassName, ...)' }, '-', '-'],
        ],
      },
    ],
  },
  {
    id: 'breadcrumb',
    group: 'navigation',
    title: 'Breadcrumb',
    description: {
      id: 'Jejak lokasi halaman saat ini dalam struktur aplikasi. AdminLayout memakai komponen ini.',
      en: "Shows where the current page sits in the app. AdminLayout uses this component.",
    },
    api: [
      {
        name: 'Breadcrumb',
        props: [
          ['items', { id: 'Daftar jejak', en: 'Trail items' }, 'BreadcrumbItem[]', '[]'],
          ['separator', { id: 'Tanda pemisah', en: 'Divider' }, 'ReactNode', { id: 'chevron kecil (›)', en: 'small chevron (›)' }],
          ['itemRender', { id: 'Tampilan item kustom, mis. link router', en: 'Custom item rendering, e.g. router links' }, '(item, params, items, paths) => ReactNode', '-'],
          ['params', { id: 'Diteruskan ke itemRender', en: 'Passed to itemRender' }, 'object', '{}'],
          ['maxItems', { id: 'Jejak terpanjang yang tampil; lebihnya dilipat jadi tombol "…" yang menampilkan semuanya lagi (item pertama dan maxItems - 1 item terakhir tetap tampil)', en: 'Longest trail shown; beyond it the middle folds into a "…" button that shows it all again (the first item and the last maxItems - 1 stay)' }, 'number', { id: 'tanpa batas', en: 'no limit' }],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ label, menu, expand }', '-'],
          ...custom('breadcrumb', ['list', 'item', 'link', 'current', 'text', 'separator']),
        ],
      },
      {
        name: 'BreadcrumbItem',
        props: [
          ['title', { id: 'Teks, boleh berisi ikon', en: 'Text, may contain an icon' }, 'ReactNode', '-'],
          ['href', { id: 'Alamat link', en: 'Link URL' }, 'string', '-'],
          ['path', { id: 'Potongan alamat; digabung dengan item sebelumnya', en: 'Path segment; joined with the previous items' }, 'string', '-'],
          ['onClick', { id: 'Dipanggil saat diklik', en: 'Called when clicked' }, '(e) => void', '-'],
          ['menu', { id: 'Menu dropdown halaman sejenis (bentuk menu Dropdown). Tanpa href: judulnya jadi tombol yang membuka menu (klik / ketuk, Enter, Spasi, Panah Bawah). Dengan href: link tetap, menu lewat tombol chevron di sebelahnya', en: 'Dropdown menu of sibling pages (Dropdown menu shape). Without href: the title is a button that opens it (click / tap, Enter, Space, ArrowDown). With href: the link stays, the menu opens from a chevron button next to it' }, '{ items, onClick? }', '-'],
          ['separator', { id: 'Pemisah khusus setelah item ini', en: 'Custom divider after this item' }, 'ReactNode', '-'],
        ],
      },
    ],
  },
  {
    id: 'pagination',
    group: 'navigation',
    title: 'Pagination',
    description: {
      id: 'Navigasi halaman untuk data yang panjang. Table memakai komponen ini untuk prop pagination.',
      en: "Page navigation for long lists. Table uses this component for its pagination prop.",
    },
    api: [
      {
        name: 'Pagination',
        props: [
          ['current / defaultCurrent', { id: 'Halaman aktif (controlled / awal)', en: 'Current page (controlled / initial)' }, 'number', '1'],
          ['pageSize / defaultPageSize', { id: 'Jumlah per halaman', en: 'Items per page' }, 'number', '10'],
          ['total', { id: 'Jumlah seluruh data', en: 'Total number of items' }, 'number', '0'],
          ['onChange', { id: 'Dipanggil saat halaman atau jumlah per halaman berubah', en: 'Called when the page or page size changes' }, '(page, pageSize) => void', '-'],
          ['onShowSizeChange', { id: 'Dipanggil saat jumlah per halaman berubah', en: 'Called when the page size changes' }, '(current, size) => void', '-'],
          ['showSizeChanger', { id: 'Pilihan jumlah per halaman', en: 'Page size select' }, 'boolean', 'total > 50'],
          ['pageSizeOptions', { id: 'Pilihan jumlah per halaman', en: 'Page size options' }, 'number[]', '[10, 20, 50, 100]'],
          ['showQuickJumper', { id: 'Kotak "Ke halaman" untuk lompat halaman; pindah dengan Enter, halaman yang tidak ada menampilkan pesan', en: '"Go to" box to jump to a page; Enter jumps, a page that does not exist shows a message' }, 'boolean', 'false'],
          ['showTotal', { id: 'Teks jumlah data; true = teks locale "1–10 dari 230"', en: 'Item count text; true = the locale\'s "1–10 of 230"' }, 'boolean | (total, [from, to]) => ReactNode', '-'],
          ['simple', { id: 'Versi ringkas "< 3 / 12 >"', en: 'Compact "< 3 / 12 >" version' }, 'boolean', 'false'],
          [
            'variant',
            {
              id: 'Tampilan: outlined = nomor dalam kotak membulat, halaman aktif bergaris; pills = nomor bulat, halaman aktif terisi; minimal = "Page 3 of 12" dengan tombol Previous/Next berlabel',
              en: 'Look: outlined = numbers in rounded squares, current page outlined; pills = round numbers, current page filled; minimal = "Page 3 of 12" with labelled Previous / Next buttons',
            },
            "'outlined' | 'pills' | 'minimal'",
            "'outlined'",
          ],
          ['size', { id: 'Ukuran', en: 'Size' }, "'default' | 'small'", "'default'"],
          ['align', { id: 'Posisi', en: 'Alignment' }, "'start' | 'center' | 'end'", "'end'"],
          ['hideOnSinglePage', { id: 'Sembunyikan bila hanya satu halaman', en: 'Hide when there is only one page' }, 'boolean', 'false'],
          ['disabled', { id: 'Nonaktif', en: 'Disabled' }, 'boolean', 'false'],
          ['locale', { id: 'Ganti teks bawaan', en: 'Override built-in texts' }, '{ itemsPerPage, pageSize, jumpTo, prevPage, nextPage, prev5, next5, prevText, nextText, pageOf, ariaLabel, pageLabel, totalText, jumpInvalid }', '-'],
          [
            'itemRender',
            {
              id: 'Ganti tampilan tombol: nomor halaman, tombol sebelum / berikut, dan tombol lompat 5 halaman. Kembalikan originalElement untuk memakai tombol bawaan',
              en: 'Replace a button: page numbers, previous / next, and the jump-5-pages buttons. Return originalElement to keep the built-in one',
            },
            "(page: number, type: 'page' | 'prev' | 'next' | 'jump-prev' | 'jump-next', originalElement: ReactNode) => ReactNode",
            '-',
          ],
          ...custom('pagination', ['total', 'prev', 'next', 'item', 'item-active', 'jump', 'simple', 'page-of', 'size-changer', 'quick-jumper']),
        ],
      },
    ],
  },
  {
    id: 'tooltip',
    group: 'feedback',
    title: 'Tooltip',
    description: {
      id: 'Petunjuk kecil saat kursor diarahkan atau elemen difokus.',
      en: "A small hint on hover or keyboard focus.",
    },
    api: [
      {
        name: 'Tooltip',
        props: [
          ['title', { id: 'Isi petunjuk; kosong = tidak tampil', en: 'Hint content; empty = not shown' }, 'ReactNode', '-'],
          ['placement', { id: '12 posisi; pindah otomatis bila tidak muat', en: '12 positions; flips when it does not fit' }, "'top' | 'topLeft' | 'topRight' | 'bottom...' | 'left...' | 'right...'", "'top'"],
          ['trigger', { id: 'Cara membuka (hover juga membuka saat fokus keyboard)', en: 'How it opens (hover also opens on keyboard focus)' }, "'hover' | 'focus' | 'click' | array", "'hover'"],
          ['open / onOpenChange', { id: 'Status terbuka (controlled)', en: 'Open state (controlled)' }, 'boolean / (open) => void', '-'],
          ['color', { id: 'Nama warna tema atau warna CSS; warna hex yang terang mendapat teks gelap', en: 'Theme color name or any CSS color; a light hex color gets dark text' }, 'string', '-'],
          ['arrow', { id: 'Tampilkan panah', en: 'Show the arrow' }, 'boolean', 'true'],
          ['mouseEnterDelay / mouseLeaveDelay', { id: 'Jeda muncul / hilang (detik)', en: 'Show / hide delay (seconds)' }, 'number', '0.1'],
          [
            'children',
            {
              id: 'Elemen yang diberi petunjuk; sebaiknya bisa difokus (tombol, tautan, atau tabIndex={0}). Elemen nonaktif yang tidak bisa difokus dibungkus kotak yang bisa difokus dengan Tab dan dibacakan petunjuknya. Tanpa elemen yang bisa difokus muncul peringatan di console saat pengembangan. Petunjuk hanya tertaut selama terbuka dan tidak muncul di layar sentuh sebelum diketuk: jangan taruh info penting hanya di tooltip',
              en: 'The element the hint belongs to; it should take focus (a button, link, or tabIndex={0}). A disabled element that cannot take focus is wrapped in a box that Tab reaches and that is described by the hint. With nothing focusable a console warning shows in development. The hint is linked only while open and does not show on touch screens before a tap: never put important information only in a tooltip',
            },
            'ReactNode',
            '-',
          ],
          ...custom('tooltip', ['arrow']),
          ['popupClassName / popupStyle', { id: 'Nama lain untuk className / style: keduanya mengenai gelembung petunjuk (juga classNames.popup)', en: 'Other names for className / style: both style the hint bubble (so does classNames.popup)' }, 'string / React.CSSProperties', '-'],
        ],
      },
    ],
  },
  {
    id: 'popover',
    group: 'feedback',
    title: 'Popover',
    description: {
      id: 'Kartu kecil berisi judul dan konten bebas, muncul di samping elemen.',
      en: "A small card with a title and any content, shown next to an element.",
    },
    api: [
      {
        name: 'Popover',
        props: [
          ['title', { id: 'Judul', en: 'Title' }, 'ReactNode', '-'],
          ['content', { id: 'Isi', en: 'Content' }, 'ReactNode', '-'],
          ['trigger', { id: "Cara membuka. Hover (bawaan, juga terbuka saat fokus) untuk teks saja; isi yang bisa diklik (tautan, tombol) pakai 'click'", en: "How it opens. Hover (the default, also opens on focus) for text only; clickable content (links, buttons) needs 'click'" }, "'hover' | 'focus' | 'click' | array", "'hover'"],
          ['placement / open / onOpenChange / arrow / mouseEnterDelay / mouseLeaveDelay', { id: 'Sama seperti Tooltip', en: 'Same as Tooltip' }, '-', '-'],
          ...custom('popover', ['arrow', 'title', 'content']),
          ['popupClassName / popupStyle', { id: 'Nama lain untuk className / style: keduanya mengenai kartu yang muncul (juga classNames.popup)', en: 'Other names for className / style: both style the popup card (so does classNames.popup)' }, 'string / React.CSSProperties', '-'],
        ],
      },
      {
        name: 'Accessibility',
        props: [
          ['role', { id: "trigger 'click' atau isi yang bisa difokus: kartu role=\"dialog\" bernama dari title (tanpa title beri aria-label); elemen pemicu mendapat aria-haspopup, aria-expanded dan aria-controls. Hanya teks dengan hover / focus: role=\"tooltip\" yang menjelaskan pemicu (aria-describedby)", en: "trigger 'click' or focusable content: the card is role=\"dialog\" named by its title (without a title pass aria-label); the trigger gets aria-haspopup, aria-expanded and aria-controls. Text only with hover / focus: role=\"tooltip\" describing the trigger (aria-describedby)" }, '-', '-'],
          ['Focus', { id: 'Klik atau Enter / Spasi pada pemicu memindahkan fokus ke elemen pertama di kartu; saat kartu tertutup dengan fokus di dalamnya, fokus kembali ke pemicu', en: 'A click or Enter / Space on the trigger moves focus to the first element of the card; when the card closes with focus inside, focus goes back to the trigger' }, '-', '-'],
          ['Tab', { id: 'Kartu ditaruh di ujung halaman, tetapi Tab dari pemicu yang terbuka masuk ke kartu; Tab dari elemen terakhir lanjut ke elemen sesudah pemicu, Shift+Tab dari elemen pertama kembali ke pemicu', en: 'The card sits at the end of the page, but Tab from an open trigger moves into it; Tab from its last element goes on to the element after the trigger, Shift+Tab from its first element goes back to the trigger' }, '-', '-'],
          ['Esc / outside click', { id: 'Esc menutup kartu teratas saja (juga di dalam Modal); klik di luar menutup kartu click', en: 'Esc closes the top card only (also inside a Modal); a click outside closes a click card' }, '-', '-'],
          ['Long content', { id: 'Isi yang lebih tinggi dari layar bisa digulir di dalam kartu', en: 'Content taller than the screen scrolls inside the card' }, '-', '-'],
          ['Warning', { id: 'Mode hover saja dengan tautan atau tombol di dalam memunculkan peringatan di console saat pengembangan', en: 'Hover-only mode with links or buttons inside warns in the console during development' }, '-', '-'],
        ],
      },
    ],
  },
  {
    id: 'popconfirm',
    group: 'feedback',
    title: 'Popconfirm',
    description: {
      id: 'Konfirmasi singkat yang muncul di samping tombol saat diklik.',
      en: "A quick confirmation that pops up next to a button on click.",
    },
    api: [
      {
        name: 'Popconfirm',
        props: [
          ['title / description', { id: 'Pertanyaan dan penjelasan', en: 'Question and explanation' }, 'ReactNode', '-'],
          ['onConfirm', { id: 'OK diklik; Promise = tombol berputar sampai selesai. Promise ditolak (atau error) = popup tetap terbuka dengan pesan galat (isi Error-nya, atau teks locale "failed") dan OK bisa ditekan lagi', en: 'OK clicked; a Promise spins the button until it settles. A rejected Promise (or a throw) keeps the bubble open with an error message (its Error text, or the locale "failed" text) and OK can be pressed again' }, '(e) => void | Promise', '-'],
          ['onCancel', { id: 'Cancel diklik, Esc, atau klik di luar (tanpa event klik). Selama onConfirm berjalan, semuanya diabaikan', en: 'Cancel clicked, Esc, or a click outside (no click event then). While onConfirm runs, all of them are ignored' }, '(e?) => void', '-'],
          ['okText / cancelText', { id: 'Teks tombol. okText sebaiknya menyebut aksinya, mis. "Hapus PO-2026-0012"; OK danger dengan teks bawaan memunculkan peringatan di console saat pengembangan', en: 'Button texts. okText should name the action, e.g. "Delete PO-2026-0012"; a danger OK with the default text warns in the console during development' }, 'ReactNode', "'OK' / 'Cancel'"],
          ['okType', { id: 'Jenis tombol OK', en: 'OK button type' }, 'ButtonType', "'primary'"],
          ['okButtonProps / cancelButtonProps', { id: 'Props tambahan tombol, mis. { danger: true }', en: 'Extra button props, e.g. { danger: true }' }, 'ButtonProps', '-'],
          ['icon', { id: 'Ikon di depan judul (segitiga merah bila tombol OK danger); null menyembunyikannya', en: 'Icon before the title (a red triangle when the OK button is danger); null hides it' }, 'ReactNode', '<CircleAlert />'],
          ['showCancel', { id: 'Tampilkan tombol Cancel', en: 'Show the Cancel button' }, 'boolean', 'true'],
          ['placement', { id: 'Posisi', en: 'Placement' }, 'string', "'top'"],
          ['arrow', { id: 'Tampilkan panah', en: 'Show the arrow' }, 'boolean', 'true'],
          ['open / onOpenChange', { id: 'Status terbuka (controlled)', en: 'Open state (controlled)' }, 'boolean / (open) => void', '-'],
          ['disabled', { id: 'Klik tidak membuka konfirmasi', en: 'Clicking does not open it' }, 'boolean', 'false'],
          ['returnFocus', { id: 'Tujuan fokus bila pemicu hilang setelah ditutup (mis. barisnya terhapus). Bawaan: elemen terdekat sesudah pemicu, lalu sebelumnya', en: 'Where focus goes when the trigger is gone after closing (e.g. its row was deleted). Default: the nearest element after the trigger, then before it' }, '() => HTMLElement', '-'],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ okText, cancelText, failed }', '-'],
          ...custom('popconfirm', ['arrow', 'body', 'icon', 'title', 'description', 'buttons']),
          ['popupClassName / popupStyle', { id: 'Nama lain untuk className / style: keduanya mengenai kotak konfirmasi (juga classNames.popup)', en: 'Other names for className / style: both style the confirmation box (so does classNames.popup)' }, 'string / React.CSSProperties', '-'],
        ],
      },
      {
        name: 'When to use',
        props: [
          ['Popconfirm', { id: 'Tindakan yang tidak bisa dibatalkan atau mahal bila salah: hapus permanen, kirim ke vendor, ajukan persetujuan', en: 'Actions that cannot be undone or are costly when wrong: delete for good, send to a vendor, submit for approval' }, '-', '-'],
          ['Undo', { id: 'Tindakan yang bisa dibalik (arsipkan, pindahkan, hapus ke tempat sampah): jalankan langsung lalu tawarkan Urungkan lewat Message, tanpa konfirmasi', en: 'Actions that can be reversed (archive, move, delete to trash): run them at once and offer Undo through a Message, without a confirmation' }, '-', '-'],
          ['Modal.confirm', { id: 'Konfirmasi yang perlu penjelasan panjang, isian, atau berdampak pada banyak data', en: 'Confirmations that need a long explanation, input, or affect a lot of data' }, '-', '-'],
        ],
      },
      {
        name: 'Accessibility',
        props: [
          ['role', { id: 'Kotak konfirmasi role="alertdialog" bernama dari title dan dijelaskan oleh description (aria-labelledby / aria-describedby); pemicu mendapat aria-haspopup, aria-expanded dan aria-controls', en: 'The box is role="alertdialog" named by its title and described by its description (aria-labelledby / aria-describedby); the trigger gets aria-haspopup, aria-expanded and aria-controls' }, '-', '-'],
          ['Focus', { id: 'Saat terbuka, fokus ada di Batal (di OK bila Batal disembunyikan), jadi Enter tidak langsung menjalankan aksi. Saat tertutup fokus kembali ke pemicu; bila pemicunya ikut terhapus, ke elemen terdekat (lihat returnFocus)', en: 'On opening, focus is on Cancel (on OK when Cancel is hidden), so Enter does not run the action at once. On closing focus goes back to the trigger; when the trigger was removed, to the nearest element (see returnFocus)' }, '-', '-'],
          ['Error', { id: 'Pesan galat onConfirm tampil di dalam kotak dengan role="alert", sehingga dibacakan pembaca layar', en: 'The onConfirm error message shows inside the box with role="alert", so screen readers read it' }, '-', '-'],
          ['Touch', { id: 'Area sentuh tombol OK / Batal minimal 44 px di layar sentuh', en: 'The OK / Cancel buttons have a tap area of at least 44 px on touch screens' }, '-', '-'],
        ],
      },
    ],
  },
  {
    id: 'upload',
    group: 'dataEntry',
    title: 'Upload',
    description: {
      id: 'Unggah file dengan tombol atau seret-lepas, lengkap dengan progres dan daftar file.',
      en: "Upload files with a button or drag and drop, with progress and a file list.",
    },
    api: [
      {
        name: 'Upload',
        props: [
          ['action', { id: 'URL server; file dikirim multipart POST dengan progres', en: 'Server URL; files are sent as multipart POST with progress' }, 'string', '-'],
          ['customRequest', { id: 'Upload sendiri: panggil onProgress / onSuccess / onError', en: 'Your own upload: call onProgress / onSuccess / onError' }, '(options) => { abort? }', '-'],
          ['fileList / defaultFileList', { id: 'Daftar file (controlled / awal)', en: 'File list (controlled / initial)' }, 'UploadFile[]', '[]'],
          ['onChange', { id: 'Setiap file ditambah, berprogres, selesai, atau dihapus', en: 'Every add, progress, finish, or removal' }, '({ file, fileList }) => void', '-'],
          [
            'beforeUpload',
            { id: 'false = tambah tanpa upload; Upload.LIST_IGNORE = abaikan file tanpa pesan; Promise ditolak = batal, dengan pesan (isi Error-nya ikut ditampilkan)', en: 'false = add without uploading; Upload.LIST_IGNORE = drop the file without a message; rejected Promise = skip, with a message (its Error text is shown)' },
            '(file, fileList) => boolean | Promise | LIST_IGNORE',
            '-',
          ],
          ['accept', { id: 'Jenis file yang boleh, mis. ".pdf,image/*". File lain ditolak dengan pesan di dekat area upload', en: 'Allowed file types, e.g. ".pdf,image/*". Other files are refused with a message near the upload area' }, 'string', '-'],
          ['maxSize', { id: 'Ukuran file terbesar dalam byte. File yang lebih besar ditolak dengan pesan berisi batasnya (mis. "lebih dari 2 MB")', en: 'Largest file size in bytes. Larger files are refused with a message that names the limit (e.g. "larger than 2 MB")' }, 'number', '-'],
          ['multiple', { id: 'Boleh pilih beberapa file. Tanpa ini, file kedua dan seterusnya yang diseret ditolak dengan pesan', en: 'Allow several files. Without it, the second and further dropped files are refused with a message' }, 'boolean', 'false'],
          ['maxCount', { id: 'Batas jumlah file; 1 = file baru menggantikan yang lama, lebih dari 1 = file berlebih ditolak dengan pesan (picture-card menampilkan "Maksimal N file" saat penuh)', en: 'Max files; 1 = a new file replaces the old one, more than 1 = extra files are refused with a message (picture-card shows "Max N files" when full)' }, 'number', '-'],
          ['listType', { id: 'Gaya daftar file', en: 'File list style' }, "'text' | 'picture' | 'picture-card'", "'text'"],
          [
            'showUploadList',
            {
              id: 'Tampilkan daftar file. Bisa berupa objek untuk menyembunyikan tombol hapus (showRemoveIcon) atau tombol pratinjau (showPreviewIcon, di picture-card)',
              en: 'Show the file list. An object hides the remove button (showRemoveIcon) or the preview button (showPreviewIcon, in picture-card)',
            },
            'boolean | { showRemoveIcon?: boolean, showPreviewIcon?: boolean }',
            'true',
          ],
          [
            'itemRender',
            {
              id: 'Baris file buatan sendiri. originNode adalah baris bawaan (bisa ditaruh di dalamnya), actions.remove / actions.preview / actions.retry menjalankan hapus / pratinjau / unggah ulang file yang gagal',
              en: 'Your own row per file. originNode is the built-in row (you can place it inside yours), actions.remove / actions.preview / actions.retry run remove / preview / upload a failed file again',
            },
            '(originNode: ReactNode, file: UploadFile, fileList: UploadFile[], actions: { remove: () => void, preview: () => void, retry: () => void }) => ReactNode',
            '-',
          ],
          ['onRemove', { id: 'Kembalikan false (atau Promise yang ditolak) untuk membatalkan hapus. Setelah hapus, pesan dengan tombol "Urungkan" muncul dan fokus pindah ke baris berikutnya', en: 'Return false (or a rejected Promise) to keep the file. After a remove, a message with an "Undo" button appears and focus moves to the next row' }, '(file) => boolean | void | Promise', '-'],
          ['onPreview', { id: 'Klik nama / tombol pratinjau', en: 'Name or preview button clicked' }, '(file) => void', '-'],
          ['name / data / headers / withCredentials', { id: 'Pengaturan request bawaan', en: 'Built-in request settings' }, '-', "name: 'file'"],
          ['method', { id: 'Metode HTTP request bawaan', en: 'HTTP method of the built-in request' }, 'string', "'post'"],
          ['disabled', { id: 'Nonaktif', en: 'Disabled' }, 'boolean', 'false'],
          [
            'locale',
            { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" },
            '{ remove, preview, listLabel, uploading, progress, done, failed, uploadFailed, networkError, serverError, retry, retryFile, wrongType, tooLarge, limitReached, onlyOne, rejected, maxFiles, removed, replaced, undo, dismiss, kind }',
            '-',
          ],
          ...custom('upload', ['trigger', 'list', 'item', 'item-icon', 'item-name', 'item-actions', 'item-action', 'progress', 'notice']),
        ],
      },
      {
        name: 'UploadFile',
        props: [
          ['uid / name', { id: 'Penanda unik dan nama file', en: 'Unique id and file name' }, 'string', '-'],
          ['status', { id: 'Status upload', en: 'Upload status' }, "'uploading' | 'done' | 'error'", '-'],
          ['percent', { id: 'Progres 0-100', en: 'Progress 0-100' }, 'number', '-'],
          ['url / thumbUrl', { id: 'Link file / gambar kecil', en: 'File link / thumbnail' }, 'string', '-'],
          ['alt', { id: 'Deskripsi gambar (thumbnail picture-card). Tanpa ini thumbnail dianggap hiasan dan nama file yang dibacakan', en: 'Description of the picture (picture-card thumbnail). Without it the thumbnail is decorative and the file name is read' }, 'string', '-'],
          ['response / error', { id: 'Balasan server / error. error.message tampil di bawah file yang gagal (error dari request bawaan memakai teks locale)', en: 'Server response / error. error.message is shown under a failed file (errors of the built-in request use the locale texts)' }, 'any', '-'],
          ['originFileObj', { id: 'File asli dari browser', en: 'The original browser File' }, 'File', '-'],
          ['size / type', { id: 'Ukuran file (byte) / jenis MIME', en: 'File size (bytes) / MIME type' }, 'number / string', '-'],
        ],
      },
      {
        name: 'Upload.Dragger',
        props: [
          ['children', { id: 'Isi area seret-lepas', en: 'Content of the drop area' }, 'ReactNode', '-'],
          ['...', { id: 'Props lain sama seperti Upload', en: 'Other props same as Upload' }, '-', '-'],
        ],
      },
    ],
  },
  {
    id: 'steps',
    group: 'navigation',
    title: 'Steps',
    description: {
      id: 'Menunjukkan urutan proses dan posisi saat ini, mis. alur approval atau form bertahap. Perpindahan step beranimasi berurutan: saat maju, bar / garis step sekarang terisi penuh dulu baru step berikutnya; saat mundur, step sekarang dikosongkan dulu. Garis penghubung adalah lapisan ::after di atas jalur abu-abu, jadi warnai isinya dengan classNames connector after:bg-…',
      en: "Shows a sequence of steps and where you are, e.g. an approval flow or a multi-step form. Moving between steps is animated one step after another: moving on, the current step's bar / line fills up first, then the next; moving back, the current step empties first. A connector line is a ::after fill over a gray track, so color the fill with classNames connector after:bg-…",
    },
    api: [
      {
        name: 'Steps',
        props: [
          ['items', { id: 'Daftar langkah', en: 'Step list' }, 'StepItem[]', '[]'],
          ['current', { id: 'Langkah yang sedang berjalan (mulai 0)', en: 'Step in progress (0-based)' }, 'number', '0'],
          ['status', { id: 'Status langkah yang sedang berjalan', en: 'Status of the current step' }, "'wait' | 'process' | 'finish' | 'error'", "'process'"],
          ['onChange', { id: 'Membuat langkah bisa diklik; tombol panah, Home dan End berpindah antarlangkah', en: 'Makes the steps clickable; the arrow keys, Home and End move between them' }, '(current) => void', '-'],
          ['direction', { id: 'Arah susunan', en: 'Layout direction' }, "'horizontal' | 'vertical'", "'horizontal'"],
          ['labelPlacement', { id: 'Teks di samping atau di bawah ikon', en: 'Text beside or under the icons' }, "'horizontal' | 'vertical'", "'horizontal'"],
          ['size', { id: 'Ukuran', en: 'Size' }, "'default' | 'small'", "'default'"],
          [
            'progressDot',
            {
              id: 'Titik sebagai pengganti angka. Bisa berupa fungsi untuk menggambar titik sendiri: (dot, { index, status, title, description })',
              en: 'Dots instead of numbers. A function draws each dot itself: (dot, { index, status, title, description })',
            },
            "boolean | ((dot: ReactNode, info: { index: number; status: 'wait' | 'process' | 'finish' | 'error'; title: ReactNode; description: ReactNode }) => ReactNode)",
            'false',
          ],
          [
            'type',
            {
              id: 'bar: tiap langkah jadi potongan batang progres dengan keterangan "Step N" (hanya mendatar); numbered: lingkaran bernomor dengan garis. \'default\' adalah nama lama untuk numbered dan masih bisa dipakai',
              en: 'bar: each step is a segment of a progress bar with a "Step N" caption (horizontal only); numbered: numbered circles joined by lines. \'default\' is an older name for numbered and still works',
            },
            "'bar' | 'numbered' | 'default'",
            { id: "'bar'; 'numbered' bila tegak, sempit, atau progressDot", en: "'bar'; 'numbered' when vertical, narrow, or progressDot" },
          ],
          ['stepLabel', { id: 'Keterangan di atas judul pada type bar', en: 'Caption above each title in the bar type' }, '(n) => ReactNode', { id: 'dari locale ("Langkah N")', en: 'from the locale ("Step N")' }],
          ['locale', { id: 'Teks komponen ini: keterangan bar dan kata status yang dibacakan pembaca layar setelah tiap judul; bisa juga lewat ConfigProvider', en: "This component's texts: the bar caption and the status words screen readers read after each title; can also be set through ConfigProvider" }, '{ stepLabel, finish, process, wait, error }', '-'],
          ['initial', { id: 'Angka awal - 1', en: 'Starting number - 1' }, 'number', '0'],
          ['responsive', { id: 'Jadi vertikal bila lebar < 532px', en: 'Turns vertical below 532px wide' }, 'boolean', 'true'],
          ...custom('steps', ['item', 'icon', 'title', 'subtitle', 'description', 'connector', 'bar', 'bar-fill', 'label']),
        ],
      },
      {
        name: 'StepItem',
        props: [
          ['title / subTitle / description', { id: 'Judul, keterangan kecil, penjelasan', en: 'Title, small note, description' }, 'ReactNode', '-'],
          ['status', { id: 'Paksa status langkah ini', en: 'Force the status of this step' }, "'wait' | 'process' | 'finish' | 'error'", '-'],
          ['icon', { id: 'Ganti lingkaran angka', en: 'Replaces the numbered circle' }, 'ReactNode', '-'],
          ['disabled', { id: 'Tidak bisa diklik', en: 'Not clickable' }, 'boolean', 'false'],
          ['className / style', { id: 'Class / style tambahan untuk langkah ini saja', en: 'Extra class / style for this step only' }, 'string / React.CSSProperties', '-'],
        ],
      },
    ],
  },
  {
    id: 'carousel',
    group: 'dataDisplay',
    title: 'Carousel',
    description: {
      id: 'Menampilkan beberapa slide satu per satu, mis. pengumuman, foto barang, atau item unggulan; bisa digeser, berpindah sendiri, atau memudar.',
      en: 'Shows several slides one at a time, e.g. announcements, item photos, or featured items; they can be swiped, move on by themselves, or fade.',
    },
    api: [
      {
        name: 'Carousel',
        props: [
          ['children', { id: 'Setiap anak adalah satu slide', en: 'Each child is one slide' }, 'ReactNode', '-'],
          [
            'autoplay',
            {
              id: 'Berpindah sendiri. dotDuration: titik aktif terisi seiring waktu. Muncul tombol Jeda / Putar (pertama dalam urutan Tab). Berhenti sementara saat disorot, difokus, digeser, tab di latar belakang, atau bila pengguna memilih kurangi gerakan; berhenti sampai Putar ditekan setelah Jeda atau setelah pengguna pindah slide sendiri (panah, titik, swipe, tombol keyboard)',
              en: 'Move on by itself. dotDuration: the active dot fills as the time runs. Shows a Pause / Play button (first in Tab order). Pauses while hovered, focused, dragged, in a background tab, or when the user prefers reduced motion; stops until Play is pressed after Pause or after the user moves the slides (arrow, dot, swipe, key)',
            },
            'boolean | { dotDuration?: boolean }',
            'false',
          ],
          ['autoplaySpeed', { id: 'Lama tiap slide dengan autoplay (ms)', en: 'Time per slide with autoplay (ms)' }, 'number', '3000'],
          ['speed', { id: 'Lama animasi geser / pudar (ms)', en: 'Slide / fade animation time (ms)' }, 'number', '500'],
          ['effect', { id: 'Geser ke samping atau memudar', en: 'Slide sideways or fade' }, "'scrollx' | 'fade'", "'scrollx'"],
          [
            'dots',
            {
              id: 'Titik untuk melompat ke slide. Jangan matikan dots dan arrows bersamaan: tanpa keduanya slide hanya bisa dipindah dengan swipe atau panah keyboard',
              en: 'Dots to jump to a slide. Do not turn off both dots and arrows: without them slides can only be moved by swipe or the arrow keys',
            },
            'boolean',
            'true',
          ],
          ['dotPlacement', { id: 'Posisi titik', en: 'Dot position' }, "'bottom' | 'top'", "'bottom'"],
          [
            'arrows',
            {
              id: 'Tombol sebelumnya / berikutnya di kedua sisi. Keyboard: fokus carousel lalu ← / → untuk pindah slide',
              en: 'Previous / next buttons on both sides. Keyboard: focus the carousel, then ← / → move between slides',
            },
            'boolean',
            'false',
          ],
          ['infinite', { id: 'Setelah slide terakhir kembali ke yang pertama', en: 'After the last slide comes the first' }, 'boolean', 'true'],
          ['initialSlide', { id: 'Slide pertama yang tampil', en: 'Slide shown first' }, 'number', '0'],
          ['draggable', { id: 'Bisa digeser dengan mouse juga (swipe di layar sentuh selalu aktif)', en: 'Drag with the mouse too (touch swipe always works)' }, 'boolean', 'false'],
          ['beforeChange', { id: 'Sebelum berpindah', en: 'Before moving' }, '(from, to) => void', '-'],
          ['afterChange', { id: 'Setelah animasi selesai', en: 'After the animation has finished' }, '(current) => void', '-'],
          ['ref', { id: 'Kendali dari luar', en: 'Control from outside' }, '{ goTo(index, dontAnimate?), next(), prev() }', '-'],
          ['aria-label', { id: 'Nama untuk pembaca layar', en: 'Name for screen readers' }, 'string', "'Carousel'"],
          ['dotRender', { id: 'Isi sendiri di dalam tiap tombol titik; active = titik slide yang tampil', en: 'Own content inside each dot button; active = the dot of the shown slide' }, '(index: number, active: boolean) => ReactNode', '-'],
          ['prevArrow / nextArrow', { id: 'Ikon sendiri untuk tombol panah', en: 'Own icons for the arrow buttons' }, 'ReactNode / ReactNode', '-'],
          ...custom('carousel', ['viewport', 'track', 'slide', 'arrow', 'dots', 'dot', 'indicator', 'pause']),
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ label, prev, next, slide, slideOf, pause, play }', '-'],
        ],
      },
    ],
  },
  {
    id: 'collapse',
    group: 'dataDisplay',
    title: { id: 'Collapse (Accordion)', en: 'Collapse (Accordion)' },
    description: {
      id: 'Panel yang bisa dibuka-tutup untuk menyembunyikan isi panjang. Nama komponennya Collapse; prop accordion membuatnya hanya satu panel terbuka.',
      en: 'Panels that open and close to hide long content. The component is called Collapse; the accordion prop keeps only one panel open.',
    },
    api: [
      {
        name: 'Collapse',
        props: [
          ['items', { id: 'Daftar panel', en: 'Panels' }, 'CollapseItem[]', '[]'],
          ['accordion', { id: 'Hanya satu panel terbuka', en: 'Only one panel open' }, 'boolean', 'false'],
          ['activeKey / defaultActiveKey', { id: 'Panel terbuka (controlled / awal)', en: 'Open panels (controlled / initial)' }, 'string | string[]', '-'],
          ['onChange', { id: 'Array key terbuka; di mode accordion satu key', en: 'Array of open keys; a single key in accordion mode' }, '(keys) => void', '-'],
          ['bordered', { id: 'Garis luar (tampilan joined); false juga memilih joined', en: 'Outer border (joined look); false also picks joined' }, 'boolean', 'true'],
          ['ghost', { id: 'Tanpa latar dan garis', en: 'No background or borders' }, 'boolean', 'false'],
          [
            'variant',
            { id: 'separated: tiap panel jadi kartu terpisah dengan jarak; joined: semua panel dalam satu kotak bergaris', en: 'separated: every panel is its own card with a gap; joined: all panels in one box with lines between' },
            "'separated' | 'joined'",
            "'separated'",
          ],
          ['size', { id: 'Kerapatan', en: 'Density' }, "'large' | 'middle' | 'small'", "'middle'"],
          ['expandIconPosition', { id: 'Posisi panah', en: 'Arrow position' }, "'start' | 'end'", "'start'"],
          ['expandIcon', { id: 'Panah kustom', en: 'Custom arrow' }, '({ isActive }) => ReactNode', '-'],
          ['collapsible', { id: "Bagian yang membuka panel; 'disabled' = terkunci", en: "Which part toggles; 'disabled' = locked" }, "'header' | 'icon' | 'disabled'", "'header'"],
          [
            'destroyOnHidden',
            {
              id: 'Hapus isi panel yang tertutup. Perhatian: isian form di panel itu ikut hilang; jangan dipakai untuk panel berisi field',
              en: 'Unmount closed panels. Note: typed form values in such a panel are lost; do not use it for panels with fields',
            },
            'boolean',
            'false',
          ],
          ['headingLevel', { id: 'Level heading di sekitar judul tiap panel (pakai 4 untuk Collapse di dalam panel)', en: 'Heading level around each panel title (use 4 for a Collapse inside a panel)' }, '1 | 2 | 3 | 4 | 5 | 6', '3'],
          ['locale', { id: 'Teks: expand, collapse (nama tombol panah di mode icon), error, dirty', en: 'Texts: expand, collapse (names of the arrow button in icon mode), error, dirty' }, 'object', '-'],
          ...custom('collapse', ['item', 'header', 'icon', 'label', 'extra', 'panel', 'content']),
        ],
      },
      {
        name: 'CollapseItem',
        props: [
          ['key', { id: 'Penanda unik', en: 'Unique key' }, 'string', '-'],
          ['label', { id: 'Judul panel', en: 'Panel title' }, 'ReactNode', '-'],
          ['children', { id: 'Isi panel', en: 'Panel content' }, 'ReactNode', '-'],
          ['extra', { id: 'Isi di kanan judul (tidak membuka panel)', en: 'Content right of the title (does not toggle)' }, 'ReactNode', '-'],
          ['showArrow', { id: 'Tampilkan panah', en: 'Show the arrow' }, 'boolean', 'true'],
          ['collapsible', { id: 'Sama seperti di Collapse, untuk panel ini saja', en: 'Same as on Collapse, for this panel only' }, "'header' | 'icon' | 'disabled'", '-'],
          ['disabledReason', { id: 'Alasan panel dikunci; tampil sebagai teks di judul dan dibacakan', en: 'Why the panel is locked; shown as text in the title and read aloud' }, 'ReactNode', '-'],
          ['status', { id: "Tanda di judul: 'error' (ada kesalahan) atau 'dirty' (belum disimpan), terlihat walau panel tertutup", en: "Mark in the title: 'error' (has errors) or 'dirty' (unsaved), visible even when closed" }, "'error' | 'dirty'", '-'],
          [
            'forceRender',
            {
              id: 'Render isi walau belum pernah dibuka. Isi panel tertutup yang sudah dirender bisa ditemukan dengan Cari di halaman (Ctrl+F) dan panelnya terbuka sendiri; event COLLAPSE_REVEAL_EVENT dari elemen di dalamnya juga membukanya',
              en: 'Render content even if never opened. Rendered content of a closed panel is found by Find in page (Ctrl+F) and the panel opens; a COLLAPSE_REVEAL_EVENT from an element inside opens it too',
            },
            'boolean',
            'false',
          ],
          ['className / style', { id: 'Class / style tambahan untuk kotak panel ini', en: 'Extra class / style for this panel box' }, 'string / React.CSSProperties', '-'],
          [
            'classNames / styles',
            { id: 'Class / style per bagian untuk panel ini saja; ditumpuk di atas milik Collapse', en: "Class / style per part for this panel only; layered over the Collapse ones" },
            "Partial<Record<'item' | 'header' | 'icon' | 'label' | 'extra' | 'panel' | 'content', string>> / Partial<Record<'item' | 'header' | 'icon' | 'label' | 'extra' | 'panel' | 'content', React.CSSProperties>>",
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'descriptions',
    group: 'dataDisplay',
    title: 'Descriptions',
    description: {
      id: 'Daftar label dan nilai untuk menampilkan detail satu data (read-only).',
      en: "A list of labels and values to show the details of one record (read-only).",
    },
    api: [
      {
        name: 'Descriptions',
        props: [
          ['items', { id: 'Daftar label dan nilai', en: 'Labels and values' }, 'DescriptionsItem[]', '[]'],
          ['title / extra', { id: 'Judul dan isi di kanan judul', en: 'Title and content on its right' }, 'ReactNode', '-'],
          ['bordered', { id: 'Baris di dalam kotak dengan garis di antaranya', en: 'Rows in a box with lines between them' }, 'boolean', 'false'],
          ['column', { id: 'Jumlah item per baris, tetap atau per ukuran layar', en: 'Items per row, fixed or per screen size' }, 'number | { xs, sm, md, lg, xl, xxl }', '{ xs: 1, sm: 2, md: 3, lg: 3, xl: 3, xxl: 4 }'],
          ['layout', { id: 'Label di atas (vertical) atau di samping (horizontal) nilai', en: 'Label above (vertical) or beside (horizontal) the value' }, "'vertical' | 'horizontal'", { id: "'vertical'; 'horizontal' bila bordered", en: "'vertical'; 'horizontal' when bordered" }],
          ['size', { id: 'Kerapatan', en: 'Density' }, "'default' | 'middle' | 'small'", "'default'"],
          ['colon', { id: 'Tanda ":" setelah label (layout horizontal, tanpa bordered)', en: '":" after labels (horizontal layout, not bordered)' }, 'boolean', 'false'],
          ['labelStyle / contentStyle', { id: 'Style label / nilai', en: 'Label / value style' }, 'CSSProperties', '-'],
          ['labelWidth', { id: 'Lebar label tetap pada layout horizontal, mis. 160 atau "30%"', en: 'Fixed label width in the horizontal layout, e.g. 160 or "30%"' }, 'number | string', '-'],
          ['titleLevel', { id: 'Level heading judul (h1-h6); judul juga menjadi nama daftar / tabel', en: 'Heading level of the title (h1-h6); the title also names the list / table' }, '1 | 2 | 3 | 4 | 5 | 6', '3'],
          ['loading', { id: 'Batang abu-abu sesuai bentuk daftar selagi data dimuat; pembaca layar mendengar "Memuat"', en: 'Grey bars in the shape of the list while data loads; screen readers hear "Loading"' }, 'boolean', 'false'],
          ['aria-label / aria-labelledby', { id: 'Nama daftar / tabel (tanpa judul, atau untuk menggantinya)', en: 'Name of the list / table (without a title, or to replace it)' }, 'string', { id: 'id judul', en: 'the title id' }],
          ['locale', { id: 'Teks: empty (dibacakan untuk nilai kosong yang tampil "–"), emptyList (items kosong), loading', en: 'Texts: empty (read for an empty value shown as "–"), emptyList (no items), loading' }, 'object', '-'],
          ...custom('descriptions', ['header', 'title', 'extra', 'view', 'row', 'item', 'label', 'content']),
        ],
      },
      {
        name: 'DescriptionsItem',
        props: [
          ['label', { id: 'Label', en: 'Label' }, 'ReactNode', '-'],
          ['children', { id: 'Nilai', en: 'Value' }, 'ReactNode', '-'],
          ['span', { id: "Jumlah kolom yang dipakai; 'filled' = sisa baris", en: "Columns this item takes; 'filled' = rest of the row" }, "number | 'filled'", '1'],
          ['className / style', { id: 'Class / style untuk item ini: di sel item (tanpa bordered) atau di sel nilai (bordered)', en: 'Class / style for this item: on the item cell (plain) or on the value cell (bordered)' }, 'string / React.CSSProperties', '-'],
          [
            'classNames / styles',
            { id: 'Class / style label dan nilai item ini saja; ditumpuk di atas milik Descriptions', en: 'Class / style of this item’s label and value only; layered over the Descriptions ones' },
            "Partial<Record<'label' | 'content', string>> / Partial<Record<'label' | 'content', React.CSSProperties>>",
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'timeline',
    group: 'dataDisplay',
    title: 'Timeline',
    description: {
      id: 'Urutan kejadian dari waktu ke waktu, mis. riwayat approval, tegak atau mendatar. Saat warna kejadian berubah, titiknya memudar ke warna baru secara bergiliran; di variant steps garisnya terisi turun (langkah selesai) atau kosong naik (dibatalkan). Isi garis memakai ::after, jadi warnanya diubah dengan after:bg-….',
      en: "Events in time order, e.g. an approval history, vertical or horizontal. When an event's color changes its dot fades to the new color in turn; in the steps variant the line fills down (steps finished) or empties back up (undone). The line's fill is ::after, so color it with after:bg-….",
    },
    api: [
      {
        name: 'Timeline',
        props: [
          ['items', { id: 'Daftar kejadian', en: 'Events' }, 'TimelineItem[]', '[]'],
          [
            'variant',
            {
              id: 'Tampilan: compact = ringkas dengan chip waktu, card = titik solid + kartu, steps = langkah bernomor, classic = titik berongga dengan waktu di seberang garis. \'default\' adalah nama lama untuk classic dan masih bisa dipakai',
              en: 'Look: compact = dense with time chips, card = solid dots + cards, steps = numbered steps, classic = hollow dots with the time across the line. \'default\' is an older name for classic and still works',
            },
            "'compact' | 'card' | 'steps' | 'classic' | 'default'",
            { id: "'compact'; 'classic' bila mode diisi", en: "'compact'; 'classic' when mode is set" },
          ],
          [
            'orientation',
            { id: 'Arah garis; horizontal menaruh isi di bawah garis dan label di atasnya', en: 'Line direction; horizontal puts content below the line and labels above it' },
            "'vertical' | 'horizontal'",
            "'vertical'",
          ],
          [
            'mode',
            { id: 'Posisi isi terhadap garis (horizontal: left = bawah, right = atas)', en: 'Content position relative to the line (horizontal: left = below, right = above)' },
            "'left' | 'alternate' | 'right'",
            '-',
          ],
          [
            'pending',
            {
              id: 'Tambah langkah terakhir yang sedang berjalan (aria-current="step"); true menampilkan teks bawaan "Sedang berlangsung"',
              en: 'Adds a last in-progress step (aria-current="step"); true shows the built-in text "In progress"',
            },
            'boolean | ReactNode',
            '-',
          ],
          ['pendingDot', { id: 'Ikon langkah pending', en: 'Icon of the pending step' }, 'ReactNode', '<Loader2 />'],
          [
            'reverse',
            { id: 'Urutan terbalik (terbaru di atas); nama daftar ditambah "Terbaru di atas" untuk pembaca layar', en: 'Reverse order (newest first); the list name gets "Newest first" for screen readers' },
            'boolean',
            'false',
          ],
          [
            'locale',
            {
              id: 'Teks: kata status yang dibacakan pembaca layar (finished, failed, pending), newestFirst, label (nama daftar mendatar yang bisa digeser)',
              en: 'Texts: status words read by screen readers (finished, failed, pending), newestFirst, label (name of the scrolling horizontal list)',
            },
            'Partial<TimelineLocale>',
            { id: 'dari ConfigProvider locale', en: 'from ConfigProvider locale' },
          ],
          ...custom('timeline', ['item', 'dot', 'tail', 'label', 'content']),
        ],
      },
      {
        name: 'TimelineItem',
        props: [
          ['content / children', { id: 'Isi kejadian (content dan children sama saja)', en: 'Event content (content and children both work)' }, 'ReactNode', '-'],
          [
            'title / label',
            {
              id: 'Waktu atau catatan singkat (title dan label sama saja). Tampilan default: di sisi lain garis; variant lain: di dalam kejadian',
              en: 'Time or a short note (title and label both work). Default look: on the other side of the line; other variants: inside the event',
            },
            'ReactNode',
            '-',
          ],
          [
            'color',
            {
              id: 'Warna titik; hijau = selesai (✓), merah = gagal (✕) di semua variant, dan pembaca layar membacakan "Selesai" / "Gagal"',
              en: 'Dot color; green = finished (✓), red = failed (✕) in every variant, and screen readers read "Finished" / "Failed"',
            },
            "'blue' | 'green' | 'red' | 'gray' | 'orange' | theme color | CSS color",
            "'blue'",
          ],
          ['dot', { id: 'Ikon pengganti titik', en: 'Icon instead of the dot' }, 'ReactNode', '-'],
          ['position', { id: 'Paksa sisi isi (mode alternate/right)', en: 'Force the content side (alternate/right mode)' }, "'left' | 'right'", '-'],
          ['className / style', { id: 'Class / style untuk baris kejadian ini', en: 'Class / style for this event row' }, 'string / React.CSSProperties', '-'],
        ],
      },
    ],
  },
  {
    id: 'alert',
    group: 'feedback',
    title: 'Alert',
    description: {
      id: 'Kotak pesan untuk informasi penting yang tetap tampil di halaman.',
      en: "A message box for important information that stays on the page.",
    },
    api: [
      {
        name: 'Alert',
        props: [
          ['type', { id: 'Jenis pesan', en: 'Message type' }, "'success' | 'info' | 'warning' | 'error'", "'info'"],
          ['message', { id: 'Pesan utama (boleh juga title)', en: 'Main text (title also works)' }, 'ReactNode', '-'],
          ['description', { id: 'Penjelasan di bawah pesan', en: 'Explanation below the message' }, 'ReactNode', '-'],
          ['showIcon', { id: 'Tampilkan ikon jenis. Awalan tersembunyi ("Peringatan:") tetap dibacakan pembaca layar', en: 'Show the type\'s icon. A hidden prefix ("Warning:") is read by screen readers either way' }, 'boolean', 'true'],
          ['icon', { id: 'Ikon kustom', en: 'Custom icon' }, 'ReactNode', '-'],
          [
            'closable',
            {
              id: 'Tampilkan tombol tutup. Hanya untuk pesan yang boleh diabaikan: galat atau peringatan yang masih berlaku tampil tanpa × sampai masalahnya selesai',
              en: 'Show a close button. Only for messages that may be ignored: an error or warning that still applies shows without × until the problem is solved',
            },
            'boolean',
            'false',
          ],
          [
            'closeIcon',
            { id: 'Ikon tombol tutup (mengisinya juga memunculkan tombol); false menyembunyikan tombol walau closable', en: 'Close button icon (setting it also shows the button); false hides the button even when closable' },
            'ReactNode | false',
            '-',
          ],
          [
            'onClose / afterClose',
            {
              id: 'Saat ditutup / setelah animasi selesai. Alert tidak mengingat bahwa ia sudah ditutup: simpan statusnya di aplikasi (mis. localStorage) lalu jangan tampilkan lagi',
              en: 'On close / after the animation. Alert does not remember that it was closed: store that in the app (e.g. localStorage) and stop rendering it',
            },
            '(e) => void / () => void',
            '-',
          ],
          [
            'role',
            {
              id: "Role ARIA. Bawaan: alert untuk galat (langsung dibacakan), status untuk jenis lain. '' atau null: tanpa role, untuk catatan yang sudah ada sejak halaman dimuat",
              en: "ARIA role. Default: alert for errors (read out at once), status for the other types. '' or null: no role, for a note that is there from page load",
            },
            'string | null',
            { id: "'alert' untuk error, 'status' lainnya", en: "'alert' for error, 'status' otherwise" },
          ],
          [
            'returnFocus',
            {
              id: 'Tujuan fokus setelah × menutup pesan: elemen (atau fungsi yang memberinya), mis. tombol yang memunculkannya. true: elemen berikutnya yang bisa difokus; false: fokus dibiarkan',
              en: 'Where the focus goes after × closes it: an element (or a function giving one), e.g. the button that showed it. true: the next focusable element; false: leave the focus alone',
            },
            'boolean | HTMLElement | (() => HTMLElement)',
            'true',
          ],
          ['action', { id: 'Isi di kanan, mis. tombol (di layar sempit turun ke bawah teks)', en: 'Content on the right, e.g. a button (moves under the text on narrow screens)' }, 'ReactNode', '-'],
          ['banner', { id: 'Bar selebar halaman tanpa sudut bulat', en: 'Full-width bar without rounded corners' }, 'boolean', 'false'],
          [
            'variant',
            {
              id: 'Tampilan: accent = kotak putih dengan garis warna tebal di kiri, soft = kotak berwarna lembut dengan garis tipis, solid = kotak berwarna penuh',
              en: 'Look: accent = white box with a thick colored stripe on the left, soft = tinted box with a thin border, solid = full-color box',
            },
            "'accent' | 'soft' | 'solid'",
            { id: "'accent'; 'soft' untuk banner", en: "'accent'; 'soft' for banner" },
          ],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ close, success, info, warning, error }', '-'],
          ...custom('alert', ['box', 'icon', 'content', 'message', 'description', 'action', 'close']),
        ],
      },
    ],
  },
  {
    id: 'message',
    group: 'feedback',
    title: 'message',
    description: {
      id: 'Pesan singkat di atas halaman untuk konfirmasi, mis. "Data tersimpan". Dipanggil sebagai fungsi tanpa JSX. Pesan biasa tampil minimal 10 detik (lebih lama untuk teks panjang) dan berhenti menghitung saat ditunjuk mouse atau difokus; pesan error dan pesan dengan aksi tetap tampil sampai ditutup. Tiap pesan punya tombol tutup, Escape di dalam pesan menutupnya, dan F8 memindahkan fokus ke pesan terbaru. Untuk error yang butuh penjelasan atau beberapa tombol, pakai Notification atau Alert.',
      en: 'A short confirmation at the top of the page, e.g. "Saved". Called as a function without JSX. A plain message stays at least 10 seconds (longer for long texts) and holds while pointed at or focused; errors and messages with an action stay until closed. Every message has a close button, Escape inside a message closes it, and F8 moves focus to the newest message. For errors that need an explanation or several buttons, use Notification or Alert.',
    },
    api: [
      {
        name: 'message.success / info / warning / error / loading',
        props: [
          ['content', { id: 'Isi pesan (argumen pertama), atau objek config', en: 'Message text (first argument), or a config object' }, 'ReactNode | MessageConfig', '-'],
          [
            'duration',
            { id: 'Detik sebelum tertutup; 0 = tetap tampil. Tanpa nilai: sesuai panjang teks (minimal 10), error tetap tampil', en: 'Seconds before it closes; 0 = stays open. Unset: by text length (at least 10), errors stay' },
            'number',
            '-',
          ],
          ['onClose', { id: 'Dipanggil setelah tertutup', en: 'Called after it closes' }, '() => void', '-'],
          [
            '(return)',
            { id: 'Fungsi untuk menutup pesan; bisa di-await sampai pesan tertutup', en: 'Function that closes the message; can be awaited until it closes' },
            '() => void (thenable)',
            '-',
          ],
        ],
      },
      {
        name: 'MessageConfig (message.open)',
        props: [
          ['type', { id: 'Jenis pesan', en: 'Message type' }, "'success' | 'info' | 'warning' | 'error' | 'loading'", '-'],
          ['content', { id: 'Isi pesan', en: 'Message text' }, 'ReactNode', '-'],
          [
            'duration',
            { id: 'Detik sebelum tertutup; 0 = tetap tampil. Tanpa nilai: sesuai panjang teks (minimal 10), error tetap tampil', en: 'Seconds before it closes; 0 = stays open. Unset: by text length (at least 10), errors stay' },
            'number',
            '-',
          ],
          ['key', { id: 'Pesan dengan key sama diperbarui di tempat', en: 'A message with the same key is updated in place' }, 'string', '-'],
          ['icon', { id: 'Ikon kustom', en: 'Custom icon' }, 'ReactNode', '-'],
          [
            'action',
            {
              id: 'Tombol aksi, mis. Urungkan. Pesan tetap tampil sampai dipakai atau ditutup, F8 memindahkan fokus ke tombolnya, lalu fokus kembali ke tempat semula',
              en: 'An action button, e.g. Undo. The message stays until it is used or closed, F8 moves focus to the button, then focus goes back where it was',
            },
            '{ label: ReactNode; onClick?: () => void }',
            '-',
          ],
          ['closable', { id: 'Tampilkan tombol tutup ("Tutup pesan")', en: 'Show the close button ("Close message")' }, 'boolean', 'true'],
          [
            'onClick / onClose',
            { id: 'Saat diklik (usang: klik tidak bisa dicapai keyboard, pakai action) / setelah tertutup', en: 'On click (deprecated: a click cannot be reached by keyboard, use action) / after it closes' },
            '() => void',
            '-',
          ],
          ...custom('message', ['icon', 'content', 'action', 'close']),
        ],
      },
      {
        name: 'message.destroy / message.config',
        props: [
          ['destroy(key?)', { id: 'Tutup satu pesan, atau semua tanpa key', en: 'Close one message, or all without a key' }, '(key?) => void', '-'],
          [
            'config({ top, duration, maxCount, locale })',
            {
              id: 'Pengaturan global: jarak dari atas (bawaan: di bawah bilah atas di layar sempit, 8 px mulai sm), durasi bawaan, jumlah maksimum, teks (tombol tutup, nama jenis yang dibacakan)',
              en: 'Global settings: distance from the top (default: below a top bar on narrow screens, 8 px from sm up), default duration, maximum count, texts (close button, type names read out)',
            },
            '(options) => void',
            '{ maxCount: 3 }',
          ],
          [
            'config({ className, style, classNames, styles })',
            { id: 'Tampilan bawaan semua pesan; className / classNames di tiap panggilan tetap menang', en: 'Default look of every message; className / classNames in each call still win' },
            '(options) => void',
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'notification',
    group: 'feedback',
    title: 'notification',
    description: {
      id: 'Kartu pemberitahuan di pojok layar dengan judul, penjelasan, dan tombol aksi. Dipanggil sebagai fungsi tanpa JSX.',
      en: "A notification card in a screen corner with a title, an explanation, and action buttons. Called as a function without JSX.",
    },
    api: [
      {
        name: 'notification.open / success / info / warning / error (config)',
        props: [
          ['message', { id: 'Judul (boleh juga title)', en: 'Title (title also works)' }, 'ReactNode', '-'],
          ['description', { id: 'Penjelasan di bawah judul', en: 'Explanation below the title' }, 'ReactNode', '-'],
          ['type', { id: 'Jenis; diisi otomatis oleh notification.success / info / warning / error', en: 'Kind; set by notification.success / info / warning / error' }, "'success' | 'info' | 'warning' | 'error'", '-'],
          ['btn', { id: 'Tombol di bawah isi (boleh juga actions)', en: 'Buttons below the content (actions also works)' }, 'ReactNode', '-'],
          ['placement', { id: 'Pojok layar', en: 'Screen corner' }, "'topLeft' | 'top' | 'topRight' | 'bottomLeft' | 'bottom' | 'bottomRight'", "'topRight'"],
          [
            'duration',
            {
              id: 'Detik sebelum tertutup; 0 = tetap tampil. Tanpa nilai: info dan sukses 10 detik, sedangkan galat, peringatan, dan kartu dengan btn / actions tetap tampil sampai ditutup',
              en: 'Seconds before it closes; 0 = stays open. Unset: info and success close after 10 seconds, while errors, warnings and cards with btn / actions stay until closed',
            },
            'number',
            '10',
          ],
          ['pauseOnHover', { id: 'Hentikan hitungan saat fokus keyboard ada di dalam kartu atau kursor di atasnya; lanjut dari sisa waktu', en: 'Pause the timer while keyboard focus is inside the card or the pointer is over it; it then runs on with the time left' }, 'boolean', 'true'],
          ['showProgress', { id: 'Garis di tepi bawah yang memendek sampai kartu tertutup; tidak tampil pada kartu yang tetap terbuka', en: 'A bar along the bottom edge that shrinks until the card closes; not shown on cards that stay open' }, 'boolean', 'false'],
          ['key', { id: 'Untuk memperbarui atau menutup notifikasi tertentu', en: 'To update or close a specific notification' }, 'string', '-'],
          ['icon', { id: 'Ikon kustom', en: 'Custom icon' }, 'ReactNode', '-'],
          ['closable / closeIcon', { id: 'Tombol tutup; closeIcon={null} menyembunyikannya', en: 'Close button; closeIcon={null} hides it' }, 'boolean / ReactNode', 'true'],
          ['onClick / onClose', { id: 'Saat diklik / setelah tertutup', en: 'On click / after it closes' }, '() => void', '-'],
          ...custom('notification', ['strip', 'icon', 'content', 'title', 'description', 'actions', 'close', 'progress']),
        ],
      },
      {
        name: 'notification.destroy / notification.config',
        props: [
          ['destroy(key?)', { id: 'Tutup satu notifikasi, atau semua tanpa key', en: 'Close one notification, or all without a key' }, '(key?) => void', '-'],
          [
            'config({ placement, top, bottom, duration, maxCount, showProgress })',
            {
              id: 'Pengaturan global. duration hanya untuk info / sukses. maxCount: kartu yang tutup sendiri pergi lebih dulu, kartu baru selalu tampil. Pojok dengan lebih dari 2 kartu mendapat tombol "Tutup semua". Kartu menjauhi notch dan bilah bawah ponsel; bila aplikasi punya bilah navigasi bawah, naikkan bottom',
              en: 'Global settings. duration is for info / success only. maxCount: cards that close by themselves go first, the new card always shows. A corner with more than 2 cards gets a "Close all" button. Cards keep clear of a phone\'s notch and home bar; if the app has a bottom navigation bar, raise bottom',
            },
            '(options) => void',
            "{ placement: 'topRight', top: 24, bottom: 24, duration: 10, maxCount: 5 }",
          ],
          [
            'config({ hotkey })',
            {
              id: 'Tombol untuk pindah ke kartu terbaru dan kembali; false mematikannya. Di dalam kartu, Escape menutupnya. Setelah kartu yang difokus tertutup, fokus pindah ke kartu berikutnya atau kembali ke tempat semula',
              en: 'Key to move to the newest card and back; false turns it off. Inside a card, Escape closes it. After a focused card closes, focus moves to the next card or back to where it was',
            },
            'string | false',
            "'F8'",
          ],
          [
            'config({ locale })',
            { id: 'Teks: close (dibaca bersama judul kartunya), closeAll, region (nama wilayah kartu), dan success / info / warning / error (kata jenis yang dibaca pembaca layar sebelum judul); ConfigProvider mengisinya dari locale', en: 'Texts: close (read together with the title of its card), closeAll, region (the name of the cards\' region), and success / info / warning / error (the word screen readers read before the title); ConfigProvider sets them from its locale' },
            '{ close?, closeAll?, region?, success?, info?, warning?, error? }',
            '-',
          ],
          [
            'config({ className, style, classNames, styles, closeIcon })',
            { id: 'Tampilan bawaan semua notifikasi; nilai di tiap panggilan tetap menang', en: 'Default look of every notification; the values in each call still win' },
            '(options) => void',
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'loadingbar',
    group: 'feedback',
    title: 'LoadingBar',
    description: {
      id: 'Garis tipis di paling atas halaman selama sesuatu dimuat, mis. data halaman setelah pindah menu atau reload. Garis maju perlahan selama loading, lalu penuh dan menghilang. Pasangkan dengan Skeleton di isi halaman. Di AdminLayout cukup pakai prop loading.',
      en: "A thin line along the top of the page while something loads, e.g. a page's data after navigation or a reload. It creeps forward while loading, then fills up and fades out. Pair it with Skeleton in the content. In AdminLayout just use its loading prop.",
    },
    api: [
      {
        name: 'LoadingBar',
        props: [
          ['loading', { id: 'Sedang memuat', en: 'Whether something is loading' }, 'boolean', 'false'],
          [
            'fixed',
            { id: 'true: di atas jendela, di atas header. false: di atas induk terdekat yang diberi class relative', en: 'true: top of the window, above the header. false: top of the nearest parent with the relative class' },
            'boolean',
            'true',
          ],
          ['height', { id: 'Tebal garis (px)', en: 'Line thickness (px)' }, 'number', '3'],
          ['color', { id: 'Warna garis', en: 'Line color' }, 'string', "'var(--color-primary)'"],
          ['delay', { id: 'Tunggu (ms) sebelum tampil, agar loading yang sangat cepat tidak berkedip. Bila sudah tampil, garis tetap ada minimal 300 ms', en: "Wait (ms) before showing, so very quick loads don't flash. Once shown, the line stays at least 300 ms" }, 'number', '200'],
          ['percent', { id: 'Progres sungguhan (0-100) bila diketahui, misalnya jumlah file yang sudah dimuat dari semuanya. Bar mengikutinya dengan laju yang rata (tidak melesat di awal, tidak melompat di akhir) dan merayap pelan saat menunggu. Tanpa ini bar menebak: cepat di awal, makin lama makin pelan', en: 'Real progress (0-100) when known, e.g. files loaded out of all. The bar follows it at one steady pace (no rush at the start, no jump at the end) and creeps slowly while it waits. Without it the bar guesses: fast at first, slower and slower' }, 'number', '-'],
          [
            'status',
            {
              id: "'error' bila gagal dimuat: garis jadi merah, tetap tampil ±2 detik (tidak memudar seperti sukses), dan pembaca layar mendengar \"Gagal memuat\" sekali. Selalu tampilkan juga pesan galat di halaman (Alert / Result). Kembalikan ke 'normal' saat memuat lagi",
              en: "'error' when the load failed: the line turns red, stays about 2 seconds (no fade like a success), and screen readers hear \"Failed to load\" once. Always show the error message on the page too (Alert / Result). Set it back to 'normal' when loading again",
            },
            "'normal' | 'error'",
            "'normal'",
          ],
          ['timeout', { id: 'Bila masih memuat setelah sekian ms, garis berwarna peringatan, pembaca layar diberi tahu bahwa ini lebih lama dari biasanya, dan onTimeout dipanggil. 0 mematikannya', en: 'When still loading after this many ms, the line turns to the warning color, screen readers hear it takes longer than usual, and onTimeout runs. 0 turns it off' }, 'number', '30000'],
          ['onTimeout', { id: 'Dipanggil sekali saat loading melewati timeout, mis. untuk menampilkan pesan atau membatalkan permintaan', en: 'Called once when loading runs past timeout, e.g. to show a message or cancel the request' }, '() => void', '-'],
          ['announce', { id: 'Beri tahu pembaca layar: "Memuat…" bila lewat 1 detik, lalu sekali "Selesai dimuat" atau "Gagal memuat"', en: 'Tell screen readers: "Loading…" after 1 second, then once "Loaded" or "Failed to load"' }, 'boolean', 'true'],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ label, loading, loaded, failed, slow }', '-'],
          ['aria-label', { id: 'Nama untuk pembaca layar', en: 'Name for screen readers' }, 'string', "locale label ('Memuat')"],
          ...custom('loading-bar', ['bar', 'glow']),
        ],
      },
      {
        name: 'LoadingBarController',
        props: [
          ['start', { id: 'useLoadingBar(): satu muat dimulai. Mengembalikan fungsi untuk mengakhirinya (sama dengan done)', en: 'useLoadingBar(): a load begins. Returns a function that ends it (same as done)' }, '() => () => void', '-'],
          ['done', { id: 'Satu muat selesai dengan baik', en: 'A load ended well' }, '() => void', '-'],
          ['error', { id: 'Satu muat gagal: setelah semua muat yang berjalan selesai, garis menampilkan galat', en: 'A load failed: once all running loads end, the line shows the error' }, '() => void', '-'],
          ['active', { id: 'Jumlah muat yang masih berjalan', en: 'How many loads still run' }, 'number', '-'],
          ['props', { id: 'Sebar ke <LoadingBar {...bar.props} />: loading selama ada muat yang berjalan, status error bila salah satunya gagal', en: 'Spread onto <LoadingBar {...bar.props} />: loading while any load runs, status error when one of them failed' }, '{ loading, status }', '-'],
        ],
      },
    ],
  },
  {
    id: 'progress',
    group: 'feedback',
    title: 'Progress',
    description: {
      id: 'Menunjukkan kemajuan suatu proses dalam bentuk bar atau lingkaran. Saat nilainya berubah, bar dan lingkaran bergerak ke nilai baru; dengan steps, blok terisi satu per satu (atau kosong mulai dari blok terakhir).',
      en: "Shows how far a process has gone, as a bar or a circle. When the value changes the bar and circle move to it; with steps the blocks fill one after another (or empty from the last one).",
    },
    api: [
      {
        name: 'Progress',
        props: [
          [
            'percent',
            {
              id: 'Persentase 0-100; di bawah 100 dibulatkan ke bawah, desimal mengikuti locale (45,5%). null = jumlah belum diketahui: bagian yang bergeser dan "Memuat…", tanpa aria-valuenow',
              en: 'Percentage 0-100; below 100 it is rounded down, decimals follow the locale (45.5%). null = the amount is not known: a sliding segment and "Loading…", no aria-valuenow',
            },
            'number | null',
            '0',
          ],
          ['type', { id: 'Bentuk', en: 'Shape' }, "'line' | 'circle' | 'dashboard'", "'line'"],
          [
            'variant',
            {
              id: 'bold: bar / lingkaran lebih tebal, persen tebal yang berwarna sesuai status dengan ikon kecil ✓ / ✕ di sampingnya; classic: lebih tipis dengan ikon ✓ / ✕',
              en: 'bold: thicker bar / ring, a bold percentage colored by status with a small ✓ / ✕ next to it; classic: thinner, with ✓ / ✕ icons',
            },
            "'bold' | 'classic'",
            "'bold'",
          ],
          ['status', { id: 'Status; 100% otomatis success', en: 'Status; 100% becomes success automatically' }, "'normal' | 'active' | 'success' | 'exception'", '-'],
          ['showInfo', { id: 'Tampilkan persentase / ikon', en: 'Show the percentage / icon' }, 'boolean', 'true'],
          ['format', { id: 'Teks kustom', en: 'Custom text' }, '(percent, successPercent) => ReactNode', '-'],
          ['strokeColor', { id: 'Warna atau gradasi', en: 'Color or gradient' }, 'string | { from, to }', '-'],
          ['trailColor', { id: 'Warna latar bar', en: 'Bar background color' }, 'string', '-'],
          ['strokeLinecap', { id: 'Ujung bar', en: 'Bar ends' }, "'round' | 'square' | 'butt'", "'round'"],
          ['size', { id: 'Bar: tinggi atau [lebar, tinggi]; lingkaran: diameter', en: 'Bar: height or [width, height]; circle: diameter' }, "'default' | 'small' | number | [w, h]", "'default'"],
          ['strokeWidth', { id: 'Tebal dalam px: tinggi bar, atau tebal cincin pada lingkaran / dashboard', en: 'Thickness in px: the bar height, or the ring thickness on circle / dashboard' }, 'number', '-'],
          ['steps', { id: 'Bar dipecah menjadi blok', en: 'Split the bar into blocks' }, 'number', '-'],
          ['success', { id: 'Bagian hijau di depan', en: 'Green segment in front' }, '{ percent, strokeColor? }', '-'],
          ['gapDegree', { id: 'Dashboard: besar celah bawah', en: 'Dashboard: size of the bottom gap' }, 'number', '75'],
          [
            'percentPosition',
            {
              id: "Bar saja: type 'inner' menaruh persen di dalam bagian terisi; align start/center/end",
              en: "Bar only: type 'inner' puts the percentage inside the filled part; align start / center / end",
            },
            "{ type?: 'inner' | 'outer', align?: 'start' | 'center' | 'end' }",
            "{ type: 'outer', align: 'end' }",
          ],
          [
            'aria-label',
            {
              id: 'Nama untuk pembaca layar, mis. apa yang diukur. Atau aria-labelledby ke judul yang tampil; tanpa keduanya dipakai "Progres" dari locale',
              en: 'Name for screen readers, e.g. what is measured. Or aria-labelledby pointing at a visible heading; without both the locale\'s "Progress" is used',
            },
            'string',
            '-',
          ],
          [
            'valueText',
            {
              id: 'Teks yang dibaca pembaca layar (aria-valuetext). Bawaan: teks yang tampil (juga dari format) ditambah status, mis. "70%, Gagal"',
              en: 'Text read by screen readers (aria-valuetext). By default the shown text (also from format) plus the status, e.g. "70%, Failed"',
            },
            'string | (percent, successPercent) => string',
            '-',
          ],
          ['announce', { id: 'Umumkan dengan sopan ke pembaca layar: 25/50/75%, lalu "Selesai" atau "Gagal" satu kali', en: 'Announce politely to screen readers: 25/50/75%, then "Done" or "Failed" once' }, 'boolean', 'false'],
          ['locale', { id: 'Teks: label, done, failed, loading', en: 'Texts: label, done, failed, loading' }, 'object', '-'],
          ...custom('progress', ['rail', 'track', 'success', 'step', 'text']),
        ],
      },
    ],
  },
  {
    id: 'skeleton',
    group: 'feedback',
    title: 'Skeleton',
    description: {
      id: 'Kerangka abu-abu yang tampil selama data dimuat.',
      en: "Grey placeholders shown while data loads.",
    },
    api: [
      {
        name: 'Skeleton',
        props: [
          [
            'loading',
            {
              id: 'true = kerangka, false = children. Wadahnya tetap ada di kedua keadaan (aria-busy true lalu false; saat false memakai display: contents), jadi pergantian ke isi asli diumumkan. Bentuk kerangka disembunyikan dari pembaca layar; yang dibacakan hanya satu teks "Memuat…"',
              en: 'true = placeholder, false = children. The wrapper stays in both states (aria-busy true, then false; display: contents when false), so the switch to the real content is announced. The shapes are hidden from screen readers; they hear one "Loading…" text',
            },
            'boolean',
            'true',
          ],
          ['active', { id: 'Efek kilau', en: 'Shimmer animation' }, 'boolean', 'false'],
          ['avatar', { id: 'Lingkaran avatar di kiri', en: 'Avatar circle on the left' }, "boolean | { size?, shape? }", 'false'],
          ['title', { id: 'Baris judul', en: 'Title line' }, 'boolean | { width? }', 'true'],
          ['paragraph', { id: 'Baris paragraf; width per baris atau baris terakhir', en: 'Paragraph lines; width per row or of the last row' }, 'boolean | { rows?, width? }', 'true'],
          ['round', { id: 'Baris membulat', en: 'Rounded lines' }, 'boolean', 'false'],
          ['children', { id: 'Isi asli, tampil saat loading={false}', en: 'Real content, shown when loading={false}' }, 'ReactNode', '-'],
          [
            'locale',
            { id: 'Teks komponen ini ({ loading }: teks untuk pembaca layar selama memuat); bisa juga lewat ConfigProvider', en: "This component's texts ({ loading }: what screen readers hear while it loads); also through ConfigProvider" },
            '{ loading }',
            '-',
          ],
          ...custom('skeleton', ['avatar', 'content', 'title', 'paragraph', 'line']),
        ],
      },
      {
        name: 'Skeleton.Avatar / Button / Input / Image / Node',
        props: [
          ['active', { id: 'Efek kilau', en: 'Shimmer animation' }, 'boolean', 'false'],
          [
            'aria-hidden',
            {
              id: 'Bentuk lepas disembunyikan dari pembaca layar. Beri wadah bagian halaman yang sedang dimuat aria-busy="true" dan satu teks sr-only "Memuat…"',
              en: 'Shapes on their own are hidden from screen readers. Give the page part that is loading aria-busy="true" and one sr-only "Loading…" text',
            },
            'boolean',
            'true',
          ],
          ['size', { id: 'Ukuran (Avatar, Button, Input)', en: 'Size (Avatar, Button, Input)' }, "'large' | 'default' | 'small' | number", "'default'"],
          ['shape', { id: 'Bentuk (Avatar: circle/square, Button: default/circle/round)', en: 'Shape (Avatar: circle/square, Button: default/circle/round)' }, 'string', '-'],
          ['block', { id: 'Lebar penuh (Button, Input)', en: 'Full width (Button, Input)' }, 'boolean', 'false'],
          ['className / style', { id: 'Class / style tambahan; class Anda menang atas class bawaan untuk properti yang sama', en: 'Extra class / style; your classes win over the built-in ones for the same property' }, 'string / React.CSSProperties', '-'],
          [
            'classNames / styles',
            {
              id: 'Class / style per bagian: root, dan icon untuk Image. Bertanda data-slot="skeleton-avatar", "skeleton-button", "skeleton-input", "skeleton-image" (ikonnya "skeleton-image-icon"), "skeleton-node". Nilai bawaan bisa diatur lewat ConfigProvider components dengan kunci \'Skeleton.Avatar\', \'Skeleton.Button\', dst.',
              en: 'Class / style per part: root, plus icon for Image. They carry data-slot="skeleton-avatar", "skeleton-button", "skeleton-input", "skeleton-image" (its icon "skeleton-image-icon"), "skeleton-node". Defaults can come from ConfigProvider components with the keys \'Skeleton.Avatar\', \'Skeleton.Button\', etc.',
            },
            "Partial<Record<'root' | 'icon', string>> / Partial<Record<'root' | 'icon', React.CSSProperties>>",
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'grid',
    group: 'layout',
    title: 'Grid',
    description: {
      id: 'Grid 24 kolom untuk menyusun halaman: Row sebagai baris, Col sebagai kolom, dengan ukuran per lebar layar.',
      en: "A 24-column grid for laying out pages: Row for rows, Col for columns, with sizes per screen width.",
    },
    api: [
      {
        name: 'Row',
        props: [
          [
            'gutter',
            {
              id: 'Jarak antar kolom (px); [horizontal, vertikal]; atau objek responsif { xs: 8, md: 16 }. Baris melebar setengah gutter ke kiri dan kanan (margin negatif): taruh di wadah dengan padding minimal sebesar itu, atau halaman bisa tergeser ke samping di layar sempit',
              en: 'Space between columns (px); [horizontal, vertical]; or a responsive object { xs: 8, md: 16 }. The row reaches out by half the gutter on each side (negative margin): put it in a container with at least that much padding, or the page can scroll sideways on a narrow screen',
            },
            'number | object | [h, v]',
            '0',
          ],
          ['align', { id: 'Perataan vertikal kolom', en: 'Vertical alignment of the columns' }, "'top' | 'middle' | 'bottom' | 'stretch'", '-'],
          [
            'justify',
            { id: 'Perataan horizontal kolom', en: 'Horizontal alignment of the columns' },
            "'start' | 'end' | 'center' | 'space-between' | 'space-around' | 'space-evenly'",
            '-',
          ],
          ['wrap', { id: 'Kolom turun ke baris berikutnya bila penuh', en: 'Columns wrap to the next line when full' }, 'boolean', 'true'],
          ...custom('row', []),
        ],
      },
      {
        name: 'Col',
        props: [
          ['span', { id: 'Lebar dalam kolom (dari 24); 0 menyembunyikan', en: 'Width in columns (out of 24); 0 hides it' }, 'number', '-'],
          ['offset', { id: 'Kolom kosong di sebelah kiri', en: 'Empty columns on the left' }, 'number', '0'],
          [
            'order',
            {
              id: 'Urutan tampil. Hanya tampilan yang berubah: Tab dan pembaca layar tetap mengikuti urutan di kode, jadi jangan dipakai untuk isi yang urutannya penting',
              en: 'Display order. Only the look changes: Tab and screen readers still follow the source order, so do not use it where the order matters',
            },
            'number',
            '-',
          ],
          [
            'push / pull',
            {
              id: 'Geser ke kanan / kiri sejumlah kolom (terbalik di halaman kanan-ke-kiri). Sama seperti order, hanya tampilan',
              en: 'Move right / left by a number of columns (mirrored on a right-to-left page). Like order, the look only',
            },
            'number',
            '0',
          ],
          ['flex', { id: "Angka = rasio, '120px' = lebar tetap, 'auto' = isi sisa ruang", en: "Number = ratio, '120px' = fixed width, 'auto' = fill the remaining space" }, 'number | string', '-'],
          [
            'xs / sm / md / lg / xl / xxl',
            { id: 'span, atau { span, offset, ... }, untuk lebar layar ≥ 0 / 576 / 768 / 992 / 1200 / 1600 px', en: 'span, or { span, offset, ... }, for screens ≥ 0 / 576 / 768 / 992 / 1200 / 1600 px' },
            'number | object',
            '-',
          ],
          ...custom('col', []),
        ],
      },
      {
        name: 'Grid.useBreakpoint()',
        props: [['(return)', { id: 'Breakpoint yang aktif untuk lebar layar sekarang', en: 'Breakpoints active for the current screen width' }, '{ xs, sm, md, lg, xl, xxl }: boolean', '-']],
      },
    ],
  },
  {
    id: 'divider',
    group: 'layout',
    title: 'Divider',
    description: {
      id: 'Garis pemisah antar bagian halaman atau form, boleh dengan judul di tengah atau di tepi, atau garis tegak pendek di antara item sebaris (mis. tautan di toolbar).',
      en: 'A line between sections of a page or a form, optionally with a title in the middle or at an edge, or a short vertical line between inline items (e.g. links in a toolbar).',
    },
    api: [
      {
        name: 'Divider',
        props: [
          ['type', { id: 'Arah garis: horizontal di antara bagian, vertical di antara item sebaris', en: 'Line direction: horizontal between sections, vertical between inline items' }, "'horizontal' | 'vertical'", "'horizontal'"],
          ['vertical', { id: 'Singkatan untuk type="vertical"', en: 'Shorthand for type="vertical"' }, 'boolean', 'false'],
          [
            'orientation',
            { id: "Arah garis ('horizontal' | 'vertical', sama dengan type) atau posisi judul ('left' | 'right' | 'center', sama dengan titlePlacement)", en: "Line direction ('horizontal' | 'vertical', same as type) or title position ('left' | 'right' | 'center', same as titlePlacement)" },
            "'horizontal' | 'vertical' | 'left' | 'right' | 'center'",
            '-',
          ],
          ['titlePlacement', { id: 'Posisi judul di garis; left / start dan right / end mengikuti arah halaman', en: 'Where the title sits on the line; left / start and right / end follow the page direction' }, "'start' | 'center' | 'end' | 'left' | 'right'", "'center'"],
          ['orientationMargin', { id: 'Jarak judul dari tepi saat di start / end (angka = px); 0 = rata tepi', en: 'Distance of the title from the edge at start / end (number = px); 0 = flush' }, 'number | string', '5%'],
          ['variant', { id: 'Gaya garis', en: 'Line style' }, "'solid' | 'dashed' | 'dotted'", "'solid'"],
          ['dashed', { id: 'Garis putus-putus (sama dengan variant="dashed")', en: 'Dashed line (same as variant="dashed")' }, 'boolean', 'false'],
          ['plain', { id: 'Judul biasa: tebal normal dan ukuran teks isi, bukan seperti subjudul', en: 'Plain title: normal weight and body text size, not heading-like' }, 'boolean', 'false'],
          ['size', { id: 'Jarak atas-bawah garis horizontal: small 8px, middle 16px, large 24px', en: 'Space above and below a horizontal line: small 8px, middle 16px, large 24px' }, "'small' | 'middle' | 'large'", "'large'"],
          ['children', { id: 'Judul di garis (hanya horizontal)', en: 'Title in the line (horizontal only)' }, 'ReactNode', '-'],
          ...custom('divider', ['rail', 'content']),
        ],
      },
    ],
  },
  {
    id: 'flex',
    group: 'layout',
    title: 'Flex',
    description: {
      id: 'Kotak flex untuk menyusun baris atau kolom dengan jarak: toolbar, judul dengan tombol aksi, deretan tombol form, kartu berdampingan. Berbeda dengan Space, Flex tidak membungkus tiap item dengan kotak sendiri.',
      en: 'A flex box for a row or a column of items with a gap: toolbars, a title with action buttons, form buttons, cards side by side. Unlike Space, Flex does not wrap each item in its own box.',
    },
    api: [
      {
        name: 'Flex',
        props: [
          ['vertical', { id: 'Susun dari atas ke bawah (flex-direction: column)', en: 'Stack from top to bottom (flex-direction: column)' }, 'boolean', 'false'],
          ['orientation', { id: "Sama dengan vertical bila 'vertical'", en: "Same as vertical when 'vertical'" }, "'horizontal' | 'vertical'", "'horizontal'"],
          ['wrap', { id: 'Turun baris bila penuh: true atau nilai flex-wrap', en: 'Wrap onto the next line: true or a flex-wrap value' }, "boolean | 'wrap' | 'nowrap' | 'wrap-reverse'", 'false'],
          ['justify', { id: 'justify-content: flex-start, center, flex-end, space-between, space-around, space-evenly, ...', en: 'justify-content: flex-start, center, flex-end, space-between, space-around, space-evenly, ...' }, 'string', '-'],
          ['align', { id: 'align-items: flex-start, center, flex-end, baseline, stretch, ...', en: 'align-items: flex-start, center, flex-end, baseline, stretch, ...' }, 'string', '-'],
          ['flex', { id: 'Nilai flex kotak itu sendiri, mis. 1 atau "1 1 auto"', en: 'The flex value of the box itself, e.g. 1 or "1 1 auto"' }, 'string | number', '-'],
          ['gap', { id: 'Jarak antar item: small 8px, middle 16px, large 24px, angka px, atau panjang CSS apa pun', en: 'Gap between items: small 8px, middle 16px, large 24px, a number of px or any CSS length' }, "'small' | 'middle' | 'large' | number | string", '-'],
          ['component', { id: 'Elemen yang dirender, mis. "section" atau "ul"', en: 'The element to render, e.g. "section" or "ul"' }, 'React.ElementType', "'div'"],
          ...custom('flex', []),
        ],
      },
    ],
  },
  {
    id: 'typography',
    group: 'dataDisplay',
    title: 'Typography',
    description: {
      id: 'Gaya teks halaman: Title untuk judul h1 sampai h5, Text untuk teks sebaris, Paragraph untuk blok teks, Link untuk tautan. Semuanya bisa diberi warna sesuai arti (type), dekorasi (tebal, miring, garis bawah, coret, stabilo, kode, tombol keyboard), tombol salin, dan teks panjang yang dipotong dengan "…" lalu bisa dibuka.',
      en: 'Text styles of a page: Title for h1 to h5 headings, Text for inline text, Paragraph for blocks of text, Link for links. Each can take a color by meaning (type), decorations (bold, italic, underline, strike-through, highlight, code, keyboard key), a copy button, and long text cut with "…" that can open.',
    },
    api: [
      {
        name: 'Typography.Text',
        props: [
          ...TYPO_COMMON,
          ['ellipsis', { id: 'Potong jadi satu baris dengan "…"; { tooltip } menampilkan teks lengkap saat disorot atau difokus (teks terpotong bisa dicapai dengan Tab)', en: 'Cut to one line with "…"; { tooltip } shows the full text on hover or focus (cut text can be reached with Tab)' }, 'boolean | { tooltip }', 'false'],
        ],
      },
      {
        name: 'Typography.Paragraph',
        props: [
          ...TYPO_COMMON,
          ['ellipsis', { id: 'Potong setelah beberapa baris dengan "…"; lihat tabel TypographyEllipsis', en: 'Cut after some lines with "…"; see the TypographyEllipsis table' }, 'boolean | TypographyEllipsis', 'false'],
        ],
      },
      {
        name: 'Typography.Title',
        props: [
          ['level', { id: 'Tingkat judul: h1 sampai h5', en: 'Heading level: h1 to h5' }, '1 | 2 | 3 | 4 | 5', '1'],
          ...TYPO_COMMON,
          ['ellipsis', { id: 'Potong setelah beberapa baris dengan "…"; lihat tabel TypographyEllipsis', en: 'Cut after some lines with "…"; see the TypographyEllipsis table' }, 'boolean | TypographyEllipsis', 'false'],
        ],
      },
      {
        name: 'Typography.Link',
        props: [
          ['href / target', { id: 'Alamat dan target tautan; target="_blank" otomatis diberi rel="noopener noreferrer"', en: 'Link address and target; target="_blank" gets rel="noopener noreferrer" automatically' }, 'string', '-'],
          [
            'onClick',
            {
              id: 'Tanpa href, Link menjadi tombol: role="button", bisa dicapai dengan Tab, Enter dan Spasi menjalankannya. Untuk pindah halaman, tetap beri href',
              en: 'Without href the Link acts as a button: role="button", reachable with Tab, Enter and Space run it. To go to another page, give an href',
            },
            '(event) => void',
            '-',
          ],
          ...TYPO_COMMON.filter((r) => !['type', 'typeLabel', 'mark', 'code', 'keyboard'].includes(r[0])),
          ['ellipsis', { id: 'Potong jadi satu baris dengan "…"', en: 'Cut to one line with "…"' }, 'boolean | { tooltip }', 'false'],
        ],
      },
      {
        name: 'TypographyCopyable',
        props: [
          ['text', { id: 'Teks yang disalin; boleh fungsi (juga async). Default: teks yang tampil', en: 'Text to copy; may be a function (async too). Default: the text shown' }, 'string | (() => string | Promise<string>)', '-'],
          ['onCopy', { id: 'Dipanggil setelah berhasil menyalin', en: 'Called after copying' }, '(event) => void', '-'],
          ['icon', { id: 'Ikon tombol: [sebelum, sesudah menyalin]', en: 'Button icons: [before, after copying]' }, '[ReactNode, ReactNode]', '-'],
          ['tooltips', { id: 'Tooltip: [sebelum, sesudah menyalin]; false = tanpa tooltip. Saat gagal, tooltip selalu "Gagal menyalin"', en: 'Tooltips: [before, after copying]; false = none. When copying fails the tooltip is always "Could not copy"' }, 'false | [ReactNode, ReactNode]', '["Salin", "Tersalin"]'],
        ],
      },
      {
        name: 'TypographyEllipsis',
        props: [
          ['rows', { id: 'Jumlah baris sebelum dipotong', en: 'Lines shown before the cut' }, 'number', '1'],
          ['expandable', { id: 'Tombol "selengkapnya" membuka teks penuh lalu fokus pindah ke teks itu; \'collapsible\' juga menambah tombol untuk menutupnya lagi (fokus tetap di tombol)', en: '"more" opens the full text and focus moves to that text; \'collapsible\' also adds a button to close it again (focus stays on the button)' }, "boolean | 'collapsible'", 'false'],
          ['expanded', { id: 'Teks sedang terbuka (dikontrol)', en: 'The text is open (controlled)' }, 'boolean', '-'],
          ['symbol', { id: 'Isi tombol: elemen, atau fungsi dari status terbuka', en: 'Button content: a node, or a function of the open state' }, 'ReactNode | ((expanded) => ReactNode)', '"selengkapnya" / "lebih sedikit"'],
          ['tooltip', { id: 'Teks lengkap di tooltip selama terpotong; true = isinya sendiri', en: 'Full text in a tooltip while cut; true = the content itself' }, 'boolean | ReactNode', '-'],
          ['onExpand', { id: 'Dibuka atau ditutup lewat tombol', en: 'Opened or closed by the button' }, '(event, { expanded }) => void', '-'],
          ['onEllipsis', { id: 'Teks mulai atau berhenti terpotong (mis. setelah ukuran berubah)', en: 'The text started or stopped being cut (e.g. after a resize)' }, '(ellipsis: boolean) => void', '-'],
        ],
      },
      {
        name: 'Typography',
        props: [...custom('typography', [])],
      },
    ],
  },
  {
    id: 'segmented',
    group: 'dataEntry',
    title: 'Segmented',
    description: {
      id: 'Deretan pilihan dalam satu jalur untuk memilih nilai, periode, atau tampilan dari data yang sama (Daftar / Papan, Harian / Mingguan / Bulanan); untuk panel isi yang berbeda, pakai Tabs. Pilihan aktif duduk di atas penanda bergaris tepi yang bergeser halus. Bekerja seperti radio: tombol panah memindah pilihan, Home / End ke pilihan pertama / terakhir.',
      en: 'A row of options in one track for choosing a value, a period or a view of the same data (List / Board, Daily / Weekly / Monthly); for panels with different content, use Tabs. The chosen option sits on an outlined thumb that slides smoothly. Works like a radio group: the arrow keys move the choice, Home / End go to the first / last option.',
    },
    api: [
      {
        name: 'Segmented',
        props: [
          [
            'options',
            {
              id: 'Pilihan: nilai biasa, atau objek { value, label, icon, disabled, disabledReason, title, className }. disabledReason (bersama disabled) menjelaskan kenapa pilihan nonaktif: dibacakan pembaca layar dan jadi tooltip. Pilihan ikon saja diberi nama dari title (tanpa title: nilainya); label teks lebih baik, karena tooltip tidak muncul saat fokus atau sentuh',
              en: 'Options: plain values, or objects { value, label, icon, disabled, disabledReason, title, className }. disabledReason (with disabled) tells why the option is disabled: read by screen readers and shown as the tooltip. An icon-only option is named by its title (without one: its value); a text label is better, as a tooltip does not show on focus or touch',
            },
            '(string | number | SegmentedOptionType)[]',
            '-',
          ],
          [
            'aria-label / aria-labelledby',
            {
              id: 'Nama grup yang dibacakan pembaca layar (mis. "Periode"). Wajib diisi salah satu; tanpa nama, mode pengembangan memberi peringatan di konsol',
              en: 'Name of the group read by screen readers (e.g. "Period"). Set one of them; without a name, development mode warns in the console',
            },
            'string',
            '-',
          ],
          ['value', { id: 'Nilai terpilih (dikontrol)', en: 'Chosen value (controlled)' }, 'string | number', '-'],
          ['defaultValue', { id: 'Nilai terpilih di awal', en: 'Value chosen at first' }, 'string | number', { id: 'pilihan pertama', en: 'the first option' }],
          [
            'onChange',
            {
              id: 'Pilihan lain dipilih. Setiap tekan tombol panah langsung memilih dan memanggilnya, jadi tunda (debounce) pemuatan data yang berat',
              en: 'Another option was chosen. Every arrow key press chooses and calls it, so delay (debounce) heavy data loading',
            },
            '(value) => void',
            '-',
          ],
          ['block', { id: 'Selebar wadahnya; pilihan berbagi lebar sama rata dan teks panjang turun baris. Tanpa block, deretan yang terlalu lebar bisa digulir ke samping: pilihan aktif digulir agar terlihat dan tepi yang tersembunyi memudar', en: 'Fill the width of the parent; options share it evenly and long text wraps. Without block, a row that is too wide scrolls sideways: the chosen option is scrolled into view and the hidden edges fade' }, 'boolean', 'false'],
          ['disabled', { id: 'Semua pilihan nonaktif', en: 'All options disabled' }, 'boolean', 'false'],
          ['size', { id: 'Tinggi dan ukuran teks (di layar sentuh setiap pilihan minimal 44 px)', en: 'Height and text size (on touch screens every option is at least 44 px)' }, "'small' | 'middle' | 'large'", "'middle'"],
          ['vertical / orientation', { id: 'Pilihan disusun dari atas ke bawah', en: 'Options stacked from top to bottom' }, "boolean / 'horizontal' | 'vertical'", 'false'],
          ['shape', { id: 'Sudut: default (sedikit membulat) atau round (pil)', en: 'Corners: default (slightly rounded) or round (pill)' }, "'default' | 'round'", "'default'"],
          ['name', { id: 'Nama input radio (untuk form biasa)', en: 'Name of the radio inputs (for a native form)' }, 'string', { id: 'nama unik', en: 'a unique name' }],
          ...custom('segmented', ['item', 'label', 'icon', 'thumb']),
        ],
      },
    ],
  },
  {
    id: 'list',
    group: 'dataDisplay',
    title: 'List',
    description: {
      id: 'Daftar item sederhana: orang, file, notifikasi, dokumen terakhir. Tiap item berisi avatar, judul, deskripsi, aksi, dan isi tambahan. Lebih ringan daripada Table bila baris tidak butuh kolom; grid menyusun item sebagai kartu.',
      en: 'A simple list of items: people, files, notifications, recent documents. Each item holds an avatar, a title, a description, actions and an extra. Lighter than a Table when the rows need no columns; grid lays the items out as cards.',
    },
    api: [
      {
        name: 'List',
        props: [
          ['dataSource', { id: 'Data item', en: 'The items' }, 'T[]', '-'],
          ['renderItem', { id: 'Menggambar satu item, biasanya <List.Item>. Aksi yang sama di tiap item (atau hanya ikon) diberi aria-label yang menyebut itemnya, mis. "Buka PR-0456"', en: 'Draws one item, usually a <List.Item>. Give the same action on every item (or an icon-only one) an aria-label naming its item, e.g. "Open PR-0456"' }, '(item, index) => ReactNode', '-'],
          ['rowKey', { id: 'Kunci item: nama field atau fungsi', en: 'Key of an item: a field name or a function' }, 'string | (item) => Key', "'key'"],
          ['header / footer', { id: 'Pita di atas / di bawah item; header juga menjadi nama daftar bagi pembaca layar', en: 'Band above / below the items; the header also names the list for screen readers' }, 'ReactNode', '-'],
          ['bordered', { id: 'Bingkai di sekeliling daftar', en: 'Border around the list' }, 'boolean', 'false'],
          ['split', { id: 'Garis di antara item', en: 'Lines between items' }, 'boolean', 'true'],
          ['size', { id: 'Kerapatan item', en: 'Item spacing' }, "'small' | 'default' | 'large'", "'default'"],
          ['itemLayout', { id: 'horizontal: aksi di kanan (di layar sempit turun ke bawah isi); vertical: aksi di bawah isi dan ruang untuk extra besar (gambar)', en: 'horizontal: actions on the right (under the content on a narrow screen); vertical: actions under the content and room for a large extra (a picture)' }, "'horizontal' | 'vertical'", "'horizontal'"],
          ['grid', { id: 'Item sebagai grid kartu: { gutter, column, xs, sm, md, lg, xl, xxl }. column berlaku mulai sm; di ponsel (xs) 1 kolom kecuali xs diisi', en: 'Items as a grid of cards: { gutter, column, xs, sm, md, lg, xl, xxl }. column applies from sm up; a phone (xs) gets 1 column unless xs is set' }, 'ListGridConfig', '-'],
          ['loading', { id: 'Memuat: kerangka item selama belum ada data (bukan "Tidak ada data"), spinner di atas item bila sudah ada (true atau props Spin). Selama memuat isi tidak bisa diklik atau dicapai dengan Tab', en: 'Loading: placeholder items while there is no data yet (not "No data"), a spinner over the items otherwise (true or Spin props). While loading the content cannot be clicked or reached with Tab' }, 'boolean | SpinProps', 'false'],
          ['error', { id: 'Item gagal dimuat: true, atau alasannya (teks atau elemen). Menampilkan pesan dan tombol "Muat ulang" (dengan onRetry)', en: 'The items could not be loaded: true, or the reason (text or element). Shows a message and a "Reload" button (with onRetry)' }, 'boolean | ReactNode', 'false'],
          ['onRetry', { id: 'Dipanggil tombol "Muat ulang"; tanpanya tombol tidak tampil', en: 'Called by the "Reload" button; without it the button is left out' }, '() => void', '-'],
          ['filtered', { id: 'Pencarian atau filter aktif: daftar kosong menulis "tidak ada hasil", bukan "tidak ada data". Teks = kata cari, disebut dalam pesan', en: 'A search or filter is active: an empty list says "no results" instead of "no data". A text is the search term, named in the message' }, 'boolean | string', 'false'],
          ['onClearFilters', { id: 'Dipanggil tombol "Hapus filter" pada keadaan tanpa hasil; tanpanya tombol tidak tampil', en: 'Called by the "Clear filters" button of the no-results state; without it the button is left out' }, '() => void', '-'],
          ['pagination', { id: 'Paging: props Pagination plus position (top | bottom | both), atau false. Menulis "1–10 dari 25" kecuali showTotal false; setelah pindah halaman dari pager bawah daftar digulir ke awal dan rentang barunya diumumkan. Dengan total, data dianggap satu halaman dari server dan tidak dipotong', en: 'Paging: Pagination props plus position (top | bottom | both), or false. Shows "1–10 of 25" unless showTotal is false; after a page change from the bottom pager the list scrolls to its start and the new range is read out. With total the data is one server page and is not cut' }, 'false | ListPaginationConfig', 'false'],
          ['loadMore', { id: 'Di bawah item, mis. tombol "Muat lagi" buatan sendiri (menang atas onLoadMore)', en: 'Under the items, e.g. a "Load more" button of your own (wins over onLoadMore)' }, 'ReactNode', '-'],
          ['onLoadMore', { id: 'Tombol "Muat lagi" bawaan. Kembalikan promise pemuatan: tombol memuat dan menolak klik kedua sampai selesai; item baru diumumkan dan fokus tetap di tombol', en: 'A built-in "Load more" button. Return the promise of the load: the button shows it is loading and ignores a second click until it settles; the new items are read out and the focus stays on the button' }, '() => void | Promise', '-'],
          ['hasMore', { id: 'Masih ada item untuk dimuat; false mengganti tombol dengan "Semua item sudah tampil" (bisa difokus)', en: 'More items can be loaded; false swaps the button for "All items are shown" (focusable)' }, 'boolean', 'true'],
          ['loadingMore', { id: 'Muat lagi sedang berjalan (bila onLoadMore tidak mengembalikan promise)', en: 'The load-more is running (when onLoadMore returns no promise)' }, 'boolean', '-'],
          ['locale', { id: 'Teks: emptyText berupa teks (tampil di Empty) atau elemen, mis. kalimat "Belum ada X" dengan tombol "Buat X"; juga noResultsText, noResultsFor, clearFilters, loadError, retry, loadMore, allLoaded, loadedMore, rangeTotal', en: 'Texts: emptyText as text (shown in an Empty) or any element, e.g. "No X yet" with a "Create X" button; also noResultsText, noResultsFor, clearFilters, loadError, retry, loadMore, allLoaded, loadedMore, rangeTotal' }, 'ListLocale', '-'],
          ['children', { id: 'Item yang ditulis langsung, tanpa dataSource', en: 'Items written by hand, without dataSource' }, 'ReactNode', '-'],
          ...custom('list', ['header', 'items', 'footer', 'loadMore', 'pagination', 'empty', 'error', 'skeleton']),
        ],
      },
      {
        name: 'List.Item',
        props: [
          ['actions', { id: 'Aksi: di ujung (horizontal) atau di bawah isi (vertical), dipisah garis', en: 'Actions: at the end (horizontal) or under the content (vertical), with a line between them' }, 'ReactNode[]', '-'],
          ['extra', { id: 'Isi tambahan di ujung, mis. nominal atau status; di layout vertical, gambar di kanan', en: 'Extra content at the end, e.g. an amount or a status; in the vertical layout, a picture on the right' }, 'ReactNode', '-'],
          ...custom('list-item', ['main', 'actions', 'action', 'extra']),
        ],
      },
      {
        name: 'List.Item.Meta',
        props: [
          ['avatar', { id: 'Gambar di kiri, biasanya Avatar', en: 'Picture on the left, usually an Avatar' }, 'ReactNode', '-'],
          ['title', { id: 'Judul (tautan ke data, nama)', en: 'Title (a link to the record, a name)' }, 'ReactNode', '-'],
          ['description', { id: 'Baris di bawah judul', en: 'Line(s) under the title' }, 'ReactNode', '-'],
          ...custom('list-item-meta', ['avatar', 'content', 'title', 'description']),
        ],
      },
    ],
  },
  {
    id: 'affix',
    group: 'navigation',
    title: 'Affix',
    description: {
      id: 'Menahan isinya tetap terlihat saat halaman digulir: toolbar atau tombol Simpan / Ajukan di form panjang tetap menempel di atas (offsetTop) atau bawah (offsetBottom) layar. Lebar isi dan tempat aslinya di halaman tetap, jadi tidak ada yang melompat. Selama menempel, area gulir diberi scroll-padding setinggi isi, jadi field yang dicapai dengan Tab digulir sampai tidak tertutup. Isi yang terlalu besar untuk layar (mis. saat di-zoom di ponsel) tidak ditempelkan dan ikut tergulir (maxCoverage). Saat ini hanya ada di React; di Web Components, Vue, dan Blazor pakai position: sticky dengan scroll-padding sendiri.',
      en: 'Keeps its content in view while the page scrolls: a toolbar or the Save / Submit buttons of a long form stay at the top (offsetTop) or bottom (offsetBottom) of the screen. The content keeps its width and its place in the page keeps its height, so nothing jumps. While stuck, the scroll area gets a scroll-padding of its height, so a field reached with Tab is scrolled clear of it. Content too large for the screen (e.g. zoomed in on a phone) does not stick and scrolls along (maxCoverage). React only for now; in Web Components, Vue and Blazor use position: sticky with a scroll-padding of your own.',
    },
    api: [
      {
        name: 'Affix',
        props: [
          ['offsetTop', { id: 'Menempel saat isi mencapai jarak ini (px) dari atas area gulir', en: 'Stick when the content reaches this distance (px) from the top of the scroll area' }, 'number', { id: '0 bila offsetBottom tidak diisi', en: '0 when offsetBottom is not set' }],
          ['offsetBottom', { id: 'Menempel saat isi mencapai jarak ini (px) dari bawah area gulir', en: 'Stick when the content reaches this distance (px) from the bottom of the scroll area' }, 'number', '-'],
          ['target', { id: 'Area gulir', en: 'The scroll area' }, '() => HTMLElement | Window | null', '() => window'],
          ['onChange', { id: 'Isi mulai atau berhenti menempel', en: 'The content started or stopped sticking' }, '(affixed: boolean) => void', '-'],
          ['zIndex', { id: 'Urutan tumpuk selama menempel', en: 'Stacking order while stuck' }, 'number', '10'],
          ['maxCoverage', { id: 'Bagian terbesar (0–1) dari area gulir yang boleh ditutup isi yang menempel. Isi yang lebih besar ikut tergulir. 1 = selalu menempel', en: 'The largest share (0–1) of the scroll area the stuck content may cover. Larger content scrolls along. 1 = always stick' }, 'number', '0.25'],
          ...custom('affix', ['affix']),
        ],
      },
    ],
  },
  {
    id: 'selectionbar',
    group: 'dataDisplay',
    title: 'SelectionBar',
    description: {
      id: 'Bilah untuk bertindak atas banyak item terpilih sekaligus: jumlah yang dipilih dan tombol seperti Setujui, Ekspor, atau Hapus, plus "Pilih semua N" dan "Batalkan pilihan" (bisa diurungkan). Fokus kembali ke kotak centang terakhir saat bilah menutup, Alt+A melompat ke bilah, aksi berisiko diletakkan paling akhir, dan kegagalan dilaporkan dengan "Coba lagi". Di atas daftar, atau melayang di bawah layar. Table menampilkannya sendiri lewat rowSelection.actions; pakai SelectionBar langsung untuk List, KanbanBoard, atau daftar buatan sendiri.',
      en: 'A bar for acting on many selected items at once: the selected count and buttons such as Approve, Export or Delete, plus "Select all N" and "Clear selection" (which can be undone). Focus goes back to the last ticked checkbox when the bar closes, Alt+A jumps to the bar, risky actions come last, and failures are reported with "Retry". Above a list, or floating at the bottom of the screen. Table shows one by itself through rowSelection.actions; use SelectionBar directly for a List, a KanbanBoard or a list of your own.',
    },
    api: [
      {
        name: 'SelectionBar',
        props: [
          ['count', { id: 'Jumlah item terpilih; bilah tampil bila lebih dari 0', en: 'How many items are selected; the bar shows when above 0' }, 'number', '-'],
          ['total', { id: 'Jumlah semua item yang tampil (sesudah filter); dengan onSelectAll muncul tombol "Pilih semua N" selama belum semua terpilih', en: 'How many items there are in all (the shown ones, after filters); with onSelectAll a "Select all N" button shows while not all are selected' }, 'number', '-'],
          ['hiddenCount', { id: 'Berapa item terpilih yang tersembunyi oleh filter; di atas 0 bilah menulis "N tersembunyi oleh filter"', en: 'How many selected items are hidden by filters; above 0 the bar says "N hidden by filters"' }, 'number', '0'],
          ['paged', { id: 'Item ada di beberapa halaman: tombol menjadi "Pilih semua N di semua halaman"', en: 'The items sit on several pages: the button says "Select all N on every page"' }, 'boolean', 'false'],
          ['pageSelected', { id: 'Berapa item terpilih yang ada di halaman ini; bila semuanya (dan paged), jumlah ditulis "N di halaman ini dipilih"', en: 'How many selected items are on the shown page; when all of them are (and paged), the count says "N on this page selected"' }, 'number', '-'],
          ['actions', { id: 'Aksi untuk item terpilih: { key, label, icon, danger, type, disabled, confirm, onClick }. Aksi danger diletakkan paling akhir sesudah garis pemisah. Selama satu aksi berjalan, bilah terkunci', en: 'Actions for the selected items: { key, label, icon, danger, type, disabled, confirm, onClick }. Danger actions come last after a separator. While one action runs the bar is locked' }, 'SelectionBarAction[]', '-'],
          ['action.confirm', { id: 'Minta konfirmasi dulu: true (pertanyaan dengan jumlah, mis. "Hapus 12 item?"), teks, fungsi (count) => teks, atau { title, description, okText }. Tanpa description, gelembung menyebut jumlah item; tanpa okText, tombolnya memakai label aksi', en: 'Ask first: true (a question with the count, e.g. "Delete 12 items?"), a text, a function (count) => text, or { title, description, okText }. Without a description the bubble says how many items; without okText the button uses the action label' }, 'boolean | ReactNode | (count) => ReactNode | object', '-'],
          ['action.onClick', { id: 'Menjalankan aksi. Promise memberi spinner; Promise yang gagal menampilkan "Aksi gagal" + "Coba lagi"; hasil { ok, failed } dengan failed > 0 menampilkan "8 berhasil, 2 gagal" + "Coba lagi"', en: 'Runs the action. A Promise shows a spinner; a rejected Promise shows "The action failed" + "Retry"; a result { ok, failed } with failed > 0 shows "8 succeeded, 2 failed" + "Retry"' }, '() => void | { ok, failed } | Promise', '-'],
          ['onClear', { id: 'Mengosongkan pilihan (tombol "Batalkan pilihan", dan Esc di dalam bilah)', en: 'Clears the selection ("Clear selection" button, and Esc inside the bar)' }, '() => void', '-'],
          ['onRestore', { id: 'Mengembalikan pilihan yang dibatalkan; dengan ini bilah menampilkan "Pilihan dibatalkan · Urungkan" beberapa detik', en: 'Brings back the cleared selection; with it the bar shows "Selection cleared · Undo" for a few seconds' }, '() => void', '-'],
          ['onSelectAll', { id: 'Memilih semua item, termasuk di halaman lain', en: 'Selects every item, also on other pages' }, '() => void', '-'],
          ['placement', { id: 'top: pita di atas daftar; bottom: melayang di bawah layar (halaman diberi ruang supaya elemen yang difokus tidak tertutup)', en: 'top: a band above the list; bottom: floating at the bottom of the screen (the page gets room so the focused element is not covered)' }, "'top' | 'bottom'", "'top'"],
          ['open', { id: 'Tampil atau tidak', en: 'Shown or hidden' }, 'boolean', 'count > 0'],
          ['returnFocus', { id: 'Ke mana fokus pindah saat bilah menutup selagi fokus di dalamnya: true = kembali ke elemen sebelum bilah (mis. kotak centang terakhir); fungsi = elemen pengganti bila elemen itu sudah hilang; false = tidak ke mana-mana', en: 'Where focus goes when the bar closes while focus is in it: true = back to the element before the bar (e.g. the last ticked checkbox); a function = the element to use when that one is gone; false = nowhere' }, 'boolean | () => HTMLElement', 'true'],
          ['shortcut', { id: 'Alt+A memindahkan fokus ke bilah yang terbuka (tidak berlaku saat mengetik di kolom isian)', en: 'Alt+A moves focus into the open bar (not while typing in a field)' }, 'boolean', 'true'],
          ['overflowAfter', { id: 'Di layar lebih sempit dari 576 px, aksi biasa (tanpa confirm, bukan danger) sesudah sekian buah masuk ke menu "Lainnya"', en: 'On screens narrower than 576 px, plain actions (no confirm, not danger) after this many go into a "More" menu' }, 'number', '2'],
          ['extra', { id: 'Isi di antara jumlah dan aksi, mis. total nominal', en: 'Content between the count and the actions, e.g. a total amount' }, 'ReactNode', '-'],
          ['children', { id: 'Tombol sendiri setelah aksi', en: 'Own buttons after the actions' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks: selected(n), selectedOf(n, total), selectedOnPage(n), selectAll(total), selectAllPages(total), hidden(n), clear, cleared, undo, confirm(action, n), affects(n), failed, partial(ok, failed), retry, more, label', en: 'Texts: selected(n), selectedOf(n, total), selectedOnPage(n), selectAll(total), selectAllPages(total), hidden(n), clear, cleared, undo, confirm(action, n), affects(n), failed, partial(ok, failed), retry, more, label' }, 'object', '-'],
          ...custom('selection-bar', ['count', 'actions', 'clear', 'selectAll', 'hidden', 'status', 'undo', 'more', 'live']),
        ],
      },
    ],
  },
  {
    id: 'documentviewer',
    group: 'dataDisplay',
    title: 'DocumentViewer',
    description: {
      id: 'Pratinjau lampiran (PDF, gambar, teks) langsung di halaman, mis. di samping form persetujuan, tanpa perlu mengunduh dulu. PDF dibuka dengan penampil bawaan browser: nomor halaman, lompat halaman, thumbnail, dan cetak berasal dari sana. PDF hasil pindai hanya berisi gambar, jadi tidak bisa dibacakan pembaca layar; sediakan unduhan atau versi teksnya. Gambar bisa diperbesar, diperkecil, dan diputar; berkas lain menampilkan tombol unduh. Beberapa berkas mendapat deretan tab.',
      en: "Previews attachments (PDF, pictures, text) inside the page, e.g. next to an approval form, without downloading them first. PDFs open in the browser's own viewer, which brings the page numbers, page jump, thumbnails and printing. A scanned PDF is only pictures, so screen readers cannot read it; offer the download or a text version. Pictures can be zoomed and rotated; other files show a download button. Several files get a strip of tabs.",
    },
    api: [
      {
        name: 'DocumentViewer',
        props: [
          ['files', { id: 'Berkas yang dipratinjau; lihat tabel DocumentViewerFile', en: 'The files to preview; see the DocumentViewerFile table' }, 'DocumentViewerFile[]', '[]'],
          ['activeKey / defaultActiveKey', { id: 'Key berkas yang tampil (dikontrol) / tampil di awal', en: 'Key of the file shown (controlled) / shown at first' }, 'string', 'the first file'],
          ['onChange', { id: 'Berkas lain dipilih', en: 'Another file is chosen' }, '(key, file) => void', '-'],
          ['height', { id: 'Tinggi penampil', en: 'Height of the viewer' }, 'number | string', '480'],
          ['bordered', { id: 'Pakai bingkai', en: 'A border around it' }, 'boolean', 'true'],
          ['toolbar', { id: 'Tombol toolbar yang tampil: { download, open, fullscreen, zoom, rotate }; false menyembunyikan toolbar', en: 'Toolbar buttons to show: { download, open, fullscreen, zoom, rotate }; false hides the toolbar' }, 'boolean | object', 'true'],
          ['extra', { id: 'Isi sendiri di ujung toolbar, mis. tombol Setujui', en: 'Own content at the end of the toolbar, e.g. an Approve button' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks tombol dan pesan, position(n, total), zoomLabel(persen), zoomStatus(persen)', en: 'Button and message texts, position(n, total), zoomLabel(percent), zoomStatus(percent)' }, 'object', '-'],
          ...custom('document-viewer', ['toolbar', 'title', 'actions', 'tabs', 'tab', 'body', 'frame', 'image', 'fallback']),
        ],
      },
      {
        name: 'DocumentViewerFile',
        props: [
          ['url', { id: 'Alamat berkas: http(s), URL blob: dari URL.createObjectURL, atau URL data: untuk gambar / PDF. URL javascript: diblokir. PDF dari blob: / data: dibaca dulu dan hanya ditampilkan bila isinya memang PDF (diawali %PDF-), karena penampil PDF browser tidak berjalan di sandbox; berkas berlabel PDF yang ternyata halaman HTML tidak ditampilkan. PDF dari http(s) tidak bisa dibaca dari situs lain, jadi tampil apa adanya: pastikan server mengirimnya dengan Content-Type: application/pdf (dan sebaiknya X-Content-Type-Options: nosniff), terutama untuk berkas unggahan pengguna', en: "Address of the file: http(s), a blob: URL from URL.createObjectURL, or a data: URL of a picture / PDF. javascript: URLs are blocked. A blob: / data: PDF is read first and shown only when its content really is a PDF (starts with %PDF-), because the browser's PDF viewer does not run in a sandbox; a file labelled PDF that is really an HTML page is not shown. An http(s) PDF cannot be read from another site, so it is shown as served: make the server send it with Content-Type: application/pdf (and preferably X-Content-Type-Options: nosniff), above all for files uploaded by users" }, 'string', '-'],
          ['key', { id: 'Key unik', en: 'Unique key' }, 'string', 'url'],
          ['name', { id: 'Nama di toolbar dan saat diunduh', en: 'Name in the toolbar and when downloaded' }, 'string', { id: 'bagian akhir url', en: 'last part of the url' }],
          ['type', { id: "Cara pratinjau: 'pdf', 'image', 'text', 'other', atau tipe MIME", en: "How to preview it: 'pdf', 'image', 'text', 'other', or a MIME type" }, 'string', { id: 'dari nama / url', en: 'from the name / url' }],
          ['size', { id: 'Ukuran dalam byte, tampil di samping nama', en: 'Size in bytes, shown next to the name' }, 'number', '-'],
          ['alt', { id: 'Teks yang dibacakan pembaca layar untuk gambar (isi gambarnya)', en: 'Text read by screen readers for a picture (what it shows)' }, 'string', { id: 'nama', en: 'the name' }],
        ],
      },
    ],
  },
  {
    id: 'commandpalette',
    group: 'navigation',
    title: 'CommandPalette',
    description: {
      id: 'Kotak pencarian perintah yang dibuka dengan Ctrl+K (Cmd+K di Mac) dari mana saja di aplikasi: pindah halaman, membuat dokumen, menjalankan aksi, atau mencari data berdasarkan nomor. Panah memilih, Enter membuka, Esc menutup; search menambah hasil dari server.',
      en: 'A command search box opened with Ctrl+K (Cmd+K on a Mac) from anywhere in the app: go to a page, create a document, run an action, or find a record by number. Arrows pick, Enter opens, Esc closes; search adds results from the server.',
    },
    api: [
      {
        name: 'CommandPalette',
        props: [
          ['items', { id: 'Daftar perintah; lihat tabel CommandPaletteItem', en: 'The commands; see the CommandPaletteItem table' }, 'CommandPaletteItem[]', '-'],
          ['open / defaultOpen', { id: 'Tampil (dikontrol) / tampil di awal', en: 'Shown (controlled) / shown at first' }, 'boolean', 'false'],
          ['onOpenChange', { id: 'Dibuka atau ditutup (hotkey, Esc, klik di luar, perintah dipilih)', en: 'Opened or closed (hotkey, Esc, a click outside, a chosen command)' }, '(open) => void', '-'],
          ['onSelect', { id: 'Sebuah perintah dipilih (setelah onSelect milik perintah itu)', en: 'A command was chosen (after its own onSelect)' }, '(item) => void', '-'],
          ['hotkey', { id: 'Tombol pintas untuk membuka dan menutup dari mana saja; mod = Ctrl, atau Cmd di Mac; false = tanpa. Diabaikan bila tombol sudah ditangani elemen lain (preventDefault) atau ditahan; tombol tanpa Ctrl / Cmd / Alt (mis. "/") diabaikan saat mengetik di kotak isian. Di tata letak keyboard non-Latin dicocokkan lewat tombol fisiknya', en: 'Shortcut that opens and closes it from anywhere; mod = Ctrl, or Cmd on a Mac; false = none. Ignored when another element already handled the key (preventDefault) or the key is held; a key without Ctrl / Cmd / Alt (e.g. "/") is ignored while typing in a text field. On a non-Latin keyboard layout the physical key is matched' }, 'string | false', "'mod+k'"],
          ['search', { id: 'Hasil tambahan untuk teks yang diketik, mis. dokumen dari server; dipanggil 200 ms setelah berhenti mengetik. Bila gagal, hasil lokal tetap tampil bersama pesan error dan tombol "Coba lagi"', en: 'Extra results for the typed text, e.g. documents from the server; called 200 ms after typing stops. When it fails, the local results stay, with an error message and a "Try again" button' }, '(query) => CommandPaletteItem[] | Promise<CommandPaletteItem[]>', '-'],
          ['limit', { id: 'Jumlah perintah terbanyak yang ditampilkan; bila ada hasil search, hingga separuhnya disisakan untuk hasil itu', en: 'Most commands listed at once; when search returns results, up to half is kept for them' }, 'number', '50'],
          ['recent', { id: 'Kunci perintah yang baru dipakai, tampil paling atas di kelompok "Terakhir dipakai" saat kotak cari kosong (dikontrol)', en: 'Keys of recently used commands, listed first under "Recently used" while the search box is empty (controlled)' }, 'string[]', '-'],
          ['recentKey', { id: 'Simpan 5 perintah terakhir yang dipilih di localStorage dengan kunci ini dan tampilkan paling atas saat kotak cari kosong', en: 'Keeps the last 5 chosen commands in localStorage under this key and lists them first while the search box is empty' }, 'string', '-'],
          ['closeOnSelect', { id: 'Tutup setelah perintah dipilih', en: 'Close after a command is chosen' }, 'boolean', 'true'],
          ['width', { id: 'Lebar dialog (angka = px)', en: 'Width of the dialog (number = px)' }, 'number | string', '640'],
          ['footer', { id: 'Petunjuk keyboard di bawah; false = tanpa; elemen = isi sendiri', en: 'Keyboard hints at the bottom; false = none; an element = your own' }, 'boolean | ReactNode', 'true'],
          ['locale', { id: 'Teks: placeholder, label, emptyText, searching, navigate, choose, close, results(n), searchLabel, listLabel, noResultsHint(query), clear, searchError, retry, recent, trigger', en: 'Texts: placeholder, label, emptyText, searching, navigate, choose, close, results(n), searchLabel, listLabel, noResultsHint(query), clear, searchError, retry, recent, trigger' }, 'object', '-'],
          ...custom('command-palette', ['mask', 'panel', 'search', 'input', 'list', 'group', 'groupTitle', 'item', 'icon', 'label', 'description', 'shortcut', 'empty', 'error', 'footer']),
        ],
      },
      {
        name: 'CommandPaletteItem',
        props: [
          ['key', { id: 'Kunci unik', en: 'Unique key' }, 'string', '-'],
          ['label', { id: 'Teks yang tampil dan dicari', en: 'Text shown and searched' }, 'ReactNode', '-'],
          ['text', { id: 'Teks pencarian bila label bukan teks biasa', en: 'Search text when the label is not plain text' }, 'string', '-'],
          ['description', { id: 'Baris kedua, ikut dicari', en: 'Second line, also searched' }, 'ReactNode', '-'],
          ['icon', { id: 'Ikon dalam kotak berwarna', en: 'Icon in a tinted tile' }, 'ReactNode', '-'],
          ['group', { id: 'Judul kelompok', en: 'Group title' }, 'string', '-'],
          ['keywords', { id: 'Kata tambahan untuk pencarian ("po" untuk Purchase Order)', en: 'Extra words that find it ("po" for Purchase Order)' }, 'string[]', '-'],
          ['shortcut', { id: 'Tombol pintas yang ditampilkan, mis. "mod+shift+n"; hanya tampilan', en: 'Shortcut shown, e.g. "mod+shift+n"; display only' }, 'string', '-'],
          ['disabled', { id: 'Tidak bisa dipilih', en: 'Cannot be chosen' }, 'boolean', 'false'],
          ['disabledReason', { id: 'Alasan perintah tidak bisa dipilih, tampil di bawah label selama disabled', en: 'Why the command cannot be chosen, shown under the label while disabled' }, 'ReactNode', '-'],
          ['href', { id: 'Halaman yang dibuka bila dipilih dan onSelect tidak ada', en: 'Page opened when chosen and onSelect is not given' }, 'string', '-'],
          ['onSelect', { id: 'Dijalankan saat dipilih', en: 'Runs when chosen' }, '() => void', '-'],
        ],
      },
      {
        name: 'CommandPalette.Trigger',
        props: [
          ['hotkey', { id: 'Tombol pintas yang ditampilkan di kanan dan diumumkan lewat aria-keyshortcuts; samakan dengan hotkey palet; false = tanpa', en: 'Shortcut shown on the right and announced through aria-keyshortcuts; use the palette\'s own hotkey; false = none' }, 'string | false', "'mod+k'"],
          ['icon', { id: 'Ikon di awal; null = tanpa', en: 'Icon at the start; null = none' }, 'ReactNode', '-'],
          ['children', { id: 'Teks tombol', en: 'Button text' }, 'ReactNode', "'Cari perintah'"],
          ['onClick', { id: 'Dipanggil saat diklik; buka palet di sini', en: 'Called on click; open the palette here' }, '(e) => void', '-'],
        ],
      },
      {
        name: 'CommandPalette.shortcutKeys(shortcut)',
        props: [['shortcutKeys', { id: 'Tombol untuk ditampilkan: "mod+k" → ["Ctrl", "K"] (["⌘", "K"] di Mac), mis. untuk petunjuk di tombol pemicu', en: 'Keys to display: "mod+k" → ["Ctrl", "K"] (["⌘", "K"] on a Mac), e.g. for a hint on the trigger button' }, '(shortcut: string) => string[]', '-']],
      },
    ],
  },
  {
    id: 'space',
    group: 'layout',
    title: 'Space',
    description: {
      id: 'Memberi jarak yang sama antar elemen, mis. deretan tombol, tanpa menulis margin sendiri.',
      en: "Puts the same gap between elements, e.g. a row of buttons, without writing margins yourself.",
    },
    api: [
      {
        name: 'Space',
        props: [
          ['size', { id: 'Jarak; [horizontal, vertikal] saat wrap', en: 'Gap; [horizontal, vertical] when wrapping' }, "'small' | 'middle' | 'large' | number | [h, v]", "'small' (8px)"],
          ['direction', { id: 'Arah susunan (boleh juga orientation)', en: 'Layout direction (orientation also works)' }, "'horizontal' | 'vertical'", "'horizontal'"],
          ['vertical', { id: 'Singkatan untuk direction="vertical"', en: 'Shorthand for direction="vertical"' }, 'boolean', 'false'],
          ['align', { id: 'Perataan elemen', en: 'Item alignment' }, "'start' | 'end' | 'center' | 'baseline'", "'center' (horizontal)"],
          [
            'wrap',
            {
              id: 'Turun baris bila penuh (horizontal), supaya deretan tombol tidak meluap di layar sempit; false = satu baris',
              en: 'Wrap when full (horizontal), so a row of buttons does not run past a narrow screen; false = one line',
            },
            'boolean',
            'true',
          ],
          ['split', { id: 'Pemisah di antara elemen (boleh juga separator)', en: 'Separator between items (separator also works)' }, 'ReactNode', '-'],
          ...custom('space', ['item', 'split']),
        ],
      },
    ],
  },
  {
    id: 'spin',
    group: 'feedback',
    title: 'Spin',
    description: {
      id: 'Indikator memuat, sendiri atau menutupi konten yang sedang dimuat.',
      en: "A loading indicator, on its own or covering content that is loading.",
    },
    api: [
      {
        name: 'Spin',
        props: [
          ['spinning', { id: 'Sedang memuat', en: 'Whether it is loading' }, 'boolean', 'true'],
          ['size', { id: 'Ukuran', en: 'Size' }, "'small' | 'default' | 'large'", "'default'"],
          ['tip', { id: 'Teks di bawah indikator (saat membungkus konten atau fullscreen)', en: 'Text below the indicator (when wrapping content or fullscreen)' }, 'ReactNode', '-'],
          ['delay', { id: 'Tunda munculnya (ms) supaya tidak berkedip', en: 'Delay before showing (ms) to avoid flicker' }, 'number', '-'],
          ['indicator', { id: 'Indikator kustom', en: 'Custom indicator' }, 'ReactNode', '-'],
          [
            'fullscreen',
            {
              id: 'Lapisan gelap di seluruh halaman. Selama tampil, halaman di belakangnya inert (Tab dan Enter tidak sampai); setelah selesai fokus kembali ke elemen semula',
              en: 'Dark overlay over the whole page. While it shows, the page behind it is inert (Tab and Enter cannot reach it); afterwards focus goes back to where it was',
            },
            'boolean',
            'false',
          ],
          [
            'children',
            {
              id: 'Konten yang ditutupi selama memuat; selama tertutup konten ini inert (tidak bisa difokus atau diklik). Pembaca layar mendengar tip atau "Memuat" sekali lewat role="status"',
              en: 'Content covered while loading; while covered it is inert (cannot be focused or clicked). Screen readers hear the tip or "Loading" once through role="status"',
            },
            'ReactNode',
            '-',
          ],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ loading }', '-'],
          ...custom('spin', ['indicator', 'tip', 'mask', 'container']),
        ],
      },
    ],
  },
  {
    id: 'icon',
    group: 'dataDisplay',
    title: { id: 'Ikon', en: 'Icons' },
    description: {
      id: 'Lebih dari 240 ikon garis untuk aplikasi bisnis (navigasi, aksi, dokumen, status, orang, uang, waktu, komunikasi, grafik, perangkat, logistik, gedung). Komponen juga memakainya, jadi aplikasi tidak perlu memasang paket ikon. Namanya berakhiran Icon (CheckIcon, SearchIcon, ...) supaya tidak bentrok dengan nama komponen. Warna mengikuti warna teks, jadi otomatis ikut mode gelap. Ikon lain bisa dibuat dengan createIcon, dan aplikasi tetap bebas memakai library ikon apa pun karena setiap prop ikon menerima React node.',
      en: 'More than 240 line icons for business apps (navigation, actions, documents, status, people, money, time, communication, charts, devices, logistics, buildings). The components use them too, so apps need no icon package. Their names end in Icon (CheckIcon, SearchIcon, ...) so they never clash with a component. They take the text color, so dark mode works on its own. Make more with createIcon; apps also stay free to use any icon library, since every icon prop takes a React node.',
    },
    api: [
      {
        name: 'CheckIcon, SearchIcon, ...',
        props: [
          ['size', { id: 'Lebar dan tinggi: angka = px, atau ukuran CSS. Di samping teks pakai size="1em" agar ikon ikut besar hurufnya', en: 'Width and height: a number = px, or a CSS size. Next to text use size="1em" so the icon grows with the font' }, 'number | string', '24'],
          ['color', { id: 'Warna garis', en: 'Stroke color' }, 'string', "'currentColor'"],
          ['strokeWidth', { id: 'Tebal garis', en: 'Stroke width' }, 'number', '2'],
          ['className', { id: 'Class tambahan, mis. size-4 text-primary', en: 'Extra classes, e.g. size-4 text-primary' }, 'string', '-'],
          [
            'aria-label / title',
            {
              id: 'Nama ikon bermakna: ikon menjadi gambar bernama (role="img"); title dirender sebagai <title> dan juga tampil sebagai tooltip. Tanpa nama ikon dianggap hiasan dan disembunyikan dari pembaca layar. Tombol ikon diberi nama di Button-nya, bukan di ikon',
              en: 'Name of a meaningful icon: it becomes a named image (role="img"); title renders as a <title> and also shows as a tooltip. Without a name the icon counts as decoration and is hidden from screen readers. Name an icon button on the Button, not on the icon',
            },
            'string',
            '-',
          ],
          ['...', { id: 'Atribut SVG lain (onClick, style, ref, ...)', en: 'Any other SVG attribute (onClick, style, ref, ...)' }, '-', '-'],
        ],
      },
      {
        name: 'createIcon(name, shapes)',
        props: [
          ['name', { id: 'Nama komponen (untuk React DevTools)', en: 'Component name (for React DevTools)' }, 'string', '-'],
          [
            'shapes',
            {
              id: "Bentuk SVG di grid 24x24 sebagai pasangan [tag, atribut], mis. ['circle', { cx: 12, cy: 12, r: 10 }]. Hasilnya komponen dengan props yang sama seperti ikon bawaan",
              en: "SVG shapes on a 24x24 grid as [tag, attributes] pairs, e.g. ['circle', { cx: 12, cy: 12, r: 10 }]. Returns a component with the same props as the built-in icons",
            },
            '[string, object][]',
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'empty',
    group: 'feedback',
    title: 'Empty',
    description: {
      id: 'Tampilan saat belum ada data, bisa dengan tombol aksi. Bedakan kenapa bagian itu kosong: belum ada data ("Belum ada ..." + buat), tidak ada yang cocok ("Hapus filter"), gagal dimuat ("Muat ulang"), atau tidak punya akses (siapa yang dihubungi).',
      en: 'What to show when there is no data yet, optionally with an action button. Tell why the section is empty: nothing yet ("No ... yet" + create), nothing matches ("Clear filters"), failed to load ("Reload"), or no access (who to contact).',
    },
    api: [
      {
        name: 'Empty',
        props: [
          [
            'image',
            { id: "Gambar: elemen, URL, nama bawaan 'default' / 'simple' (kecil, untuk tempat sempit), Empty.PRESENTED_IMAGE_SIMPLE, atau null", en: "Picture: an element, a URL, a preset name 'default' / 'simple' (small, for tight places), Empty.PRESENTED_IMAGE_SIMPLE, or null" },
            "ReactNode | 'default' | 'simple' | string",
            'Empty.PRESENTED_IMAGE_DEFAULT',
          ],
          ['imageStyle', { id: 'Gaya wadah gambar, mis. { marginBottom: 4 }', en: 'Style of the picture box, e.g. { marginBottom: 4 }' }, 'object', '-'],
          ['description', { id: 'Teks; false menyembunyikan', en: 'Text; false hides it' }, 'ReactNode | false', { id: "'No data'; 'Belum ada data' dengan locale idID", en: "'No data'; 'Belum ada data' with the idID locale" }],
          ['children', { id: 'Aksi di bawah teks', en: 'Action below the text' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ description }', '-'],
          ...custom('empty', ['image', 'description', 'footer']),
        ],
      },
    ],
  },
  {
    id: 'result',
    group: 'feedback',
    title: 'Result',
    description: {
      id: 'Halaman hasil sebuah proses (berhasil, gagal) atau keadaan halaman seperti 403, 404, dan 500.',
      en: "A page showing the result of an action (success, failure) or a page state such as 403, 404, and 500.",
    },
    api: [
      {
        name: 'Result',
        props: [
          ['status', { id: 'Jenis hasil', en: 'Result type' }, "'success' | 'error' | 'info' | 'warning' | '403' | '404' | '500'", "'info'"],
          ['title', { id: 'Judul, tampil sebagai heading. Di 403/404/500 tanpa title, dipakai judul dari locale', en: 'Title, shown as a heading. On 403/404/500 without a title, a locale title is used' }, 'ReactNode', '-'],
          ['titleLevel', { id: 'Level heading judul', en: 'Heading level of the title' }, '1 | 2 | 3 | 4 | 5 | 6', '2'],
          ['subTitle', { id: 'Penjelasan di bawah judul. Di 403/404/500 tanpa subTitle, dipakai teks dari locale', en: 'Explanation below the title. On 403/404/500 without a subTitle, a locale text is used' }, 'ReactNode', '-'],
          [
            'autoFocus',
            {
              id: 'Pindahkan fokus ke judul saat Result muncul, mis. setelah menggantikan form. Tanpa autoFocus, judul dan penjelasan dibacakan lewat live region (role="alert" untuk error / 500, role="status" untuk yang lain)',
              en: 'Move focus to the title when the Result appears, e.g. after it replaces a form. Without autoFocus, the title and explanation are read through a live region (role="alert" for error / 500, role="status" otherwise)',
            },
            'boolean',
            'false',
          ],
          ['extra', { id: 'Aksi, mis. tombol', en: 'Actions, e.g. buttons' }, 'ReactNode', '-'],
          ['icon', { id: 'Ikon kustom; di 403/404/500 mengganti lencana di atas angka', en: 'Custom icon; on 403/404/500 it replaces the badge on the number' }, 'ReactNode', '-'],
          ['children', { id: 'Rincian tambahan dalam kotak abu-abu', en: 'Extra details in a grey box' }, 'ReactNode', '-'],
          [
            'locale',
            { id: 'Teks komponen ini: status untuk pembaca layar dan judul / penjelasan 403, 404, 500; bisa juga lewat ConfigProvider', en: "This component's texts: the screen reader status and the 403, 404, 500 titles / explanations; can also be set through ConfigProvider" },
            '{ success, error, info, warning, code(code), title403, subTitle403, title404, subTitle404, title500, subTitle500 }',
            '-',
          ],
          ...custom('result', ['image', 'icon', 'code', 'title', 'subtitle', 'extra', 'content']),
        ],
      },
    ],
  },
  {
    id: 'filterbar',
    group: 'dataDisplay',
    title: 'FilterBar',
    description: {
      id: 'Baris filter untuk halaman daftar: kotak pencarian, filter sebagai chip ("Status is Pending, Approved"), tombol "+ Filter" untuk memilih field lalu kondisinya, dan filter tersimpan. Pasangkan dengan Table memakai applyFilters, atau kirim filternya ke server.',
      en: 'A filter row for list pages: a search box, filters as chips ("Status is Pending, Approved"), a "+ Filter" button that picks a field and then its condition, and saved filters. Pair it with Table using applyFilters, or send the filters to the server.',
    },
    api: [
      {
        name: 'FilterBar',
        props: [
          [
            'fields',
            {
              id: 'Field yang bisa difilter. type menentukan kondisinya: text (contains, notContains, eq, startsWith), number (eq, ne, gt, gte, lt, lte, between), select (in, notIn; perlu options), date (between, on, before, after). operators membatasi daftarnya; searchable: false mengeluarkannya dari pencarian',
              en: 'Fields that can be filtered. type sets the conditions: text (contains, notContains, eq, startsWith), number (eq, ne, gt, gte, lt, lte, between), select (in, notIn; needs options), date (between, on, before, after). operators limits the list; searchable: false leaves it out of the search',
            },
            "{ key, label, type?, options?, dataIndex?, getValue?, operators?, icon?, searchable? }[]",
            '[]',
          ],
          ['value / defaultValue', { id: 'Filter aktif; semuanya harus cocok (AND)', en: 'Active filters; all must match (AND)' }, '{ field, op, value }[]', '[]'],
          ['onChange', { id: 'Saat filter ditambah, diubah, atau dihapus', en: 'When a filter is added, changed, or removed' }, '(filters) => void', '-'],
          ['search', { id: 'Kotak pencarian di kiri', en: 'A search box on the left' }, 'boolean | { placeholder }', 'true'],
          ['searchValue / defaultSearchValue / onSearch', { id: 'Teks pencarian (terkontrol / awal) dan event-nya: di setiap ketikan, atau setelah jeda searchDebounce', en: 'Search text (controlled / initial) and its event: on every keystroke, or after the searchDebounce wait' }, 'string / (text) => void', "''"],
          ['searchDebounce', { id: 'Menunggu sekian ms setelah ketikan terakhir sebelum memanggil onSearch; Enter dan menghapus teks memanggilnya langsung', en: 'Waits this many ms after the last keystroke before calling onSearch; Enter and clearing the text call it at once' }, 'number', '0'],
          ['maxChips', { id: 'Jumlah chip yang tampil; sisanya dilipat di balik tombol "+N filter" (aria-expanded)', en: 'Chips shown; the rest fold behind a "+N filters" button (aria-expanded)' }, 'number', { id: 'semua', en: 'all' }],
          ['savedFilters', { id: 'Menampilkan menu filter tersimpan', en: 'Shows the saved filters menu' }, '{ key, label, value }[]', '-'],
          ['onSaveFilter', { id: 'Pengguna bisa menyimpan filter aktif dengan nama', en: 'Lets users save the active filters under a name' }, '(label, filters) => void', '-'],
          ['onDeleteSavedFilter', { id: 'Tombol hapus di setiap filter tersimpan; tombolnya bertanya sekali lagi ("Hapus?") sebelum menghapus', en: 'A delete button on each saved filter; the button asks once more ("Delete?") before deleting' }, '(key) => void', '-'],
          ['extra', { id: 'Isi di kanan, mis. jumlah hasil; dibacakan pembaca layar dengan sopan (aria-live polite) saat berubah', en: 'Content on the right, e.g. the result count; read out politely by screen readers (aria-live polite) when it changes' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks, termasuk ops (label kondisi)', en: 'Texts, incl. ops (condition labels)' }, 'object', '-'],
          [
            'chipRender',
            { id: 'Isi chip filter sendiri; klik chip tetap membuka pengisian dan × tetap menghapus', en: 'Own content of a filter chip; clicking it still opens the editor and × still removes it' },
            '(filter, info: { field, operator: string, text: string }) => ReactNode',
            '-',
          ],
          ...custom('filter-bar', ['search', 'chip', 'add', 'clear', 'actions', 'saved', 'popup']),
        ],
      },
      {
        name: 'applyFilters',
        props: [
          [
            'applyFilters(rows, filters, fields, search?)',
            { id: 'Baris yang lolos semua filter lengkap dan berisi teks pencarian; teks tanpa beda huruf besar/kecil, pilihan dicari dari label-nya', en: 'Rows that pass every complete filter and contain the search text; text ignores case, options are searched by their label' },
            'object[]',
            '-',
          ],
          [
            'serializeFilters(filters) / parseFilters(text, fields?)',
            {
              id: 'Filter sebagai teks pendek untuk alamat halaman (parameter URL) atau penyimpanan, dan sebaliknya. Teks rusak atau kosong menghasilkan []; dengan fields, filter pada field tak dikenal dibuang',
              en: 'Filters as a short text for the page address (a URL parameter) or storage, and back. A broken or empty text gives []; with fields, filters on unknown fields are dropped',
            },
            'string / { field, op, value }[]',
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'commentthread',
    group: 'dataDisplay',
    title: 'CommentThread',
    description: {
      id: 'Diskusi dan riwayat aktivitas di halaman detail dokumen: komentar dengan @mention, lampiran, dan balasan, bercampur dengan aktivitas sistem ("Rina menyetujui permintaan ini"), plus kotak tulis.',
      en: 'Discussion and activity log on a record page: comments with @mentions, attachments, and replies, mixed with system activity ("Rina approved this request"), plus a composer.',
    },
    api: [
      {
        name: 'CommentThread',
        props: [
          [
            'items',
            {
              id: "Isi alur. author berupa nama atau { name, src }. type 'activity' = satu baris ringkas dengan icon dan color (warna tema). replies = balasan satu tingkat",
              en: "The stream. author is a name or { name, src }. type 'activity' = one compact line with icon and color (a theme color). replies = one level of replies",
            },
            "{ key, type?, author, content, time, attachments?: { name, url?, size? }[], replies?, icon?, color?, resolved? }[]",
            '[]',
          ],
          [
            'onSubmit',
            {
              id: 'Menampilkan kotak tulis. Promise yang gagal mempertahankan teks dan file, lalu menampilkan "Komentar belum terkirim" + Coba lagi',
              en: 'Shows the composer. A rejected Promise keeps the text and files and shows "Comment not sent" + Try again',
            },
            '(text, { mentions, replyTo?, files? }) => void | Promise',
            '-',
          ],
          ['onEdit', { id: 'Tombol Ubah pada komentar teks milik currentUser; Promise yang gagal membiarkan kotak ubah tetap terbuka', en: "Edit button on the currentUser's text comments; a rejected Promise keeps the edit open" }, '(item, text, { mentions }) => void | Promise', '-'],
          ['onDelete', { id: 'Tombol Hapus pada komentar milik currentUser: komentar langsung tersembunyi dengan Urungkan, onDelete dipanggil setelah undoDelay', en: "Delete button on the currentUser's comments: hidden at once with Undo, onDelete runs after undoDelay" }, '(item) => void | Promise', '-'],
          ['undoDelay', { id: 'Lama tawaran Urungkan setelah Hapus (ms)', en: 'How long Undo is offered after Delete (ms)' }, 'number', '5000'],
          ['onResolve', { id: 'Tombol Tandai selesai / Buka lagi pada komentar utama; item.resolved menampilkan tanda Selesai', en: 'Resolve / Reopen button on top-level comments; item.resolved shows a Resolved mark' }, '(item, resolved) => void | Promise', '-'],
          ['maxLength', { id: 'Jumlah karakter terbanyak; penghitung tampil dan Kirim menunggu sampai teks muat', en: 'Most characters; a counter shows and Send waits until the text fits' }, 'number', '-'],
          ['attachment', { id: 'Tombol lampiran di kotak tulis; file ikut di info.files', en: "Attach button in the composer; the files come in onSubmit's info.files" }, 'boolean | { accept?, multiple? }', 'false'],
          ['users', { id: 'Orang yang bisa di-@mention (penulis yang ada juga ikut)', en: 'People who can be @mentioned (existing authors are added too)' }, '(string | { name, src? })[]', '[]'],
          ['currentUser', { id: 'Avatar di samping kotak tulis', en: 'Avatar beside the composer' }, 'string | { name, src? }', '-'],
          ['order', { id: 'oldest = lama di atas, kotak tulis di bawah; newest = terbaru di atas, kotak tulis di atas', en: 'oldest = oldest on top, composer below; newest = newest on top, composer above' }, "'oldest' | 'newest'", "'oldest'"],
          ['showFilter', { id: 'Filter All / Comments / Activity', en: 'All / Comments / Activity filter' }, 'boolean', { id: 'bila keduanya ada', en: 'when both are present' }],
          ['allowReply', { id: 'Tombol Reply pada komentar', en: 'Reply button on comments' }, 'boolean', 'true'],
          ['placeholder', { id: 'Teks kosong kotak tulis', en: 'Empty text of the composer' }, 'string', '-'],
          ['locale', { id: 'Teks dan lang untuk waktu relatif ("2 jam yang lalu" dengan lang: \'id\')', en: "Texts and lang for relative times (\"2 jam yang lalu\" with lang: 'id')" }, 'object', "{ lang: 'en', ... }"],
          [
            'commentRender',
            { id: 'Isi komentar sendiri (nama, waktu, teks, lampiran); avatar, tombol Reply dan balasan tetap ada', en: 'Own content of a comment (name, time, text, files); the avatar, Reply button and replies stay' },
            '(item, info: { depth: number }) => ReactNode',
            '-',
          ],
          ...custom('comment-thread', ['filter', 'list', 'comment', 'avatar', 'author', 'time', 'body', 'attachment', 'actions', 'replies', 'activity', 'editor', 'empty']),
        ],
      },
    ],
  },
  {
    id: 'chat',
    group: 'business',
    title: 'Chat',
    description: {
      id: 'Jendela percakapan: gelembung pesan (pesan Anda di kanan), pemisah hari, status kirim, balasan dengan kutipan, lampiran dan pratinjau gambar, "sedang mengetik", pesan lama yang dimuat saat diminta, dan kotak tulis. Cocok untuk chat dengan vendor, tim gudang, atau helpdesk.',
      en: 'A conversation window: message bubbles (yours on the right), day dividers, delivery state, quoted replies, files and picture previews, "is typing", older messages loaded on demand, and a composer. For chats with suppliers, the warehouse team, or the helpdesk.',
    },
    api: [
      {
        name: 'Chat',
        props: [
          [
            'messages',
            {
              id: "Pesan, yang lama di atas. author berupa nama atau { name, src }; type 'system' = catatan di tengah. status hanya tampil pada pesan Anda. replyTo = key pesan yang dibalas (dikutip di atas teks). thumb pada lampiran = gambar pratinjau. streaming: true selama teks masih mengalir (jawaban bertahap): pembaca layar membacanya sekali setelah selesai",
              en: "The messages, oldest first. author is a name or { name, src }; type 'system' = a centered note. status shows on your own messages only. replyTo = key of the message answered (quoted above the text). thumb on a file = a preview picture. streaming: true while the text still comes in (a streamed answer): screen readers read it once when it is done",
            },
            "{ key, type?, author, content, time, status?: 'sending' | 'sent' | 'delivered' | 'read' | 'failed', attachments?: { name, url?, size?, thumb? }[], replyTo?, streaming? }[]",
            '[]',
          ],
          ['currentUser', { id: 'Anda; pesan dari author ini tampil di kanan', en: 'You; messages from this author show on the right' }, 'string | { name, src? }', '-'],
          ['onSend', { id: 'Menampilkan kotak tulis. Enter mengirim, Shift + Enter baris baru (petunjuknya tampil di bawah kotak tulis di layar lebar); Promise yang gagal mempertahankan teks dan file dan menampilkan "Pesan belum terkirim" di atas kotak tulis', en: 'Shows the composer. Enter sends, Shift + Enter adds a line (a hint under the composer on wide screens); a rejected Promise keeps the text and files and shows "Message not sent" above the composer' }, '(text, { replyTo?, files: File[] }) => void | Promise', '-'],
          ['onRetry', { id: 'Tombol Coba lagi pada pesan Anda yang gagal; sesudahnya fokus pindah ke kotak tulis', en: 'Retry button on your failed messages; focus then moves to the composer' }, '(message) => void', '-'],
          ['onStop', { id: 'Selama ada pesan dengan streaming: true, tombol Kirim berganti jadi Hentikan dan memanggil fungsi ini', en: 'While a message has streaming: true, the Send button becomes Stop and calls this' }, '() => void', '-'],
          ['attachment', { id: 'Tombol lampiran di kotak tulis; file ikut di onSend. Chip file menampilkan ukurannya; file di atas maxSize (byte) atau di luar accept menampilkan alasannya dan menahan pengiriman sampai dihapus', en: 'Attach button in the composer; the files come with onSend. A file chip shows its size; a file over maxSize (bytes) or outside accept shows why and holds sending until it is removed' }, 'boolean | { accept?, multiple?, maxSize? }', 'false'],
          ['loading', { id: 'Pesan pertama masih dimuat: gelembung bayangan sebagai ganti teks kosong', en: 'The first messages are still loading: placeholder bubbles instead of the empty text' }, 'boolean', 'false'],
          ['typing', { id: 'Orang yang sedang mengetik', en: 'People typing now' }, '(string | { name })[]', '[]'],
          ['title / description / extra', { id: 'Kepala chat: judul, baris di bawahnya, tombol di kanan', en: 'Chat header: title, the line under it, buttons on the right' }, 'ReactNode', '-'],
          ['avatar', { id: 'Avatar di kepala chat; judul berupa teks memakai inisialnya, false menyembunyikan', en: 'Header avatar; a text title uses its initials, false hides it' }, 'ReactNode | false', { id: 'inisial judul', en: 'title initials' }],
          ['hasMore / onLoadMore', { id: 'Tombol "Muat pesan sebelumnya"; taruh pesan lama di depan, posisi gulir tetap. onLoadMore boleh mengembalikan Promise; bila gagal tampil "Pesan lama gagal dimuat" dengan Coba lagi, dan jumlah yang dimuat dibacakan sekali', en: 'A "Load earlier messages" button; put older messages in front, the scroll position stays. onLoadMore may return a Promise; a rejected one shows "Earlier messages could not be loaded" with Retry, and the number loaded is read out once' }, 'boolean / () => void | Promise', 'false / -'],
          ['unreadFrom', { id: 'Key pesan belum dibaca pertama: garis "Pesan belum dibaca" dan chat dibuka di sana', en: 'Key of the first unread message: an "Unread messages" line, and the chat opens there' }, 'string | number', '-'],
          ['allowReply', { id: 'Tombol Balas pada pesan', en: 'Reply button on messages' }, 'boolean', 'true'],
          ['showAvatar', { id: 'Avatar di samping pesan orang lain', en: "Avatars beside other people's messages" }, 'boolean', 'true'],
          ['showName', { id: 'Nama pengirim di atas pesan orang lain', en: "Sender names above other people's messages" }, 'boolean', { id: 'bila lebih dari satu orang lain', en: 'when more than one other person writes' }],
          ['gap', { id: 'Pesan satu pengirim yang jaraknya di bawah ini (ms) digabung', en: 'Messages of one sender closer than this (ms) are joined' }, 'number', '300000'],
          ['height', { id: "Tinggi chat; pesan bergulir di dalamnya. '100%' mengisi induknya, mis. satu layar HP penuh: height=\"100%\" di dalam kotak style={{ height: '100dvh' }} (dvh mengikuti bilah alamat dan keyboard)", en: "Height of the chat; the messages scroll inside it. '100%' fills the parent, e.g. a whole phone screen: height=\"100%\" inside a box with style={{ height: '100dvh' }} (dvh follows the address bar and keyboard)" }, 'number | string', '480'],
          ['disabled', { id: 'Kotak tulis dimatikan, mis. tiket yang ditutup', en: 'Composer turned off, e.g. a closed ticket' }, 'boolean', 'false'],
          ['placeholder', { id: 'Teks kosong kotak tulis', en: 'Empty text of the composer' }, 'string', '-'],
          ['locale', { id: 'Teks dan lang untuk nama hari dan jam', en: 'Texts and lang for day names and times' }, 'object', "{ lang: 'en', ... }"],
          ['messageRender', { id: 'Isi gelembung sendiri; avatar, nama, jam, status, dan tombol Balas tetap ada', en: 'Own bubble content; the avatar, name, time, status and Reply button stay' }, '(message, { mine, first, last }) => ReactNode', '-'],
          ...custom('chat', ['header', 'title', 'description', 'extra', 'list', 'more', 'day', 'unread', 'message', 'avatar', 'author', 'bubble', 'quote', 'attachment', 'meta', 'actions', 'system', 'typing', 'jump', 'editor', 'reply-preview', 'empty']),
        ],
      },
    ],
  },
  {
    id: 'conversations',
    group: 'business',
    title: 'Conversations',
    description: {
      id: 'Daftar percakapan di samping Chat: avatar, nama, pesan terakhir, waktu, jumlah belum dibaca, tanda disematkan dan dibisukan, titik online, dan kotak cari.',
      en: 'A list of conversations beside a Chat: avatar, name, last message, time, unread counter, pinned and muted marks, an online dot, and a search box.',
    },
    api: [
      {
        name: 'Conversations',
        props: [
          [
            'items',
            { id: 'Percakapan; yang disematkan naik ke atas. avatar berupa URL gambar atau elemen sendiri', en: 'The conversations; pinned ones go first. avatar is an image URL or your own element' },
            '{ key, title, description?, time?, avatar?, unread?, muted?, pinned?, online?, disabled?, disabledReason? }[]',
            '[]',
          ],
          ['activeKey / defaultActiveKey', { id: 'Percakapan yang terbuka', en: 'The open conversation' }, 'string | number', '-'],
          ['onActiveChange', { id: 'Percakapan dipilih', en: 'A conversation was picked' }, '(key, item) => void', '-'],
          ['showSearch', { id: 'Kotak cari yang menyaring judul dan deskripsi (teks)', en: 'Search box that filters by title and description (text)' }, 'boolean', 'false'],
          ['onSearch', { id: 'Teks cari berubah, mis. untuk mencari juga di server', en: 'The search text changed, e.g. to search on a server too' }, '(value) => void', '-'],
          ['title / extra', { id: 'Judul di atas daftar dan tombol di sampingnya', en: 'Title above the list and buttons beside it' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks dan lang untuk waktu', en: 'Texts and lang for times' }, 'object', "{ lang: 'en', ... }"],
          ['itemRender', { id: 'Isi baris sendiri; baris tetap tombol yang membuka percakapan (jangan taruh tombol di dalamnya)', en: 'Own row content; the row stays a button that opens the conversation (put no buttons inside)' }, '(item, { active }) => ReactNode', '-'],
          [
            'actions',
            {
              id: 'Isi menu tombol "Lainnya" di kanan tiap baris yang aktif, mis. sematkan atau ubah nama. Tombolnya selalu terlihat dan berada di samping tombol baris, bukan di dalamnya; boleh fungsi yang menerima barisnya',
              en: 'Entries of the "more" button at the right of each enabled row, e.g. pin or rename. The button is always visible and sits beside the row button, not inside it; may be a function that gets the row',
            },
            '{ key, label, icon?, danger?, disabled?, disabledReason? }[] | (item) => ...',
            '-',
          ],
          ['onAction', { id: 'Isi menu "Lainnya" dipilih', en: 'An entry of the "more" menu was picked' }, '(key, item) => void', '-'],
          [
            'onDelete',
            {
              id: 'Menambah "Hapus" di paling bawah menu. Baris langsung hilang dengan bilah "Urungkan", dan fokus pindah ke baris berikutnya (atau sebelumnya). Dipanggil saat waktu Urungkan habis, saat baris lain dihapus, atau saat daftar dilepas; hapus item-nya saat itu',
              en: 'Adds "Delete" at the bottom of the menu. The row goes at once with an "Undo" bar, and focus moves to the next row (or the one before). Called when the Undo time is up, when another row is deleted, or when the list unmounts; remove the item then',
            },
            '(item) => void',
            '-',
          ],
          ['undoDuration', { id: 'Lama bilah "Urungkan" (ms, minimal 5000); menunggu selama penunjuk atau fokus ada di bilah', en: 'How long the "Undo" bar stays (ms, at least 5000); waits while the pointer or focus is on it' }, 'number', '8000'],
          ['loading', { id: 'Sedang memuat: baris kerangka selama daftar masih kosong', en: 'Loading: placeholder rows while the list is empty' }, 'boolean', 'false'],
          ['error / onRetry', { id: 'Gagal memuat: true untuk teks bawaan, atau pesan sendiri; dengan tombol "Muat ulang" bila onRetry ada', en: 'Loading failed: true for the default text, or your own message; with a "Reload" button when onRetry is set' }, 'ReactNode / () => void', '-'],
          ...custom('conversations', ['header', 'search', 'list', 'item', 'avatar', 'title', 'description', 'time', 'count', 'empty', 'more', 'undo', 'loading', 'error']),
        ],
      },
    ],
  },
  {
    id: 'slabadge',
    group: 'dataDisplay',
    title: 'SlaBadge',
    description: {
      id: 'Sisa waktu menuju batas layanan (SLA), mis. approval yang harus selesai dalam 24 jam atau balasan vendor. Menghitung mundur sendiri, kuning dengan ikon jam pasir dan teks "Hampir habis" saat mendekati batas, dan merah saat terlewat; setelah selesai menunjukkan lebih cepat atau terlambat.',
      en: 'Time left until a service level deadline (SLA), e.g. an approval due within 24 hours or a vendor reply. It counts down by itself, turns yellow with an hourglass and "Almost due" text when the deadline is near, and red once it has passed; when done it shows early or late.',
    },
    api: [
      {
        name: 'SlaBadge',
        props: [
          ['deadline', { id: 'Batas waktu', en: 'The deadline' }, 'Date | string | number', '-'],
          ['start', { id: 'Kapan hitungan dimulai; perlu untuk bar dan warnAt', en: 'When the clock started; needed for the bar and warnAt' }, 'Date | string | number', '-'],
          ['warnAt', { id: 'Bagian waktu terpakai yang dianggap mendekati batas', en: 'Share of the time used that counts as near' }, 'number', '0.75'],
          ['warnBefore', { id: 'Atau: ms sebelum deadline yang dianggap mendekati batas (menang atas warnAt). Tanpa start dan warnBefore: 1 jam terakhir', en: 'Or: ms before the deadline that count as near (wins over warnAt). Without start and warnBefore: the last hour' }, 'number', '-'],
          ['doneAt', { id: 'Pekerjaan selesai: tampil lebih cepat / terlambat, hitungan berhenti', en: 'The work finished: shows early / late, counting stops' }, 'Date | string | number', '-'],
          ['variant', { id: 'tag, teks berwarna, atau bar waktu terpakai', en: 'tag, colored text, or a bar of the time used' }, "'tag' | 'text' | 'bar'", "'tag'"],
          ['format', { id: 'Teks sendiri dari keadaannya', en: 'Own text from the state' }, "({ remaining, elapsed, tone }) => ReactNode", '-'],
          ['onExpire', { id: 'Sekali, saat deadline lewat ketika tampil', en: 'Once, when the deadline passes while shown' }, '() => void', '-'],
          [
            'statusMap',
            {
              id: "Ganti teks, warna, atau ikon per keadaan: ok, warn (mendekati batas), over (lewat), done (selesai tepat waktu), late (selesai terlambat). label boleh fungsi yang menerima sisa waktu; color: warna tema ('danger', ...) atau warna CSS",
              en: "Change the text, color or icon per state: ok, warn (near), over (passed), done (finished in time), late (finished late). label may be a function that gets the time left; color: a theme color ('danger', ...) or CSS color",
            },
            "Partial<Record<'ok' | 'warn' | 'over' | 'done' | 'late', { label?: ReactNode | ((...args) => ReactNode); color?: string; icon?: ReactNode }>>",
            '-',
          ],
          [
            'locale',
            {
              id: 'Teks: left(d), near(d) (mendekati batas: "Hampir habis, sisa …", dengan ikon jam pasir), overdue(d), doneEarly(d), doneOnTime, doneLate(d), due, units (huruf satuan yang tampil), words (kata satuan lengkap untuk pembaca layar: "sisa 2 hari 5 jam"), lang',
              en: 'Texts: left(d), near(d) (near the deadline: "Almost due, … left", with an hourglass icon), overdue(d), doneEarly(d), doneOnTime, doneLate(d), due, units (unit letters shown), words (full unit words for screen readers: "2 days 5 hours left"), lang',
            },
            'object',
            '-',
          ],
          ...custom('sla-badge', ['tag', 'icon', 'label', 'time', 'track', 'bar']),
        ],
      },
    ],
  },
  {
    id: 'notificationcenter',
    group: 'layout',
    title: 'NotificationCenter',
    description: {
      id: 'Lonceng dengan jumlah belum dibaca yang membuka panel notifikasi: tab All / Unread, dikelompokkan per hari, dan tandai sudah dibaca. Taruh di AppHeader sebagai children.',
      en: 'A bell with the unread count that opens a notifications panel: All / Unread tabs, grouped by day, and mark as read. Put it in AppHeader as children.',
    },
    api: [
      {
        name: 'NotificationCenter',
        props: [
          ['items', { id: 'Notifikasi; type memberi ikon berwarna, avatar untuk notifikasi dari orang', en: 'Notifications; type gives a colored icon, avatar for notifications from people' }, "{ key, title, description?, time, read?, type?: 'info' | 'success' | 'warning' | 'error', icon?, avatar?: { name, src? } }[]", '[]'],
          ['onItemClick', { id: 'Notifikasi dibuka (sekaligus ditandai sudah dibaca)', en: 'A notification was opened (it is marked read too)' }, '(item) => void', '-'],
          ['onRead', { id: 'Notifikasi menjadi sudah dibaca; tanpa ini status baca disimpan di komponen', en: 'Notifications became read; without it the component keeps read state itself' }, '(keys) => void', '-'],
          ['onReadAll', { id: '"Mark all as read" diklik', en: '"Mark all as read" was clicked' }, '() => void', '-'],
          ['onViewAll', { id: 'Menampilkan tautan "View all" di bawah', en: 'Shows a "View all" link at the bottom' }, '() => void', '-'],
          ['onUnread', { id: '"Urungkan" setelah "Tandai semua sudah dibaca": key ini kembali belum dibaca. Wajib agar tombol Urungkan muncul bila onRead menyimpan status baca di data Anda', en: '"Undo" after "Mark all as read": these keys are unread again. Needed for the Undo button when onRead keeps read state in your data' }, '(keys) => void', '-'],
          ['loading', { id: 'Data belum datang: baris kerangka, bukan teks kosong', en: 'Data is still coming: skeleton rows instead of the empty text' }, 'boolean', 'false'],
          ['error', { id: 'Gagal memuat: true untuk teks bawaan, atau teks sendiri', en: 'Loading failed: true for the default text, or your own text' }, 'boolean | ReactNode', '-'],
          ['onRetry', { id: 'Menampilkan tombol "Coba lagi" di samping galat', en: 'Shows a "Try again" button next to the error' }, '() => void', '-'],
          ['groupByDay', { id: 'Kelompok Hari ini / Kemarin / 7 hari terakhir / Lebih lama', en: 'Today / Yesterday / Last 7 days / Older groups' }, 'boolean', 'true'],
          ['tabs', { id: 'Tab All / Unread', en: 'All / Unread tabs' }, 'boolean', 'true'],
          ['count', { id: 'Angka di lonceng', en: 'Number on the bell' }, 'number', { id: 'jumlah belum dibaca', en: 'unread count' }],
          ['open / onOpenChange', { id: 'Panel terbuka (terkontrol)', en: 'Panel open (controlled)' }, 'boolean / (open) => void', '-'],
          ['placement', { id: 'Posisi panel', en: 'Panel position' }, 'string', "'bottomRight'"],
          ['title', { id: 'Judul panel', en: 'Panel title' }, 'ReactNode', "'Notifications'"],
          ['maxHeight', { id: 'Tinggi maksimal daftar sebelum bisa digulir', en: 'Maximum list height before it scrolls' }, 'number | string', "'26rem'"],
          ['children', { id: 'Pemicu sendiri menggantikan lonceng; mendapat aria-expanded, aria-haspopup, dan jumlah belum dibaca sebagai deskripsinya', en: 'Own trigger instead of the bell; it gets aria-expanded, aria-haspopup and the unread count as its description' }, 'ReactNode', '-'],
          ['itemRender', { id: 'Gambar isi satu notifikasi sendiri; tetap di dalam baris yang bisa diklik. origin adalah isi bawaannya', en: "Draw one notification's content yourself; it stays inside the clickable row. origin is the built-in content" }, '(item, info: { read: boolean, origin: ReactNode }) => ReactNode', '-'],
          ['locale', { id: 'Teks dan lang untuk waktu relatif', en: 'Texts and lang for relative times' }, 'object', '-'],
          ...custom('notification-center', ['trigger', 'badge', 'popup', 'header', 'title', 'count', 'read-all', 'tabs', 'tab', 'list', 'group', 'group-title', 'item', 'item-icon', 'item-content', 'item-title', 'item-description', 'item-time', 'item-dot', 'empty', 'loading', 'error', 'undo', 'footer']),
        ],
      },
    ],
  },
  {
    id: 'calendar',
    group: 'dataDisplay',
    title: 'Calendar',
    description: {
      id: 'Kalender satu bulan (atau satu tahun) untuk jadwal: tanggal kirim, jatuh tempo invoice, cuti approver. Jadwal tampil di sel tanggalnya, bisa dipilih dengan klik atau keyboard.',
      en: 'A month (or year) calendar for schedules: delivery dates, invoice due dates, approver leave. Events show in their day cell; dates are picked by click or keyboard.',
    },
    api: [
      {
        name: 'Calendar',
        props: [
          ['value / defaultValue', { id: "Tanggal terpilih, 'YYYY-MM-DD'", en: "Selected date, 'YYYY-MM-DD'" }, 'string | null', '-'],
          ['onChange', { id: 'Tanggal terpilih berubah', en: 'Selected date changed' }, '(date: string) => void', '-'],
          ['onSelect', { id: 'Setiap kali tanggal / bulan dipilih, termasuk tanggal yang sama', en: 'Every pick of a date / month, also the same date' }, "(date: string, info: { source: 'date' | 'month' }) => void", '-'],
          ['onPanelChange', { id: 'Bulan atau mode yang tampil berubah', en: 'Shown month or mode changed' }, "(date: string, mode: 'month' | 'year') => void", '-'],
          ['mode / defaultMode', { id: 'Tampilan hari dalam sebulan, atau 12 bulan dalam setahun', en: 'Days of a month, or the 12 months of a year' }, "'month' | 'year'", "'month'"],
          ['fullscreen', { id: 'Sel besar dengan ruang untuk jadwal; false = kalender kecil (jadwal jadi titik)', en: 'Big cells with room for events; false = a small calendar (events become dots)' }, 'boolean', 'true'],
          [
            'events',
            { id: 'Jadwal per tanggal. color: primary, success, warning, danger, info, default, atau warna CSS', en: 'Events per date. color: primary, success, warning, danger, info, default, or a CSS color' },
            '{ date, title, color?, key? }[]',
            '-',
          ],
          ['maxEvents', { id: 'Baris jadwal per sel sebelum "+n lainnya" (membuka daftar lengkap)', en: 'Event lines per cell before "+n more" (opens the full list)' }, 'number', '3'],
          ['onEventClick', { id: 'Jadwal diklik', en: 'An event was clicked' }, '(event) => void', '-'],
          ['cellRender', { id: "Isi tambahan di sel; info.type 'date' atau 'month'", en: "Extra content in a cell; info.type 'date' or 'month'" }, '(date: string, info: { type, date, today, inView, selected }) => ReactNode', '-'],
          [
            'fullCellRender',
            {
              id: 'Seluruh isi sel buatan sendiri, menggantikan angka tanggal dan jadwal bawaan. Sel tetap bisa diklik dan dipilih dengan keyboard',
              en: 'Your own content for the whole cell, replacing the built-in day number and events. The cell can still be clicked and picked with the keyboard',
            },
            '(date: string, info: { type, date, today, inView, selected }) => ReactNode',
            '-',
          ],
          [
            'headerRender',
            {
              id: 'Bagian atas buatan sendiri, menggantikan judul, panah, dan pilihan Bulan / Tahun. onPrev / onNext / onToday / onModeChange menjalankan navigasinya',
              en: 'Your own header, replacing the title, arrows and Month / Year switch. onPrev / onNext / onToday / onModeChange run the navigation',
            },
            "(info: { date: string, mode: 'month' | 'year', title: string, onPrev: () => void, onNext: () => void, onToday: () => void, onModeChange: (mode: 'month' | 'year') => void }) => ReactNode",
            '-',
          ],
          [
            'disabledDate',
            { id: 'Tanggal yang tidak bisa dipilih. Kembalikan teks (mis. "Libur nasional") agar alasannya tampil dan dibacakan', en: 'Dates that cannot be picked. Return a text (e.g. "Public holiday") to show and read out the reason' },
            '(date: string, d: Date) => boolean | string',
            '-',
          ],
          ['validRange', { id: 'Tanggal paling awal dan paling akhir yang bisa dipilih; navigasi juga dibatasi', en: 'Earliest and latest selectable date; navigation is limited too' }, '[string, string]', '-'],
          ['firstDayOfWeek', { id: 'Hari pertama minggu: 0 = Minggu, 1 = Senin', en: 'First day of the week: 0 = Sunday, 1 = Monday' }, 'number', { id: 'locale.weekStart (id: 1, en: 0)', en: 'locale.weekStart (id: 1, en: 0)' }],
          ['loading', { id: 'Jadwal sedang dimuat (mis. per bulan): grid ditandai sibuk dan teks memuat tampil', en: 'Events are loading (e.g. per month): the grid is marked busy and a loading text shows' }, 'boolean', 'false'],
          [
            'responsive',
            { id: 'Kalender besar yang lebarnya di bawah 640 px menampilkan daftar hari beserta jadwalnya, bukan grid tujuh kolom', en: 'A fullscreen calendar narrower than 640 px shows a list of days with their events instead of the seven-column grid' },
            'boolean',
            'true',
          ],
          [
            'locale',
            {
              id: 'Teks: today, month, year, months, monthsShort, weekdays, weekdaysNarrow, weekdaysLong, weekStart, more(n), events(n), dayEvents(date), loading, noEvents, prev/next',
              en: 'Texts: today, month, year, months, monthsShort, weekdays, weekdaysNarrow, weekdaysLong, weekStart, more(n), events(n), dayEvents(date), loading, noEvents, prev/next',
            },
            'object',
            '-',
          ],
          ['aria-label', { id: 'Nama grid untuk pembaca layar', en: 'Grid name for screen readers' }, 'string', '-'],
          ...custom('calendar', ['header', 'title', 'grid', 'weekday', 'cell', 'cell-date', 'cell-content', 'event']),
        ],
      },
    ],
  },
  {
    id: 'inputotp',
    group: 'dataEntry',
    title: 'InputOTP',
    description: {
      id: 'Isian kode sekali pakai, satu kotak per karakter: mis. kode verifikasi 6 digit sebelum menyetujui nilai besar. Menempel kode mengisi semua kotak. Juga tersedia sebagai Input.OTP.',
      en: 'A one-time code field with one box per character, e.g. a 6-digit verification code before approving a large amount. Pasting a code fills every box. Also available as Input.OTP.',
    },
    api: [
      {
        name: 'InputOTP',
        props: [
          ['length', { id: 'Jumlah kotak', en: 'Number of boxes' }, 'number', '6'],
          ['value / defaultValue', { id: 'Kode (controlled / awal)', en: 'Code (controlled / initial)' }, 'string', "''"],
          ['onChange', { id: 'Menerima kode sebagai string', en: 'Receives the code as a string' }, '(value: string) => void', '-'],
          [
            'onComplete',
            {
              id: 'Dipanggil sekali saat semua kotak terisi. Pakai hanya untuk memeriksa kode; jangan langsung pindah halaman atau menyetujui. Kode salah sebaiknya tidak mengosongkan isian dan tidak mengunci',
              en: 'Called once every box is filled. Use it only to check the code; do not leave the page or approve right away. A wrong code should not clear the boxes or lock them',
            },
            '(value: string) => void',
            '-',
          ],
          ['type', { id: 'Karakter yang diterima; numeric memunculkan keyboard angka di HP', en: 'Accepted characters; numeric brings up the number keyboard on phones' }, "'numeric' | 'alphanumeric' | 'alphabetic'", "'numeric'"],
          ['formatter', { id: 'Mengubah tiap karakter, mis. jadi huruf besar', en: 'Changes each character, e.g. to upper case' }, '(char: string) => string', '-'],
          [
            'mask',
            {
              id: 'Sembunyikan karakter: true = kotak password dengan titik bawaan browser; string = kotak teks yang menampilkan karakter itu. Karakter asli tidak pernah ada di halaman',
              en: "Hide the characters: true = password boxes with the browser's own dot; a string = text boxes showing that character. The real character is never in the page",
            },
            'boolean | string',
            'false',
          ],
          [
            'separator',
            {
              id: 'Pemisah di antara kotak: satu isi untuk semua celah, atau fungsi untuk celah setelah kotak ke-index (mulai 0); null = tanpa pemisah',
              en: 'Divider between the boxes: one node for every gap, or a function for the gap after box `index` (0-based); null = none',
            },
            'ReactNode | ((index: number) => ReactNode)',
            '-',
          ],
          ['autoFocus', { id: 'Fokus ke kotak pertama saat muncul', en: 'Focus the first box on mount' }, 'boolean', 'false'],
          [
            'size / status / variant / disabled',
            {
              id: 'Sama seperti Input; bisa diatur sekali di Form. status sendiri tanpa aria-describedby menampilkan ikon dan kata untuk pembaca layar',
              en: 'Same as Input; can be set once on Form. An own status without aria-describedby shows an icon and a word for screen readers',
            },
            '-',
            '-',
          ],
          [
            'locale',
            {
              id: 'Teks: digit(i, n) nama tiap kotak, numericDigit(i, n) untuk type numeric ("Digit 2 dari 6"), error / warning untuk ikon status',
              en: 'Texts: digit(i, n) the name of each box, numericDigit(i, n) for type numeric ("Digit 2 of 6"), error / warning for the status icon',
            },
            'object',
            '-',
          ],
          ['aria-label', { id: 'Nama kelompok kotak', en: 'Name of the group of boxes' }, 'string', '-'],
          [
            'aria-describedby',
            {
              id: 'Id pesan tentang kode (salah, masa berlaku), dipasang di tiap kotak. Di dalam Form.Item, pesan Form.Item ikut terhubung',
              en: 'Ids of the message(s) about the code (wrong code, validity), set on every box. Inside a Form.Item its message is linked too',
            },
            'string',
            '-',
          ],
          ['id', { id: 'Id kotak pertama (Form.Item memberinya, terhubung ke label)', en: 'Id of the first box (Form.Item gives one, linked to its label)' }, 'string', '-'],
          [
            'ref',
            {
              id: 'Kendali dari luar: focus() ke kotak kosong pertama (atau kotak 1 bila penuh), mis. setelah kode salah',
              en: 'Control from outside: focus() goes to the first empty box (or box 1 when all are filled), e.g. after a wrong code',
            },
            '{ focus(), blur(), nativeElement }',
            '-',
          ],
          ...custom('input-otp', ['cell', 'separator', 'status']),
        ],
      },
    ],
  },
  {
    id: 'rate',
    group: 'dataEntry',
    title: 'Rate',
    description: {
      id: 'Penilaian dengan bintang, mis. evaluasi vendor per kriteria: kualitas, ketepatan kirim, harga.',
      en: "Star rating, e.g. scoring a vendor per criterion: quality, delivery, price.",
    },
    api: [
      {
        name: 'Rate',
        props: [
          ['count', { id: 'Jumlah bintang', en: 'Number of stars' }, 'number', '5'],
          ['value / defaultValue', { id: 'Nilai (controlled / awal)', en: 'Value (controlled / initial)' }, 'number', '0'],
          ['onChange', { id: 'Menerima angka bintang', en: 'Receives the number of stars' }, '(value: number) => void', '-'],
          ['onHoverChange', { id: 'Nilai di bawah kursor', en: 'Value under the pointer' }, '(value: number | undefined) => void', '-'],
          ['allowHalf', { id: 'Setengah bintang (klik separuh kiri)', en: 'Half stars (click the left half)' }, 'boolean', 'false'],
          ['allowClear', { id: 'Klik nilai yang sama untuk mengosongkan (dengan petunjuk saat kursor di bintang terpilih; klik ganda tidak mengosongkan)', en: 'Click the same value again to clear it (with a hint while the pointer is on the chosen star; a double click does not clear)' }, 'boolean', 'true'],
          ['character', { id: 'Simbol pengganti bintang', en: 'Symbol instead of the star' }, 'ReactNode | ({ index, value }) => ReactNode', '-'],
          ['tooltips', { id: 'Keterangan per bintang; juga tampil di atas bintang saat difokus dengan keyboard', en: 'Hint per star; also shown above the stars while they have keyboard focus' }, 'string[]', '-'],
          ['readOnly', { id: 'Hanya menampilkan nilai: gambar berlabel ("Rata-rata: 4,5 dari 5 bintang"), tidak bisa difokus', en: 'Only shows the value: a named image ("Average: 4.5 of 5 stars"), not focusable' }, 'boolean', 'false'],
          ['disabled', { id: 'Nonaktif; bisa diatur sekali di Form', en: 'Disabled; can be set once on Form' }, 'boolean', 'false'],
          ['size', { id: 'Ukuran; bisa diatur sekali di Form. Tiap bintang (dan tiap setengah bintang dengan allowHalf) punya area klik minimal 24×24 px', en: 'Size; can be set once on Form. Every star (and every half star with allowHalf) has a hit area of at least 24×24 px' }, "'small' | 'middle' | 'large'", "'middle'"],
          ['status', { id: "Status validasi; diisi Form.Item. 'error' memberi garis bintang kosong merah dan aria-invalid", en: "Validation status; Form.Item sets it. 'error' outlines the empty stars in red and sets aria-invalid" }, "'error' | 'warning'", '-'],
          ['color', { id: 'Warna terisi (warna CSS); bawaan kuning dengan kontras minimal 3:1. Pilih warna dengan kontras minimal 3:1 terhadap latar', en: 'Filled color (a CSS color); default amber with at least 3:1 contrast. Pick a color with at least 3:1 contrast against the background' }, 'string', '-'],
          ['aria-label', { id: 'Nama untuk pembaca layar; bawaan label Form.Item, lalu "Penilaian"', en: 'Name for screen readers; default the Form.Item label, else "Rating"' }, 'string', '-'],
          ['locale', { id: 'Teks: label, valueText(nilai, jumlah), empty, clearHint', en: 'Texts: label, valueText(value, count), empty, clearHint' }, 'object', '-'],
          ...custom('rate', ['item']),
        ],
      },
    ],
  },
  {
    id: 'colorpicker',
    group: 'dataEntry',
    title: 'ColorPicker',
    description: {
      id: 'Memilih warna: area saturasi/kecerahan, jalur hue dan opacity, isian HEX/RGB/HSB, dan warna preset. Mis. warna label status atau warna tema perusahaan.',
      en: "Picking a color: a saturation / brightness area, hue and opacity tracks, HEX / RGB / HSB inputs, and preset colors. E.g. status label colors or a company's theme color.",
    },
    api: [
      {
        name: 'ColorPicker',
        props: [
          ['value / defaultValue', { id: "Warna yang bisa dibaca: '#0d6efd', 'rgb(...)', 'hsb(...)'", en: "Any readable color: '#0d6efd', 'rgb(...)', 'hsb(...)'" }, 'string | null', 'null'],
          ['onChange', { id: 'Warna dalam format terpilih, dan hex-nya', en: 'The color in the chosen format, and its hex' }, '(color: string | null, hex: string | null) => void', '-'],
          ['onChangeComplete', { id: 'Sekali saat geser / isian selesai', en: 'Once a drag / edit ends' }, '(color: string | null, hex: string | null) => void', '-'],
          ['format / defaultFormat', { id: 'Format teks onChange dan isian panel', en: 'Text format of onChange and the panel inputs' }, "'hex' | 'rgb' | 'hsb'", "'hex'"],
          ['onFormatChange', { id: 'Format diganti di panel', en: 'Format switched in the panel' }, '(format) => void', '-'],
          [
            'presets',
            {
              id: 'Kelompok warna siap pilih. Warna bisa diberi nama { color, label } untuk pembaca layar (bawaan: nama warna umum, mis. "biru"). Memilih preset menutup panel',
              en: 'Groups of ready colors. A color can get a name { color, label } for screen readers (default: a plain color name, e.g. "blue"). Picking a preset closes the panel',
            },
            '{ label, colors: (string | { color, label? })[] }[]',
            '-',
          ],
          ['allowClear', { id: 'Tombol Hapus; nilai jadi null. Selama panel terbuka, Hapus bisa dibatalkan dengan "Kembalikan"', en: 'A Clear button; the value becomes null. While the panel is open, "Restore" takes it back' }, 'boolean', 'false'],
          ['disabledAlpha', { id: 'Tanpa opacity', en: 'No opacity' }, 'boolean', 'false'],
          ['showText', { id: 'Teks warna di samping kotak', en: 'Color text next to the swatch' }, 'boolean | (color) => ReactNode', 'false'],
          ['open / onOpenChange', { id: 'Panel terbuka (controlled)', en: 'Panel open (controlled)' }, 'boolean / (open) => void', '-'],
          ['placement', { id: 'Posisi panel', en: 'Panel position' }, 'string', "'bottomLeft'"],
          ['size / status / disabled', { id: 'Sama seperti Input; bisa diatur sekali di Form', en: 'Same as Input; can be set once on Form' }, '-', '-'],
          ['children', { id: 'Pemicu sendiri sebagai ganti kotak warna', en: 'Your own trigger instead of the swatch' }, 'ReactNode', '-'],
          [
            'locale',
            {
              id: 'Teks: picker, area, hue, alpha, clear, undo, empty, hex, rgb, hsb, format, red, green, blue, hexError, names (nama warna: red, blue, gray, ...)',
              en: 'Texts: picker, area, hue, alpha, clear, undo, empty, hex, rgb, hsb, format, red, green, blue, hexError, names (color names: red, blue, gray, ...)',
            },
            'object',
            '-',
          ],
          [
            'aria-label / aria-labelledby',
            {
              id: 'Nama pemicu bila tidak ada label (di dalam Form.Item label dipakai otomatis). Nilai warna selalu ikut dibacakan, mis. "Pilih warna: #0D6EFD, biru"',
              en: 'Name of the trigger when there is no label (inside a Form.Item its label is used). The color is always read after it, e.g. "Choose color: #0D6EFD, blue"',
            },
            'string',
            '-',
          ],
          ['panelRender', { id: 'Membungkus panel, mis. menambah catatan atau tombol sendiri di bawahnya', en: 'Wraps the panel, e.g. to add a note or your own button below it' }, '(panel: ReactNode) => ReactNode', '-'],
          ['popupClassName / popupStyle', { id: 'Sama dengan classNames.popup / styles.popup', en: 'Same as classNames.popup / styles.popup' }, 'string / React.CSSProperties', '-'],
          ...custom('color-picker', ['swatch', 'text', 'popup', 'panel', 'area', 'track', 'preview', 'format', 'inputs', 'presets', 'preset-title', 'preset', 'clear']),
        ],
      },
    ],
  },
  {
    id: 'cascader',
    group: 'dataEntry',
    title: 'Cascader',
    description: {
      id: 'Pilih satu item dari data bertingkat, satu kolom per tingkat, mis. perusahaan → plant → gudang atau provinsi → kota; bisa dicari di seluruh path dan dimuat bertahap.',
      en: 'Pick one item from nested data, one column per level, e.g. company → plant → warehouse or province → city; it can search every full path and load levels lazily.',
    },
    api: [
      {
        name: 'Cascader',
        props: [
          FIELD_VARIANT,
          ['options', { id: 'Pohon pilihan; isLeaf: false = anaknya dimuat lewat loadData', en: 'The option tree; isLeaf: false = its children load through loadData' }, '{ value, label, children?, disabled?, isLeaf? }[]', '[]'],
          ['value / defaultValue', { id: 'Path nilai yang dipilih, mis. [perusahaan, plant, gudang]', en: 'The chosen value path, e.g. [company, plant, warehouse]' }, 'any[]', '[]'],
          ['onChange', { id: 'Menerima path dan opsi-opsi di sepanjang path', en: 'Receives the path and the options along it' }, '(path, selectedOptions) => void', '-'],
          ['expandTrigger', { id: 'Buka kolom berikutnya saat diklik atau saat kursor lewat', en: 'Open the next column on click or on hover' }, "'click' | 'hover'", "'click'"],
          ['changeOnSelect', { id: 'Tingkat mana pun boleh dipilih, tidak hanya yang terakhir', en: 'Any level can be picked, not only the last one' }, 'boolean', 'false'],
          [
            'showSearch',
            { id: 'Ketik untuk mencari di seluruh path ("A / B / C"); bagian yang cocok ditebalkan. filter untuk cara cari sendiri, limit untuk jumlah hasil', en: 'Type to search every full path ("A / B / C"); the matching part is bold. filter for your own matching, limit for the number of results' },
            'boolean | { filter?: (input, path) => boolean, limit?: number }',
            'false',
          ],
          ['displayRender', { id: 'Isi field untuk pilihan saat ini', en: 'What the field shows for the current choice' }, '(labels, selectedOptions) => ReactNode', "labels.join(' / ')"],
          [
            'loadData',
            {
              id: 'Dipanggil untuk opsi isLeaf: false tanpa children; tambahkan anaknya ke options. Selama menunggu ada ikon putar. Kembalikan Promise: bila gagal tampil "Gagal memuat" dan "Coba lagi", bila selesai tanpa anak tampil "Tidak ada isi"',
              en: 'Called for an isLeaf: false option without children; add its children to options. A spinner shows meanwhile. Return a Promise: a rejection shows "Could not load" and "Try again", resolving without children shows "No items"',
            },
            '(selectedOptions) => void | Promise',
            '-',
          ],
          ['levelNames', { id: 'Nama tiap tingkat untuk pembaca layar dan tombol Kembali di layar sempit, mis. [\'Perusahaan\', \'Plant\', \'Gudang\']', en: "Names of the levels for screen readers and the Back button on narrow screens, e.g. ['Company', 'Plant', 'Warehouse']" }, 'string[]', 'locale.level(n)'],
          ['separator', { id: 'Pemisah label di field dan hasil cari', en: 'Label separator in the field and search results' }, 'string', "' / '"],
          ['allowClear', { id: 'Tombol hapus pilihan', en: 'Clear button' }, 'boolean', 'false'],
          ['placeholder / notFoundContent', { id: 'Teks saat kosong / saat pencarian tanpa hasil', en: 'Text when empty / when a search finds nothing' }, 'ReactNode', '-'],
          ['listHeight', { id: 'Tinggi maksimal tiap kolom (px)', en: 'Max height of each column (px)' }, 'number', '256'],
          [
            'locale',
            {
              id: 'Teks: notFound, clear, level(n), hasChildren, loading(label), loadError(label), retry, empty, results(n), selected(path), back(level)',
              en: 'Texts: notFound, clear, level(n), hasChildren, loading(label), loadError(label), retry, empty, results(n), selected(path), back(level)',
            },
            'object',
            '-',
          ],
          ['size / status / disabled', { id: 'Sama seperti Select; bisa diatur sekali di Form', en: 'Same as Select; can be set once on Form' }, '-', '-'],
          ['optionRender', { id: 'Isi baris pilihan di kolom; level = tingkat kolom (mulai 0)', en: 'Content of an option row in a column; level = the column level (from 0)' }, '(option, info: { level: number, active: boolean, chosen: boolean }) => ReactNode', '-'],
          ['popupRender', { id: 'Membungkus kolom-kolom, mis. menambah tombol di bawahnya', en: 'Wraps the columns, e.g. to add a button below them' }, '(menu: ReactNode) => ReactNode', '-'],
          ['popupClassName / popupStyle', { id: 'Sama dengan classNames.popup / styles.popup', en: 'Same as classNames.popup / styles.popup' }, 'string / React.CSSProperties', '-'],
          ['aria-label', { id: 'Nama untuk pembaca layar bila tidak ada label (di dalam Form.Item label dipakai otomatis)', en: 'Name for screen readers when there is no label (inside a Form.Item its label is used)' }, 'string', '-'],
          ['aria-labelledby', { id: 'Id elemen yang menamai field', en: 'Id of the element that names the field' }, 'string', '-'],
          ...custom('cascader', ['value', 'placeholder', 'search', 'arrow', 'clear', 'popup', 'column', 'list', 'option', 'empty', 'status']),
        ],
      },
    ],
  },
  {
    id: 'taginput',
    group: 'dataEntry',
    title: 'TagInput',
    description: {
      id: 'Isian yang mengubah teks menjadi chip: ketik lalu Enter atau koma, atau tempel beberapa sekaligus; mis. CC email atau kata kunci material.',
      en: 'A field that turns text into chips: type then Enter or a comma, or paste several at once; e.g. CC emails or material keywords.',
    },
    api: [
      {
        name: 'TagInput',
        props: [
          FIELD_VARIANT,
          ['value / defaultValue', { id: 'Daftar tag', en: 'The tags' }, 'string[]', '[]'],
          ['onChange', { id: 'Menerima array string', en: 'Receives the array of strings' }, '(tags) => void', '-'],
          ['tokenSeparators', { id: 'Karakter yang mengakhiri tag; Enter dan baris baru selalu berlaku. Teks tempelan dipotong di karakter ini', en: 'Characters that end a tag; Enter and new lines always do. Pasted text is cut at them' }, 'string[]', "[',']"],
          [
            'validate',
            { id: 'Mengembalikan true, false, atau pesan. Isian yang ditolak tetap di field untuk diperbaiki dan pesannya tampil di bawah', en: 'Returns true, false or a message. A rejected entry stays in the field to fix and its message shows below' },
            '(tag) => boolean | string',
            '-',
          ],
          ['maxCount', { id: 'Jumlah tag maksimal. Saat penuh, field menjelaskan batasnya dan isian berlebih tetap di field', en: 'Most tags allowed. When full, the field explains the limit and entries over it stay in the field' }, 'number', '-'],
          ['showCount', { id: 'Tampilkan jumlah tag ("3/6" dengan maxCount)', en: 'Show how many tags there are ("3/6" with maxCount)' }, 'boolean', 'false'],
          ['caseSensitive', { id: "'A' dan 'a' dianggap berbeda", en: "'A' and 'a' count as different" }, 'boolean', 'false'],
          ['addOnBlur', { id: 'Teks sisa jadi tag saat keluar dari field', en: 'Leftover text becomes a tag when leaving the field' }, 'boolean', 'true'],
          ['tagProps', { id: 'className / title per chip, mis. warna untuk alamat di luar perusahaan', en: 'className / title per chip, e.g. a color for outside addresses' }, '(tag, index) => { className?, title? }', '-'],
          ['onReject', { id: 'Isian yang ditolak beserta alasannya', en: 'Rejected entries with their reason' }, "(rejected: { value, reason: 'invalid' | 'duplicate' | 'max', message? }[]) => void", '-'],
          ['prefix / placeholder', { id: 'Ikon di awal / teks saat kosong', en: 'Icon at the start / text when empty' }, 'ReactNode', '-'],
          [
            'locale',
            {
              id: 'Teks: remove(tag), duplicate(tag), invalid(tag), max(n), duplicates(n), invalids(n), overflow(n, max), full(n), added(tag, count, max), addedMany(n, count, max), removed(tag), restored(tag), confirmRemove(tag), undo, count(n, max), list',
              en: 'Texts: remove(tag), duplicate(tag), invalid(tag), max(n), duplicates(n), invalids(n), overflow(n, max), full(n), added(tag, count, max), addedMany(n, count, max), removed(tag), restored(tag), confirmRemove(tag), undo, count(n, max), list',
            },
            'object',
            '-',
          ],
          ['size / status / disabled', { id: 'Sama seperti Input; bisa diatur sekali di Form', en: 'Same as Input; can be set once on Form' }, '-', '-'],
          [
            'tagRender',
            { id: 'Gambar chip sendiri; panggil onClose untuk menghapusnya. highlighted: chip disorot (Backspace pertama atau isian duplikat)', en: 'Draw a chip yourself; call onClose to remove it. highlighted: the chip is marked (first Backspace or a duplicate entry)' },
            '(props: { value: string, index: number, closable: boolean, onClose: () => void, highlighted?: boolean }) => ReactNode',
            '-',
          ],
          ['aria-label', { id: 'Nama isian untuk pembaca layar', en: 'Name of the input for screen readers' }, 'string', '-'],
          ['aria-describedby', { id: 'Id teks penjelas; dipasang di input bersama pesan, petunjuk batas, dan teks Form.Item', en: 'Ids of describing text; set on the input with the message, the limit hint and the Form.Item text' }, 'string', '-'],
          ['(keyboard)', { id: 'Enter / pemisah: tambah. Backspace di field kosong: sorot chip terakhir, tekan lagi untuk menghapus. Ctrl+Z: kembalikan tag terhapus. Esc: tutup pesan', en: 'Enter / separator: add. Backspace in the empty field: mark the last chip, press again to remove. Ctrl+Z: bring back a removed tag. Esc: close the message' }, '-', '-'],
          ...custom('tag-input', ['box', 'prefix', 'tag', 'remove', 'input', 'count', 'error', 'hint', 'undo']),
        ],
      },
    ],
  },
  {
    id: 'autocomplete',
    group: 'dataEntry',
    title: 'AutoComplete',
    description: {
      id: 'Isian teks bebas dengan saran di bawahnya, dari daftar sendiri atau dicari ke server; mis. nama vendor atau material.',
      en: 'A free text field with suggestions below it, from a local list or searched on a server; e.g. a vendor or material name.',
    },
    api: [
      {
        name: 'AutoComplete',
        props: [
          FIELD_VARIANT,
          ['options', { id: 'Saran; description tampil kecil di bawah label', en: 'Suggestions; description shows small under the label' }, '(string | { value, label?, description?, disabled? })[]', '[]'],
          ['value / defaultValue', { id: 'Teks di field (bebas, tidak harus dari options)', en: 'The text in the field (free, need not come from options)' }, 'string', "''"],
          ['onChange', { id: 'Menerima teks', en: 'Receives the text' }, '(text) => void', '-'],
          ['onSelect', { id: 'Saat saran dipilih', en: 'When a suggestion is picked' }, '(value, option) => void', '-'],
          ['onSearch', { id: 'Dipanggil setiap teks berubah, mis. untuk mencari ke server', en: 'Called whenever the text changes, e.g. to search a server' }, '(text) => void', '-'],
          ['filterOption', { id: 'true: label berisi teks; false: tampilkan options apa adanya (hasil server)', en: 'true: label contains the text; false: show options as given (server results)' }, 'boolean | (input, option) => boolean', 'true'],
          ['loading', { id: 'Ikon putar selama menunggu hasil; hasil lama tetap tampil redup di bawah baris "Mencari…"', en: 'Spinner while results are on the way; old results stay dimmed under a "Searching…" row' }, 'boolean', 'false'],
          [
            'error',
            {
              id: 'Saran gagal dimuat: daftar menampilkan pesan ini (true = pesan bawaan) dan tombol "Coba lagi", bukan "tidak ada saran". Teks ketikan tetap ada',
              en: 'Suggestions failed to load: the list shows this message (true = the built-in one) and a "Try again" button instead of "no suggestions". The typed text stays',
            },
            'boolean | ReactNode',
            '-',
          ],
          ['onRetry', { id: 'Tombol "Coba lagi" (juga Enter di field, Tab ke tombolnya). Bawaan: onSearch dipanggil lagi dengan teks yang sama', en: 'The "Try again" button (also Enter in the field, Tab to the button). Default: onSearch again with the same text' }, '(text) => void', '-'],
          ['backfill', { id: 'Panah atas/bawah mengisi field dengan saran yang disorot; Esc mengembalikan teks ketikan', en: 'Up / down fill the field with the highlighted suggestion; Esc brings back the typed text' }, 'boolean', 'false'],
          ['clearOnEscape', { id: 'Esc saat daftar sudah tertutup mengosongkan isian', en: 'Esc while the list is closed empties the field' }, 'boolean', 'false'],
          ['openOnFocus', { id: 'Daftar terbuka saat field mendapat fokus; false = hanya saat mengetik, klik, atau panah bawah', en: 'The list opens when the field gets focus; false = only on typing, click or arrow down' }, 'boolean', 'true'],
          ['highlight', { id: 'Tebalkan teks yang cocok di label string', en: 'Bold the matching text in string labels' }, 'boolean', 'true'],
          [
            'defaultActiveFirstOption',
            {
              id: 'Enter langsung memilih saran pertama yang salah satu katanya diawali teks ketikan; ketikan bebas lain tetap seperti diketik',
              en: 'Enter picks the first suggestion with a word that starts with the typed text; other free text stays as typed',
            },
            'boolean',
            'true',
          ],
          ['allowClear / prefix / placeholder', { id: 'Tombol hapus / ikon di awal / teks saat kosong', en: 'Clear button / icon at the start / text when empty' }, 'boolean / ReactNode / string', '-'],
          ['notFoundContent', { id: 'Isi daftar saat tidak ada saran; null = daftar tidak dibuka', en: 'List content when nothing matches; null = the list stays closed' }, 'ReactNode', '-'],
          ['listHeight', { id: 'Tinggi maksimal daftar (px)', en: 'Max list height (px)' }, 'number', '256'],
          ['locale', { id: 'Teks: notFound, loading, clear, count (jumlah saran untuk pembaca layar), error, retry', en: 'Texts: notFound, loading, clear, count (number of suggestions for screen readers), error, retry' }, 'object', '-'],
          ['size / status / disabled', { id: 'Sama seperti Input; bisa diatur sekali di Form', en: 'Same as Input; can be set once on Form' }, '-', '-'],
          ['optionRender', { id: 'Isi baris saran; query = teks yang diketik', en: 'Content of a suggestion row; query = the typed text' }, '(option, info: { active: boolean, index: number, query: string }) => ReactNode', '-'],
          ['popupRender', { id: 'Membungkus daftar saran, mis. menambah tombol di bawahnya', en: 'Wraps the suggestion list, e.g. to add a button below it' }, '(menu: ReactNode) => ReactNode', '-'],
          ['popupClassName / popupStyle', { id: 'Sama dengan classNames.popup / styles.popup', en: 'Same as classNames.popup / styles.popup' }, 'string / React.CSSProperties', '-'],
          ['name', { id: 'Nama isian (untuk kirim form)', en: 'Name of the input (form submit)' }, 'string', '-'],
          ['onFocus / onBlur', { id: 'Isian mendapat / kehilangan fokus', en: 'The input gains / loses focus' }, '(e) => void', '-'],
          ['aria-label', { id: 'Nama field dan daftar saran untuk pembaca layar', en: 'Name of the field and the list for screen readers' }, 'string', '-'],
          ['aria-labelledby', { id: 'Id elemen yang menamai field dan daftar saran; di dalam Form.Item bawaannya label item', en: 'Id of the element that names the field and the list; inside Form.Item its label by default' }, 'string', '-'],
          ...custom('auto-complete', ['prefix', 'input', 'loading', 'clear', 'popup', 'list', 'option', 'label', 'description', 'empty', 'error', 'retry']),
        ],
      },
    ],
  },
  {
    id: 'tree',
    group: 'dataDisplay',
    title: 'Tree',
    description: {
      id: 'Data bertingkat yang bisa dibuka-tutup: struktur organisasi, cost center, kategori material. Bisa dipilih, dicentang bertingkat, dan dicari.',
      en: 'Nested data that opens and closes: organization structure, cost centers, material categories. Rows can be selected, checked with cascading, and searched.',
    },
    api: [
      {
        name: 'Tree',
        props: [
          ['treeData', { id: 'Node bersarang', en: 'Nested nodes' }, '{ key, title, children?, icon?, disabled?, disableCheckbox?, selectable?, isLeaf? }[]', '[]'],
          ['selectable', { id: 'Klik baris untuk memilih', en: 'Click a row to select it' }, 'boolean', 'true'],
          ['multiple', { id: 'Pilih beberapa baris', en: 'Select several rows' }, 'boolean', 'false'],
          ['selectedKeys / defaultSelectedKeys', { id: 'Key yang dipilih', en: 'Selected keys' }, 'string[]', '[]'],
          ['onSelect', { id: 'Saat pilihan berubah', en: 'When the selection changes' }, '(selectedKeys, { selected, node }) => void', '-'],
          ['checkable', { id: 'Kotak centang per node; mencentang induk ikut mencentang anaknya, induk setengah tercentang bila sebagian anaknya dipilih', en: 'A checkbox per node; checking a parent checks its children, a parent is partly checked when some children are' }, 'boolean', 'false'],
          ['checkStrictly', { id: 'Induk dan anak dicentang sendiri-sendiri', en: 'Parents and children are checked independently' }, 'boolean', 'false'],
          ['checkedKeys / defaultCheckedKeys', { id: 'Key yang tercentang', en: 'Checked keys' }, 'string[]', '[]'],
          ['onCheck', { id: 'Menerima semua key tercentang', en: 'Receives every checked key' }, '(checkedKeys, { checked, node, halfCheckedKeys }) => void', '-'],
          ['expandedKeys / defaultExpandedKeys', { id: 'Node yang terbuka', en: 'Open nodes' }, 'string[]', '[]'],
          ['defaultExpandAll', { id: 'Buka semua cabang di awal', en: 'Open every branch at the start' }, 'boolean', 'false'],
          ['onExpand', { id: 'Saat node dibuka / ditutup', en: 'When a node opens / closes' }, '(expandedKeys, { expanded, node }) => void', '-'],
          ['showLine', { id: 'Garis penghubung antar level', en: 'Guide lines between levels' }, 'boolean', 'false'],
          ['icon', { id: 'Ikon sebelum judul; icon milik node lebih diutamakan', en: "Icon before every title; a node's own icon wins" }, 'ReactNode | (node) => ReactNode', '-'],
          ['searchValue', { id: 'Tampilkan hanya cabang yang cocok, buka jalurnya, dan tandai teksnya', en: 'Show only matching branches, open the path to them, and mark the text' }, 'string', "''"],
          ['filterTreeNode', { id: 'Cara cocok sendiri untuk searchValue', en: 'Custom match for searchValue' }, '(node) => boolean', '-'],
          ['titleRender', { id: 'Isi judul sendiri', en: 'Custom title content' }, '(node) => ReactNode', '-'],
          [
            'switcherIcon',
            { id: 'Panah buka / tutup sendiri. Node: berputar 90° saat terbuka; fungsi: menggambar kedua keadaan sendiri', en: 'Own open / close arrow. A node turns 90° when open; a function draws both states itself' },
            'ReactNode | ((info: { expanded: boolean, node: object }) => ReactNode)',
            '-',
          ],
          ['height', { id: 'Tinggi maksimal (px); sisanya digulir', en: 'Max height (px); the rest scrolls' }, 'number', '-'],
          ['disabled', { id: 'Nonaktifkan semua node', en: 'Disable every node' }, 'boolean', 'false'],
          [
            'loadData',
            { id: 'Memuat anak node dengan isLeaf: false yang belum punya children saat dibuka. Selesaikan setelah treeData memuat anaknya; bila ditolak, tampil baris gagal dengan Coba lagi', en: 'Loads the children of a node with isLeaf: false and no children yet when it opens. Resolve after treeData holds them; a rejection shows a failed row with Retry' },
            '(node) => Promise<void>',
            '-',
          ],
          ['announceResults', { id: 'Umumkan jumlah hasil cari ke pembaca layar', en: 'Tell screen readers the number of search results' }, 'boolean', 'true'],
          ['id', { id: 'id elemen akar; id tiap baris diawali dengannya', en: 'id of the root element; row ids start with it' }, 'string', '-'],
          ['locale', { id: 'Teks: empty, noMatch(search), results(n), loading, loadError, retry', en: 'Texts: empty, noMatch(search), results(n), loading, loadError, retry' }, '{ empty, noMatch, results, loading, loadError, retry }', '-'],
          ['aria-label', { id: 'Nama pohon untuk pembaca layar', en: 'Tree name for screen readers' }, 'string', '-'],
          ...custom('tree', ['node', 'switcher', 'checkbox', 'icon', 'title', 'empty']),
        ],
      },
    ],
  },
  {
    id: 'treeselect',
    group: 'dataEntry',
    title: 'TreeSelect',
    description: {
      id: 'Field dengan pohon di dalam dropdown-nya, untuk memilih cost center, unit organisasi, atau kategori material; satu, banyak, atau dengan centang bertingkat.',
      en: 'A field with a tree in its dropdown, for picking a cost center, an organization unit or a material category; one, several, or with cascading checkboxes.',
    },
    api: [
      {
        name: 'TreeSelect',
        props: [
          ['treeData', { id: 'Node bersarang, sama seperti Tree', en: 'Nested nodes, same as Tree' }, 'object[]', '[]'],
          ['value / defaultValue', { id: 'Key node terpilih; array bila multiple / treeCheckable', en: "The chosen node's key; an array with multiple / treeCheckable" }, 'string | string[]', '-'],
          ['onChange', { id: 'Menerima nilai dan judulnya', en: 'Receives the value and its titles' }, '(value, labels) => void', '-'],
          ['multiple', { id: 'Pilih beberapa node, tampil sebagai tag', en: 'Pick several nodes, shown as tags' }, 'boolean', 'false'],
          ['treeCheckable', { id: 'Kotak centang bertingkat', en: 'Cascading checkboxes' }, 'boolean', 'false'],
          [
            'showCheckedStrategy',
            { id: "Isi nilai saat treeCheckable: 'child' hanya daun, 'parent' induk yang tercentang penuh menggantikan anaknya, 'all' semuanya", en: "What the value holds with treeCheckable: 'child' only leaves, 'parent' a fully checked parent replaces its children, 'all' everything" },
            "'child' | 'parent' | 'all'",
            "'child'",
          ],
          ['showSearch', { id: 'Ketik untuk menyaring pohon (selalu aktif untuk multiple)', en: 'Type to filter the tree (always on with multiple)' }, 'boolean', 'false'],
          ['filterTreeNode', { id: 'Cara cocok sendiri', en: 'Custom match' }, '(search, node) => boolean', '-'],
          ['treeDefaultExpandAll / treeDefaultExpandedKeys', { id: 'Cabang yang terbuka di awal', en: 'Branches open at the start' }, 'boolean / string[]', '-'],
          ['treeLine / treeIcon', { id: 'Garis penghubung / ikon di pohon', en: 'Guide lines / icons in the tree' }, 'boolean / ReactNode | (node) => ReactNode', '-'],
          ['maxTagCount', { id: 'Jumlah tag yang tampil; sisanya jadi tombol +n yang menyebut nama tag tersembunyi dan menampilkan semuanya saat ditekan', en: 'Tags shown; the rest fold into a +n button that names the hidden tags and shows them all when pressed' }, 'number', '-'],
          ['allowClear', { id: 'Tombol hapus nilai (24 px, selalu tampil saat ada nilai)', en: 'Clear button (24 px, always shown while there is a value)' }, 'boolean', 'false'],
          ['loading', { id: 'Data pohon sedang dimuat: ikon putar di field dan "Memuat…" di dropdown', en: 'The tree data is loading: a spinner in the field and "Loading…" in the dropdown' }, 'boolean', 'false'],
          ['error', { id: 'Data gagal dimuat: true memakai teks locale, node tampil apa adanya (di dropdown, menggantikan pohon)', en: 'Loading the data failed: true uses the locale text, a node shows itself (in the dropdown, instead of the tree)' }, 'boolean | ReactNode', '-'],
          ['onRetry', { id: 'Menambah tombol "Coba lagi" pada pesan gagal', en: 'Adds a "Retry" button to the error message' }, '() => void', '-'],
          ['loadData', { id: 'Memuat anak node dengan isLeaf: false saat dibuka, sama seperti loadData di Tree', en: "Loads the children of a node with isLeaf: false when it opens, same as Tree's loadData" }, '(node) => Promise<void>', '-'],
          ['placeholder', { id: 'Teks saat kosong', en: 'Text when empty' }, 'ReactNode', '-'],
          ['listHeight / popupWidth', { id: 'Tinggi maksimal / lebar dropdown (px)', en: 'Dropdown max height / width (px)' }, 'number', '300 / -'],
          ['size / status / variant / disabled', { id: 'Sama seperti Select; bisa diatur sekali di Form', en: 'Same as Select; can be set once on Form' }, '-', '-'],
          ['locale', { id: 'Teks: empty, clear, remove(label), more(n), moreLabel(n, labels), removed(label), cleared, results(n), loading, error, retry', en: 'Texts: empty, clear, remove(label), more(n), moreLabel(n, labels), removed(label), cleared, results(n), loading, error, retry' }, 'object', '-'],
          ['treeTitleRender', { id: 'Isi judul tiap baris pohon', en: 'Content of each tree row title' }, '(node) => ReactNode', '-'],
          ['notFoundContent', { id: 'Tampil saat pohon atau hasil cari kosong', en: 'Shown when the tree or the search result is empty' }, 'ReactNode', "'No data'"],
          ['popupRender', { id: 'Membungkus pohon, mis. menambah tombol di bawahnya', en: 'Wraps the tree, e.g. to add a button below it' }, '(menu: ReactNode) => ReactNode', '-'],
          ['popupClassName / popupStyle', { id: 'Sama dengan classNames.popup / styles.popup', en: 'Same as classNames.popup / styles.popup' }, 'string / React.CSSProperties', '-'],
          ['aria-label', { id: 'Nama field untuk pembaca layar', en: 'Field name for screen readers' }, 'string', '-'],
          ...custom('tree-select', ['tag', 'more', 'value', 'placeholder', 'search', 'arrow', 'clear', 'popup', 'tree']),
        ],
      },
    ],
  },
  {
    id: 'transfer',
    group: 'dataEntry',
    title: 'Transfer',
    description: {
      id: 'Dua daftar berdampingan untuk memindahkan item antara daftar asal ⇄ daftar tujuan, mis. user yang masuk grup approver atau material yang masuk kontrak. Di bawah 640 px kedua daftar bertumpuk.',
      en: 'Two lists side by side for moving items between a source ⇄ a target list, e.g. which users join an approver group or which materials a contract covers. Below 640 px the lists stack.',
    },
    api: [
      {
        name: 'Transfer',
        props: [
          [
            'dataSource',
            { id: 'Semua item; disabledReason menjelaskan kenapa item disabled (tampil di bawah baris, dibacakan bersama kotak centangnya)', en: 'Every item; disabledReason says why an item is disabled (shown under the row, read with its checkbox)' },
            '{ key, title, description?, disabled?, disabledReason? }[]',
            '[]',
          ],
          ['targetKeys / defaultTargetKeys', { id: 'Key di daftar kanan (nilainya)', en: 'Keys in the right list (the value)' }, 'string[]', '[]'],
          ['onChange', { id: 'Setelah item dipindah', en: 'After items move' }, "(targetKeys, direction: 'left' | 'right', moveKeys) => void", '-'],
          ['selectedKeys / defaultSelectedKeys', { id: 'Key yang dicentang di kedua sisi', en: 'Ticked keys on both sides' }, 'string[]', '[]'],
          ['onSelectChange', { id: 'Saat centang berubah', en: 'When the ticks change' }, '(sourceSelectedKeys, targetSelectedKeys) => void', '-'],
          ['titles', { id: 'Judul kedua daftar; teksnya juga menamai tombol pindah ("Pindahkan 3 item ke {judul}"), tanpa judul: locale.source / locale.target', en: 'Titles of both lists; their text also names the move buttons ("Move 3 items to {title}"), without titles: locale.source / locale.target' }, '[ReactNode, ReactNode]', '-'],
          ['render', { id: 'Isi baris sendiri (bawaan: judul + deskripsi)', en: 'Custom row content (default: title + description)' }, '(item) => ReactNode', '-'],
          ['itemLabel', { id: 'Teks polos item untuk pembaca layar, mis. tombol hapus (bawaan: teks judul, lalu key)', en: 'Plain text of an item for screen readers, e.g. the remove button (default: text of the title, else the key)' }, '(item) => string', '-'],
          ['showSearch', { id: 'Kotak cari per daftar (judul atau deskripsi). Centang tetap ada saat pencarian berubah; tombol pindah memindah semua item yang dicentang, juga yang sedang tersembunyi oleh pencarian (hitungan di judul ikut menghitungnya)', en: 'A search box per list (title or description). Ticks stay when the search changes; the move button moves every ticked item, also ones the search hides (the count in the header includes them)' }, 'boolean', 'false'],
          ['filterOption', { id: 'Cara cocok sendiri', en: 'Custom match' }, '(query, item) => boolean', '-'],
          ['oneWay', { id: 'Hanya pindah ke kanan; baris kanan punya tombol hapus', en: 'Only move right; right rows get a remove button' }, 'boolean', 'false'],
          ['listHeight', { id: 'Tinggi tiap daftar (px)', en: 'Height of each list (px)' }, 'number', '240'],
          ['pageSize', { id: 'Jumlah baris per halaman di tiap daftar; daftar yang lebih panjang mendapat pager "1–50 dari 320"', en: 'Rows per page in each list; a longer list gets a "1–50 of 320" pager' }, 'number', '-'],
          ['undo', { id: 'Setelah memindahkan, catatan "3 item dipindah ke …" dengan tombol Batalkan tetap tampil sampai ditutup (pengumuman ke pembaca layar tetap ada saat false)', en: 'After a move, a note "3 items moved to …" with an Undo button stays until closed (screen readers still hear the move when false)' }, 'boolean', 'true'],
          [
            'footer',
            { id: "Isi di bawah tiap daftar, mis. tombol atau catatan; direction 'left' / 'right' menunjukkan daftar mana. Kembalikan null untuk tanpa footer", en: "Content under each list, e.g. a button or a note; direction 'left' / 'right' tells which list. Return null for no footer" },
            "(info: { direction: 'left' | 'right' }) => ReactNode",
            '-',
          ],
          ['disabled / status', { id: 'Nonaktif / status validasi; bisa diatur dari Form', en: 'Disabled / validation status; can come from Form' }, 'boolean / string', '-'],
          [
            'locale',
            {
              id: 'Teks: items(n), selected(n, total), hidden(n), searchPlaceholder, notFound (daftar kosong), noMatch(query), clearSearch, selectAllIn(list), selectAllResults(n, list), moveTo(n, list), moveHint, moved(n, list), undo, dismiss, remove(title), source, target, range(from, to, total), prevPage, nextPage. moveRight / moveLeft / selectAll lama hanya dipakai bila diisi lewat prop locale',
              en: 'Texts: items(n), selected(n, total), hidden(n), searchPlaceholder, notFound (empty list), noMatch(query), clearSearch, selectAllIn(list), selectAllResults(n, list), moveTo(n, list), moveHint, moved(n, list), undo, dismiss, remove(title), source, target, range(from, to, total), prevPage, nextPage. The old moveRight / moveLeft / selectAll are read only when set on the locale prop',
            },
            'object',
            '-',
          ],
          ...custom('transfer', ['list', 'list-header', 'list-title', 'search', 'list-body', 'item', 'pagination', 'list-footer', 'operation', 'notice']),
        ],
      },
    ],
  },
  {
    id: 'background',
    group: 'layout',
    title: 'Background',
    description: {
      id: 'Latar dekoratif di belakang isi: pola titik, kotak, garis, tanda plus, atau gelombang, bintang, gradasi, cahaya dari atas (spotlight), bercak warna lembut (mesh), atau bercak buram yang bergerak pelan (aurora), untuk halaman login, hero, kartu ringkasan, atau halaman kosong. Murni CSS: tidak memuat file apa pun, tidak menghalangi klik, dan berhenti bergerak bila sistem meminta gerakan dikurangi.',
      en: 'A decorative background behind content: a dot, grid, line, plus or wave pattern, stars, a gradient, a glow from the top (spotlight), soft color spots (mesh), or slowly moving blurred spots (aurora), for login pages, heroes, summary cards, or empty pages. Plain CSS: it loads no files, does not block clicks, and stops moving when the system asks for reduced motion.',
    },
    api: [
      {
        name: 'Background',
        props: [
          ['variant', { id: 'Jenis latar', en: 'Kind of background' }, "'dots' | 'grid' | 'lines' | 'plus' | 'waves' | 'stars' | 'gradient' | 'spotlight' | 'mesh' | 'aurora'", "'dots'"],
          [
            'colors',
            {
              id: 'Warna: nama tema (primary, info, ...), nama preset (blue, purple, ...), atau warna CSS. Nilai yang bukan warna (url(), tanda kutip, ...) diabaikan',
              en: 'Colors: theme names (primary, info, ...), preset names (blue, purple, ...) or CSS colors. Values that are not colors (url(), quotes, ...) are ignored',
            },
            'string[]',
            { id: 'pola dan stars: warna tinta tipis; gradient: primary → info; spotlight: primary; mesh / aurora: beberapa warna tema', en: 'patterns and stars: a faint ink color; gradient: primary → info; spotlight: primary; mesh / aurora: several theme colors' },
          ],
          ['size', { id: 'Jarak pola dots, grid, lines, plus, waves, dan stars (px)', en: 'Pattern spacing of dots, grid, lines, plus, waves and stars (px)' }, 'number', { id: '20 (lines 12, plus 24, stars 240)', en: '20 (lines 12, plus 24, stars 240)' }],
          ['opacity', { id: 'Kekuatan latar, 0 sampai 1', en: 'Strength of the background, 0 to 1' }, 'number', { id: '1; pola berwarna 0.5; spotlight 0.45; mesh 0.6; aurora 0.5', en: '1; a colored pattern 0.5; spotlight 0.45; mesh 0.6; aurora 0.5' }],
          ['fade', { id: 'Arah latar memudar', en: 'Where the background fades out' }, "'none' | 'top' | 'bottom' | 'edges' | 'center'", "'none'"],
          ['grain', { id: 'Tekstur bintik halus di atas warna: true, atau kekuatan 0 sampai 1', en: 'Fine noise over the colors: true, or a strength 0 to 1' }, 'boolean | number', 'false'],
          [
            'animated',
            {
              id: 'Gerakan pelan (stars berkelip, gradient, spotlight, mesh, aurora); berhenti bila sistem meminta gerakan dikurangi. Gerakan yang berjalan lebih dari 5 detik di samping isi wajib punya tombol jeda yang terlihat (lihat paused); pengaturan sistem saja tidak cukup. Pakai paling banyak satu aurora bergerak per layar agar ringan di perangkat lemah',
              en: 'Slow movement (stars twinkle, gradient, spotlight, mesh, aurora); stops when the system asks for reduced motion. Movement that runs longer than 5 seconds next to content needs a visible pause button (see paused); the system setting alone is not enough. Use at most one moving aurora per screen so light devices keep up',
            },
            'boolean',
            'false',
          ],
          ['paused', { id: 'Menahan gerakan di tempatnya; dimatikan lagi, gerakan berlanjut dari sana. Ikat ke tombol jeda (aria-pressed)', en: 'Holds the movement where it is; turned off again, it goes on from there. Bind it to a pause button (aria-pressed)' }, 'boolean', 'false'],
          [
            'scrim',
            {
              id: 'Lapisan gelap di atas warna agar teks terang tetap terbaca: true (0.4) atau kekuatan 0 sampai 1. Tidak ikut memudar. Teks putih di atas gradasi bawaan (primary → info) baru cukup kontras dengan scrim atau di atas kartu',
              en: 'A dark veil above the colors so light text stays readable: true (0.4) or a strength 0 to 1. Not faded. White text on the default gradient (primary → info) only has enough contrast with a scrim or on a card',
            },
            'boolean | number',
            'false',
          ],
          ['speed', { id: 'Kecepatan gerakan; 2 = dua kali lebih cepat', en: 'Speed of the movement; 2 = twice as fast' }, 'number', '1'],
          ['angle', { id: 'Arah dalam derajat (gradient, lines)', en: 'Direction in degrees (gradient, lines)' }, 'number', { id: '135 (lines 45)', en: '135 (lines 45)' }],
          ['children', { id: 'Isi yang tampil di atas latar', en: 'Content shown above the background' }, 'ReactNode', '-'],
          ...custom('background', ['layer', 'paint', 'grain', 'scrim']),
        ],
      },
    ],
  },
  {
    id: 'compare',
    group: 'dataDisplay',
    title: 'Compare',
    description: {
      id: 'Dua versi dari tampilan yang sama ditumpuk, dengan garis pembatas yang digeser untuk membandingkan sebelum dan sesudah: peta atau foto udara suatu area, video sebelum dan sesudah diedit, revisi gambar kerja, perubahan desain. Kedua lapisan selalu sama ukuran dan posisinya sehingga tepat berimpit. Berbeda dengan Splitter: Splitter membagi ruang untuk panel yang berbeda isinya, Compare menumpuk dua isi yang setara.',
      en: 'Two versions of the same view stacked, with a divider you slide to compare before and after: a map or aerial photo of an area, a video before and after editing, a revised drawing, a design change. Both layers always keep the same size and position, so they line up exactly. Unlike Splitter: Splitter shares space between panels with different content, Compare stacks two matching views.',
    },
    api: [
      {
        name: 'Compare',
        props: [
          ['before', { id: 'Keadaan sebelum: gambar, peta, video, atau konten apa saja. Tampil di sisi kiri / atas pembatas. Beri isinya nama sendiri (alt gambar, atau role="img" + aria-label untuk SVG): slider hanya membacakan posisi', en: 'The earlier state: an image, map, video or any content. Shown left of / above the divider. Give the content a name of its own (alt on an image, role="img" + aria-label on an SVG): the slider only tells the position' }, 'ReactNode', '-'],
          ['after', { id: 'Keadaan sesudah, ukurannya sama dengan before; beri nama sendiri juga. Tampil di sisi kanan / bawah; tingginya menentukan tinggi area bila height kosong', en: 'The later state, the same size as before; name it too. Shown right of / below the divider; its height sets the height of the area when height is empty' }, 'ReactNode', '-'],
          ['value / defaultValue', { id: 'Posisi pembatas dalam persen, 0-100 (terkendali) / posisi awal', en: 'Divider position in percent, 0-100 (controlled) / the position at first' }, 'number', '50'],
          ['onChange', { id: 'Pembatas digeser (seret, ketuk/klik pada area, panah, PageUp/PageDown, Home, End, atau arahkan kursor pada trigger hover)', en: 'The divider moved (drag, a tap / click on the area, arrows, PageUp/PageDown, Home, End, or pointing with trigger hover)' }, '(value: number) => void', '-'],
          ['layout', { id: 'horizontal: sebelum di kiri, sesudah di kanan; vertical: sebelum di atas', en: 'horizontal: before on the left, after on the right; vertical: before on top' }, "'horizontal' | 'vertical'", "'horizontal'"],
          ['trigger', { id: 'drag: pembatas diseret pada garisnya, atau ketuk/klik satu titik di area untuk memindahnya ke sana (tanpa perlu menyeret); tautan, tombol, dan isian di dalam isi tetap bisa dipakai; hover: pembatas mengikuti kursor', en: 'drag: drag the divider by its line, or tap / click a point of the area to move it there (no dragging needed); links, buttons and fields in the content stay usable; hover: the divider follows the pointer' }, "'drag' | 'hover'", "'drag'"],
          ['step', { id: 'Langkah tombol panah, dalam persen (PageUp/PageDown 10 kali lipat). Panah atas dan PageUp searah: horizontal ke kanan, vertical ke atas', en: 'Step of the arrow keys, in percent (PageUp/PageDown ten times as much). Up and PageUp go the same way: right when horizontal, up when vertical' }, 'number', '1'],
          ['handle', { id: 'Tampilkan pegangan bulat berpanah di tengah pembatas. Bawaannya hanya garis pembatas, yang diseret atau difokus langsung untuk tombol panah, sehingga tidak ada yang menutupi isi', en: 'Show a round handle with arrows on the divider. By default only the divider line shows, dragged or focused itself for the arrow keys, so nothing covers the content' }, 'boolean', 'false'],
          ['beforeLabel / afterLabel', { id: 'Label di pojok tiap sisi, mis. "2024" dan "2026"; memudar saat pembatas hampir menutupinya', en: 'A label in the corner of each side, e.g. "2024" and "2026"; it fades when the divider is about to cover it' }, 'ReactNode', '-'],
          ['height', { id: 'Tinggi area (angka = px); isi gambar/video diregangkan memenuhi area (object-fit cover)', en: 'Height of the area (number = px); image / video content fills it (object-fit cover)' }, 'number | string', { id: 'tinggi isi after', en: 'the height of after' }],
          ['locale', { id: 'Teks: label (nama slider untuk pembaca layar; beforeLabel / afterLabel berupa teks ditambahkan), before / after (nama sisi dalam nilai yang dibacakan, mis. "Sebelum 30%, Sesudah 70%", dipakai bila label sisi kosong)', en: 'Texts: label (the slider name for screen readers; text beforeLabel / afterLabel are added to it), before / after (side names in the value read out, e.g. "Before 30%, After 70%", used when a side label is empty)' }, 'object', '-'],
          ...custom('compare', ['before', 'after', 'divider', 'handle', 'label']),
        ],
      },
    ],
  },
  {
    id: 'codeblock',
    group: 'dataDisplay',
    title: 'CodeBlock',
    description: {
      id: 'Kotak kode dengan warna sintaks dan tombol salin; beberapa versi kode (mis. React, HTML, Vue, Blazor) bisa dipisah dalam tab. Untuk halaman bantuan, contoh integrasi API, atau kode konfigurasi yang perlu disalin user. Kode selalu tampil sebagai teks, tidak ada yang dijalankan. Pewarnanya kecil dan bawaan, tanpa library tambahan: js, ts, jsx, tsx, html, xml, vue, razor, css, json, csharp, bash.',
      en: 'A code box with syntax colors and a copy button; several versions of the code (e.g. React, HTML, Vue, Blazor) can go in tabs. For help pages, API integration samples, or configuration a user needs to copy. The code is always shown as text; nothing in it runs. The highlighter is small and built in, with no extra library: js, ts, jsx, tsx, html, xml, vue, razor, css, json, csharp, bash.',
    },
    api: [
      {
        name: 'CodeBlock',
        props: [
          ['code', { id: 'Kode (satu bahasa). Diabaikan bila items diisi', en: 'The code (one language). Ignored when items is given' }, 'string', '-'],
          ['language', { id: 'Bahasa untuk warna; nama lain seperti typescript, c#, cshtml, shell juga dikenali', en: 'Language for the colors; other names such as typescript, c#, cshtml, shell are known too' }, 'string', "'text'"],
          ['title', { id: 'Teks di kepala kotak, mis. nama file', en: 'Text in the header, e.g. a file name' }, 'ReactNode', '-'],
          ['items', { id: 'Beberapa versi kode, satu tab per item; language per item, bawaannya language CodeBlock', en: "Several versions of the code, one tab each; language per item, by default the CodeBlock's language" }, '{ key, label, code, language? }[]', '-'],
          ['activeKey / defaultActiveKey', { id: 'Tab yang terbuka (terkendali) / tab pertama yang terbuka', en: 'The open tab (controlled) / the tab open at first' }, 'string', { id: 'item pertama', en: 'the first item' }],
          ['onChange', { id: 'Tab dipilih (klik, panah kiri/kanan, Home, End)', en: 'A tab was picked (click, left/right arrows, Home, End)' }, '(key) => void', '-'],
          ['copyable', { id: 'Tombol salin di kanan atas', en: 'Copy button at the top right' }, 'boolean', 'true'],
          ['onCopied', { id: 'Kode berhasil disalin', en: 'The code was copied' }, '(text, key) => void', '-'],
          ['lineNumbers', { id: 'Nomor baris: true, atau nomor baris pertama', en: 'Line numbers: true, or the number of the first line' }, 'boolean | number', 'false'],
          ['highlightLines', { id: "Baris yang disorot (mulai dari 1): [2, 5] atau '2, 4-6'", en: "Lines to highlight (from 1): [2, 5] or '2, 4-6'" }, "number[] | string", '-'],
          ['wrap', { id: 'Baris panjang turun ke bawah, bukan digeser ke samping: true selalu, false tidak pernah; tanpa nilai hanya di layar sempit (di bawah 640 px)', en: 'Long lines wrap instead of scrolling sideways: true always, false never; not set, on narrow screens (under 640 px) only' }, 'boolean', { id: 'layar sempit saja', en: 'narrow screens only' }],
          ['maxHeight', { id: 'Batas tinggi; kode yang lebih panjang bisa digulir', en: 'Height limit; longer code scrolls' }, 'number | string', '-'],
          ['variant', { id: 'dark = panel gelap di kedua mode; light = ikut permukaan halaman (gelap di mode gelap)', en: 'dark = a dark panel in both modes; light = the page surface (dark in dark mode)' }, "'dark' | 'light'", "'dark'"],
          ['locale', { id: 'Teks: copy, copied, copyFailed, copyFailedHelp (pesan bila gagal menyalin), region (nama area kode), tabs', en: 'Texts: copy, copied, copyFailed, copyFailedHelp (message when copying fails), region (name of the code area), tabs' }, 'object', '-'],
          ...custom('code-block', ['header', 'title', 'tabs', 'tab', 'indicator', 'copy', 'body', 'line', 'lineNumber', 'status']),
        ],
      },
    ],
  },
  {
    id: 'watermark',
    group: 'dataDisplay',
    title: 'Watermark',
    description: {
      id: 'Teks atau gambar tipis yang miring dan berulang di atas isi, mis. "RAHASIA" atau nama pembaca dan tanggal di dokumen PO, agar tangkapan layar bisa dilacak. Pencegah ringan, bukan pengaman: lindungi data rahasia di server. Tanda ikut tercetak di setiap halaman.',
      en: 'A faint, tilted text or image repeated over content, e.g. "CONFIDENTIAL" or the reader\'s name and date on a PO document, so screenshots can be traced. A light deterrent, not protection: keep secret data on the server. The marks print on every page too.',
    },
    api: [
      {
        name: 'Watermark',
        props: [
          ['content', { id: 'Teks tanda; array = satu baris per item', en: 'Mark text; an array gives one line per item' }, 'string | string[]', '-'],
          ['label', { id: 'Makna tanda untuk pembaca layar, dibacakan sekali sebelum isi; \'\' = tidak dibacakan', en: 'Meaning of the mark for screen readers, read once before the content; \'\' reads nothing' }, 'string', { id: 'teks content', en: 'the content text' }],
          ['image', { id: 'URL gambar sebagai pengganti teks (PNG / SVG transparan)', en: 'Image URL instead of text (transparent PNG / SVG)' }, 'string', '-'],
          ['width / height', { id: 'Ukuran satu tanda (px)', en: 'Size of one mark (px)' }, 'number', { id: 'ukuran teks; gambar 120 × 64', en: 'the text size; image 120 × 64' }],
          ['rotate', { id: 'Kemiringan dalam derajat', en: 'Tilt in degrees' }, 'number', '-22'],
          ['gap', { id: 'Jarak antar tanda [x, y] (px)', en: 'Space between marks [x, y] (px)' }, '[number, number]', '[100, 100]'],
          ['offset', { id: 'Geser pola dari kiri atas [x, y] (px)', en: 'Shift of the pattern from the top left [x, y] (px)' }, '[number, number]', '[0, 0]'],
          [
            'font',
            {
              id: 'Gaya teks. Warna bawaan: hitam tipis, atau putih tipis di mode gelap. Warna sendiri sebaiknya tetap samar (alfa sekitar 0,1 atau kurang) agar teks di bawahnya tetap terbaca',
              en: 'Text style. Default color: faint black, or faint white in dark mode. Keep an own color faint (alpha about 0.1 or less) so the text under it stays readable',
            },
            '{ color?, fontSize?, fontWeight?, fontStyle?, fontFamily? }',
            "{ fontSize: 16 }",
          ],
          ['zIndex', { id: 'Lapisan tanda di atas isi', en: 'Layer of the marks above the content' }, 'number', '9'],
          ['children', { id: 'Isi yang diberi tanda; lapisan tidak menghalangi klik', en: 'Content to mark; the layer does not block clicks' }, 'ReactNode', '-'],
          ...custom('watermark', ['layer']),
        ],
      },
    ],
  },
  {
    id: 'qrcode',
    group: 'dataDisplay',
    title: 'QRCode',
    description: {
      id: 'Kode QR berbentuk SVG untuk nomor dokumen, link ke detail PO, atau label aset; bisa diberi logo di tengah dan status kedaluwarsa.',
      en: 'A QR code drawn as SVG for document numbers, links to a PO, or asset labels; it can carry a logo in the middle and an expired state.',
    },
    api: [
      {
        name: 'QRCode',
        props: [
          ['value', { id: 'Teks atau link yang dikodekan (UTF-8)', en: 'Text or link to encode (UTF-8)' }, 'string', '-'],
          ['size', { id: 'Ukuran (px)', en: 'Size (px)' }, 'number', '160'],
          [
            'errorLevel',
            { id: 'Ketahanan terhadap kerusakan: L 7%, M 15%, Q 25%, H 30%. Dengan icon: bawaan H, tidak pernah di bawah Q', en: 'How much damage it survives: L 7%, M 15%, Q 25%, H 30%. With an icon: H by default, never below Q' },
            "'L' | 'M' | 'Q' | 'H'",
            "'M'",
          ],
          ['color / bgColor', { id: 'Warna kotak gelap / latar; tetap gelap di atas terang agar mudah dipindai', en: 'Dark module / background color; keep dark on light for scanners' }, 'string', "'#000000' / '#ffffff'"],
          ['bordered', { id: 'Bingkai putih bergaris', en: 'White framed box' }, 'boolean', 'true'],
          ['icon / iconSize', { id: 'URL gambar di tengah dan ukurannya (px), paling besar 30% dari size', en: 'Image URL in the middle and its size (px), at most 30% of size' }, 'string / number', '- / 40'],
          [
            'margin',
            { id: 'Ruang kosong di tepi, dalam jumlah kotak. Pemindai butuh 4; lebih kecil bisa gagal dibaca', en: 'Blank margin around the code, in modules. Scanners need 4; less may fail to scan' },
            'number',
            '4',
          ],
          ['status', { id: 'Lapisan di atas kode; perubahannya dibacakan pembaca layar sekali', en: 'Layer over the code; a change is read out once by screen readers' }, "'active' | 'loading' | 'expired' | 'scanned'", "'active'"],
          ['onRefresh', { id: 'Tombol Refresh saat status expired', en: 'Refresh button when the status is expired' }, '() => void', '-'],
          [
            'expiresAt',
            { id: 'Waktu kode berhenti berlaku: sisa waktu tampil di bawah kode, dan status active menjadi expired saat habis', en: 'When the code stops working: the time left shows under the code, and active turns into expired at the end' },
            'Date | number',
            '-',
          ],
          ['warnBefore', { id: 'Berapa lama sebelum expiresAt peringatan dan tombol Perpanjang muncul (ms)', en: 'How long before expiresAt the warning and the Extend button show (ms)' }, 'number', '120000'],
          ['onExtend', { id: 'Tombol Perpanjang di masa peringatan; isi expiresAt dengan waktu baru', en: 'Extend button in the warning time; give expiresAt a later time' }, '() => void', '-'],
          ['showValue', { id: 'Nilai sebagai teks di bawah kode (link bila URL http/https), untuk yang tidak bisa memindai', en: 'The value as text under the code (a link for an http/https URL), for people who cannot scan' }, 'boolean', 'false'],
          ['caption', { id: 'Teks sendiri di bawah kode, mis. tujuan kode; menggantikan nilai', en: 'Own text under the code, e.g. where it leads; shown instead of the value' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks: label, expired, refresh, scanned, loading, tooLong, expiresIn, expiring, extend', en: 'Texts: label, expired, refresh, scanned, loading, tooLong, expiresIn, expiring, extend' }, 'object', '-'],
          [
            'aria-label',
            { id: 'Nama untuk pembaca layar; sebaiknya menyebut tujuan kode, mis. "Kode QR ke halaman PO"', en: 'Name for screen readers; best when it says where the code leads, e.g. "QR code to the PO page"' },
            'string',
            '"QR code"',
          ],
          ...custom('qrcode', ['code', 'icon', 'status', 'refresh', 'wrapper', 'caption', 'timer', 'extend']),
        ],
      },
    ],
  },
  {
    id: 'barcode',
    group: 'dataDisplay',
    title: 'Barcode',
    description: {
      id: 'Barcode Code 128 berbentuk SVG untuk nomor Good Receive, kode material, atau nomor aset; deretan angka otomatis dipadatkan.',
      en: 'A Code 128 barcode drawn as SVG for goods receipt numbers, material codes, or asset numbers; runs of digits are packed automatically.',
    },
    api: [
      {
        name: 'Barcode',
        props: [
          ['value', { id: 'Teks ASCII: huruf, angka, spasi, tanda baca biasa', en: 'ASCII text: letters, digits, spaces, common punctuation' }, 'string', '-'],
          ['height', { id: 'Tinggi garis (px)', en: 'Bar height (px)' }, 'number', '60'],
          [
            'barWidth',
            {
              id: 'Lebar garis tersempit (px). SVG menyusut mengikuti wadah, tetapi tidak di bawah 1 px per garis: di layar sempit bungkus dengan overflow-x-auto. Untuk cetak, garis tersempit minimal sekitar 0,25 mm',
              en: 'Width of the narrowest bar (px). The SVG shrinks with its container, but not below 1 px per bar: on narrow screens wrap it in overflow-x-auto. For print, keep the narrowest bar at about 0.25 mm or more',
            },
            'number',
            '2',
          ],
          ['margin', { id: 'Ruang kosong kiri / kanan, dalam lebar garis tersempit', en: 'Blank space left / right, in narrowest-bar widths' }, 'number', '10'],
          ['color / bgColor', { id: 'Warna garis dan teks / latar', en: 'Bar and text color / background' }, 'string', "'#000000' / '#ffffff'"],
          ['showText / fontSize', { id: 'Teks nilai di bawah garis dan ukurannya (px)', en: 'The value as text under the bars and its size (px)' }, 'boolean / number', 'true / 14'],
          ['locale', { id: 'Teks: label, invalid, invalidChar (menyebut karakter yang salah), empty (nilai kosong)', en: 'Texts: label, invalid, invalidChar (names the wrong character), empty (no value)' }, 'object', '-'],
          ['aria-label', { id: 'Nama untuk pembaca layar (bawaan: "Barcode: <value>")', en: 'Name for screen readers (default "Barcode: <value>")' }, 'string', '-'],
          ...custom('barcode', ['bars', 'text', 'error', 'empty']),
        ],
      },
    ],
  },
  {
    id: 'splitter',
    group: 'layout',
    title: 'Splitter',
    description: {
      id: 'Membagi area menjadi beberapa panel dengan pembatas yang bisa diseret, mis. daftar PR di kiri dan detailnya di kanan.',
      en: 'Divides an area into panels with dividers you can drag, e.g. a request list on the left and its details on the right.',
    },
    api: [
      {
        name: 'Splitter',
        props: [
          ['layout', { id: 'horizontal: panel berdampingan; vertical: panel bertumpuk', en: 'horizontal: panels side by side; vertical: stacked' }, "'horizontal' | 'vertical'", "'horizontal'"],
          ['onResizeStart / onResize / onResizeEnd', { id: 'Saat mulai, selama, dan selesai mengubah ukuran; ukuran tiap panel dalam px', en: 'When resizing starts, while it runs, and when it ends; each panel size in px' }, '(sizes: number[]) => void', '-'],
          ['onCollapse', { id: 'Saat panel dilipat / dibuka', en: 'When a panel is collapsed / expanded' }, '(collapsed: boolean[], sizes: number[]) => void', '-'],
          [
            'locale',
            {
              id: 'Teks: resize, resizeBetween (nama pembatas bila panel lebih dari dua), collapse, expand, moveLeft / moveRight / moveUp / moveDown (tombol langkah)',
              en: 'Texts: resize, resizeBetween (divider name with more than two panels), collapse, expand, moveLeft / moveRight / moveUp / moveDown (step buttons)',
            },
            'object',
            '-',
          ],
          [
            'handleRender',
            { id: 'Ganti pegangan kecil di tengah pembatas, mis. ikon titik-titik', en: 'Replaces the small grip in the middle of a divider, e.g. a dotted icon' },
            '(info: { index: number; dragging: boolean; vertical: boolean }) => ReactNode',
            '-',
          ],
          [
            'stepButtons',
            {
              id: 'Dua tombol panah di samping pegangan menggeser pembatas satu langkah per klik, jadi ukuran bisa diubah tanpa menyeret. Muncul saat disorot / difokus, selalu tampil di layar sentuh',
              en: 'Two arrow buttons beside the grip move the divider one step per click, so the size can be changed without dragging. Shown on hover / focus, always on touch screens',
            },
            'boolean',
            'true',
          ],
          ...custom('splitter', ['panel', 'divider', 'handle', 'collapse', 'step']),
        ],
      },
      {
        name: 'Splitter.Panel',
        props: [
          ['defaultSize', { id: 'Ukuran awal: px (240) atau persen (\'30%\'); tanpa ini panel berbagi sisa ruang', en: "Starting size: px (240) or percent ('30%'); without it panels share the space left" }, 'number | string', '-'],
          ['size', { id: 'Ukuran terkendali; perbarui dari onResize', en: 'Controlled size; update it from onResize' }, 'number | string', '-'],
          [
            'min / max',
            {
              id: 'Batas ukuran, px atau persen. Bila jumlah min lebih besar dari ruang (layar sempit), semua min diperkecil dengan perbandingan yang sama supaya panel tetap muat',
              en: 'Size limits, px or percent. When the minimums add up to more than the space (a narrow screen), all of them are scaled down by the same factor so the panels still fit',
            },
            'number | string',
            '-',
          ],
          [
            'collapsible',
            {
              id: 'Tombol di pembatas untuk melipat dan membuka panel. Keyboard: Enter melipat panel sebelum pembatas, Shift+Enter panel sesudahnya',
              en: 'A button on the divider folds the panel away and back. Keyboard: Enter folds the panel before the divider, Shift+Enter the one after it',
            },
            'boolean',
            'false',
          ],
          ['resizable', { id: 'false = pembatas di sebelahnya tidak bisa digeser', en: 'false = the dividers next to it cannot be moved' }, 'boolean', 'true'],
          ['className / style', { id: 'Class / style panel', en: 'Panel class / style' }, 'string / object', '-'],
        ],
      },
    ],
  },
  {
    id: 'image',
    group: 'dataDisplay',
    title: 'Image',
    description: {
      id: 'Gambar dengan placeholder saat dimuat, fallback saat gagal, dan pratinjau layar penuh yang bisa diperbesar, digeser, diputar, dan dibalik.',
      en: 'An image with a placeholder while loading, a fallback when it fails, and a full-screen preview you can zoom, pan, rotate, and flip.',
    },
    api: [
      {
        name: 'Image',
        props: [
          ['src', { id: 'Alamat gambar', en: 'Image address' }, 'string', '-'],
          [
            'alt',
            {
              id: 'Teks alternatif, wajib. alt="" menandai gambar hiasan: tanpa pratinjau kecuali preview diisi dengan sengaja (beri preview.label). Tanpa alt muncul peringatan di konsol (mode dev)',
              en: 'Alternative text, required. alt="" marks a decorative image: no preview unless preview is set on purpose (give preview.label). Without alt a console warning shows (dev mode)',
            },
            'string',
            '-',
          ],
          ['width / height', { id: 'Ukuran kotak gambar', en: 'Size of the image box' }, 'number | string', '-'],
          ['fallback', { id: 'Gambar pengganti bila src gagal dimuat', en: 'Image shown when src fails to load' }, 'string', '-'],
          ['placeholder', { id: 'true: kotak abu berdenyut selama dimuat; node: placeholder sendiri; false: tanpa', en: 'true: a pulsing grey box while loading; a node: your own; false: none' }, 'boolean | ReactNode', 'true'],
          [
            'preview',
            {
              id: 'false mematikan pratinjau. src: gambar lain (mis. resolusi tinggi) untuk pratinjau; open / onOpenChange: terkendali; download: tombol unduh; mask: isi sendiri lapisan saat disorot (bawaan ikon mata dan "Preview"); label: nama pratinjau bila alt kosong. Di pratinjau: + / − / 0 zoom, panah menggeser saat diperbesar (juga tombol geser di toolbar), PageUp / PageDown (atau panah saat tidak diperbesar) pindah gambar, Esc menutup',
              en: 'false turns the preview off. src: another image (e.g. high resolution) for the preview; open / onOpenChange: controlled; download: a download button; mask: own content of the hover layer (default an eye icon and "Preview"); label: name of the preview when alt is empty. In the preview: + / − / 0 zoom, the arrows pan when zoomed in (pan buttons in the toolbar too), PageUp / PageDown (or the arrows when not zoomed) change the image, Esc closes',
            },
            'boolean | { src?: string, open?: boolean, onOpenChange?: ((open: boolean) => void), download?: boolean, mask?: ReactNode, label?: string }',
            'true',
          ],
          ['rootClassName / rootStyle', { id: 'Class / style kotak luar (mis. rounded-lg, aspect-square); sama dengan classNames.root / styles.root', en: 'Outer box class / style (e.g. rounded-lg, aspect-square); same as classNames.root / styles.root' }, 'string / React.CSSProperties', '-'],
          ['className / style', { id: 'Class / style elemen <img> (bukan kotak luar)', en: 'Class / style of the <img> (not the outer box)' }, 'string / React.CSSProperties', '-'],
          custom('image', ['img', 'placeholder', 'error', 'mask', 'preview', 'toolbar'])[1],
          [
            'locale',
            {
              id: 'Teks: preview, previewOf(name), dialog, close, previous, next, zoomIn, zoomOut, rotateLeft, rotateRight, flipHorizontal, flipVertical, panLeft, panRight, panUp, panDown, reset, download, error, retry, counter(i, n)',
              en: 'Texts: preview, previewOf(name), dialog, close, previous, next, zoomIn, zoomOut, rotateLeft, rotateRight, flipHorizontal, flipVertical, panLeft, panRight, panUp, panDown, reset, download, error, retry, counter(i, n)',
            },
            'object',
            '-',
          ],
        ],
      },
      {
        name: 'Image.PreviewGroup',
        props: [
          ['children', { id: 'Image di dalamnya berbagi satu pratinjau dengan penghitung ("Gambar 2 dari 5") dan tombol sebelumnya / berikutnya (juga PageUp / PageDown, dan panah kiri/kanan saat tidak diperbesar)', en: 'Images inside share one preview with a counter ("Image 2 of 5") and previous / next (PageUp / PageDown too, and the left / right arrows when not zoomed in)' }, 'ReactNode', '-'],
          ['items', { id: 'Daftar gambar untuk pratinjau, sebagai ganti (atau tanpa) Image anak', en: 'Images to preview instead of (or without) child Images' }, '{ src, alt? }[]', '-'],
          ['preview', { id: 'open / onOpenChange, current / onChange (indeks), loop (kembali ke awal), download', en: 'open / onOpenChange, current / onChange (index), loop (wrap around), download' }, '{ open?, onOpenChange?, current?, onChange?, loop?, download? }', '-'],
          ['locale', { id: 'Teks, sama seperti Image', en: 'Texts, same as Image' }, 'object', '-'],
          [
            'classNames / styles',
            { id: 'Class / style pratinjau bersama: preview (layar penuh), toolbar', en: 'Class / style of the shared preview: preview (full screen), toolbar' },
            "Partial<Record<'preview' | 'toolbar', string>> / Partial<Record<'preview' | 'toolbar', React.CSSProperties>>",
            '-',
          ],
        ],
      },
      {
        name: 'Keyboard',
        props: [
          ['+ / −', { id: 'Perbesar / perkecil', en: 'Zoom in / out' }, '-', '-'],
          ['0', { id: 'Kembali ke ukuran awal', en: 'Back to the original size' }, '-', '-'],
          ['← ↑ → ↓', { id: 'Menggeser gambar saat diperbesar; selain itu ← → pindah gambar', en: 'Pan the picture while zoomed in; otherwise ← → change the image' }, '-', '-'],
          ['PageUp / PageDown', { id: 'Gambar sebelumnya / berikutnya, juga saat diperbesar', en: 'Previous / next image, also while zoomed in' }, '-', '-'],
          ['Esc', { id: 'Menutup pratinjau', en: 'Close the preview' }, '-', '-'],
        ],
      },
    ],
  },
  {
    id: 'floatbutton',
    group: 'navigation',
    title: 'FloatButton',
    description: {
      id: 'Tombol yang melayang di pojok layar untuk aksi yang selalu dibutuhkan, bisa dikelompokkan, dan tombol kembali ke atas.',
      en: 'A button floating in a corner of the screen for an always-needed action, groups of them, and a back-to-top button.',
    },
    api: [
      {
        name: 'FloatButton',
        props: [
          ['icon', { id: 'Ikon', en: 'Icon' }, 'ReactNode', { id: 'ikon dokumen', en: 'a document icon' }],
          ['description', { id: 'Teks kecil di bawah ikon (paling pas dengan shape="square")', en: 'Small text under the icon (best with shape="square")' }, 'ReactNode', '-'],
          ['tooltip', { id: 'Keterangan saat disorot. Teks di sini (atau di description / aria-label) juga menjadi nama tombol untuk pembaca layar; tanpa salah satunya muncul peringatan di mode pengembangan', en: 'Hint on hover. Text here (or in description / aria-label) is also the name of the button for screen readers; without any of them a warning shows in development' }, 'ReactNode', '-'],
          ['type', { id: 'Tampilan', en: 'Look' }, "'default' | 'primary'", "'default'"],
          ['shape', { id: 'Bentuk', en: 'Shape' }, "'circle' | 'square'", "'circle'"],
          ['badge', { id: 'Angka atau titik di pojok (props Badge)', en: 'Number or dot on the corner (Badge props)' }, '{ count?, dot?, color?, overflowCount?, showZero? }', '-'],
          ['href / target', { id: 'Jadikan tautan; dengan target="_blank" namanya diberi "(buka di tab baru)"', en: 'Render as a link; with target="_blank" its name gets "(opens in a new tab)"' }, 'string', '-'],
          ['onClick', { id: 'Saat diklik', en: 'On click' }, '(e) => void', '-'],
          [
            'position',
            { id: 'fixed: menempel di jendela; absolute: di dalam induk yang relative. Atur letak lewat style (right / bottom / left / top)', en: 'fixed: pinned to the window; absolute: inside a relative parent. Place it with style (right / bottom / left / top)' },
            "'fixed' | 'absolute'",
            "'fixed' (right 24, bottom 48)",
          ],
          ['color', { id: 'Warna latar: nama warna tema atau warna CSS apa saja. Ikon putih, atau gelap di warna terang (info, warning, hex terang) agar tetap terbaca', en: 'Background: a theme color name or any CSS color. White icon, or dark on light colors (info, warning, light hex) so it stays readable' }, 'string', '-'],
          ['locale', { id: 'Teks: newTab', en: 'Texts: newTab' }, 'object', '-'],
          ...custom('float-button', ['icon', 'description', 'badge']),
          ['style', { id: 'Tombol tunggal: mengatur letak bungkusnya (right / bottom); di dalam Group: gaya tombolnya. Gaya tombol tunggal lewat styles.root', en: 'Standalone: places its wrapper (right / bottom); inside a Group: styles the button. Style a standalone button through styles.root' }, 'React.CSSProperties', '-'],
        ],
      },
      {
        name: 'FloatButton.Group',
        props: [
          ['trigger', { id: 'Buka daftar dengan klik atau hover; tanpa trigger tombol selalu tampil. Klik tombol utama selalu membuka dan menutup daftar; di layar sentuh hover diabaikan', en: 'Open the list on click or hover; without it the buttons are always shown. A click on the main button always opens and closes the list; on touch screens hover is ignored' }, "'click' | 'hover'", '-'],
          ['open / onOpenChange', { id: 'Terkendali', en: 'Controlled' }, 'boolean / (open) => void', '-'],
          ['placement', { id: 'Arah daftar terbuka', en: 'Direction the list opens' }, "'top' | 'bottom' | 'left' | 'right'", "'top'"],
          ['icon / closeIcon', { id: 'Ikon tombol utama saat tertutup / terbuka', en: 'Main button icon when closed / open' }, 'ReactNode', '+ / ×'],
          ['shape', { id: 'Bentuk tombol; square tanpa trigger menyatukannya dalam satu panel', en: 'Button shape; square without a trigger joins them in one panel' }, "'circle' | 'square'", "'circle'"],
          ['type / tooltip / description / badge', { id: 'Untuk tombol utama', en: 'For the main button' }, '-', '-'],
          ['position', { id: 'Sama seperti FloatButton; style mengatur letak grup', en: 'Same as FloatButton; style places the group' }, "'fixed' | 'absolute'", "'fixed'"],
          ['locale', { id: 'Teks: open, close, newTab', en: 'Texts: open, close, newTab' }, 'object', '-'],
          ...custom('float-button-group', ['trigger', 'menu']),
        ],
      },
      {
        name: 'FloatButton.BackTop',
        props: [
          ['visibilityHeight', { id: 'Jarak gulir (px) sebelum tombol muncul', en: 'Scroll distance (px) before it shows' }, 'number', '400'],
          ['target', { id: 'Elemen yang digulir; tanpa ini jendela', en: 'The scrolling element; without it the window' }, '() => HTMLElement', '-'],
          ['duration', { id: 'Lama gulir halus (ms); langsung bila pengguna memilih kurangi gerakan', en: 'Smooth scroll time (ms); instant when the user prefers reduced motion' }, 'number', '450'],
          ['onClick / icon / tooltip / position / style', { id: 'Sama seperti FloatButton', en: 'Same as FloatButton' }, '-', '-'],
          ['locale', { id: 'Teks: backTop, newTab. Setelah diklik, fokus pindah ke elemen target atau <main> (tidak hilang ke <body>)', en: 'Texts: backTop, newTab. After a click, focus moves to the target element or <main> (not lost to <body>)' }, 'object', '-'],
          ['...', { id: 'Props lain sama seperti FloatButton (type, shape, color, description, badge, href)', en: 'Other props same as FloatButton (type, shape, color, description, badge, href)' }, '-', '-'],
          ['className', { id: 'Class pembungkus yang muncul / menghilang (data-slot="float-button-back-top")', en: 'Class of the wrapper that fades in / out (data-slot="float-button-back-top")' }, 'string', '-'],
          [
            'classNames / styles',
            { id: 'Diteruskan ke FloatButton di dalamnya: root, icon, description, badge', en: 'Passed to the FloatButton inside: root, icon, description, badge' },
            "Partial<Record<'root' | 'icon' | 'description' | 'badge', string>> / Partial<Record<'root' | 'icon' | 'description' | 'badge', React.CSSProperties>>",
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'tour',
    group: 'feedback',
    title: 'Tour',
    description: {
      id: 'Panduan langkah demi langkah yang menyorot bagian halaman satu per satu, mis. untuk pengguna baru.',
      en: 'A step-by-step guide that highlights parts of the page one at a time, e.g. for new users.',
    },
    api: [
      {
        name: 'Tour',
        props: [
          ['open', { id: 'Tampilkan tur', en: 'Show the tour' }, 'boolean', 'false'],
          [
            'onClose',
            {
              id: 'Tombol ×, Lewati, Esc, dan setelah Selesai. reason membedakannya. Pilihan "jangan tampilkan lagi" disimpan aplikasi per pengguna (mis. saat reason \'finish\' atau \'skip\'), Tour tidak menyimpannya',
              en: 'The × button, Skip, Esc, and after Finish. reason tells them apart. A "do not show again" choice is stored by the app per user (e.g. when reason is \'finish\' or \'skip\'); Tour does not store it',
            },
            "(current, reason: 'close' | 'skip' | 'finish' | 'escape') => void",
            '-',
          ],
          [
            'steps',
            {
              id: 'Langkah-langkah. target: elemen, ref, atau fungsi; tanpa target langkah tampil di tengah. cover: gambar di atas panel. Bisa juga placement, mask, type, arrow per langkah, serta className / style yang ditambahkan ke panel saat langkah itu tampil',
              en: 'The steps. target: element, ref or function; without one the step shows centered. cover: a picture on top. placement, mask, type, arrow can be set per step, plus className / style added to the panel while that step shows',
            },
            '{ target?, title, description?, cover?, placement?, mask?, type?, arrow?, className?, style?, nextButtonProps?, prevButtonProps? }[]',
            '[]',
          ],
          ['current / defaultCurrent', { id: 'Langkah aktif (terkendali / awal)', en: 'Active step (controlled / starting)' }, 'number', '0'],
          ['onChange', { id: 'Saat langkah berganti', en: 'When the step changes' }, '(current) => void', '-'],
          ['onFinish', { id: 'Tombol di langkah terakhir', en: "The last step's button" }, '() => void', '-'],
          [
            'mask',
            {
              id: 'Redupkan halaman di sekitar sorotan dan tahan fokus keyboard di panel; halaman (termasuk bagian yang disorot) tidak bisa diklik selama tur. false: halaman tetap bisa dipakai dan Tab bisa keluar dari panel',
              en: 'Dim the page around the highlight and keep keyboard focus in the panel; the page (the highlighted part too) cannot be clicked during the tour. false: the page stays usable and Tab can leave the panel',
            },
            'boolean',
            'true',
          ],
          ['skip', { id: 'Tombol Lewati di setiap langkah kecuali yang terakhir', en: 'A Skip button on every step but the last' }, 'boolean', 'true'],
          ['arrow', { id: 'Panah ke arah target', en: 'Arrow pointing at the target' }, 'boolean', 'true'],
          ['placement', { id: 'Sisi panel; pindah sendiri bila tidak muat (di layar sempit ke atas/bawah target agar target tidak tertutup)', en: 'Panel side; switches when it does not fit (on narrow screens above / below the target so it stays visible)' }, "'top' | 'bottom' | 'left' | 'right' (+ Left / Right / Top / Bottom)", "'bottom'"],
          ['gap', { id: 'Jarak di sekitar target dan sudut sorotan', en: 'Space around the target and the highlight corner radius' }, '{ offset?: number, radius?: number }', '{ offset: 6, radius: 8 }'],
          ['type', { id: 'primary: panel berwarna tema', en: 'primary: a panel in the theme color' }, "'default' | 'primary'", "'default'"],
          ['indicatorsRender', { id: 'Ganti penanda langkah', en: 'Replace the step indicator' }, '(current, total) => ReactNode', '-'],
          ['scrollIntoViewOptions', { id: 'Gulir target ke layar bila belum terlihat', en: 'Scroll the target into view when it is not visible' }, 'boolean | ScrollIntoViewOptions', 'true'],
          ['zIndex', { id: 'Lapisan', en: 'Layer' }, 'number', '1001'],
          [
            'locale',
            {
              id: 'Teks: next, previous, finish, close, skip, label (nama panel saat langkah tanpa title), counter(i, n) (ikut dibacakan pembaca layar)',
              en: 'Texts: next, previous, finish, close, skip, label (panel name when a step has no title), counter(i, n) (also read by screen readers)',
            },
            'object',
            '-',
          ],
          ...custom('tour', ['mask', 'arrow', 'cover', 'close', 'header', 'title', 'description', 'footer', 'indicators', 'indicator', 'skip', 'prev', 'next']),
        ],
      },
    ],
  },
  {
    id: 'theme-builder',
    group: 'guides',
    title: { id: 'Pembuat Tema', en: 'Theme Builder' },
    description: {
      id: 'Pilih warna brand dan huruf, lihat hasilnya langsung di komponen (terang dan gelap), lalu salin CSS atau kode ConfigProvider-nya.',
      en: 'Pick brand colors and a font, see them on the components right away (light and dark), then copy the CSS or the ConfigProvider code.',
    },
    guide: { id: 'PembuatTema', en: 'ThemeBuilder' },
  },
  {
    id: 'configprovider',
    group: 'layout',
    title: 'ConfigProvider',
    description: {
      id: 'Pengaturan untuk semua komponen di dalamnya: bahasa teks (idID / enUS), format angka dan uang, ukuran dan tampilan field, serta warna tema.',
      en: 'Settings for every component inside: text language (idID / enUS), number and money format, field size and look, and theme colors.',
    },
    api: [
      {
        name: 'ConfigProvider',
        props: [
          [
            'locale',
            {
              id: 'Teks semua komponen, mis. idID atau enUS. Objek sebagian juga bisa: { Table: { emptyText } } hanya mengganti teks itu. global mengatur format angka dan uang (currencySymbol, groupSeparator, decimalSeparator)',
              en: 'Texts of every component, e.g. idID or enUS. A partial object works too: { Table: { emptyText } } changes only that text. global sets the number and money format (currencySymbol, groupSeparator, decimalSeparator)',
            },
            '{ global?, [ComponentName]: texts }',
            '-',
          ],
          ['componentSize', { id: 'Ukuran bawaan semua field; size milik Form atau field tetap menang', en: "Default size of every field; a Form's or field's own size still wins" }, "'small' | 'middle' | 'large'", "'middle'"],
          ['componentDisabled', { id: 'Nonaktifkan semua field di dalamnya', en: 'Disable every field inside' }, 'boolean', 'false'],
          ['variant', { id: 'Tampilan bawaan semua field', en: 'Default look of every field' }, "'outlined' | 'filled' | 'underlined' | 'borderless'", "'outlined'"],
          [
            'theme',
            {
              id: 'Warna tema sebagai nilai CSS: primary, success, warning, danger, info, secondary, versi *Light untuk mode gelap dan *Strong untuk teks di atas latar warnanya sendiri (dihitung otomatis bila kosong), page, surface, line, ink (+ *Dark), fontFamily. Bentuk dan kerapatan: borderRadius (lengkung sudut sedang, bawaan 0.375rem; lengkung kecil dan besar ikut berubah), radiusSm / radiusMd / radiusLg / radiusXl, spacing (langkah jarak, bawaan 0.25rem; tinggi, padding, dan jarak adalah kelipatannya, jadi nilai lebih kecil = lebih rapat). Ukuran angka badge: badgeSize (tinggi, bawaan 18px) dan badgeFontSize (bawaan 11.5px), disetel untuk font bawaan supaya angka tepat di tengah; ganti keduanya bila memakai font lain. Angka berarti piksel. Berlaku juga di popup yang dibuka dari dalam',
              en: 'Theme colors as CSS values: primary, success, warning, danger, info, secondary, *Light shades for dark mode and *Strong shades for text on a tint of the same color (worked out when left out), page, surface, line, ink (+ *Dark), fontFamily. Shape and density: borderRadius (medium corner radius, default 0.375rem; the small and large radii follow it), radiusSm / radiusMd / radiusLg / radiusXl, spacing (spacing step, default 0.25rem; heights, paddings and gaps are multiples of it, so a smaller value is denser). Badge count size: badgeSize (height, default 18px) and badgeFontSize (default 11.5px), tuned for the default font so the digits sit exactly in the middle; change both when you use another font. Numbers are pixels. Popups opened from inside follow them too',
            },
            'ThemeConfig',
            '-',
          ],
          ['icons', { id: 'Pengganti ikon yang digambar di dalam komponen, per nama ikon bawaan: { ChevronDown: IkonSaya, X: IkonTutup, ... }. Tiap pengganti adalah komponen yang menerima props seperti ikon bawaan (className, size, strokeWidth, aria-hidden, atribut SVG lain); definisikan sekali di luar komponen. Provider bersarang digabung per nama, prop ikon milik komponen (suffixIcon, expandIcon, closeIcon, ...) tetap menang. Juga berlaku di popup, message, notification, dan Modal.confirm', en: "Replacements for the icons drawn inside the components, per built-in icon name: { ChevronDown: MyChevron, X: MyClose, ... }. Each is a component that takes the same props as a built-in icon (className, size, strokeWidth, aria-hidden, other SVG attributes); define them once, outside components. Nested providers merge per name, a component's own icon props (suffixIcon, expandIcon, closeIcon, ...) still win. Also applies to popups, message, notification and Modal.confirm" }, 'Record<string, ComponentType>', '-'],
          [
            'components',
            {
              id: 'Props bawaan per komponen, per nama komponen: { Button: { shape: "round" }, Card: { variant: "outlined", classNames: { header: "bg-page" } } }. Props yang diberi saat komponen dipakai tetap menang; className, style, classNames, dan styles digabung (class Anda menang untuk properti yang sama). Provider bersarang digabung per komponen',
              en: 'Default props per component, keyed by component name: { Button: { shape: "round" }, Card: { variant: "outlined", classNames: { header: "bg-page" } } }. The props given where a component is used still win; className, style, classNames and styles merge (your class wins for the same property). Nested providers merge per component',
            },
            'ComponentsConfig',
            '-',
          ],
          ['children', { id: 'Isi', en: 'Content' }, 'ReactNode', '-'],
        ],
      },
      {
        name: 'Hooks',
        props: [
          ['useConfig()', { id: 'Pengaturan ConfigProvider terdekat', en: 'Settings of the nearest ConfigProvider' }, '() => { locale, componentSize, componentDisabled, variant, theme }', '-'],
          [
            'useComponentLocale(name, defaults, own)',
            { id: 'Teks komponen buatan sendiri: default, lalu locale[name] dari ConfigProvider, lalu prop locale komponennya', en: "Texts for your own component: defaults, then locale[name] from ConfigProvider, then the component's locale prop" },
            '(name, defaults, own?) => texts',
            '-',
          ],
          ['useFormatLocale()', { id: 'Format angka dan uang dari locale.global', en: 'Number and money format from locale.global' }, '() => { lang, numberLocale, currency, currencySymbol, groupSeparator, decimalSeparator }', '-'],
          ['themeVars(theme)', { id: 'Variabel CSS dari objek tema, mis. untuk style di luar React', en: 'CSS variables of a theme object, e.g. for styles outside React' }, '(theme) => Record<string, string>', '-'],
        ],
      },
    ],
  },
  {
    id: 'documentheader',
    group: 'business',
    title: 'DocumentHeader',
    description: {
      id: 'Kepala halaman dokumen (PR, PO, invoice): jenis, nomor, status, fakta penting, dan aksi yang tampil sesuai status dan izin. Aksi yang tidak muat masuk menu; di layar sempit hanya aksi utama yang tetap tombol.',
      en: 'The top of a document page (PR, PO, invoice): type, number, status, key facts, and actions shown per status and permission. Actions that do not fit go into a menu; on narrow screens only the main action stays a button.',
    },
    api: [
      {
        name: 'DocumentHeader',
        props: [
          ['type / number / title', { id: 'Jenis dokumen, nomor, dan baris keterangan di bawah nomor', en: 'Document type, number, and a line under the number' }, 'ReactNode', '-'],
          ['status', { id: 'Kunci status saat ini, dipakai untuk memilih aksi', en: 'Current status key, used to pick the actions' }, 'string', '-'],
          ['statusTag', { id: 'Tampilan status: { label, color } (warna preset Tag) atau elemen sendiri', en: 'How the status shows: { label, color } (Tag color presets) or your own element' }, '{ label, color } | ReactNode', '-'],
          ['meta', { id: 'Fakta penting: pembuat, tanggal, vendor, nilai...', en: 'Key facts: creator, dates, vendor, amount...' }, '{ label, value }[]', '[]'],
          [
            'actions',
            {
              id: 'Aksi. statuses: hanya tampil pada status itu; can: false / (status) => boolean untuk izin; overflow: selalu di menu; type primary didahulukan jadi tombol dan selalu paling kanan; danger selalu paling bawah di menu, dipisah garis; confirm (true atau { title, content, okText, cancelText }) bertanya dulu dengan fokus awal di tombol aman, lalu fokus kembali ke pemicu; disabledReason menjelaskan kenapa aksi nonaktif',
              en: 'Actions. statuses: shown only in those statuses; can: false / (status) => boolean for permissions; overflow: always in the menu; primary ones get a button first and always sit rightmost; danger items always sit at the bottom of the menu under a line; confirm (true or { title, content, okText, cancelText }) asks first with the focus on the safe button, then the focus goes back to the trigger; disabledReason says why an action is disabled',
            },
            '{ key, label, icon?, type?, danger?, onClick?, disabled?, disabledReason?, loading?, statuses?, can?, hidden?, overflow?, confirm? }[]',
            '[]',
          ],
          ['maxActions', { id: 'Jumlah tombol sebelum sisanya masuk menu', en: 'Buttons shown before the rest go into the menu' }, 'number', '3'],
          ['collapseBelow', { id: 'Lebar header (px) di bawahnya aksi dilipat jadi satu tombol + menu', en: 'Header width (px) below which actions fold into one button + menu' }, 'number', '640'],
          ['onBack', { id: 'Menampilkan tombol kembali', en: 'Shows a back button' }, '() => void', '-'],
          ['backLabel', { id: 'Nama tombol kembali yang menyebut tujuannya, mis. "Kembali ke daftar PO"', en: 'Name of the back button saying where it leads, e.g. "Back to purchase orders"' }, 'string', 'locale.back'],
          ['headingLevel', { id: 'Tingkat judul nomor dokumen untuk pembaca layar; tampilannya tetap. `type` berupa teks ikut dibaca di judul', en: 'Heading level of the document number for screen readers; the look stays the same. A text `type` is read as part of the heading' }, '1 – 6', '1'],
          ['breadcrumb / extra', { id: 'Isi di atas judul / di kanan judul sebelum aksi', en: 'Content above the title / right of the title before the actions' }, 'ReactNode', '-'],
          ['sticky / stickyTop', { id: 'Menempel di atas saat digulir (dengan bayangan begitu menempel), dan jaraknya dari atas', en: 'Sticks to the top while scrolling (with a shadow once stuck), and its offset' }, 'boolean / number | string', 'false / 0'],
          ['children', { id: 'Isi di bawah meta, mis. Alert atau Steps', en: 'Content under the meta, e.g. an Alert or Steps' }, 'ReactNode', '-'],
          [
            'statusMap',
            {
              id: 'Label dan warna Tag per kunci status; tag untuk status yang sedang berlaku tampil sendiri bila statusTag tidak diisi',
              en: 'Label and Tag color per status key; the tag for the current status shows by itself when statusTag is left out',
            },
            'Record<string, { label: ReactNode; color?: string }>',
            '-',
          ],
          ['locale', { id: 'Teks: back, more, actions, confirmTitle, confirmContent, confirmCancel', en: 'Texts: back, more, actions, confirmTitle, confirmContent, confirmCancel' }, 'object', '-'],
          ...custom('document-header', ['breadcrumb', 'back', 'type', 'number', 'status', 'title', 'actions', 'meta', 'meta-item', 'meta-label', 'meta-value', 'body']),
        ],
      },
    ],
  },
  {
    id: 'approvalinbox',
    group: 'business',
    title: 'ApprovalInbox',
    description: {
      id: 'Kotak masuk dokumen yang menunggu persetujuan: tab Semua / Mendesak / Didelegasikan, pencarian, sisa waktu SLA, pilih beberapa lalu setujui atau tolak sekaligus (tolak meminta alasan), dan banner saat approver mendelegasikan.',
      en: 'Inbox of documents waiting for approval: All / Urgent / Delegated tabs, search, SLA time left, pick several and approve or reject at once (reject asks for a reason), and a banner while the approver has delegated.',
    },
    api: [
      {
        name: 'ApprovalInbox',
        props: [
          ['items', { id: 'Dokumen. urgent atau tenggat ≤ 24 jam = mendesak; delegatedFrom = didelegasikan', en: 'Documents. urgent or a deadline within 24 hours = urgent; delegatedFrom = delegated' }, '{ key, number, type?, title?, requester?, amount?, submittedAt?, deadline?, urgent?, delegatedFrom? }[]', '[]'],
          [
            'onApprove',
            {
              id: 'Setujui satu atau beberapa dokumen; boleh mengembalikan Promise (tombol loading). Satu dokumen langsung jalan lalu muncul pesan; beberapa dokumen ditanyakan dulu (jumlah, total, nomor). Lempar error bila gagal (pesan dengan Coba lagi, pilihan tetap); kembalikan { failed: [{ key, message }] } bila sebagian gagal',
              en: 'Approve one or more documents; may return a Promise (loading button). One document runs at once, then a message shows; several are asked about first (count, total, numbers). Throw when it fails (a message with Try again, the selection stays); return { failed: [{ key, message }] } when some fail',
            },
            '(keys) => void | { failed } | Promise',
            '-',
          ],
          [
            'onReject',
            {
              id: 'Tolak dengan alasan dari dialog. Bila gagal, dialog tetap terbuka dengan alasan yang sudah diisi; { failed } seperti onApprove',
              en: 'Reject with the reason from the dialog. When it fails the dialog stays open with the reason kept; { failed } as in onApprove',
            },
            '(keys, reason, detail) => void | { failed } | Promise',
            '-',
          ],
          ['onUndo', { id: 'Membatalkan persetujuan; bila diisi, pesan "disetujui" mendapat tombol Urungkan', en: 'Takes an approval back; when given, the "approved" message gets an Undo button' }, '(keys) => void | Promise', '-'],
          ['loading', { id: 'Dokumen sedang dimuat: baris kerangka tampil menggantikan daftar', en: 'The documents are loading: placeholder rows show instead of the list' }, 'boolean', 'false'],
          ['error / onRetry', { id: 'Gagal memuat: pesan ini (true = teks bawaan) menggantikan daftar, dengan tombol Coba lagi', en: 'Loading failed: this message (true = the built-in text) replaces the list, with a Try again button' }, 'ReactNode / () => void', '-'],
          ['onOpen', { id: 'Klik atau Enter pada baris', en: 'Click or Enter on a row' }, '(item) => void', '-'],
          ['rejectReasons', { id: 'Alasan cepat di dialog tolak', en: 'Quick reasons in the reject dialog' }, 'string[]', '[]'],
          ['delegation', { id: 'Menampilkan banner sedang cuti dengan tujuan delegasi', en: 'Shows the out-of-office banner with the delegate' }, '{ to, until?, onEnd? }', '-'],
          ['formatter', { id: 'Format nilai uang', en: 'Amount format' }, '(value, item) => string', '-'],
          ['searchable / defaultTab', { id: 'Kotak pencarian / tab awal', en: 'Search box / first tab' }, "boolean / 'all' | 'urgent' | 'delegated'", "true / 'all'"],
          ['maxHeight', { id: 'Daftar digulir di dalam tinggi ini', en: 'The list scrolls inside this height' }, 'number | string', '-'],
          [
            'locale',
            { id: 'Teks daftar, plus sla (teks SlaBadge) dan reasonModal (teks dialog tolak)', en: 'List texts, plus sla (SlaBadge texts) and reasonModal (reject dialog texts)' },
            'object',
            '-',
          ],
          [
            'itemRender',
            {
              id: 'Gambar isi satu baris sendiri; pilih baris, tombol panah, dan Enter tetap jalan. actions berisi fungsi setujui / tolak / buka / pilih, keadaan baris, nilai uang yang sudah diformat, serta checkbox dan buttons bawaan untuk dipakai ulang',
              en: 'Draw the content of one row yourself; selection, arrow keys and Enter keep working. actions holds approve / reject / open / toggle, the row state, the formatted amount, and the built-in checkbox and buttons to reuse',
            },
            '(item, actions: { approve, reject, open, toggle, selected, urgent, busy, amount, checkbox, buttons, error }) => ReactNode',
            '-',
          ],
          ...custom('approval-inbox', ['delegation', 'tabs', 'count', 'search', 'toolbar', 'list', 'item', 'item-check', 'item-body', 'item-title', 'item-meta', 'item-error', 'amount', 'sla', 'actions', 'action', 'empty', 'notice', 'shortcuts']),
        ],
      },
    ],
  },
  {
    id: 'budgetmeter',
    group: 'business',
    title: 'BudgetMeter',
    description: {
      id: 'Budget cost center dalam satu bar: terpakai, komitmen PO terbuka, permintaan yang sedang diajukan, dan sisa; memberi peringatan saat hampir habis dan menandai bagian yang melewati budget.',
      en: "A cost center's budget in one bar: spent, committed in open POs, the request being asked, and what remains; warns near the limit and marks the part past the budget.",
    },
    api: [
      {
        name: 'BudgetMeter',
        props: [
          ['budget / actual / committed / request', { id: 'Budget, terpakai, komitmen PO, dan permintaan ini', en: 'Budget, spent, committed in POs, and this request' }, 'number', '-'],
          ['title / description', { id: 'Mis. kode dan nama cost center', en: 'E.g. the cost center code and name' }, 'ReactNode', '-'],
          ['warnAt', { id: 'Porsi budget yang dianggap hampir habis', en: 'Share of the budget that counts as near the limit' }, 'number', '0.9'],
          ['formatter', { id: 'Format uang; bawaan dari locale ConfigProvider', en: 'Money format; default from the ConfigProvider locale' }, '(value) => string', '-'],
          [
            'size',
            {
              id: 'small: bar tipis satu baris untuk sel tabel; lewat dan hampir habis ditandai ikon dan kata, title tidak digambar tetapi menjadi nama bar',
              en: 'small: a thin one-line bar for table cells; over and nearly used up get an icon and a word, the title is not drawn but names the bar',
            },
            "'default' | 'small'",
            "'default'",
          ],
          ['aria-label / aria-labelledby', { id: 'Nama bar untuk pembaca layar, mis. "Budget CC-101-20"; bawaan: title, selain itu locale.budget', en: 'Name of the bar for screen readers, e.g. "Budget CC-101-20"; default: the title, else locale.budget' }, 'string', '-'],
          ['showLegend', { id: 'Legenda nilai dan persen', en: 'Legend with amounts and percentages' }, 'boolean', 'true'],
          [
            'colors',
            {
              id: "Warna sendiri per bagian bar (terpakai, komitmen, permintaan ini), di bar dan legenda: warna tema ('success', ...) atau warna CSS",
              en: "Your own color per bar segment (spent, committed, this request), in the bar and the legend: a theme color ('success', ...) or CSS color",
            },
            '{ actual?: string; committed?: string; request?: string }',
            '-',
          ],
          [
            'locale',
            {
              id: 'Teks: budget, actual, committed, request, remaining, over, overBy(a), nearLimit, used(p), total, overShort, nearShort, ofBudget(a), includesRequest(a), noBudget',
              en: 'Texts: budget, actual, committed, request, remaining, over, overBy(a), nearLimit, used(p), total, overShort, nearShort, ofBudget(a), includesRequest(a), noBudget',
            },
            'object',
            '-',
          ],
          ...custom('budget-meter', ['header', 'title', 'description', 'total', 'bar', 'segment', 'over', 'marker', 'alert', 'legend', 'legend-item', 'swatch', 'value']),
        ],
      },
      {
        name: 'BudgetMeter.List',
        props: [
          ['items', { id: 'Cost center', en: 'Cost centers' }, '{ key, title, description?, budget, actual, committed, request }[]', '[]'],
          ['columns', { id: 'Kartu per baris mulai layar sedang', en: 'Cards per row from medium screens up' }, '1 | 2 | 3 | 4', '2'],
          ['showTotal', { id: 'Ringkasan semua cost center di atas', en: 'A summary of all cost centers on top' }, 'boolean', 'false'],
          ['warnAt / formatter / locale', { id: 'Sama seperti BudgetMeter', en: 'Same as BudgetMeter' }, '-', '-'],
          ['colors', { id: 'Warna bagian bar untuk semua kartu (item.colors menang)', en: 'Segment colors for every card (item.colors wins)' }, '{ actual?: string; committed?: string; request?: string }', '-'],
          ...custom('budget-meter-list', ['total', 'grid', 'card']),
        ],
      },
    ],
  },
  {
    id: 'threewaymatch',
    group: 'business',
    title: 'ThreeWayMatch',
    description: {
      id: 'Mencocokkan PO, Good Receive, dan invoice per baris barang: qty diterima dan ditagih, harga invoice terhadap harga PO, dengan toleransi. Selisih ditandai di sel, setiap baris diberi status, dan ada ringkasan serta total dokumen.',
      en: 'Matches the PO, goods receipt, and invoice per line item: quantities received and billed, invoice price against PO price, with tolerances. Differences are marked in the cells, every line gets a status, with a summary and document totals.',
    },
    api: [
      {
        name: 'ThreeWayMatch',
        props: [
          ['lines', { id: 'Baris barang; GR hanya qty (dinilai dengan harga PO)', en: 'Line items; the GR only has quantities (valued at the PO price)' }, '{ key, item, code?, uom?, po: {qty, price}, gr?: {qty}, invoice?: {qty, price} }[]', '[]'],
          ['tolerance', { id: 'Selisih yang masih boleh: qty %, harga % atau nominal (mana yang lebih besar)', en: 'Allowed differences: qty %, price % or amount (whichever is larger)' }, '{ qtyPercent?, pricePercent?, priceAbsolute? }', '{}'],
          ['view', { id: 'expanded: semua nilai di kolom sendiri; compact: qty dan harga diringkas', en: 'expanded: every value in its own column; compact: quantities and prices summed up' }, "'expanded' | 'compact'", "'expanded'"],
          ['acceptedKeys / onAccept', { id: 'Baris yang selisihnya diterima, dan tombol untuk menerimanya; baris di luar toleransi meminta alasan dulu (argumen keempat)', en: 'Lines whose variance was accepted, and the button to accept one; a line beyond the tolerance asks for a reason first (fourth argument)' }, 'string[] / (key, line, result, reason?) => void', '[] / -'],
          ['onUnaccept', { id: 'Membatalkan selisih yang diterima: Urungkan di pesan setelah menerima, dan tombol Batalkan penerimaan di baris yang sudah diterima', en: 'Takes an accepted variance back: Undo in the message after accepting, and an Undo acceptance button on accepted lines' }, '(key, line, result) => void', '-'],
          ['actions', { id: 'Isi sendiri untuk kolom terakhir (mengganti tombol bawaan)', en: 'Your own content for the last column (replaces the built-in buttons)' }, '(line, result) => ReactNode', '-'],
          ['extraActions', { id: 'Tombol tambahan di samping tombol bawaan, mis. Tahan atau Tolak', en: 'More buttons next to the built-in ones, e.g. Hold or Reject' }, '(line, result) => ReactNode', '-'],
          ['formatter', { id: 'Format harga dan nilai', en: 'Price and amount format' }, '(value) => string', '-'],
          ['title', { id: 'Judul di atas tabel, mis. nomor PO dan vendor; juga nama tabel untuk pembaca layar', en: 'Title above the table, e.g. PO number and vendor; also the table name for screen readers' }, 'ReactNode', '-'],
          ['loading', { id: 'Baris kerangka selama data dimuat', en: 'Placeholder rows while the data loads' }, 'boolean', 'false'],
          ['error / onRetry', { id: 'Pesan galat di tempat baris (true: teks bawaan), dan tombol Muat ulang', en: 'Error message in place of the lines (true: the built-in text), and a Reload button' }, 'ReactNode / () => void', '-'],
          ['locale', { id: 'Teks kolom, statuses dan marks (per status), summary(counts, n), toleranceNote(t, price), varianceNote, empty, acceptDescription(item, variance), accepted(item)', en: 'Column texts, statuses and marks (per status), summary(counts, n), toleranceNote(t, price), varianceNote, empty, acceptDescription(item, variance), accepted(item)' }, 'object', '-'],
          ...custom('three-way-match', ['header', 'title', 'status', 'summary', 'counts', 'container', 'table', 'thead', 'header-cell', 'row', 'item', 'cell', 'diff', 'footer', 'action', 'empty', 'notice', 'note']),
        ],
      },
      {
        name: 'ThreeWayMatch.Badge',
        props: [
          ['lines', { id: 'Baris yang sama dengan ThreeWayMatch; hasil keseluruhan dihitung darinya (tanpa baris: lencana netral "Belum ada baris")', en: 'The same lines as ThreeWayMatch; the overall result is worked out from them (no lines: a neutral "No lines" badge)' }, '{ key, item, po, gr?, invoice? }[]', '-'],
          ['tolerance / acceptedKeys', { id: 'Sama seperti di ThreeWayMatch', en: 'As for ThreeWayMatch' }, '{ qtyPercent?, pricePercent?, priceAbsolute? } / string[]', '{} / []'],
          ['status', { id: 'Hasil yang sudah dihitung di tempat lain (mis. server); baris tidak diperiksa lagi', en: 'A result worked out elsewhere (e.g. on the server); the lines are not checked' }, "'match' | 'tolerance' | 'mismatch' | 'missing-gr' | 'missing-invoice' | 'accepted'", '-'],
          ['showCount', { id: 'Tambahkan jumlah baris yang beres, mis. 2/3 (ringkasan juga ada di tooltip)', en: 'Add the lines that are clear, e.g. 2/3 (the summary is also in the tooltip)' }, 'boolean', 'false'],
          ['locale', { id: 'Teks ThreeWayMatch yang dipakai: statuses dan summary(counts, n)', en: 'ThreeWayMatch texts used: statuses and summary(counts, n)' }, 'object', '-'],
          ['className / style', { id: 'Class / style tambahan di lencana (data-slot="three-way-match-badge"); class Anda menang atas class bawaan', en: 'Extra class / style on the badge (data-slot="three-way-match-badge"); your classes win over the built-in ones' }, 'string / React.CSSProperties', '-'],
        ],
      },
    ],
  },
  {
    id: 'vendorscorecard',
    group: 'business',
    title: 'VendorScorecard',
    description: {
      id: 'Rapor vendor: skor per kriteria dengan bobot menjadi skor 0–100 dan nilai A–D, tren per periode, dan perbandingan beberapa vendor dengan nilai terbaik per kriteria ditandai.',
      en: 'Vendor scorecard: weighted scores per criterion make a 0–100 score and an A–D grade, a trend per period, and a comparison of several vendors with the best value per criterion marked.',
    },
    api: [
      {
        name: 'VendorScorecard',
        props: [
          ['vendor', { id: 'Vendor dan skornya per kriteria', en: 'The vendor and its score per criterion' }, '{ name, description?, scores, history?: ({period, score} | number)[] }', '-'],
          ['criteria', { id: 'Kriteria dan bobotnya (dinormalkan); kriteria tanpa skor tidak dihitung', en: 'Criteria and their weights (normalized); criteria without a score are left out' }, '{ key, label?, weight? }[]', '[]'],
          ['max', { id: 'Nilai tertinggi skala kriteria', en: 'Top of the criterion scale' }, 'number', '5'],
          ['grades', { id: 'Pasangan [skor minimum, nilai]', en: '[minimum score, grade] pairs' }, '[number, string][]', 'A ≥ 85, B ≥ 70, C ≥ 55, D'],
          ['extra', { id: 'Isi di kanan header', en: 'Content on the right of the header' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks: score, grade, weight, trend, vendor, rank, overall, notScored, best, change(d, teks): d = angka perubahan, teks = angka itu yang sudah diformat, scoredOf(n, m); untuk Compare juga tableLabel, open(nama), notRanked, tie, empty, loading, howCalculated(maks, nilai), trendSummary(nama, angka, perubahan)', en: 'Texts: score, grade, weight, trend, vendor, rank, overall, notScored, best, change(d, text): d = the change as a number, text = the same number formatted, scoredOf(n, m); for Compare also tableLabel, open(name), notRanked, tie, empty, loading, howCalculated(max, bands), trendSummary(name, values, change)' }, 'object', '-'],
          ...custom('vendor-scorecard', ['header', 'ring', 'name', 'grade', 'description', 'trend', 'criteria', 'criterion', 'criterion-label', 'bar', 'fill', 'value', 'history']),
        ],
      },
      {
        name: 'VendorScorecard.Compare',
        props: [
          ['vendors', { id: 'Vendor yang dibandingkan; diurutkan dari skor tertinggi', en: 'Vendors to compare; sorted from the highest score' }, '{ key, name, scores, history? }[]', '[]'],
          ['criteria / max / grades / locale', { id: 'Sama seperti VendorScorecard', en: 'Same as VendorScorecard' }, '-', '-'],
          ['onSelect', { id: 'Menjadikan nama vendor tombol ("Buka rapor …") dan barisnya bisa diklik', en: 'Turns the vendor name into a button ("Open scorecard of …") and makes the row clickable' }, '(vendor) => void', '-'],
          ['rankIncomplete', { id: 'Beri peringkat juga pada vendor yang belum dinilai di semua kriteria; false: tanpa peringkat, ditaruh di bawah. Sel total selalu menyebut "dinilai N dari M"', en: 'Rank vendors not scored on every criterion too; false: no rank, placed last. The total cell always says "scored N of M"' }, 'boolean', 'true'],
          ['caption', { id: 'Nama tabel, tampil di atasnya; tanpa ini tabel tetap bernama locale.tableLabel (hanya dibacakan)', en: 'Table name, shown above it; without it the table is still named locale.tableLabel (read out only)' }, 'ReactNode', '-'],
          ['loading', { id: 'Menampilkan baris kerangka selama data dimuat', en: 'Shows placeholder rows while the data loads' }, 'boolean', 'false'],
          ['empty', { id: 'Teks bila tidak ada vendor', en: 'Text when there are no vendors' }, 'ReactNode', 'locale.empty'],
          ['legend', { id: 'Arti bintang nilai terbaik dan cara hitung skor di bawah tabel', en: 'Key of the best-value star and how the score is calculated, under the table' }, 'boolean', 'true'],
          ...custom('vendor-scorecard-compare', ['table', 'caption', 'thead', 'header-cell', 'row', 'cell', 'select', 'best', 'grade', 'empty', 'legend']),
        ],
      },
      {
        name: 'VendorScorecard.Grade',
        props: [
          ['grade', { id: 'Huruf nilai (mis. hasil skor vendor); tanpa nilai tidak tampil apa-apa', en: 'The grade letter (e.g. from a vendor score); nothing shows without it' }, 'string | null', '-'],
          ['size', { id: 'Ukuran lencana', en: 'Badge size' }, "'default' | 'small'", "'default'"],
        ],
      },
    ],
  },
  {
    id: 'printlayout',
    group: 'business',
    title: 'PrintLayout',
    description: {
      id: 'Lembar dokumen siap cetak (A4, A5, Letter): kop perusahaan, judul dan nomor, isi, kotak tanda tangan, dan nomor halaman di kertas. Tombol Cetak hanya mencetak lembar ini; header tabel diulang di setiap halaman.',
      en: 'A print-ready document sheet (A4, A5, Letter): letterhead, title and number, content, signature boxes, and page numbers on paper. The Print button prints only this sheet; table headers repeat on every page.',
    },
    api: [
      {
        name: 'PrintLayout',
        props: [
          ['company', { id: 'Kop: nama, logo (URL atau elemen), alamat, kontak', en: 'Letterhead: name, logo (URL or element), address, contact' }, '{ name, logo?, address?, contact? }', '{}'],
          ['title / number / meta', { id: 'Judul dan nomor dokumen, dan fakta di kanan kop', en: 'Document title and number, and facts on the right of the letterhead' }, 'ReactNode / ReactNode / { label, value }[]', '-'],
          ['headingLevel', { id: 'Tingkat judul dokumen untuk pembaca layar; tampilannya tetap', en: 'Heading level of the document title for screen readers; the look stays the same' }, '1 – 6', '2'],
          ['status', { id: 'Status dokumen yang ikut tercetak sebagai teks berbingkai di bawah nomor, mis. "DRAFT" atau "LUNAS" (isi toolbarExtra tidak tercetak)', en: 'Document status printed as boxed text under the number, e.g. "DRAFT" or "PAID" (toolbarExtra is not printed)' }, 'ReactNode', '-'],
          ['signatures', { id: 'Kotak tanda tangan; tidak terpotong dan tidak berdiri sendiri di halaman baru', en: 'Signature boxes; kept whole and not left alone on a new page' }, '{ role, name?, title?, date?, signature? }[]', '[]'],
          [
            'footer / footerNote',
            {
              id: 'Catatan di bawah lembar / teks pendek di margin kiri bawah setiap halaman cetak (bawaan: nomor dokumen bila berupa teks; \'\' untuk kosong). Nomor halaman dan footerNote memakai kotak margin @page, yang belum dicetak oleh semua peramban',
              en: "Note at the bottom of the sheet / short text in the bottom left margin of every printed page (default: the document number when it is a text; '' for none). Page numbers and footerNote use @page margin boxes, which not every browser prints yet",
            },
            'ReactNode / string',
            '- / number',
          ],
          [
            'size / orientation / margin',
            { id: 'Ukuran kertas, arah, dan tepi (di layar dan saat dicetak). Tiap lembar memakai kertasnya sendiri, juga bila satu halaman memuat A4 dan A5', en: 'Paper size, orientation, and margin (on screen and printed). Each sheet prints on its own paper, also when one page holds an A4 and an A5 sheet' },
            "'A3' | 'A4' | 'A5' | 'Letter' | 'Legal' / 'portrait' | 'landscape' / string",
            "'A4' / 'portrait' / '14mm'",
          ],
          ['toolbar / toolbarExtra', { id: 'Tombol Cetak di atas lembar, dan isi tambahan di sampingnya (tidak tercetak)', en: 'The Print button above the sheet, and extra content next to it (not printed)' }, 'boolean / ReactNode', 'true / -'],
          ['fit', { id: 'Di layar yang lebih sempit dari lembar, pratinjau diperkecil selebar wadahnya; false: digeser ke samping (area geser bisa difokus dengan Tab)', en: 'On screens narrower than the sheet the preview scales down to its container; false: it scrolls sideways (the scroll area can be focused with Tab)' }, 'boolean', 'true'],
          [
            'onBeforePrint / onAfterPrint',
            {
              id: 'Sebelum / sesudah dialog cetak. Ctrl+P (perintah cetak peramban) juga hanya mencetak lembar PrintLayout yang tampil, tanpa menu dan sidebar; bila tampil lebih dari satu, semuanya tercetak berurutan, masing-masing mulai di halaman baru dengan kertasnya sendiri',
              en: "Before / after the print dialog. Ctrl+P (the browser's Print command) also prints only the PrintLayout sheets shown, without menus and sidebars; when more than one is shown, all print one after another, each from a new page on its own paper",
            },
            '() => void',
            '-',
          ],
          ['locale', { id: 'Teks: print, pageText(page, pages) → potongan teks, hint, signedBy, date, notDated, logo, noItems, preview (nama area pratinjau)', en: 'Texts: print, pageText(page, pages) → text parts, hint, signedBy, date, notDated, logo, noItems, preview (name of the preview area)' }, 'object', '-'],
          ...custom('print-layout', ['toolbar', 'page', 'header', 'company', 'meta', 'status', 'body', 'signatures', 'signature', 'footer']),
        ],
      },
      {
        name: 'PrintLayout.Table',
        props: [
          ['emptyText', { id: 'Teks pengganti baris saat data kosong; null untuk tanpa teks', en: 'Shown in place of the rows when there are none; null for nothing' }, 'ReactNode', 'locale.noItems'],
          ['caption', { id: 'Nama tabel, tampil di atas tabel dan dibacakan pembaca layar', en: 'Table name, shown above the table and read by screen readers' }, 'ReactNode', '-'],
          ['columns', { id: 'Kolom; render untuk isi sendiri', en: 'Columns; render for your own content' }, "{ key, title, align?: 'left' | 'right' | 'center', width?, render?(value, row, i) }[]", '[]'],
          [
            'data / summary',
            { id: 'Baris, dan baris ringkasan di bawah (label + nilai). Ringkasan tercetak sekali, setelah baris terakhir, tidak di setiap halaman', en: 'Rows, and summary rows at the foot (label + value). The summary prints once, after the last row, not on every page' },
            'object[] / { label, value, strong? }[]',
            '[]',
          ],
          ...custom('print-table', ['header-row', 'header-cell', 'row', 'cell', 'summary']),
        ],
      },
      {
        name: 'PrintLayout.print(element, options?)',
        props: [
          [
            'element',
            { id: 'Cetak elemen lembar mana pun lewat kode; dibersihkan saat dialog cetak ditutup', en: 'Print any sheet element from code; cleaned up when the print dialog closes' },
            '(HTMLElement, { onBeforePrint?, onAfterPrint? }) => void',
            '-',
          ],
        ],
      },
    ],
  },
  {
    id: 'editablegrid',
    group: 'dataEntry',
    title: 'EditableGrid',
    description: {
      id: 'Grid yang diisi seperti spreadsheet: pindah dengan keyboard, ketik untuk mengisi, salin-tempel blok sel dari dan ke Excel, isi ke bawah, undo/redo, validasi per sel, penanda sel yang diubah, dan baris total. Mis. mengisi banyak baris PR sekaligus.',
      en: 'A grid you fill in like a spreadsheet: move with the keyboard, type to fill, copy and paste blocks of cells to and from a spreadsheet, fill down, undo / redo, per-cell validation, edited-cell markers and a totals row. E.g. entering many purchase request lines at once.',
    },
    api: [
      {
        name: 'EditableGrid',
        props: [
          ['columns', { id: 'Kolom grid (lihat tabel Column)', en: 'Grid columns (see the Column table)' }, 'Column[]', '[]'],
          ['value / defaultValue', { id: 'Baris (objek dengan key sesuai kolom)', en: 'Rows (objects keyed by column key)' }, 'object[]', '[]'],
          [
            'onChange',
            { id: 'Setiap perubahan; info.errors berisi masalah per sel (Map "baris:key" → masalah)', en: 'Every change; info.errors holds the problems per cell (Map "row:key" → problem)' },
            '(rows, info: { errors }) => void',
            '-',
          ],
          ['rowKey', { id: 'Field pengenal baris; baris baru mendapatkannya dari createRow', en: 'Field that identifies a row; new rows get one from createRow' }, 'string', "'key'"],
          ['createRow', { id: 'Baris kosong baru (Tambah baris, atau tempelan yang melewati baris terakhir)', en: 'A new empty row (Add row, or a paste past the last row)' }, '() => object', '-'],
          [
            'originalRows',
            { id: 'Baris pembanding untuk penanda sel yang diubah (bawaan: value pertama). Baris yang tidak ada di sini ditandai sebagai baris baru', en: 'Rows to compare with for edited-cell markers (default: the first value). Rows not in here are marked as new' },
            'object[]',
            '-',
          ],
          ['height', { id: 'Tinggi gulir badan grid', en: 'Scroll height of the grid body' }, 'number | string', "'min(360px, 60vh)'"],
          ['showRowNumbers', { id: 'Kolom nomor baris (tombol hapus muncul saat disorot, dan di baris aktif pada layar sentuh)', en: 'Row number column (a delete button shows on hover, and on the active row on touch screens)' }, 'boolean', 'true'],
          ['allowAddRow / allowDeleteRow', { id: 'Tombol tambah baris / hapus baris (hapus baris juga lewat Ctrl+Delete)', en: 'Add row / delete row buttons (deleting rows also with Ctrl+Delete)' }, 'boolean', 'true'],
          ['rowLabel', { id: 'Label baris di kolom nomor, nama sel, pesan, dan tombol hapus, mis. nomor baris di file', en: 'Row label in the number column, cell names, messages and the delete button, e.g. the row number in a file' }, '(row, index) => string | number', 'index + 1'],
          ['ref', { id: 'focus() memfokuskan grid; focusCell(rowIndex, kolom) memilih sel (key atau indeks kolom) dan memfokuskan grid, menyimpan ubahan yang terbuka dulu; false bila sel tidak ada', en: 'focus() focuses the grid; focusCell(rowIndex, column) selects a cell (column key or index) and focuses the grid, saving an open edit first; false when there is no such cell' }, '{ focus(), focusCell(rowIndex, column) => boolean }', '-'],
          ['readOnly', { id: 'Hanya berpindah dan menyalin; ikut Form disabled', en: 'Only move and copy; follows a disabled Form' }, 'boolean', 'false'],
          ['size', { id: 'Tinggi baris', en: 'Row height' }, "'middle' | 'small'", "'middle'"],
          [
            'locale',
            { id: 'Teks: addRow, deleteRow, undo, redo, total, errors(n), errorRows(n), noErrors, nextProblem, required, number, date, option, min(v), max(v), cellLabel(row, column), edited, newRow, hint, shortcuts, empty, noRows, rowDeleted(row), rowsDeleted(n), cleared(n), filled(n), pasted(n), pastedInvalid(n), pastedSkipped(n), undone, redone. Juga dari ConfigProvider locale.EditableGrid', en: 'Texts: addRow, deleteRow, undo, redo, total, errors(n), errorRows(n), noErrors, nextProblem, required, number, date, option, min(v), max(v), cellLabel(row, column), edited, newRow, hint, shortcuts, empty, noRows, rowDeleted(row), rowsDeleted(n), cleared(n), filled(n), pasted(n), pastedInvalid(n), pastedSkipped(n), undone, redone. Also from ConfigProvider locale.EditableGrid' },
            'object',
            '-',
          ],
          ['aria-label / id', { id: 'Nama grid untuk pembaca layar / id elemen grid', en: 'Grid name for screen readers / id of the grid element' }, 'string / string', '-'],
          ['aria-labelledby / aria-describedby', { id: 'Id elemen yang menamai / menjelaskan grid (dipasang di elemen grid; daftar pintasan ikut ditambahkan ke aria-describedby)', en: 'Ids of elements that name / describe the grid (set on the grid element; the shortcut list is added to aria-describedby)' }, 'string', '-'],
          ['rowClassName', { id: 'Class untuk baris, mis. menandai baris yang perlu dicek', en: 'Classes for a body row, e.g. to mark rows that need a check' }, 'string | ((row, index) => string)', '-'],
          ...custom('editable-grid', ['scroll', 'table', 'thead', 'header-row', 'header-cell', 'row-number', 'tbody', 'row', 'cell', 'summary', 'summary-cell', 'empty', 'footer', 'status', 'notice', 'shortcuts']),
        ],
      },
      {
        name: 'Column',
        props: [
          ['key / title', { id: 'Field di baris dan judul kolom', en: 'Field in the row and column title' }, 'string / ReactNode', '-'],
          [
            'type',
            { id: "Cara membaca dan menampilkan nilai: number dan currency membaca 1.250.000,5 maupun 1,250,000.5; date membaca 04/12/2026 atau 2026-12-04 (disimpan 'YYYY-MM-DD'); select mencocokkan nilai atau label", en: "How values are read and shown: number and currency read 1.250.000,5 as well as 1,250,000.5; date reads 04/12/2026 or 2026-12-04 (stored as 'YYYY-MM-DD'); select matches a value or a label" },
            "'text' | 'number' | 'currency' | 'select' | 'date'",
            "'text'",
          ],
          ['width', { id: 'Lebar kolom (px)', en: 'Column width (px)' }, 'number', '-'],
          ['options', { id: 'Pilihan kolom select', en: 'Options of a select column' }, '(string | { value, label })[]', '-'],
          ['required', { id: 'Wajib diisi. Fungsi (row) membuat syarat bergantung pada baris: kembalikan true (pesan bawaan "Wajib diisi") atau teks pesan sendiri, mis. alasan wajib bila ada selisih. Diperiksa pada sel kosong; tanda * hanya untuk true', en: 'Must be filled. A function (row) makes it depend on the row: return true (the built-in "Required" text) or your own message, e.g. a reason is needed when there is a difference. Checked on empty cells; the * shows only for true' }, 'boolean | (row) => boolean | string', '-'],
          ['min / max', { id: 'Batas angka', en: 'Number limits' }, 'number', '-'],
          ['validate', { id: 'Aturan sendiri untuk sel yang terisi; kembalikan pesan bila salah (sel kosong: pakai required)', en: 'Your own rule for filled cells; return a message when wrong (empty cells: use required)' }, '(value, row) => string | null', '-'],
          ['readOnly', { id: 'Tidak bisa diubah (mis. kolom hitungan)', en: 'Cannot be edited (e.g. a computed column)' }, 'boolean', 'false'],
          ['cellStatus', { id: "Warna sel menurut nilainya: 'success' hijau, 'warning' kuning, 'error' merah (latar tipis dan teks yang lolos kontras), mis. selisih lebih atau kurang. Sel bermasalah tetap memakai tanda masalah. Sertakan juga tanda di teks (+/-) agar arti tidak hanya lewat warna", en: "Colors a cell by its value: 'success' green, 'warning' yellow, 'error' red (a light tint and text that keeps its contrast), e.g. a surplus or shortage. A cell with a problem keeps the problem marker. Also put a sign in the text (+/-) so the meaning does not rely on color alone" }, "(value, row, rowIndex) => 'success' | 'warning' | 'error' | undefined", '-'],
          ['precision', { id: 'Jumlah desimal yang ditampilkan', en: 'Decimals shown' }, 'number', '-'],
          ['summary', { id: 'Nilai di baris total', en: 'Value in the totals row' }, "'sum' | 'avg' | 'min' | 'max' | 'count' | (values, rows) => any", '-'],
          ['format / parse / render', { id: 'Teks tampilan sendiri, cara membaca teks sendiri, isi sel sendiri', en: 'Your own display text, your own text reader, your own cell content' }, '(value) => string / (text) => any / (value, row, index) => ReactNode', '-'],
          ['align', { id: 'Perataan; angka rata kanan', en: 'Alignment; numbers align right' }, "'left' | 'right' | 'center'", '-'],
          ['onCell', { id: 'Props tambahan untuk <td> sel ini (className, style, data-*); class-nya menang atas class bawaan', en: 'Extra props for this cell\'s <td> (className, style, data-*); its class wins over the built-in ones' }, '(row, rowIndex) => object', '-'],
        ],
      },
    ],
  },
  {
    id: 'importwizard',
    group: 'dataEntry',
    title: 'ImportWizard',
    description: {
      id: 'Impor master data dari file Excel atau CSV dalam empat langkah: unggah, petakan kolom (otomatis lewat nama header dan sinonim), periksa dan perbaiki baris bermasalah langsung di grid, lalu impor baris yang benar. Termasuk template .xlsx yang bisa diunduh.',
      en: 'Import master data from an Excel or CSV file in four steps: upload, map columns (automatically by header name and synonyms), review and fix rows with problems right in a grid, then import the correct rows. Includes a downloadable .xlsx template.',
    },
    api: [
      {
        name: 'ImportWizard',
        props: [
          [
            'fields',
            {
              id: 'Field tujuan: seperti kolom EditableGrid (type, options, required, min, max, validate), plus synonyms (nama header lain yang dicocokkan) dan unique (duplikat di file ditandai)',
              en: 'Target fields: like EditableGrid columns (type, options, required, min, max, validate), plus synonyms (other header names to match) and unique (duplicates in the file are marked)',
            },
            '{ key, title, required?, unique?, type?, options?, synonyms?, validate?, min?, max?, width? }[]',
            '[]',
          ],
          [
            'onImport',
            { id: 'Menerima baris tanpa masalah; promise yang ditolak menampilkan pesannya', en: 'Receives the rows without problems; a rejected promise shows its message' },
            '(rows, info: { total, skipped, fileName }) => void | Promise',
            '-',
          ],
          ['templateRows / templateName', { id: 'Contoh baris dan nama file template .xlsx', en: 'Sample rows and file name of the .xlsx template' }, 'object[] / string', "- / 'import-template'"],
          ['accept', { id: 'Jenis file yang diterima, juga dicek untuk file yang diseret ke kotak', en: 'Accepted file types, also checked for a file dropped on the box' }, 'string', "'.xlsx,.csv'"],
          [
            'maxRows',
            { id: 'Jumlah baris terbanyak yang dibaca dari file (.xlsx dan .csv); file yang lebih besar ditolak dengan pesan dan jalan keluarnya', en: 'Most rows read from a file (.xlsx and .csv); a larger file is refused with a message and a way out' },
            'number',
            '100000',
          ],
          ['gridHeight', { id: 'Tinggi grid di langkah Periksa', en: 'Height of the grid in the Review step' }, 'number', '340'],
          [
            'resultExtra',
            { id: 'Langkah berikutnya setelah impor berhasil, mis. tombol "Lihat data"; fungsi menerima hasilnya', en: 'Next steps after a successful import, e.g. a "View data" button; a function receives the result' },
            'ReactNode | ((result: { imported, skipped, fileName }) => ReactNode)',
            '-',
          ],
          [
            'locale',
            { id: 'Teks langkah, tombol, dan pesan; locale.grid diteruskan ke EditableGrid. Juga dari ConfigProvider locale.ImportWizard', en: 'Step, button and message texts; locale.grid goes to the EditableGrid. Also from ConfigProvider locale.ImportWizard' },
            'object',
            '-',
          ],
          ...custom('import-wizard', ['steps', 'body', 'header', 'dropzone', 'table', 'field', 'grid', 'footer', 'error', 'result']),
        ],
      },
      {
        name: 'readXlsx / writeXlsx / readCsv / downloadBytes',
        props: [
          [
            'readXlsx(bytes, { sheet, maxRows, maxCols, maxCells, maxEntryBytes, maxTotalBytes })',
            {
              id: 'Baris satu sheet: angka tetap angka, sel bertanggal menjadi Date. File yang terlalu besar ditolak dengan pesan error yang jelas ("Too many rows ..."), tidak membuat memori penuh. Batas bawaan: 100.000 baris, 1.000 kolom, 10 juta sel, 50 MB per file di dalam .xlsx, 200 MB total',
              en: 'Rows of one sheet: numbers stay numbers, date cells become Date. Files that are too large are refused with a readable error ("Too many rows ...") instead of filling the memory. Default limits: 100,000 rows, 1,000 columns, 10 million cells, 50 MB per file inside the .xlsx, 200 MB in total',
            },
            'Promise<{ sheetNames, sheet, rows }>',
            '-',
          ],
          ['writeXlsx(sheets)', { id: 'File .xlsx dari [{ name, rows, columns: [{ width, numFmt }], header }]', en: 'An .xlsx file from [{ name, rows, columns: [{ width, numFmt }], header }]' }, 'Promise<Uint8Array>', '-'],
          ['readCsv(text, { separator })', { id: 'Baris CSV; pemisah ditebak (koma, titik koma, tab)', en: 'CSV rows; the separator is guessed (comma, semicolon, tab)' }, 'string[][]', '-'],
          ['downloadBytes(bytes, filename, type)', { id: 'Simpan sebagai file unduhan di browser', en: 'Save as a file download in the browser' }, 'void', '-'],
        ],
      },
    ],
  },
  {
    id: 'funnel',
    group: 'dataDisplay',
    title: 'Funnel',
    description: {
      id: 'Berapa banyak yang sampai di tiap tahap sebuah proses (mis. PR → PO → GR → Invoice), lengkap dengan konversi dari tahap sebelumnya. Tahap berurutan, jadi warnanya satu hue bertingkat.',
      en: 'How many reach each stage of a process (e.g. PR → PO → GR → Invoice), with the conversion from the previous stage. Stages are ordered, so they take one hue in steps.',
    },
    api: [
      {
        name: 'Funnel',
        props: [
          ['data', { id: 'Baris data, satu per tahap (urutan data = urutan tahap)', en: 'Data rows, one per stage (data order = stage order)' }, 'object[]', '[]'],
          ['xField', { id: 'Field nama tahap', en: 'Stage name field' }, 'string', '-'],
          ['yField', { id: 'Field nilai', en: 'Value field' }, 'string', '-'],
          ['compareField', { id: 'Nilai kedua per tahap (mis. periode lalu), digambar sebagai garis putus-putus', en: 'A second value per stage (e.g. last period), drawn as a dashed outline' }, 'string', '-'],
          ['layout', { id: 'vertical: tahap dari atas ke bawah; horizontal: dari kiri ke kanan', en: 'vertical: stages top to bottom; horizontal: left to right' }, "'vertical' | 'horizontal'", "'vertical'"],
          ['conversion', { id: 'Tampilkan % konversi antar tahap', en: 'Show the conversion % between stages' }, 'boolean', 'true'],
          ['color', { id: 'Satu warna untuk semua tahap, sebagai ganti biru bertingkat, atau daftar dengan satu warna per tahap', en: 'One color for every stage instead of the blue steps, or a list with one color per stage' }, 'string | string[]', '-'],
          ['height', { id: 'Tinggi grafik (px)', en: 'Chart height (px)' }, 'number', '300'],
          ['meta', { id: 'Nama tampilan dan format angka per field', en: 'Display name and number format per field' }, '{ [field]: { alias?, formatter? } }', '-'],
          ['locale', { id: 'Teks: conversion, ofFirst, stage, next (konversi di gambar, mis. "89% lanjut"), ariaLabel. Di layar sempit layout horizontal digambar vertikal', en: 'Texts: conversion, ofFirst, stage, next (conversion in the drawing, e.g. "89% continue"), ariaLabel. On narrow screens the horizontal layout is drawn vertically' }, 'object', '-'],
          ['loading / aria-label', { id: 'Indikator muat / nama grafik untuk pembaca layar', en: 'Loading indicator / chart name for screen readers' }, 'boolean / string', '-'],
          ...CHART_COMMON.filter((row) => ['error', 'onRetry', 'emptyText', 'summary', 'tableToggle'].includes(row[0])),
          ...custom('chart', ['legend', 'legend-item', 'plot', 'tooltip']),
        ],
      },
    ],
  },
  {
    id: 'waterfall',
    group: 'dataDisplay',
    title: 'Waterfall',
    description: {
      id: 'Bagaimana nilai awal menjadi nilai akhir lewat kenaikan dan penurunan, mis. budget → kenaikan harga, hemat negosiasi, selisih kurs → realisasi.',
      en: 'How a starting amount becomes an end amount through increases and decreases, e.g. budget → price changes, negotiation savings, exchange rate → realization.',
    },
    api: [
      {
        name: 'Waterfall',
        props: [
          ['data', { id: 'Baris data, berurutan', en: 'Data rows, in order' }, 'object[]', '[]'],
          ['xField', { id: 'Field nama langkah', en: 'Step name field' }, 'string', '-'],
          ['yField', { id: 'Field perubahan (atau jumlah, untuk baris total)', en: 'Change field (or the amount, for a total row)' }, 'string', '-'],
          [
            'typeField',
            {
              id: "Field berisi 'total' / 'subtotal'. Total dengan nilai memulai jumlah berjalan; total / subtotal tanpa nilai menampilkan jumlah sejauh ini",
              en: "Field holding 'total' / 'subtotal'. A total with a value starts the running sum; a total / subtotal without one shows the sum so far",
            },
            'string',
            "'type'",
          ],
          ['color', { id: 'Warna CSS sebagai ganti biru (naik) / merah (turun) / abu (total)', en: 'CSS colors instead of blue (up) / red (down) / grey (total)' }, '{ rising?, falling?, total? }', '-'],
          ['label', { id: 'Nilai di atas / bawah batang bila muat; batang tanpa ruang mendapat ▲ / ▼ kecil', en: 'Value above / below each bar when it fits; a bar without room gets a small ▲ / ▼' }, 'boolean', 'true'],
          ['maxColumnWidth', { id: 'Lebar batang maksimum (px)', en: 'Maximum bar width (px)' }, 'number', '40'],
          ['height', { id: 'Tinggi grafik (px)', en: 'Chart height (px)' }, 'number', '300'],
          ['meta', { id: 'Nama tampilan dan format angka per field', en: 'Display name and number format per field' }, '{ [field]: { alias?, formatter? } }', '-'],
          ['locale', { id: 'Teks: increase, decrease, total, runningTotal, summary(from, to, change) (ringkasan yang dibacakan bersama grafik)', en: 'Texts: increase, decrease, total, runningTotal, summary(from, to, change) (the summary read with the chart)' }, 'object', '-'],
          ['loading / aria-label', { id: 'Indikator muat / nama grafik untuk pembaca layar', en: 'Loading indicator / chart name for screen readers' }, 'boolean / string', '-'],
          ...CHART_COMMON.filter((row) => ['error', 'onRetry', 'emptyText', 'summary', 'tableToggle'].includes(row[0])),
          ...custom('chart', ['legend', 'legend-item', 'plot', 'axis', 'tooltip']),
        ],
      },
    ],
  },
  {
    id: 'gauge',
    group: 'dataDisplay',
    title: 'Gauge',
    description: {
      id: 'Satu nilai terhadap rentangnya, mis. persentase budget yang sudah terpakai. Pita berwarna (aman / waspada / lewat) memberi status, yang selalu tampil dengan label, bukan warna saja.',
      en: 'One value against its range, e.g. the share of a budget already used. Colored bands (safe / watch / over) give it a state, always shown with a label, not color alone.',
    },
    api: [
      {
        name: 'Gauge',
        props: [
          ['value', { id: 'Nilai', en: 'Value' }, 'number', '-'],
          ['min / max', { id: 'Rentang', en: 'Range' }, 'number', '0 / 100'],
          [
            'ranges',
            {
              id: "Pita sampai tiap batas to; color: 'success' | 'warning' | 'danger' | 'info' | 'primary' atau warna CSS; label tampil di bawah nilai",
              en: "Bands up to each `to`; color: 'success' | 'warning' | 'danger' | 'info' | 'primary' or a CSS color; the label shows under the value",
            },
            '{ to, color?, label? }[]',
            '-',
          ],
          ['target', { id: 'Penanda di busur, mis. target', en: 'Marker on the arc, e.g. a target' }, 'number', '-'],
          ['formatter', { id: 'Teks nilai di tengah', en: 'Center value text' }, '(value) => ReactNode', '-'],
          ['title', { id: 'Teks di bawah nilai', en: 'Text under the value' }, 'ReactNode', '-'],
          ['size', { id: 'default 220px, small 140px', en: 'default 220px, small 140px' }, "'default' | 'small'", "'default'"],
          ['height', { id: 'Tinggi, menggantikan size', en: 'Height, overrides size' }, 'number', '-'],
          ['color', { id: 'Warna busur nilai tanpa ranges', en: 'Value arc color without ranges' }, 'string', "'var(--color-primary)'"],
          ['locale', { id: 'Teks: name (nama bawaan), target, noData (saat value kosong)', en: 'Texts: name (default name), target, noData (when value is empty)' }, 'object', '-'],
          ['loading / aria-label', { id: 'Indikator muat / nama untuk pembaca layar (role="meter")', en: 'Loading indicator / name for screen readers (role="meter")' }, 'boolean / string', '-'],
          ...CHART_COMMON.filter((row) => ['error', 'onRetry', 'emptyText', 'summary', 'tableToggle'].includes(row[0])),
          ...custom('chart', ['legend', 'legend-item', 'plot']),
        ],
      },
    ],
  },
  {
    id: 'heatmap',
    group: 'dataDisplay',
    title: 'Heatmap',
    description: {
      id: 'Nilai untuk setiap pasangan dua kategori (mis. hari × jam pengajuan PR) dalam satu hue dari terang ke gelap; dengan calendar, satu sel per hari dalam tampilan setahun.',
      en: 'A value for every pair of two categories (e.g. weekday × hour of PR submissions) in one hue from light to dark; with calendar, one cell per day in a year view.',
    },
    api: [
      {
        name: 'Heatmap',
        props: [
          ['data', { id: 'Baris data', en: 'Data rows' }, 'object[]', '[]'],
          ['xField', { id: 'Kategori kolom; dengan calendar: field tanggal', en: 'Column category; with calendar: the date field' }, 'string', '-'],
          ['yField', { id: 'Kategori baris (mode grid)', en: 'Row category (grid mode)' }, 'string', '-'],
          ['valueField', { id: 'Field nilai; colorField juga diterima', en: 'Value field; colorField is accepted too' }, 'string', '-'],
          ['xCategories / yCategories', { id: 'Urutan kolom / baris (bawaan: urutan muncul)', en: 'Column / row order (default: first seen)' }, 'string[]', '-'],
          ['domain', { id: 'Rentang nilai untuk tingkat warna', en: 'Value range for the color steps' }, '[number, number]', { id: 'min..max data', en: 'data min..max' }],
          ['calendar', { id: 'Mode kalender: minggu ke samping, hari ke bawah', en: 'Calendar mode: weeks across, weekdays down' }, 'boolean', 'false'],
          ['range', { id: 'Mode kalender: hari pertama dan terakhir', en: 'Calendar mode: first and last day' }, '[date, date]', { id: 'setahun sampai tanggal terakhir', en: 'the year up to the last date' }],
          ['firstDayOfWeek', { id: 'Mode kalender: 1 = Senin di baris pertama, 0 = Minggu', en: 'Calendar mode: 1 = Monday first row, 0 = Sunday' }, '0 | 1', '1'],
          ['cellSize', { id: 'Mode kalender: ukuran sel (px)', en: 'Calendar mode: cell size (px)' }, 'number', '13'],
          ['legend', { id: 'Skala Sedikit → Banyak di bawah', en: 'The Less → More scale below' }, 'boolean', 'true'],
          ['height', { id: 'Tinggi (mode grid); mode kalender menghitung sendiri', en: 'Height (grid mode); calendar mode sizes itself' }, 'number', '300'],
          ['meta', { id: 'Nama tampilan dan format angka per field', en: 'Display name and number format per field' }, '{ [field]: { alias?, formatter? } }', '-'],
          ['locale', { id: 'Teks: name, roleDescription, less, more, noData', en: 'Texts: name, roleDescription, less, more, noData' }, 'object', '-'],
          ['loading / aria-label', { id: 'Indikator muat / nama untuk pembaca layar; keempat tombol panah berpindah sel', en: 'Loading indicator / name for screen readers; all four arrow keys move between cells' }, 'boolean / string', '-'],
          ...CHART_COMMON.filter((row) => ['error', 'onRetry', 'emptyText', 'summary', 'tableToggle'].includes(row[0])),
          ...custom('chart', ['legend', 'plot', 'tooltip']),
        ],
      },
    ],
  },
  {
    id: 'dualaxes',
    group: 'dataDisplay',
    title: 'DualAxes',
    description: {
      id: 'Kolom di sumbu kiri dan garis di sumbu kanan untuk dua ukuran yang berkaitan tetapi beda satuan (mis. nilai PO dan jumlah PO per bulan). Bila tidak berkaitan, dua grafik terpisah lebih mudah dibaca.',
      en: 'Columns on the left axis and a line on the right for two related measures in different units (e.g. PO value and PO count per month). When they are unrelated, two separate charts read better.',
    },
    api: [
      {
        name: 'DualAxes',
        props: [
          ['data', { id: 'Baris data', en: 'Data rows' }, 'object[]', '[]'],
          ['xField', { id: 'Field kategori', en: 'Category field' }, 'string', '-'],
          ['yField', { id: '[field kolom (sumbu kiri), field garis (sumbu kanan)]', en: '[column field (left axis), line field (right axis)]' }, '[string, string]', '-'],
          ['color', { id: 'Warna kolom dan garis', en: 'Column and line colors' }, '[string, string]', { id: 'palet slot 1 dan 2', en: 'palette slots 1 and 2' }],
          ['smooth', { id: 'Garis melengkung', en: 'Curved line' }, 'boolean', 'false'],
          ['legend', { id: 'Legenda sekaligus keterangan sumbu (kiri / kanan) yang bisa diklik untuk menyembunyikan seri; false = keterangan saja', en: 'The legend doubles as the left / right axis captions and hides a series on click; false = captions only' }, 'boolean', 'true'],
          ['maxColumnWidth', { id: 'Lebar kolom maksimum (px)', en: 'Maximum column width (px)' }, 'number', '28'],
          ['locale', { id: 'Teks: notFromZero (catatan saat sumbu kanan tidak dimulai dari 0; sumbu juga diberi tanda patahan)', en: 'Texts: notFromZero (note when the right axis does not start at 0; the axis also gets a break mark)' }, '{ notFromZero? }', 'locale: "Sumbu tidak dimulai dari 0"'],
          DUAL_AXES_ROW,
          ['height', { id: 'Tinggi grafik (px)', en: 'Chart height (px)' }, 'number', '300'],
          ['meta', { id: 'Nama tampilan dan format angka per field', en: 'Display name and number format per field' }, '{ [field]: { alias?, formatter? } }', '-'],
          ['loading / aria-label', { id: 'Indikator muat / nama grafik untuk pembaca layar', en: 'Loading indicator / chart name for screen readers' }, 'boolean / string', '-'],
          ...CHART_COMMON.filter((row) => ['error', 'onRetry', 'emptyText', 'summary', 'tableToggle'].includes(row[0])),
          ...custom('chart', ['legend', 'legend-item', 'plot', 'axis', 'tooltip']),
        ],
      },
    ],
  },
  {
    id: 'gantt',
    group: 'dataDisplay',
    title: 'Gantt',
    description: {
      id: 'Pekerjaan di atas garis waktu, mis. proyek pengadaan atau jadwal pengiriman: grup yang bisa dilipat dengan batang ringkasan, progres, panah ketergantungan, milestone, garis hari ini, dan zoom hari / minggu / bulan.',
      en: 'Tasks on a timeline, e.g. a procurement project or a delivery schedule: collapsible groups with a summary bar, progress, dependency arrows, milestones, a today line, and day / week / month zoom.',
    },
    api: [
      {
        name: 'Gantt',
        props: [
          [
            'tasks',
            {
              id: "Pekerjaan. start / end: 'YYYY-MM-DD' atau Date, end ikut dihitung; progress 0..1 atau 0..100; dependencies: id pekerjaan sebelumnya (selesai → mulai); tanpa end atau milestone: true = milestone",
              en: "Tasks. start / end: 'YYYY-MM-DD' or Date, end inclusive; progress 0..1 or 0..100; dependencies: ids of earlier tasks (finish → start); no end or milestone: true = a milestone",
            },
            '{ id, name, start, end?, progress?, group?, dependencies?, milestone?, color? }[]',
            '[]',
          ],
          ['scale / defaultScale', { id: 'Zoom (terkendali / awal)', en: 'Zoom (controlled / initial)' }, "'day' | 'week' | 'month'", "'week'"],
          ['onScaleChange', { id: 'Saat zoom diganti', en: 'When the zoom changes' }, '(scale) => void', '-'],
          ['zoomControl', { id: 'Tombol Hari / Minggu / Bulan dan Hari ini', en: 'Day / Week / Month and Today buttons' }, 'boolean', 'true'],
          ['today', { id: 'Garis hari ini; false menyembunyikan', en: 'Today line; false hides it' }, 'Date | string | false', { id: 'tanggal sekarang', en: 'the current date' }],
          ['rowHeight', { id: 'Tinggi baris (px)', en: 'Row height (px)' }, 'number', '36'],
          ['listWidth', { id: 'Lebar daftar pekerjaan di kiri (px)', en: 'Width of the task list on the left (px)' }, 'number', '220'],
          ['onTaskClick', { id: 'Saat batang atau nama pekerjaan diklik (atau Enter)', en: 'When a task bar or name is clicked (or Enter)' }, '(task) => void', '-'],
          ['loading', { id: 'Keadaan memuat: kerangka baris selama belum ada pekerjaan, selain itu grafik diredupkan', en: 'Loading state: a row-shaped placeholder while there are no tasks yet, else the chart dimmed' }, 'boolean', 'false'],
          ['error / onRetry', { id: 'Gagal memuat: pesan ini (true = teks bawaan) dan tombol Muat ulang (dengan onRetry) menggantikan grafik', en: 'Loading failed: this message (true = the built-in text) and a Reload button (with onRetry) replace the chart' }, 'ReactNode / () => void', '-'],
          ['emptyText', { id: 'Kalimat keadaan kosong (tanpa pekerjaan)', en: 'Text of the empty state (no tasks)' }, 'ReactNode', { id: 'locale.empty', en: 'locale.empty' }],
          [
            'locale',
            {
              id: 'Teks: task, day, week, month, today, start, end, duration(n), progress, milestone, after, zoom, expand, collapse, group, durationLabel, taskCount(n), expandedState, collapsedState, late, lateCount(n), hiddenIn(group), todayIs(date), scrollToday, empty, loading, weekNumber(n)',
              en: 'Texts: task, day, week, month, today, start, end, duration(n), progress, milestone, after, zoom, expand, collapse, group, durationLabel, taskCount(n), expandedState, collapsedState, late, lateCount(n), hiddenIn(group), todayIs(date), scrollToday, empty, loading, weekNumber(n)',
            },
            'object',
            '-',
          ],
          [
            'aria-label',
            {
              id: 'Nama untuk pembaca layar; panah atas/bawah, Page Up / Page Down (10 baris), Home, dan End berpindah pekerjaan (dibacakan: tanggal, durasi, progres, terlambat, setelah apa), kiri/kanan membuka/melipat grup',
              en: 'Name for screen readers; up / down arrows, Page Up / Page Down (10 rows), Home and End move between tasks (read out: dates, length, progress, late, what it follows), left / right fold groups',
            },
            'string',
            '-',
          ],
          ...custom('chart', ['toolbar', 'list', 'plot', 'tooltip']),
        ],
      },
    ],
  },
  {
    id: 'smartfilter',
    group: 'dataDisplay',
    title: 'SmartFilter',
    description: {
      id: 'Kotak pencarian yang membaca kalimat menjadi filter, mis. "PO di atas 100 juta bulan ini status menunggu" → Nilai > 100.000.000, Tanggal bulan ini, Status = Pending. Hasilnya berformat sama dengan FilterBar.',
      en: 'A search box that reads a sentence into filters, e.g. "orders over 100m this month, pending" → Amount > 100,000,000, Date this month, Status = Pending. The result has FilterBar\'s format.',
    },
    api: [
      {
        name: 'SmartFilter',
        props: [
          [
            'fields',
            {
              id: 'Definisi field FilterBar. Field dan opsi boleh diberi synonyms (kata lain yang dikenali); smartDefault: true menandai field yang menerima nilai tanpa nama field (mis. angka uang tanpa "nilai")',
              en: 'FilterBar field definitions. Fields and options may carry synonyms (other words to recognize); smartDefault: true marks the field that takes values given without a field name (e.g. an amount without "amount")',
            },
            '{ key, label, type, options?, synonyms?, smartDefault? }[]',
            '[]',
          ],
          ['onApply', { id: 'Enter atau Terapkan: filter yang dikenali (tanpa yang dihapus pengguna), kata sisa untuk pencarian, dan teksnya', en: 'Enter or Apply: the recognized filters (minus those the user removed), the leftover words for the search, and the text' }, '({ filters, search, text }) => void', '-'],
          [
            'parse',
            {
              id: 'Pembaca milik aplikasi (mis. model AI lewat server Anda), dipanggil setelah jeda mengetik dengan hasil bawaan (builtIn). Mengembalikan { filters, search?, parts? }; bila gagal, hasil bawaan tetap dipakai. Komponen tidak pernah memanggil layanan sendiri',
              en: "The app's own reader (e.g. an AI model through your server), called after a typing pause with the built-in result (builtIn). Returns { filters, search?, parts? }; if it fails the built-in result stays. The component never calls a service itself",
            },
            '(text, { fields, now, builtIn, signal }) => Promise<{ filters, search?, parts? }>',
            '-',
          ],
          ['parseDelay', { id: 'Jeda mengetik sebelum parse dipanggil (ms)', en: 'Typing pause before parse runs (ms)' }, 'number', '600'],
          [
            'parseTimeout',
            {
              id: 'Batas waktu parse (ms). Setelah lewat, panggilan dibatalkan lewat ctx.signal, hasil bawaan tetap dipakai, lalu tampil pesan dan tombol Coba lagi. 0 = tanpa batas',
              en: 'Time limit of parse (ms). After it the call is aborted through ctx.signal, the built-in result stays, and a message with Try again shows. 0 = no limit',
            },
            'number',
            '10000',
          ],
          ['label', { id: 'Label yang terlihat di atas kotak; sekaligus nama kotak untuk pembaca layar', en: 'Visible label above the box; also names the box for screen readers' }, 'ReactNode', '-'],
          ['examples', { id: 'Contoh kalimat yang bisa diklik saat kotak kosong', en: 'Clickable example sentences while the box is empty' }, 'string[]', '-'],
          ['value / defaultValue / onChange', { id: 'Teks yang diketik', en: 'The typed text' }, 'string / string / (text) => void', "'' "],
          ['now', { id: '"Hari ini" untuk tanggal relatif (bulan ini, minggu lalu)', en: '"Today" for relative dates (this month, last week)' }, 'Date', { id: 'saat dibuka', en: 'when opened' }],
          ['lang', { id: 'Bahasa angka: id = "M" berarti miliar, en = million. Bawaan: ditebak dari teks', en: 'Number language: id = "M" means billion (miliar), en = million. Default: guessed from the text' }, "'id' | 'en'", '-'],
          ['stopWords', { id: 'Kata tambahan yang diabaikan, mis. ["po", "pesanan"]', en: 'Extra words to ignore, e.g. ["po", "orders"]' }, 'string[]', '-'],
          ['placeholder / size / variant / disabled', { id: 'Seperti Input; size, variant, dan disabled ikut Form / ConfigProvider', en: 'Like Input; size, variant and disabled follow Form / ConfigProvider' }, '-', '-'],
          [
            'locale',
            {
              id: 'Teks: placeholder, understood, search, apply, examples, nothing, reading, parseError, remove, ariaLabel, sourceCustom, sourceBuiltIn, recognized, removed, restored, undo, retry, timeout, offline, ops',
              en: 'Texts: placeholder, understood, search, apply, examples, nothing, reading, parseError, remove, ariaLabel, sourceCustom, sourceBuiltIn, recognized, removed, restored, undo, retry, timeout, offline, ops',
            },
            'object',
            '-',
          ],
          ['chipRender', { id: 'Isi chip filter yang dikenali sendiri; tombol × tetap ada', en: 'Own content of a recognized-filter chip; the × button stays' }, '(filter, info: { field, text: string }) => ReactNode', '-'],
          ['aria-label', { id: 'Nama kotak untuk pembaca layar', en: 'Name of the box for screen readers' }, 'string', '-'],
          ...custom('smart-filter', ['label', 'field', 'input', 'clear', 'preview', 'sentence', 'mark', 'chips', 'chip', 'source', 'examples', 'example']),
        ],
      },
      {
        name: 'parseQuery(text, fields, options) / mergeFilters(current, next, mode)',
        props: [
          [
            'parseQuery',
            {
              id: 'Pembacaan bawaan tanpa komponen, mis. di server atau untuk tes. options: { now, lang, stopWords }. parts: potongan teks beserta indeks filternya',
              en: 'The built-in reading without the component, e.g. on a server or in tests. options: { now, lang, stopWords }. parts: pieces of the text with their filter index',
            },
            '=> { filters, search, parts }',
            '-',
          ],
          ['mergeFilters', { id: "Gabungkan dengan filter yang sudah ada: field yang sama diganti (mode 'merge'), atau semuanya diganti ('replace')", en: "Combine with the filters already set: the same field is replaced ('merge'), or everything is ('replace')" }, "(current, next, 'merge' | 'replace') => filters", "'merge'"],
        ],
      },
    ],
  },
  {
    id: 'aisummary',
    group: 'dataDisplay',
    title: 'AISummary',
    description: {
      id: 'Panel ringkasan dokumen yang dibuat AI milik aplikasi: teks tampil sambil mengalir, bisa dihentikan, disalin, dibuat ulang, dan diberi penilaian.',
      en: "A document summary panel filled by the app's AI: the text shows as it streams, and can be stopped, copied, regenerated and rated.",
    },
    api: [
      {
        name: 'AISummary',
        props: [
          [
            'onGenerate',
            {
              id: 'Fungsi aplikasi yang membuat ringkasan, menerima { signal } untuk Stop. Boleh mengembalikan string, Promise, async iterable potongan teks, atau ReadableStream (fetch(...).body). Teks mendukung ## judul, - / 1. daftar, **tebal**',
              en: "The app's function that makes the summary; gets { signal } for Stop. May return a string, a Promise, an async iterable of text chunks, or a ReadableStream (fetch(...).body). Text supports ## headings, - / 1. lists, **bold**",
            },
            '({ signal }) => string | Promise<string> | AsyncIterable<string> | ReadableStream',
            '-',
          ],
          ['autoGenerate', { id: 'Langsung membuat ringkasan saat tampil', en: 'Make the summary as soon as it shows' }, 'boolean', 'false'],
          ['defaultText', { id: 'Ringkasan yang sudah ada, tampil sebagai selesai', en: 'A summary made earlier, shown as done' }, 'string', '-'],
          [
            'generatedAt',
            {
              id: 'Kapan ringkasan yang tampil dibuat: menampilkan "Dibuat <tanggal, jam>"; ringkasan baru dari panel memakai waktunya sendiri',
              en: 'When the shown summary was made: shows "Generated <date, time>"; a new summary made in the panel shows its own time',
            },
            'Date | string | number',
            '-',
          ],
          ['stale', { id: 'Data berubah sejak ringkasan dibuat: menampilkan catatan dengan Buat ulang sampai ringkasan baru dibuat', en: 'The data changed after the summary was made: shows a note with Regenerate until a new summary is made' }, 'boolean', 'false'],
          ['disabled', { id: 'Ringkasan belum bisa dibuat (mis. dokumen kosong); tombol tetap tampil tetapi tidak berbuat apa-apa', en: 'No summary can be made now (e.g. the document is empty); the buttons stay visible but do nothing' }, 'boolean', 'false'],
          ['disabledReason', { id: 'Dengan disabled: alasannya, tampil di bawah pengantar dan dibacakan pembaca layar', en: 'With disabled: why, shown under the intro and read by screen readers' }, 'string', '-'],
          ['title', { id: 'Judul panel', en: 'Panel title' }, 'ReactNode', "'Summary'"],
          [
            'onFeedback',
            {
              id: "Menampilkan tombol jempol; dipanggil dengan penilaian, teksnya, dan untuk 'down' alasan yang dipilih dari feedbackReasons. Penilaian bisa diubah",
              en: "Shows the thumbs; called with the rating, the text and, for 'down', the reason picked from feedbackReasons. The rating can be changed",
            },
            "(value: 'up' | 'down', text, reason?: string) => void",
            '-',
          ],
          ['feedbackReasons', { id: "Alasan yang ditawarkan setelah Kurang membantu; memilih satu memanggil onFeedback('down', text, reason)", en: "Reasons offered after Not helpful; picking one calls onFeedback('down', text, reason)" }, 'string[]', '-'],
          ['onDone', { id: 'Setelah ringkasan lengkap', en: 'After a complete summary' }, '(text) => void', '-'],
          [
            'disclaimer',
            {
              id: 'Catatan di bawah ringkasan, tampil juga selama teks mengalir; false menyembunyikannya (lencana AI tetap membawanya untuk pembaca layar dan tooltip)',
              en: 'Note under the summary, also shown while the text streams; false hides it (the AI badge still carries it for screen readers and as a tooltip)',
            },
            'boolean | ReactNode',
            'true',
          ],
          ['sources', { id: 'Dokumen yang menjadi dasar ringkasan, tampil di bawahnya; href membuatnya bisa diklik', en: 'Documents the summary is based on, shown under it; href makes one a link' }, '(string | { key?: string, title: ReactNode, href?: string, description?: string })[]', '-'],
          ['renderSource', { id: 'Gambar satu sumber sendiri', en: 'Draw one source yourself' }, '(source, index: number) => ReactNode', '-'],
          ['actions', { id: 'Tombol tambahan di kepala panel, sebelum tombol bawaan', en: 'Extra buttons in the header, before the built-in ones' }, 'ReactNode', '-'],
          [
            'locale',
            {
              id: 'Teks: title, aiGenerated, intro, generate, regenerate, stop, stopped, copy, copied, copyFailed, good, bad, thanks, feedbackReason, error, retry, writing, done, empty, restored, showPrevious, showLatest, previousVersion, generatedAt (fungsi), stale, newTab, disclaimer, sources',
              en: 'Texts: title, aiGenerated, intro, generate, regenerate, stop, stopped, copy, copied, copyFailed, good, bad, thanks, feedbackReason, error, retry, writing, done, empty, restored, showPrevious, showLatest, previousVersion, generatedAt (function), stale, newTab, disclaimer, sources',
            },
            'object',
            '-',
          ],
          ...custom('ai-summary', ['accent', 'header', 'icon', 'title', 'badge', 'actions', 'body', 'intro', 'skeleton', 'error', 'empty', 'stopped', 'stale', 'previous', 'sources', 'source', 'footer', 'time', 'disclaimer', 'feedback', 'reasons']),
        ],
      },
    ],
  },
  {
    id: 'extractreview',
    group: 'dataDisplay',
    title: 'ExtractReview',
    description: {
      id: 'Memeriksa field yang terisi otomatis dari dokumen (mis. surat penawaran vendor): dokumen dengan kotak sumber di kiri, field dengan tingkat keyakinan di kanan untuk diterima, diubah, atau ditolak.',
      en: 'Checking fields filled automatically from a document (e.g. a vendor quotation): the document with source boxes on the left, the fields with their confidence on the right to accept, edit or reject.',
    },
    api: [
      {
        name: 'ExtractReview',
        props: [
          ['document', { id: 'Gambar halaman (kotak pas persis) atau PDF dalam frame', en: 'A page image (boxes line up exactly) or a PDF in a frame' }, "{ src, type?: 'image' | 'pdf', alt? }", '-'],
          ['preview', { id: 'Pratinjau sendiri sebagai ganti document; kotak ditaruh di atasnya', en: 'Your own preview instead of document; boxes are placed over it' }, 'ReactNode', '-'],
          [
            'fields',
            {
              id: 'Hasil baca layanan OCR/AI aplikasi: nilai, keyakinan 0–1, bbox sumber dalam persen halaman, type untuk mengubah dan mengecek nilai (number/money membaca Rp 1.250.000,50 dan menolak teks; date diketik dd/mm/yyyy, disimpan yyyy-mm-dd; npwp 15 atau 16 digit), validate(value) untuk cek sendiri (kembalikan pesan), render untuk tampilan',
              en: "What the app's OCR / AI service read: value, a 0–1 confidence, the source bbox in percent of the page, type for editing and checking (number / money read Rp 1.250.000,50 and refuse text; date is typed as dd/mm/yyyy and saved as yyyy-mm-dd; npwp needs 15 or 16 digits), validate(value) for your own check (return a message), render for display",
            },
            "{ key, label, value, confidence, bbox?: { x, y, w, h }, type?: 'text' | 'number' | 'money' | 'date' | 'npwp', validate?, render? }[]",
            '[]',
          ],
          [
            'requireReview',
            {
              id: 'Field belum diperiksa yang wajib diputuskan sebelum onSubmit: keyakinan rendah saja, semua, atau tidak ada. Bila belum, tombol kirim menampilkan daftarnya dengan tautan',
              en: 'Pending fields that need a decision before onSubmit: low confidence only, all, or none. Until then the submit button lists them with links',
            },
            "'low' | 'all' | 'none'",
            "'low'",
          ],
          ['loading', { id: 'Dokumen masih dibaca: panel menampilkan status memuat', en: 'The document is still being read: the panel shows a loading state' }, 'boolean', 'false'],
          ['error / onRetry', { id: 'Gagal membaca: true untuk teks bawaan atau pesan sendiri; onRetry menampilkan tombol Coba lagi', en: 'Reading failed: true for the default text or your own message; onRetry shows a Try again button' }, 'ReactNode / () => void', '-'],
          ['empty', { id: 'Tampilan bila tidak ada field terbaca', en: 'Shown when no fields were read' }, 'ReactNode', 'locale.noFields'],
          ['defaultPreviewCollapsed', { id: 'Mulai dengan dokumen tersembunyi (mis. di layar sempit) supaya field tampil lebih dulu', en: 'Start with the document hidden (e.g. on narrow screens) so the fields come first' }, 'boolean', 'false'],
          ['value / defaultValue / onChange', { id: 'Keputusan per field', en: 'Decision per field' }, "{ [key]: { status: 'accepted' | 'edited' | 'rejected', value? } }", '{}'],
          ['threshold', { id: 'Batas keyakinan untuk "terima semua" dan level tinggi', en: 'Confidence for "accept all" and the high level' }, 'number', '0.85'],
          ['onSubmit', { id: 'Nilai field yang diterima dan diubah', en: 'Values of the accepted and edited fields' }, '(values, decisions) => void', '-'],
          ['previewHeight', { id: 'Tinggi area dokumen', en: 'Height of the document area' }, 'number | string', '520'],
          [
            'title / locale',
            {
              id: 'Judul panel; teks: title, document, reviewed(done, total), acceptAbove(n, pct), accept, edit, reject, undo, save, cancel, submit(n), status, level, unknownConfidence, was, empty, noSource, dateHint, invalidDate(suggestion?), invalidNumber, invalidNpwp, needsReview(n), acceptedAll(n), undoAll, close, loading, error, retry, noFields, zoomIn, zoomOut, hideDocument, showDocument',
              en: 'Panel title; texts: title, document, reviewed(done, total), acceptAbove(n, pct), accept, edit, reject, undo, save, cancel, submit(n), status, level, unknownConfidence, was, empty, noSource, dateHint, invalidDate(suggestion?), invalidNumber, invalidNpwp, needsReview(n), acceptedAll(n), undoAll, close, loading, error, retry, noFields, zoomIn, zoomOut, hideDocument, showDocument',
            },
            'ReactNode / object',
            '-',
          ],
          [
            'fieldRender',
            { id: 'Isi baris field sendiri (label, keyakinan, nilai); tombol Terima / Ubah / Tolak dan kotak ubah tetap ada', en: 'Own content of a field row (label, confidence, value); the Accept / Edit / Reject buttons and the edit box stay' },
            "(field, info: { decision, level: 'high' | 'medium' | 'low', value }) => ReactNode",
            '-',
          ],
          ...custom('extract-review', ['preview', 'box', 'panel', 'header', 'body', 'field', 'label', 'value', 'actions', 'footer']),
        ],
      },
    ],
  },
  {
    id: 'aisuggestion',
    group: 'dataDisplay',
    title: 'AISuggestion',
    description: {
      id: 'Saran nilai dari layanan aplikasi di bawah field atau untuk baris, bertanda "Saran AI", dengan Terima, Abaikan, Urungkan, dan alasannya; Alt+Enter di field menerima saran. AISuggestion.Group untuk banyak saran sekaligus.',
      en: "A suggested value from the app's service under a field or for a row, marked \"AI suggestion\", with Accept, Dismiss, Undo and the reason; Alt+Enter in the field accepts it. AISuggestion.Group for many at once.",
    },
    api: [
      {
        name: 'AISuggestion',
        props: [
          ['value / label', { id: 'Nilai yang disarankan (dikirim ke onAccept) dan cara menampilkannya', en: 'The suggested value (passed to onAccept) and how to show it' }, 'any / ReactNode', '-'],
          ['current', { id: 'Nilai sekarang: tampil sebagai koreksi "lama → baru"', en: 'The current value: shown as a correction "old → new"' }, 'any', '-'],
          [
            'reason / source / confidence',
            { id: 'Isi popover Kenapa?: alasan, sumber, keyakinan 0–1 (tampil dalam kata, mis. "Keyakinan tinggi (92%)"); alasan teks sampai 80 karakter juga langsung tampil di baris inline', en: 'Content of the Why? popover: reason, source, 0–1 confidence (shown in words, e.g. "High confidence (92%)"); a text reason up to 80 characters also shows right in the inline line' },
            'ReactNode / ReactNode / number',
            '-',
          ],
          ['onAccept / onDismiss', { id: 'Saat diterima / diabaikan; setelah diterima tampil "Diterima: <nilai>" di tempat yang sama, setelah diabaikan saran tersembunyi', en: 'When accepted / dismissed; after accept "Accepted: <value>" shows in the same place, after dismiss the suggestion hides' }, '(value) => void / () => void', '-'],
          ['onUndo', { id: 'Saat penerimaan diurungkan; previous adalah current atau isi input terikat sebelum diterima. Menampilkan tombol Urungkan', en: 'When an accept is undone; previous is current or the bound input\'s text before the accept. Shows the Undo button' }, '(value, previous) => void', '-'],
          ['variant / title', { id: 'inline: baris tipis di bawah field; callout: kotak dengan judul (judul sendiri tetap diberi tanda "Saran AI")', en: 'inline: a slim line under a field; callout: a box with a title (an own title still gets the "AI suggestion" badge)' }, "'inline' | 'callout' / ReactNode", "'inline'"],
          [
            'for',
            { id: 'id input: Alt+Enter menerima, Tab menerima hanya setelah pengguna mengetik awal saran (Tab di input kosong pindah field), Escape mengabaikan; petunjuknya dihubungkan ke input lewat aria-describedby', en: 'Input id: Alt+Enter accepts, Tab accepts only after the user typed the start of the suggestion (Tab in an empty input moves on), Escape dismisses; the hint is linked to the input with aria-describedby' },
            'string',
            '-',
          ],
          ['open', { id: 'Kendali tampil dari luar', en: 'Controlled visibility' }, 'boolean', '-'],
          ['status / onRetry', { id: 'Pesan di tempat saran: memuat, gagal (dengan Coba lagi bila onRetry ada), atau tidak ada saran', en: 'A message in place of the suggestion: loading, error (with Try again when onRetry is set) or no suggestion' }, "'loading' | 'error' | 'empty' / () => void", '-'],
          ['reveal', { id: 'onRequest: tombol "Tampilkan saran AI" dulu, untuk keputusan penting yang perlu ditimbang sendiri', en: 'onRequest: a "Show AI suggestion" button first, for important decisions the user should weigh up first' }, "'auto' | 'onRequest'", "'auto'"],
          [
            'locale',
            {
              id: 'Teks: suggestion, accept, dismiss, why, whyTitle, confidence, source, tabHint, shortcutHint, accepted, dismissed, undo, undone, confidenceHigh/Medium/Low, loading, error, retry, empty, reveal, suggestions(n), acceptedCount(n), left(n), acceptAll, dismissAll, allDone',
              en: 'Texts: suggestion, accept, dismiss, why, whyTitle, confidence, source, tabHint, shortcutHint, accepted, dismissed, undo, undone, confidenceHigh/Medium/Low, loading, error, retry, empty, reveal, suggestions(n), acceptedCount(n), left(n), acceptAll, dismissAll, allDone',
            },
            'object',
            '-',
          ],
          ...custom('ai-suggestion', ['icon', 'label', 'title', 'badge', 'value', 'confidence', 'reason', 'actions', 'accept', 'why', 'dismiss', 'undo', 'hint', 'status', 'reveal']),
        ],
      },
      {
        name: 'AISuggestion.Group',
        props: [
          ['items', { id: 'Saran per field atau baris', en: 'Suggestions per field or row' }, '{ key, title, value, label?, current?, reason?, source?, confidence? }[]', '[]'],
          ['onAccept / onDismiss', { id: 'Per item', en: 'Per item' }, '(item) => void', '-'],
          ['onAcceptAll', { id: 'Terima semua sekaligus; tanpa ini onAccept dipanggil per item', en: 'Accept all at once; without it onAccept runs per item' }, '(items) => void', '-'],
          ['onUndo', { id: 'Saat penerimaan terakhir diurungkan: satu item, atau semua item dari Terima semua sekaligus. Menampilkan tombol Urungkan', en: 'When the last accept is undone: one item, or every item of Accept all at once. Shows the Undo button' }, '(items) => void', '-'],
          ['title', { id: 'Judul kotak (judul sendiri tetap diberi tanda "Saran AI")', en: 'Box title (an own title still gets the "AI suggestion" badge)' }, 'ReactNode', { id: "'n saran AI'", en: "'n AI suggestions'" }],
          ['locale', { id: 'Teks (kunci sama seperti AISuggestion)', en: 'Texts (same keys as AISuggestion)' }, 'object', '-'],
          [
            'itemRender',
            { id: 'Gambar isi satu baris sendiri; origin adalah isi bawaannya, accept() / dismiss() memutuskan item itu', en: "Draw one row's content yourself; origin is the built-in content, accept() / dismiss() decide that item" },
            '(item, info: { origin: ReactNode, accept: () => void, dismiss: () => void }) => ReactNode',
            '-',
          ],
          ...custom('ai-suggestion-group', ['header', 'icon', 'title', 'badge', 'toolbar', 'status', 'undo', 'list', 'item', 'item-title', 'value', 'confidence', 'actions', 'accept', 'why', 'dismiss', 'empty']),
        ],
      },
    ],
  },
  {
    id: 'swipeaction',
    group: 'dataDisplay',
    title: 'SwipeAction',
    description: {
      id: 'Baris atau kartu yang digeser ke samping untuk memunculkan aksi, mis. geser kanan untuk menyetujui dan kiri untuk menolak. Geser jauh langsung menjalankan aksi terluar, kecuali aksi danger bila fullSwipe tidak diisi; juga bisa dengan mouse, keyboard, dan tombol Aksi yang terlihat (actionsButton).',
      en: "A row or card that slides sideways to uncover actions, e.g. swipe right to approve and left to reject. A long swipe runs the outer action straight away, except a 'danger' one when fullSwipe is not set; mouse, keyboard and a visible Actions button (actionsButton) work too.",
    },
    api: [
      {
        name: 'SwipeAction',
        props: [
          ['leftActions', { id: 'Aksi yang muncul saat digeser ke kanan; yang pertama adalah aksi terluar', en: 'Actions uncovered by swiping right; the first one is the outer action' }, '{ key, text, icon?, color?, onClick?, className?: string, style?: React.CSSProperties }[]', '[]'],
          ['rightActions', { id: 'Aksi yang muncul saat digeser ke kiri; yang terakhir adalah aksi terluar', en: 'Actions uncovered by swiping left; the last one is the outer action' }, '{ key, text, icon?, color?, onClick?, className?: string, style?: React.CSSProperties }[]', '[]'],
          ['className / style (aksi)', { id: 'Class / style untuk satu tombol aksi saja, menang atas classNames.action', en: 'Class / style for that one action button, wins over classNames.action' }, 'string / React.CSSProperties', '-'],
          [
            'color (aksi)',
            { id: "Warna aksi: nama warna tema atau warna CSS apa pun", en: 'Action color: a theme color name or any CSS color' },
            "'success' | 'danger' | 'warning' | 'primary' | 'info' | 'default' | string",
            "'default'",
          ],
          ['ariaLabel (aksi)', { id: 'Nama tombol aksi untuk pembaca layar bila teksnya kurang jelas, mis. "Tolak PO-001"', en: 'Name of the action button for screen readers when its text is not clear enough, e.g. "Reject PO-001"' }, 'string', '-'],
          [
            'fullSwipe',
            {
              id: 'Geser jauh menjalankan aksi terluar tanpa perlu mengetuk; bisa dibatasi ke satu sisi. Bila tidak diisi: semua sisi kecuali sisi yang aksi terluarnya berwarna danger. Bila geser jauh bisa menjalankan aksi, sediakan Batalkan yang tetap tampil sampai ditutup',
              en: "A long swipe runs the outer action without a tap; can be limited to one side. Not set: every side except one whose outer action is 'danger'. When a long swipe can run an action, offer an Undo that stays until it is closed",
            },
            "boolean | 'left' | 'right'",
            '-',
          ],
          ['fullRatio', { id: 'Bagian lebar baris yang dibutuhkan untuk geser jauh', en: 'Share of the row width a long swipe needs' }, 'number', '0.6'],
          ['closeOnAction', { id: 'Baris kembali menutup setelah aksi dijalankan', en: 'The row closes after an action ran' }, 'boolean', 'true'],
          ['onAction', { id: 'Dipanggil saat aksi dijalankan (diketuk, dipilih dari menu, atau geser jauh); full = true bila dari geser jauh', en: 'Called when an action runs (tapped, picked from the menu or long swipe); full = true when run by a long swipe' }, '(action, side, { full }) => void', '-'],
          ['onOpenChange', { id: 'Sisi yang terbuka berubah', en: 'The uncovered side changed' }, "(side: 'left' | 'right' | null) => void", '-'],
          ['disabled', { id: 'Tidak bisa digeser dan aksinya tidak bisa dijalankan', en: 'Cannot be swiped and its actions cannot be run' }, 'boolean', 'false'],
          ['label', { id: 'Nama baris (mis. nomor dokumen), sehingga pembaca layar mendengar "Aksi untuk PO-001"', en: 'Name of the row (e.g. the document number), so screen readers hear "Actions for PO-001"' }, 'string', '-'],
          [
            'actionsButton',
            {
              id: 'Tombol yang terlihat di ujung baris, membuka menu berisi semua aksi, sehingga aksi bisa dijalankan dengan satu klik atau ketukan tanpa menggeser. true = ikon dengan teks "Aksi"; node = isi tombol',
              en: 'A visible button at the end of the row that opens a menu with every action, so they run with one click or tap, without swiping. true = an icon with the text "Actions"; a node = its content',
            },
            'boolean | ReactNode',
            'false',
          ],
          ['ref', { id: 'Kendali dari luar. swipeOut(side) menerbangkan isi ke sisi itu lalu menjalankan aksi terluarnya, sama seperti geser jauh (mis. untuk tombol Setujui / Tolak di luar baris)', en: 'Control from outside. swipeOut(side) flies the content out to that side and runs its outer action, as a long swipe does (e.g. for Approve / Reject buttons outside the row)' }, "{ open(side), close(), swipeOut(side) }", '-'],
          ['locale', { id: 'Teks: actions (nama grup aksi untuk pembaca layar), actionsFor(label), menu (teks actionsButton)', en: 'Texts: actions (name of the action group for screen readers), actionsFor(label), menu (text of actionsButton)' }, 'object', '-'],
          ...custom('swipe-action', ['actions', 'action', 'action-icon', 'action-text', 'content', 'menu']),
        ],
      },
      {
        name: 'Accessibility',
        props: [
          ['Tab', { id: 'Masuk ke tombol aksi; baris terbuka sendiri agar tombolnya terlihat, dan menutup saat fokus pindah ke luar baris', en: 'Moves to the action buttons; the row opens by itself to show them and closes when focus leaves the row' }, '-', '-'],
          ['Enter / Space', { id: 'Menjalankan aksi yang sedang difokuskan', en: 'Runs the focused action' }, '-', '-'],
          ['Esc', { id: 'Menutup baris yang terbuka; fokus kembali ke isi baris', en: 'Closes the open row; focus goes back to the row content' }, '-', '-'],
          ['label', { id: 'Isi dengan nama baris agar pembaca layar tahu aksi itu untuk baris yang mana', en: 'Set it to the name of the row, so screen readers say which row the actions are for' }, '-', '-'],
          ['actionsButton', { id: 'Nyalakan bila penggunanya mungkin tidak bisa menggeser atau tidak tahu barisnya bisa digeser', en: 'Turn it on when people may be unable to swipe or may not know that the row can be swiped' }, '-', '-'],
        ],
      },
    ],
  },
  {
    id: 'bottomsheet',
    group: 'dataDisplay',
    title: 'BottomSheet',
    description: {
      id: 'Panel yang naik dari bawah layar dan berhenti di titik tertentu, mis. 45% dan 92%. Seret untuk mengubah tinggi, lempar ke bawah untuk menutup; isinya bisa digulir saat sheet di titik tertinggi.',
      en: 'A panel that rises from the bottom of the screen and rests at snap points, e.g. 45% and 92%. Drag to resize, fling down to close; the content scrolls once the sheet is at its highest point.',
    },
    api: [
      {
        name: 'BottomSheet',
        props: [
          ['open', { id: 'Terbuka', en: 'Open' }, 'boolean', 'false'],
          ['onClose', { id: "Tarikan ke bawah, klik mask, tombol ×, dan Esc; argumen kedua menyebut penyebabnya: 'drag', 'mask', 'close' atau 'esc'", en: "Downward drag, mask click, the × button, and Esc; the second argument says which: 'drag', 'mask', 'close' or 'esc'" }, '(e, reason) => void', '-'],
          ['onBeforeClose', { id: 'Dijalankan sebelum menutup; kembalikan false (atau Promise berisi false) agar tetap terbuka, mis. untuk menjaga isian yang belum disimpan', en: 'Runs before closing; return false (or a Promise of false) to keep it open, e.g. to protect unsaved input' }, "(reason) => boolean | Promise<boolean>", '-'],
          ['snapPoints', { id: 'Titik henti: bagian tinggi layar (0.4), persen (\'60%\') atau piksel (320)', en: "Snap points: share of the height (0.4), a percentage ('60%') or pixels (320)" }, '(number | string)[]', '[0.5, 0.92]'],
          ['defaultSnap', { id: 'Indeks titik saat dibuka', en: 'Snap index it opens at' }, 'number', '0'],
          ['activeSnap / onSnapChange', { id: 'Titik terkendali', en: 'Controlled snap index' }, 'number / (index) => void', '-'],
          ['title / footer', { id: 'Judul (bisa diseret) dan bagian bawah yang selalu terlihat', en: 'Title (draggable) and a bottom part that always shows' }, 'ReactNode', '-'],
          ['dismissible', { id: 'Bisa ditutup dengan tarikan, mask, dan Esc', en: 'Closes by dragging down, the mask, and Esc' }, 'boolean', 'true'],
          ['handle', { id: 'Pegangan di atas; juga tombol (klik / panah atas-bawah) untuk pindah titik. Panah tidak pernah menutup sheet. Tanpa pegangan dan dengan lebih dari satu titik, tombol ubah tinggi muncul di header', en: 'Handle on top; also a button (click / up-down arrows) to change point. The arrows never close the sheet. Without the handle and with more than one point, a resize button shows in the header' }, 'boolean', 'true'],
          ['mask / maskClosable / keyboard / closable', { id: 'Latar gelap, tutup saat klik latar, Esc, tombol ×', en: 'Dark backdrop, close on backdrop click, Esc, the × button' }, 'boolean', 'true'],
          [
            'initialFocus',
            {
              id: "Ke mana fokus saat terbuka: 'panel' sheet-nya (di HP, fokus ke field langsung memunculkan keyboard), 'auto' field pertama di isi, atau fungsi yang mengembalikan elemennya",
              en: "Where focus goes when it opens: 'panel' the sheet itself (on a phone a focused field brings up the keyboard at once), 'auto' the first field of the content, or a function that returns the element",
            },
            "'panel' | 'auto' | () => HTMLElement",
            "'panel'",
          ],
          ['getContainer', { id: 'Tempat render: bawaan document.body; false = di tempat, mengisi induk yang berposisi (mis. bingkai HP)', en: 'Where it renders: default document.body; false = in place, filling the positioned parent (e.g. a phone frame)' }, 'false | (() => HTMLElement | null)', '-'],
          ['zIndex', { id: 'z-index lapisan', en: 'Layer z-index' }, 'number', '1000'],
          ['locale', { id: 'Teks: close, resize, resizeHint, dialog', en: 'Texts: close, resize, resizeHint, dialog' }, 'object', '-'],
          ...custom('bottom-sheet', ['mask', 'handle', 'header', 'title', 'close', 'body', 'footer']),
        ],
      },
    ],
  },
  {
    id: 'pulltorefresh',
    group: 'dataDisplay',
    title: 'PullToRefresh',
    description: {
      id: 'Area gulir yang memuat ulang saat ditarik ke bawah dari posisi paling atas, mis. daftar approval. Indikatornya menunjukkan tarik, lepas, memuat, dan selesai; tombol Muat ulang yang selalu terlihat memuat ulang tanpa gerakan tarik. Bila gagal atau terlalu lama, daftar tetap utuh dan muncul pesan gagal dengan tombol Coba lagi.',
      en: 'A scroll area that refreshes when pulled down from the very top, e.g. a list of approvals. The indicator shows pull, release, refreshing, and done; an always visible Refresh button refreshes without the gesture. When a refresh fails or takes too long, the list stays and an error shows with a Try again button.',
    },
    api: [
      {
        name: 'PullToRefresh',
        props: [
          ['onRefresh', { id: 'Dipanggil saat dilepas melewati batas; indikator berputar sampai Promise selesai', en: 'Called when released past the threshold; the indicator spins until the Promise settles' }, '() => Promise | void', '-'],
          ['threshold', { id: 'Jarak tarik yang memicu muat ulang (px)', en: 'Pull distance that triggers a refresh (px)' }, 'number', '64'],
          ['maxPull', { id: 'Jarak tarik terjauh (px)', en: 'Farthest pull (px)' }, 'number', '120'],
          ['completeDelay', { id: 'Lama status selesai tampil (ms)', en: 'How long the done state shows (ms)' }, 'number', '600'],
          ['mouse', { id: 'Juga bisa ditarik dengan mouse (desktop)', en: 'Also pull with a mouse drag (desktop)' }, 'boolean', 'false'],
          ['disabled', { id: 'Matikan tarikan dan tombol muat ulang', en: 'Turn off pulling and the refresh button' }, 'boolean', 'false'],
          [
            'showButton',
            {
              id: 'Tombol Muat ulang selalu terlihat di atas (min. 44 px), jadi pengguna layar sentuh dan mouse bisa memuat ulang tanpa gerakan tarik. false: tombol hanya muncul saat mendapat fokus keyboard',
              en: 'The Refresh button is always shown at the top (at least 44 px), so touch and mouse users can refresh without the pull gesture. false: the button only shows when it gets keyboard focus',
            },
            'boolean',
            'true',
          ],
          [
            'timeout',
            {
              id: 'Muat ulang yang belum selesai setelah sekian ms dianggap gagal, supaya indikator tidak berputar selamanya (0: tanpa batas)',
              en: 'A refresh not settled after this many ms counts as failed, so the indicator never spins forever (0: no limit)',
            },
            'number',
            '15000',
          ],
          [
            'lastUpdated',
            {
              id: 'Waktu data yang tampil terakhir dimuat; tampil sebagai "Terakhir diperbarui pukul 09.41" di samping tombol dan di pesan gagal',
              en: 'When the data shown was last loaded; shows as "Last updated at 09.41" next to the button and in the error',
            },
            'Date | number',
            '-',
          ],
          [
            'onError',
            {
              id: 'Dipanggil saat onRefresh gagal atau melewati timeout. Komponen tetap menampilkan pesan gagal dan tombol Coba lagi, dan isi daftar tidak berubah',
              en: 'Called when onRefresh fails or runs past timeout. The component still shows the error and a Try again button, and the content stays as it was',
            },
            '(error) => void',
            '-',
          ],
          ['indicator', { id: 'Gambar indikator sendiri', en: 'Draw your own indicator' }, "(state: 'pull' | 'release' | 'refreshing' | 'done', { distance, progress }) => ReactNode", '-'],
          ['height', { id: 'Tinggi area gulir (atau atur lewat className)', en: 'Height of the scroll area (or set it with className)' }, 'number | string', '-'],
          [
            'locale',
            {
              id: 'Teks: pull, release, refreshing, done, refresh, error, retry, lastUpdated(time), staleSince(time)',
              en: 'Texts: pull, release, refreshing, done, refresh, error, retry, lastUpdated(time), staleSince(time)',
            },
            'object',
            '-',
          ],
          ...custom('pull-to-refresh', ['bar', 'status', 'refresh', 'indicator', 'content']),
        ],
      },
    ],
  },
  {
    id: 'templates-pr-list',
    group: 'templates',
    title: { id: 'Daftar PR', en: 'Request list' },
    description: {
      id: 'Halaman daftar: tab status dengan jumlah, FilterBar, Table dengan pilihan baris dan aksi massal (setujui, tolak dengan alasan, ekspor), sisa SLA, dan menu aksi per baris.',
      en: 'List page: status tabs with counts, FilterBar, Table with row selection and bulk actions (approve, reject with a reason, export), the SLA left, and a per-row action menu.',
    },
    api: [],
  },
  {
    id: 'templates-pr-detail',
    group: 'templates',
    title: { id: 'Detail PR', en: 'Request detail' },
    description: {
      id: 'Halaman detail: DocumentHeader dengan status, total, SLA, dan keputusan (setujui dengan konfirmasi, tolak dan revisi beralasan); status tetap Diajukan sampai langkah terakhir; Descriptions dengan lampiran, LineItems mode baca, CommentThread, ApprovalFlow dan Timeline dengan jam dan alasan, pratinjau cetak PrintLayout, serta keadaan memuat, tidak ditemukan, dan tidak berhak.',
      en: 'Detail page: DocumentHeader with status, total, SLA and decisions (approve with a confirmation, reject and revise with a reason); the status stays Submitted until the last step; Descriptions with attachments, read-only LineItems, CommentThread, ApprovalFlow and Timeline with times and reasons, a PrintLayout print preview, and loading, not found and no permission states.',
    },
    api: [],
  },
  {
    id: 'templates-pr-form',
    group: 'templates',
    title: { id: 'Form PR', en: 'Request form' },
    description: {
      id: 'Halaman form: isian per Card, validasi Form (termasuk minimal satu barang lengkap), lampiran Upload.Dragger, dan bilah aksi menempel di bawah dengan total.',
      en: 'Form page: fields grouped in Cards, Form validation (including at least one complete item line), Upload.Dragger attachments, and a sticky action bar with the total.',
    },
    api: [],
  },
  {
    id: 'templates-dashboard',
    group: 'templates',
    title: { id: 'Dashboard', en: 'Dashboard' },
    description: {
      id: 'Dashboard pengadaan: filter periode dan waktu data, kotak KPI dengan pembanding yang setara, antrean persetujuan terdekat SLA tepat di bawah KPI, grafik Column, Pie, dan Line, serta pemakaian anggaran per departemen. Angka, status, dan departemen membuka daftar yang tersaring.',
      en: 'Purchasing dashboard: period filter and data time, KPI tiles with like-for-like comparisons, the approval queue closest to its SLA right below the KPIs, Column, Pie and Line charts, and budget use per department. Numbers, statuses and departments open the filtered list.',
    },
    api: [],
  },
  {
    id: 'templates-settings',
    group: 'templates',
    title: { id: 'Pengaturan', en: 'Settings' },
    description: {
      id: 'Halaman pengaturan: Tabs di samping (di atas pada layar sempit) untuk profil, notifikasi, aturan approval, dan keamanan; notifikasi langsung tersimpan dengan Urungkan, tab lain satu Form dengan Simpan yang aktif hanya bila ada perubahan dan titik pada tab yang belum disimpan.',
      en: 'Settings page: side Tabs (on top on narrow screens) for profile, notifications, approval rules and security; notifications save at once with Undo, the other tabs are a Form whose Save turns on only after a change, with a dot on a tab that is not saved yet.',
    },
    api: [],
  },
  {
    id: 'templates-po-form',
    group: 'templates',
    title: { id: 'Purchase Order', en: 'Purchase order' },
    description: {
      id: 'Membuat PO dari PR yang sudah disetujui: pilih PR dan vendor, baris barang terisi dari PR, syarat pembayaran dan pengiriman, TaxSummary dengan terbilang, dan pratinjau cetak PO.',
      en: 'Creating a purchase order from approved requests: pick the requests and the vendor, item lines filled from the requests, payment and delivery terms, TaxSummary with the amount in words, and a print preview of the order.',
    },
    api: [],
  },
  {
    id: 'templates-goods-receipt',
    group: 'templates',
    title: { id: 'Penerimaan barang', en: 'Goods receipt' },
    description: {
      id: 'Penerimaan barang atas PO: pilih PO dari daftar atau pindai nomor PO / surat jalan, jumlah diterima dibanding dipesan per baris, barang ditolak dengan alasan, foto bukti, sisa yang belum datang, dan riwayat penerimaan sebagian.',
      en: 'Receiving goods against a purchase order: pick the order from a list or scan its number or the delivery note, received versus ordered quantity per line, rejected goods with a reason, photo proof, what is still to come, and the history of partial receipts.',
    },
    api: [],
  },
  {
    id: 'templates-rfq-compare',
    group: 'templates',
    title: { id: 'Perbandingan penawaran', en: 'Quotation comparison' },
    description: {
      id: 'Membandingkan penawaran beberapa vendor untuk satu permintaan: harga per barang berdampingan dengan harga terbaik ditandai, total, waktu kirim, syarat bayar, skor vendor, dan pilihan pemenang dengan alasan.',
      en: 'Comparing several vendor quotations for one request: prices per item side by side with the best price marked, totals, delivery time, payment terms, vendor score, and picking the winner with a reason.',
    },
    api: [],
  },
  {
    id: 'templates-vendor-detail',
    group: 'templates',
    title: { id: 'Profil vendor', en: 'Vendor profile' },
    description: {
      id: 'Halaman satu vendor: data perusahaan dan kontak, VendorScorecard, riwayat PO dan nilai belanja, dokumen legal dengan masa berlaku, dan catatan evaluasi.',
      en: 'One vendor page: company and contact details, VendorScorecard, purchase order history and spend, legal documents with their expiry dates, and evaluation notes.',
    },
    api: [],
  },
  {
    id: 'templates-master-data',
    group: 'templates',
    title: { id: 'Master data', en: 'Master data' },
    description: {
      id: 'Halaman master data (contoh: barang): pencarian, filter kategori dan status, Table dengan status aktif, ekspor Excel, dan aksi massal, form tambah dan ubah di Drawer dengan validasi (kode unik, nama tidak dobel) yang bertanya sebelum isian dibuang, nonaktifkan dengan konfirmasi, keadaan kosong dengan jalan keluar, serta impor dari Excel lewat ImportWizard.',
      en: 'A master data page (example: items): search, category and status filters, a Table with an active status, Excel export and bulk actions, add and edit forms in a Drawer with validation (unique code, no repeated names) that ask before input is thrown away, deactivating with a confirmation, empty states with a way out, and importing from Excel through ImportWizard.',
    },
    api: [],
  },
  {
    id: 'templates-approval-inbox',
    group: 'templates',
    title: { id: 'Kotak masuk persetujuan', en: 'Approval inbox' },
    description: {
      id: 'Satu antrean persetujuan untuk semua jenis dokumen (PR, PO, cuti, reimbursement): kotak ringkasan, chip jenis dokumen, ApprovalInbox dengan sisa SLA serta setujui dan tolak massal dengan alasan, pratinjau dokumen per jenis dengan Setujui, Minta revisi, atau Tolak lewat ReasonModal, dan riwayat keputusan.',
      en: 'One approval queue for every kind of document (requests, orders, leave, expense claims): summary tiles, document type chips, ApprovalInbox with the SLA left and bulk approve and reject with a reason, a preview per document type with Approve, Ask for revision or Reject through ReasonModal, and a log of decisions.',
    },
    api: [],
  },
  {
    id: 'templates-report',
    group: 'templates',
    title: { id: 'Laporan', en: 'Report' },
    description: {
      id: 'Halaman laporan: filter periode, departemen, dan dimensi pengelompokan, waktu data, periode berjalan dihitung sampai hari ini dengan pembanding setara, Statistic dengan tren, grafik Column (bisa jadi tabel) dan Pie, Table dengan groupBy, subtotal, dan total keseluruhan, ekspor Excel dan pratinjau cetak PrintLayout dengan kolom yang sama, serta keadaan memuat, gagal, dan kosong.',
      en: 'A report page: period, department and grouping dimension filters, the data time, a running period counted up to today with a like-for-like comparison, Statistics with a trend, Column (can turn into a table) and Pie charts, a Table with groupBy, subtotals and a grand total, Excel export and a PrintLayout print preview with the same columns, and loading, failed and empty states.',
    },
    api: [],
  },
  {
    id: 'templates-roles',
    group: 'templates',
    title: { id: 'Pengguna & hak akses', en: 'Users & permissions' },
    description: {
      id: 'Pengelolaan pengguna dan peran: daftar pengguna dengan peran, status, dan waktu terakhir masuk, undang pengguna baru lewat Modal berisi Form, serta matriks hak akses per peran untuk setiap modul (lihat, buat, ubah, hapus, setujui) dengan Checkbox, centang semua per baris dan kolom, dan Simpan / Batalkan.',
      en: 'Managing users and roles: a user list with role, status and last sign-in, inviting a new user through a Modal with a Form, and a permission matrix per role for every module (view, create, edit, delete, approve) with Checkboxes, select-all per row and column, and Save / Discard.',
    },
    api: [],
  },
  {
    id: 'templates-audit-log',
    group: 'templates',
    title: { id: 'Riwayat perubahan', en: 'Audit log' },
    description: {
      id: 'Jejak audit: siapa mengubah apa dan kapan, dikelompokkan per hari, dengan filter tanggal, pengguna, modul, dan jenis aksi, ekspor Excel, serta detail perubahan berisi DiffViewer sebelum dan sesudah dan Timeline riwayat data yang sama.',
      en: 'An audit trail: who changed what and when, grouped per day, with date, user, module and action filters, Excel export, and change details with a before and after DiffViewer and a Timeline of the same record.',
    },
    api: [],
  },
  {
    id: 'templates-auth',
    group: 'templates',
    title: { id: 'Login & halaman error', en: 'Sign-in & error pages' },
    description: {
      id: 'Halaman masuk tanpa bingkai aplikasi, lupa kata sandi dalam tiga langkah (email, kode OTP, kata sandi baru), halaman error 403, 404, dan 500 dengan Result di dalam bingkai aplikasi, serta halaman sesi berakhir, sedang perbaikan, dan 500 tanpa bingkai.',
      en: 'A sign-in page without the app frame, forgot password in three steps (email, one-time code, new password), 403, 404 and 500 error pages with Result inside the app frame, and session expired, maintenance and frameless 500 pages.',
    },
    api: [],
  },
  {
    id: 'schemaform',
    group: 'dataEntry',
    title: 'SchemaForm',
    description: {
      id: 'Form yang disusun dari schema JSON: bagian, jenis field, wajib diisi, rules, dan kondisi tampil / nonaktif / wajib, tanpa fungsi di dalam schema. Form persetujuan baru (PR, PO, reimbursement, registrasi vendor) cukup dikonfigurasi, bisa disimpan di database. Berjalan di atas Form, jadi useForm, onFinish, dan rules sama. readOnly menampilkan nilai sebagai teks untuk halaman detail approver.',
      en: 'A form built from a JSON schema: sections, field types, required fields, rules, and show / disable / require conditions, with no functions inside the schema. A new approval form (PR, PO, reimbursement, vendor registration) is configured instead of coded and can be stored in a database. Runs on Form, so useForm, onFinish and rules work the same. readOnly shows the values as text for the approver detail page.',
    },
    api: [
      {
        name: 'SchemaForm',
        props: [
          ['schema', { id: 'Schema form (lihat Schema dan Field di bawah)', en: 'The form schema (see Schema and Field below)' }, 'Schema', '-'],
          ['form', { id: 'Objek dari Form.useForm() / SchemaForm.useForm(), untuk mengatur form dari kode', en: 'Instance from Form.useForm() / SchemaForm.useForm(), to control the form from code' }, 'FormInstance', '-'],
          ['initialValues', { id: 'Nilai awal; menang atas defaultValue di schema', en: 'Initial values; win over the schema defaultValue' }, 'object', '-'],
          [
            'onFinish',
            {
              id: 'Dipanggil dengan nilai bila validasi lolos; nilai field yang tersembunyi tidak ikut. Bila mengembalikan Promise, form menunggu: tombol kirim menampilkan proses, kiriman kedua diabaikan, dan bila Promise gagal isian tetap ada, pesan Error tampil, dan tombol menjadi "Coba lagi"',
              en: 'Called with the values when validation passes; hidden fields are left out. When it returns a Promise the form waits: the submit button shows progress, a second submit is ignored, and when the Promise rejects the values stay, the Error message shows, and the button reads "Try again"',
            },
            '(values) => void | Promise',
            '-',
          ],
          ['onFinishFailed / onValuesChange', { id: 'Sama seperti di Form', en: 'Same as on Form' }, 'function', '-'],
          ['readOnly', { id: 'Tampilkan nilai sebagai teks (label pilihan, uang dan tanggal diformat, Ya / Tidak), tanpa isian dan tombol', en: 'Show the values as text (choice labels, formatted money and dates, Yes / No), without inputs or buttons' }, 'boolean', 'false'],
          ['options', { id: 'Daftar pilihan per kunci untuk field dengan optionsKey (master data dari server)', en: 'Option lists by key for fields with optionsKey (master data from a server)' }, 'Record<string, Option[]>', '-'],
          [
            'widgets',
            { id: 'Jenis field sendiri. Komponen menerima value, onChange, id, aria-labelledby, status, disabled, options, field, dan props field', en: 'Your own field types. The component gets value, onChange, id, aria-labelledby, status, disabled, options, field, and the field props' },
            '{ [type]: Component | { component, valuePropName?, trigger?, options?: boolean | string, props?, renderReadOnly?(value, field) } }',
            '-',
          ],
          ['preserveHidden', { id: 'Tetap kirim nilai field yang tersembunyi ke onFinish', en: 'Keep the values of hidden fields in onFinish' }, 'boolean', 'false'],
          [
            'allowFieldProps',
            {
              id: 'Teruskan semua isi props field ke komponen. Bila false (bawaan), action, headers, withCredentials, customRequest, data, dan semua handler on... dibuang, jadi schema tidak bisa menentukan ke mana file upload dikirim. Schema sama dengan kode: pattern di rules dijalankan apa adanya. Pakai schema hanya dari pembuat yang dipercaya (aplikasi Anda sendiri atau layar admin), jangan dari isian pengguna; set true hanya untuk schema yang ditulis di kode Anda sendiri.',
              en: 'Pass every key of the field props to the component. When false (the default), action, headers, withCredentials, customRequest, data and every on... handler are dropped, so a schema cannot choose where an upload sends files. A schema is code: its rule patterns run as written. Only use schemas from a trusted author (your own app or an admin screen), never from user input; set true only for schemas written in your own code.',
            },
            'boolean',
            'false',
          ],
          ['actions', { id: 'Tombol kirim + atur ulang (true), tanpa tombol (false), atau isi sendiri. Ganti teks "Kirim" dengan tindakannya lewat locale, mis. { submit: "Ajukan PR" }', en: 'Submit + reset buttons (true), none (false), or your own content. Name the action instead of "Submit" through locale, e.g. { submit: "Send PR" }' }, 'boolean | ReactNode', 'true'],
          [
            'steps',
            {
              id: 'Tiap bagian yang tampil menjadi satu langkah ("Langkah 2 dari 4", Kembali / Lanjut; Lanjut memeriksa isian langkah itu), lalu langkah "Periksa isian" sebelum kirim',
              en: 'Each visible section is a step ("Step 2 of 4", Back / Next; Next checks that step\'s fields), then a "Check your entries" step before submit',
            },
            'boolean',
            'false',
          ],
          ['errorSummary / validateTrigger / dirtyGuard / requiredHint / draft', { id: 'Diteruskan ke Form. Dengan draft dan actions, Form.DraftStatus tampil di samping tombol', en: 'Passed to Form. With draft and actions, Form.DraftStatus shows next to the buttons' }, '-', '-'],
          ['layout / columns', { id: 'Ganti layout dan jumlah kolom dari schema', en: "Override the schema's layout and column count" }, "'vertical' | 'horizontal' | 'inline' / 1-4", '-'],
          ['labelCol / wrapperCol / size / disabled / variant / requiredMark / colon / name', { id: 'Diteruskan ke Form', en: 'Passed to Form' }, '-', '-'],
          [
            'locale',
            {
              id: 'Teks: submit, reset, yes, no, empty, emptyLabel, upload, signature, mustCheck(label), unknownType(type), submitFailed, retry, fieldsShown(labels), step(current, total), next, back, review, reviewHint, edit',
              en: 'Texts: submit, reset, yes, no, empty, emptyLabel, upload, signature, mustCheck(label), unknownType(type), submitFailed, retry, fieldsShown(labels), step(current, total), next, back, review, reviewHint, edit',
            },
            'object',
            '-',
          ],
          [
            'itemClassNames / itemStyles',
            { id: 'Diteruskan ke Form: class / style per bagian untuk setiap Form.Item (label, control, help, ...)', en: 'Passed to Form: class / style per part for every Form.Item (label, control, help, ...)' },
            'object / object',
            '-',
          ],
          ...custom('schema-form', ['section', 'title', 'description', 'grid', 'field', 'label', 'value', 'actions', 'step', 'failure']),
          [
            '(data-slot)',
            { id: 'Saat mengisi, elemen terluar adalah Form (data-slot="form") dan tiap field adalah Form.Item (data-slot="form-item"); label dan value hanya ada di mode readOnly', en: 'While editing the outer element is the Form (data-slot="form") and each field a Form.Item (data-slot="form-item"); label and value exist in readOnly mode only' },
            'string',
            '-',
          ],
        ],
      },
      {
        name: 'Schema',
        props: [
          ['layout', { id: 'Posisi label', en: 'Label position' }, "'vertical' | 'horizontal' | 'inline'", "'vertical'"],
          ['columns', { id: 'Kolom grid mulai layar kecil (di ponsel selalu 1)', en: 'Grid columns from small screens up (always 1 on phones)' }, '1 | 2 | 3 | 4', '1'],
          ['fields', { id: 'Field di luar bagian, tampil paling atas', en: 'Fields outside a section, shown first' }, 'Field[]', '-'],
          ['sections', { id: 'Bagian dengan judul; columns dan visibleWhen per bagian', en: 'Titled sections; columns and visibleWhen per section' }, '{ key?, title?, description?, columns?, visibleWhen?, fields }[]', '-'],
        ],
      },
      {
        name: 'Field',
        props: [
          ['name / label', { id: 'Nama nilai di form, dan label (bawaan: name)', en: 'Value name in the form, and the label (default: name)' }, 'string', '-'],
          ['labelText', { id: 'Label sebagai teks biasa untuk pesan dan pembaca layar, bila label berupa elemen (bawaan: teks label, lalu name)', en: "The label as plain text for messages and screen readers, when label is an element (default: the label's text, then name)" }, 'string', '-'],
          [
            'type',
            { id: 'Jenis field bawaan, atau kunci di widgets', en: 'Built-in field type, or a key of widgets' },
            "'text' | 'email' | 'password' | 'textarea' | 'number' | 'currency' | 'select' | 'multiselect' | 'treeselect' | 'cascader' | 'autocomplete' | 'date' | 'daterange' | 'checkbox' | 'checkboxgroup' | 'radio' | 'switch' | 'tags' | 'upload' | 'lineitems' | 'rate' | 'slider' | 'signature'",
            "'text'",
          ],
          ['required / requiredMessage', { id: 'Wajib diisi, dan pesannya (checkbox: wajib dicentang)', en: 'Must be filled, and its message (checkbox: must be checked)' }, 'boolean / string', '-'],
          ['rules', { id: 'Rules Form dalam JSON; pattern berupa teks ("^PR-\\\\d+$" atau "/.../i")', en: 'Form rules as JSON; pattern as text ("^PR-\\\\d+$" or "/.../i")' }, 'Rule[]', '-'],
          ['rules[].pattern', { id: 'Pattern dijalankan apa adanya pada setiap ketikan; pattern yang buruk bisa membuat halaman macet. Karena itu schema harus dari pembuat yang dipercaya', en: 'The pattern runs as written on every keystroke; a bad pattern can freeze the page. That is why a schema must come from a trusted author' }, 'string', '-'],
          ['placeholder / help', { id: 'Teks contoh, dan petunjuk di bawah field', en: 'Placeholder, and a hint below the field' }, 'string', '-'],
          ['options / optionsKey', { id: 'Pilihan langsung (teks atau { label, value }; pohon untuk treeselect / cascader), atau kunci di prop options', en: 'Choices inline (text or { label, value }; a tree for treeselect / cascader), or a key of the options prop' }, 'Option[] / string', '-'],
          ['props', { id: 'Prop tambahan untuk komponen field, mis. { showSearch: true }. Tanpa allowFieldProps, action, headers, withCredentials, customRequest, data, dan handler on... dibuang', en: 'Extra props for the field component, e.g. { showSearch: true }. Without allowFieldProps, action, headers, withCredentials, customRequest, data and on... handlers are dropped' }, 'object', '-'],
          ['text', { id: 'Teks di samping checkbox / tombol upload', en: 'Text next to a checkbox / on the upload button' }, 'string', '-'],
          ['span', { id: 'Lebar dalam kolom grid', en: 'Width in grid columns' }, "number | 'full'", '1'],
          ['defaultValue', { id: 'Nilai awal field', en: 'Initial value of the field' }, 'any', '-'],
          ['visibleWhen / hiddenWhen', { id: 'Kondisi field tampil / tersembunyi', en: 'Condition for showing / hiding the field' }, 'Condition', '-'],
          ['disabledWhen / requiredWhen', { id: 'Kondisi field nonaktif / wajib diisi', en: 'Condition for disabling / requiring the field' }, 'Condition', '-'],
          ['disabled', { id: 'Field selalu nonaktif', en: 'The field is always disabled' }, 'boolean', 'false'],
          ['disabledReason', { id: 'Alasan field nonaktif; tampil di bawah field selama nonaktif (disabled / disabledWhen)', en: 'Why the field is disabled; shown under it while it is disabled (disabled / disabledWhen)' }, 'string', '-'],
        ],
      },
      {
        name: 'Condition',
        props: [
          ['{ field, eq | ne }', { id: 'Sama / tidak sama dengan', en: 'Equal / not equal' }, 'any', '-'],
          ['{ field, in | notIn }', { id: 'Termasuk / tidak termasuk daftar (nilai array: salah satu itemnya)', en: 'In / not in a list (array value: any of its items)' }, 'any[]', '-'],
          ['{ field, gt | gte | lt | lte }', { id: 'Perbandingan angka atau teks (tanggal ISO); beberapa sekaligus harus semua benar', en: 'Number or text (ISO date) comparison; several at once must all hold' }, 'number | string', '-'],
          ['{ field, includes }', { id: 'Nilai array / teks memuat', en: 'Array / text value contains' }, 'any', '-'],
          ['{ field, empty | filled | truthy }', { id: 'Kosong / terisi / bernilai benar', en: 'Empty / filled / truthy' }, 'boolean', '-'],
          ['{ field }', { id: 'Terisi dan bukan false', en: 'Filled and not false' }, '-', '-'],
          ['{ all } / { any } / { not } / [...]', { id: 'Gabungan: semua, salah satu, kebalikan; array = semua', en: 'Combinators: all, any, not; an array = all' }, 'Condition[] / Condition', '-'],
        ],
      },
      {
        name: 'Static',
        props: [
          ['SchemaForm.useForm', { id: 'Sama dengan Form.useForm', en: 'Same as Form.useForm' }, '() => [FormInstance]', '-'],
          ['SchemaForm.evalCondition', { id: 'Menilai kondisi terhadap nilai', en: 'Evaluates a condition against values' }, '(condition, values, fallback?) => boolean', '-'],
          [
            'SchemaForm.validateSchema',
            { id: 'Memeriksa schema (untuk editor schema): missingName, duplicateName, unknownType, unknownField, missingOptions', en: 'Checks a schema (for schema editors): missingName, duplicateName, unknownType, unknownField, missingOptions' },
            '(schema, { widgets?, options? }) => { code, path, name?, type? }[]',
            '-',
          ],
          ['SchemaForm.FIELD_TYPES', { id: 'Daftar jenis field bawaan', en: 'The built-in field types' }, 'string[]', '-'],
        ],
      },
    ],
  },
  {
    id: 'approvalmatrix',
    group: 'business',
    title: 'ApprovalMatrix',
    description: {
      id: 'Mengatur dan menampilkan aturan approval: rentang nilai (mis. s.d. Rp 50 jt → Supervisor; > Rp 50 jt s.d. Rp 500 jt → Supervisor lalu Manager), langkah berurutan dengan approver paralel atau cukup salah satu, dan aturan terpisah per jenis dokumen, cost center, atau kategori. Celah dan tumpang tindih rentang tampil langsung. resolveApprovalMatrix() mengubahnya menjadi items ApprovalFlow untuk menampilkan siapa yang akan menyetujui sebelum dokumen diajukan.',
      en: 'Edits and shows approval rules: amount bands (e.g. up to Rp 50 m → Supervisor; over Rp 50 m up to Rp 500 m → Supervisor then Manager), steps in order with parallel or any-one-of approvers, and separate rules per document type, cost center or category. Gaps and overlaps between bands show inline. resolveApprovalMatrix() turns it into ApprovalFlow items to show who will approve before a document is submitted.',
    },
    api: [
      {
        name: 'ApprovalMatrix',
        props: [
          [
            'value / defaultValue',
            {
              id: 'Matriks (bisa disimpan sebagai JSON). Rentang berlaku untuk nilai > from s.d. to (rentang pertama termasuk from); to: null = tanpa batas atas',
              en: 'The matrix (JSON-serializable). A band holds amounts over from up to and including to (the first band includes from); to: null = no upper limit',
            },
            '{ rules: Rule[] }',
            '-',
          ],
          [
            'onChange',
            {
              id: "Setiap perubahan, dengan seluruh matriks (sudah dinormalisasi, setiap bagian punya key) dan daftar masalahnya (validateApprovalMatrix); tahan tombol simpan selama ada level 'error'",
              en: "Every edit, with the whole matrix (normalized, every part has a key) and its problems (validateApprovalMatrix); hold back saving while one has level 'error'",
            },
            '(value, issues) => void',
            '-',
          ],
          [
            'dimensions',
            {
              id: 'Pilihan per syarat aturan. Syarat bisa diubah hanya bila punya pilihan; aturan bisa ditambah dan dihapus saat itu. Juga dipakai untuk label pada mode baca',
              en: 'Choices per rule condition. A condition can be edited only when it has choices; rules can then be added and removed. Also used for labels when read-only',
            },
            '{ type?, costCenter?, category?: (string | { label, value })[] }',
            '-',
          ],
          ['highlight', { id: 'Dokumen yang aturan dan rentangnya ditandai "Berlaku"', en: 'A document whose rule and band are marked "Applies"' }, '{ type?, amount?, costCenter?, category? }', '-'],
          ['readOnly', { id: 'Tampil sebagai teks, tanpa input dan tombol', en: 'Shown as text, without inputs or buttons' }, 'boolean', 'false'],
          [
            'showPreview',
            {
              id: 'Kotak "Uji nilai" di atas: isi nilai (dan jenis dokumen dsb. bila dimensions punya pilihan) untuk melihat aturan, rentang, dan langkah yang berlaku',
              en: 'A "Try a document" box on top: enter an amount (and a type etc. when dimensions has choices) to see the rule, band and steps that apply',
            },
            'boolean',
            'false',
          ],
          ['disabled', { id: 'Semua input dan tombol nonaktif', en: 'All inputs and buttons disabled' }, 'boolean', 'false'],
          ['currency', { id: 'Awalan nilai uang; bawaan dari locale ConfigProvider, selain itu "Rp"', en: 'Money prefix; default from the ConfigProvider locale, else "Rp"' }, 'string', '-'],
          ['precision', { id: 'Jumlah desimal nilai uang', en: 'Decimal places of amounts' }, 'number', '0'],
          ['formatter', { id: 'Format nilai sendiri (menggantikan currency / precision)', en: 'Own amount format (replaces currency / precision)' }, '(amount) => string', '-'],
          ['aria-label', { id: 'Nama grup untuk pembaca layar', en: 'Group name for screen readers' }, 'string', 'locale.matrix'],
          [
            'locale',
            {
              id: 'Teks: label rentang (upTo, over, between), tombol, placeholder, undo dan catatan hapus (bandRemoved, stepRemoved, ruleRemoved), unsorted / sortBands, preview*, dimensions / anyValue per syarat, dan issues.<kode> per masalah (fungsi menerima { from, to, index })',
              en: 'Texts: band labels (upTo, over, between), buttons, placeholders, undo and removal notes (bandRemoved, stepRemoved, ruleRemoved), unsorted / sortBands, preview*, dimensions / anyValue per condition, and issues.<code> per problem (functions get { from, to, index })',
            },
            'object',
            '-',
          ],
          ...custom('approval-matrix', ['rule', 'header', 'band', 'range', 'steps', 'step', 'issues', 'add-band', 'add-rule', 'empty', 'undo', 'preview']),
        ],
      },
      {
        name: 'Rule',
        props: [
          ['key / label', { id: 'Kunci stabil dan judul opsional di kepala aturan', en: 'A stable key and an optional title in the rule header' }, 'string', '-'],
          [
            'match',
            {
              id: 'Syarat dokumen; string atau array, dikosongkan = semua. Bila beberapa aturan cocok, yang syaratnya paling banyak menang (seri: yang pertama)',
              en: 'Document conditions; a string or an array, left out = any. When several rules fit, the one with the most conditions wins (tie: the first)',
            },
            '{ type?, costCenter?, category? }',
            '{}',
          ],
          ['bands', { id: 'Rentang nilai berurutan, tanpa celah atau tumpang tindih', en: 'Amount bands in order, without gaps or overlaps' }, '{ key?, from: number, to: number | null, steps: Step[] }[]', '[]'],
        ],
      },
      {
        name: 'Step',
        props: [
          ['title', { id: 'Jabatan, mis. Supervisor; dipakai sebagai nama approver bila approvers kosong', en: 'The role, e.g. Supervisor; used as the approver name when approvers is empty' }, 'string', "''"],
          ['approvers', { id: 'Orang yang memutuskan langkah ini secara paralel', en: 'People who decide this step in parallel' }, '(string | { name, description?, avatar? })[]', '[]'],
          ['mode', { id: "'all': semua harus menyetujui; 'any': cukup salah satu", en: "'all': all of them must approve; 'any': any one of them is enough" }, "'all' | 'any'", "'all'"],
        ],
      },
      {
        name: 'resolveApprovalMatrix(value, doc, options?)',
        props: [
          ['value', { id: 'Matriks yang sama dengan value komponen', en: 'The same matrix as the component value' }, '{ rules: Rule[] }', '-'],
          ['doc', { id: 'Dokumen yang akan diajukan', en: 'The document about to be submitted' }, '{ type?, amount, costCenter?, category? }', '-'],
          ['options.anyJoin', { id: "Penggabung nama kandidat pada langkah 'any'", en: "Joins the candidate names of an 'any' step" }, 'string', "' / '"],
          [
            '(hasil)',
            {
              id: "items untuk ApprovalFlow: satu level per approver paralel (parallel: true), satu level untuk langkah 'any' (candidates); [] bila tidak ada aturan / rentang",
              en: "ApprovalFlow items: one level per parallel approver (parallel: true), one level for an 'any' step (candidates); [] when no rule / band fits",
            },
            '{ key, title, approver, step, mode, parallel?, candidates? }[]',
            '-',
          ],
        ],
      },
      {
        name: 'Helpers',
        props: [
          ['matchApprovalMatrix(value, doc)', { id: 'Aturan dan rentang yang berlaku', en: 'The rule and band that apply' }, '{ rule, band, bandIndex } | null', '-'],
          [
            'validateApprovalMatrix(value)',
            {
              id: 'Daftar masalah: error (gap, overlap, range, open-middle, from-missing, step-empty, no-bands) dan warning (start, end, no-steps, duplicate)',
              en: 'Problem list: errors (gap, overlap, range, open-middle, from-missing, step-empty, no-bands) and warnings (start, end, no-steps, duplicate)',
            },
            '{ ruleKey, key, field, code, level, params? }[]',
            '-',
          ],
          ['normalizeMatrix(value)', { id: 'Melengkapi key dan nilai bawaan', en: 'Fills in keys and defaults' }, '(value) => value', '-'],
        ],
      },
    ],
  },
  {
    id: 'taxsummary',
    group: 'business',
    title: 'TaxSummary',
    description: {
      id: 'Ringkasan total dokumen dengan pajak, rata kanan seperti di invoice: subtotal, diskon, DPP, PPN, total, PPh yang dipotong, dan jumlah dibayar, bisa ditambah baris terbilang. Fungsi computeTax() memberi angka yang sama untuk disimpan atau dicetak. Tarif, DPP, dan pembulatan adalah opsi; aturan pajak yang berlaku tetap tanggung jawab aplikasi.',
      en: 'Document totals with taxes, right-aligned as on an invoice: subtotal, discount, DPP (tax base), PPN (VAT), total, PPh withheld, and the amount payable, optionally with the amount in words. computeTax() returns the same numbers to save or print. Rates, DPP, and rounding are options; the applicable tax rules remain the app\'s responsibility.',
    },
    api: [
      {
        name: 'TaxSummary',
        props: [
          ['lines', { id: 'Baris yang dijumlahkan: amount, atau qty x price seperti nilai LineItems', en: 'Lines to add up: amount, or qty x price like the LineItems value' }, '{ qty?, price?, amount? }[]', '-'],
          ['subtotal', { id: 'Subtotal bila tidak ada lines', en: 'Subtotal when there are no lines' }, 'number', '0'],
          ['value', { id: 'Hasil computeTax() yang sudah dihitung; menggantikan lines, subtotal, dan opsi pajak', en: 'A ready computeTax() result; replaces lines, subtotal, and the tax options' }, 'TaxBreakdown', '-'],
          ['ppnRate', { id: 'Tarif PPN; 0 menyembunyikan baris PPN', en: 'PPN (VAT) rate; 0 hides the PPN row' }, 'number', '0.11'],
          ['dpp', { id: 'Rasio DPP (DPP nilai lain), mis. { ratio: 11/12 } dengan ppnRate 0.12; label tampil dalam kurung', en: 'DPP ratio (other tax base value), e.g. { ratio: 11/12 } with ppnRate 0.12; label is shown in brackets' }, 'number | { ratio: number, label?: string }', '1'],
          ['inclusive', { id: 'Harga sudah termasuk PPN; harga sebelum PPN dan PPN dihitung balik', en: 'Prices already include PPN; the price before PPN and the PPN are worked back' }, 'boolean', 'false'],
          ['discount', { id: 'Diskon sebelum pajak: nominal, atau pecahan (0.05 = 5%) dengan discountType percent', en: 'Discount before tax: an amount, or a fraction (0.05 = 5%) with discountType percent' }, 'number', '0'],
          ['discountType', { id: 'Jenis diskon', en: 'Discount kind' }, "'amount' | 'percent'", "'amount'"],
          ['pph', { id: "Potongan PPh dari jumlah dibayar: tarif (0.02), preset ('23', '4(2)', '22'), objek, atau daftar", en: "Withholding deducted from the amount payable: a rate (0.02), a preset ('23', '4(2)', '22'), an object, or a list" }, "number | string | PphOption | Array", '-'],
          ['rounding', { id: 'Pembulatan setiap nilai', en: 'Rounding of every amount' }, "'round' | 'floor' | 'ceil'", "'round'"],
          ['precision', { id: 'Jumlah desimal (0 = rupiah bulat)', en: 'Decimal places (0 = whole rupiah)' }, 'number', '0'],
          ['showDpp', { id: 'Selalu tampilkan baris DPP', en: 'Always show the DPP row' }, 'boolean', 'false'],
          ['currency', { id: 'Awalan nilai uang; default currencySymbol ConfigProvider atau "Rp"', en: 'Prefix of money values; default ConfigProvider currencySymbol or "Rp"' }, 'string', "'Rp'"],
          ['inWords', { id: 'Tambah baris terbilang; true = jumlah dibayar (atau total tanpa PPh)', en: 'Add the amount in words; true = amount payable (or total without PPh)' }, "boolean | 'total' | 'payable'", 'false'],
          ['wordsProps', { id: 'Props AmountInWords untuk baris terbilang (lang, currency, suffix, ...)', en: 'AmountInWords props for the words line (lang, currency, suffix, ...)' }, 'object', '-'],
          ['showMethod', { id: 'Tulis cara hitung di bawah ringkasan: aturan pembulatan (berlaku untuk semua nilai, termasuk diskon) dan rumus PPN', en: 'Write how the amounts were worked out under the summary: the rounding rule (used for every amount, the discount included) and the PPN formula' }, 'boolean', 'false'],
          ['announce', { id: 'Umumkan jumlah akhir (jumlah dibayar, atau total) ke pembaca layar sekitar setengah detik setelah berubah; tidak saat pertama tampil', en: 'Announce the final amount (amount payable, or total) to screen readers about half a second after it changes; not on first render' }, 'boolean', 'true'],
          [
            'locale',
            {
              id: 'Teks: subtotal, discount, net, dpp, ppn, total, pph, payable, inWords, inclusiveNote, deducted (kata tersembunyi untuk baris pengurang), dppTitle, ppnTitle, pphTitle (kepanjangan singkatan), discountClamped, invalidPph(type), roundingNote(mode, precision)',
              en: 'Texts: subtotal, discount, net, dpp, ppn, total, pph, payable, inWords, inclusiveNote, deducted (hidden word for deducted rows), dppTitle, ppnTitle, pphTitle (full names of the abbreviations), discountClamped, invalidPph(type), roundingNote(mode, precision)',
            },
            'object',
            '-',
          ],
          [
            'rowRender',
            {
              id: 'Gambar isi satu baris sendiri (kembalikan dt + dd); hitungan pajak tetap sama. info berisi label dan nilai uang yang sudah diformat (baris pengurang diawali tanda minus −)',
              en: 'Draw the content of one row yourself (return a dt + dd); the tax math stays the same. info holds the built-in label and formatted amount (deducted rows start with a minus sign −)',
            },
            '(row: { key, type, value, rate?, strong?, negative? }, info: { label, amount }) => ReactNode',
            '-',
          ],
          ...custom('tax-summary', ['box', 'list', 'row', 'label', 'value', 'total', 'note', 'words']),
        ],
      },
      {
        name: 'PphOption',
        props: [
          ['type', { id: "Preset: '23' (2%), '4(2)' (10%), '22' (1,5%); tarif bisa diganti", en: "Preset: '23' (2%), '4(2)' (10%), '22' (1.5%); the rate can be overridden" }, 'string', '-'],
          ['rate', { id: 'Tarif potongan', en: 'Withholding rate' }, 'number', '-'],
          ['label', { id: 'Nama baris, mis. "PPh 23"', en: 'Row name, e.g. "PPh 23"' }, 'string', '-'],
          ['base', { id: "Dasar potongan: harga sebelum PPN ('net') atau DPP", en: "Withholding base: price before PPN ('net') or DPP" }, "'net' | 'dpp'", "'net'"],
        ],
      },
      {
        name: 'computeTax(input, options)',
        props: [
          ['input', { id: 'Subtotal, atau baris { qty, price } / { amount }', en: 'Subtotal, or lines { qty, price } / { amount }' }, 'number | object[]', '-'],
          ['options', { id: 'ppnRate, dpp, inclusive, discount, discountType, pph, rounding, precision, showDpp (sama dengan props di atas)', en: 'ppnRate, dpp, inclusive, discount, discountType, pph, rounding, precision, showDpp (same as the props above)' }, 'object', '-'],
          ['returns', { id: '{ subtotal, discount, net, dpp, ppn, total, pph, payable, pphLines, rows }; net = harga setelah diskon tanpa PPN, total = net + PPN, payable = total - PPh', en: '{ subtotal, discount, net, dpp, ppn, total, pph, payable, pphLines, rows }; net = price after discount without PPN, total = net + PPN, payable = total - PPh' }, 'TaxBreakdown', '-'],
          ['flags', { id: 'Juga dikembalikan: inclusive, rounding, precision, discountClamped (diskon dibatasi sampai subtotal), invalidPph (jenis PPh tak dikenal tanpa tarif; dilewati, tidak melempar galat)', en: 'Also returned: inclusive, rounding, precision, discountClamped (discount limited to the subtotal), invalidPph (unknown PPh types without a rate; skipped instead of throwing)' }, 'boolean | string | number | string[]', '-'],
          ['rows', { id: 'Baris tampilan: { key, type, value, rate?, label?, negative?, strong?, clamped? }', en: 'Display rows: { key, type, value, rate?, label?, negative?, strong?, clamped? }' }, 'object[]', '-'],
        ],
      },
    ],
  },
  {
    id: 'amountinwords',
    group: 'business',
    title: 'AmountInWords',
    description: {
      id: 'Menuliskan nominal dengan huruf (terbilang), seperti di invoice, kuitansi, dan bukti kas: "Satu juta dua ratus lima puluh ribu rupiah". Bahasa Indonesia atau Inggris, sampai triliun dan seterusnya, angka negatif, dan desimal sebagai koma atau sen. Fungsi terbilang() memberi teks yang sama di luar komponen.',
      en: 'Writes an amount in words, as on invoices, receipts, and cash vouchers: "One million two hundred fifty thousand rupiah". Indonesian or English, up to trillions and beyond, negative numbers, and decimals as a point or as cents. terbilang() returns the same text outside the component.',
    },
    api: [
      {
        name: 'AmountInWords',
        props: [
          [
            'value',
            {
              id: 'Nominal; string atau bigint menjaga nilai sangat besar tetap tepat (number di atas Number.MAX_SAFE_INTEGER memberi peringatan di console saat development). Kosong menampilkan "—". Nominal tidak valid atau lebih dari 36 digit menampilkan "— Nominal tidak valid" (locale.invalid), root mendapat data-invalid="true", dan console memberi peringatan saat development',
              en: 'The amount; a string or bigint keeps very large values exact (a number above Number.MAX_SAFE_INTEGER warns in the console during development). Empty shows "—". An invalid amount or one over 36 digits shows "— Invalid amount" (locale.invalid), sets data-invalid="true" on the root, and warns in the console during development',
            },
            'number | bigint | string',
            '-',
          ],
          ['id', { id: 'Hubungkan dengan angkanya: isi id di sini dan aria-describedby yang sama di kolom isian, sehingga pembaca layar membacakan terbilangnya sesudah angka', en: 'Link it to the figure: set an id here and the same aria-describedby on the field, so a screen reader reads the words after the number' }, 'string', '-'],
          ['decimalSeparator', { id: 'Tanda desimal untuk value berupa string; \',\' membaca format Indonesia "1.250.000,50" dan "1.000" sebagai seribu', en: 'Decimal mark of string values; \',\' reads the Indonesian format "1.250.000,50" and "1.000" as one thousand' }, "'.' | ','", "'.'"],
          [
            'lang',
            {
              id: 'Bahasa kata; default global.lang ConfigProvider, selain itu en (label bawaan mengikuti locale yang sama, jadi isi label juga bila lang berbeda). terbilang() sendiri default id',
              en: 'Language of the words; default ConfigProvider global.lang, otherwise en (the default label follows the same locale, so set label too when lang differs). terbilang() alone defaults to id',
            },
            "'id' | 'en'",
            '-',
          ],
          ['currency', { id: "Kata setelah nominal; '' untuk tanpa mata uang", en: "Word after the amount; '' for none" }, 'string', "'rupiah'"],
          ['fraction', { id: 'Desimal sebagai "koma dua lima" atau sen ("dua puluh lima sen")', en: 'Decimals as "point two five" or as cents ("twenty-five sen")' }, "'point' | 'cents'", "'point'"],
          ['centWord', { id: 'Kata untuk sen', en: 'Word for cents' }, 'string', "'sen'"],
          ['precision', { id: 'Desimal yang dipertahankan (dibulatkan setengah ke atas)', en: 'Decimals kept (rounded half up)' }, 'number', '2'],
          ['capitalize', { id: 'Huruf besar', en: 'Capitalization' }, "'sentence' | 'title' | 'upper' | 'lower'", "'sentence'"],
          ['suffix', { id: 'Teks tambahan di akhir, mis. "saja"', en: 'Text appended at the end, e.g. "only"' }, 'string', '-'],
          ['label', { id: 'Teks sebelum kata; false menyembunyikan', en: 'Text before the words; false hides it' }, 'ReactNode | false', 'locale.label'],
          ['locale', { id: 'Teks: label, invalid, empty', en: 'Texts: label, invalid, empty' }, 'object', '-'],
          ...custom('amount-in-words', ['label', 'text']),
        ],
      },
      {
        name: 'terbilang(amount, options)',
        props: [
          [
            'amount',
            {
              id: 'Nominal; NaN/Infinity/teks bukan angka melempar TypeError, lebih dari 36 digit RangeError. String dengan pemisah ribuan yang tidak mungkin dibaca sebagai desimal diterima ("1.000.000", "1.250.000,50", "1,000,000.50"); "1.000" tetap dibaca satu kecuali decimalSeparator \',\'',
              en: 'The amount; NaN/Infinity/non-numeric text throws TypeError, more than 36 digits RangeError. Strings with thousands separators that cannot be a decimal point are accepted ("1.000.000", "1.250.000,50", "1,000,000.50"); "1.000" stays one unless decimalSeparator is \',\'',
            },
            'number | bigint | string',
            '-',
          ],
          ['options', { id: 'lang (default id), currency, fraction, centWord, precision, capitalize, suffix, decimalSeparator', en: 'lang (default id), currency, fraction, centWord, precision, capitalize, suffix, decimalSeparator' }, 'object', '-'],
          ['returns', { id: 'Teks terbilang', en: 'The amount in words' }, 'string', '-'],
        ],
      },
    ],
  },
  {
    id: 'templates-fin-reimburse',
    group: 'templates',
    title: { id: 'Form reimbursement', en: 'Reimbursement form' },
    description: {
      id: 'Klaim biaya karyawan dari mengisi sampai dibayar: daftar Klaim saya dengan status berupa kata (revisi beralasan, ditolak, dibayar dengan tanggal transfer), baris biaya dengan foto struk dan peringatan batas kebijakan, lewat 30 hari, dan struk mirip, hapus baris dengan Urungkan, Baca struk lewat ExtractReview di Drawer, ringkasan TaxSummary dikurangi uang muka, ApprovalFlow, ringkasan galat saat Ajukan, isian terkunci setelah diajukan, dan tanya dulu sebelum meninggalkan perubahan.',
      en: 'Employee expense claim from filling in to paid: a My claims list with the status in words (revision with a reason, rejected, paid with the transfer date), expense lines with a receipt photo and warnings for the policy limit, a cost older than 30 days and a similar receipt, removing a line with Undo, Read receipt through ExtractReview in a Drawer, a TaxSummary summary minus the cash advance, ApprovalFlow, an error summary on Submit, fields locked once submitted, and a question before leaving unsaved changes.',
    },
    api: [],
  },
  {
    id: 'templates-fin-payables',
    group: 'templates',
    title: { id: 'Antrean pembayaran', en: 'Payment queue' },
    description: {
      id: 'Hutang usaha untuk staf keuangan: KPI dan Tabs per status dengan jumlah, jatuh tempo dengan sisa SLA, kolom 3-way match, aksi massal (siap bayar, tahan dengan alasan, jadwalkan pembayaran), dan Drawer detail dengan ThreeWayMatch, TaxSummary, dan AmountInWords.',
      en: 'Accounts payable for finance staff: KPIs and Tabs per status with counts, due dates with the SLA left, a 3-way match column, bulk actions (ready to pay, hold with a reason, schedule payment), and a detail Drawer with ThreeWayMatch, TaxSummary and AmountInWords.',
    },
    api: [],
  },
  {
    id: 'templates-fin-budget',
    group: 'templates',
    title: { id: 'Dashboard anggaran', en: 'Budget dashboard' },
    description: {
      id: 'Anggaran vs realisasi + komitmen: pilihan periode dan lokasi, peringatan departemen yang lewat anggaran, kotak KPI, tabel per departemen dengan baris total dan pengajuan pindah/tambah anggaran, BudgetMeter per departemen, Bar kategori biaya, DualAxes tren bulanan, Waterfall dari anggaran ke sisa, dan persetujuan yang menunggu menurut nilai.',
      en: 'Budget vs actual + commitments: period and location choices, a warning for departments over budget, KPI tiles, a per-department table with a total row and budget transfer/increase requests, BudgetMeter per department, Bar per cost category, a DualAxes monthly trend, a Waterfall from budget to what is left, and waiting approvals by value.',
    },
    api: [],
  },
  {
    id: 'templates-hr-leave-list',
    group: 'templates',
    title: { id: 'Daftar pengajuan cuti', en: 'Leave request list' },
    description: {
      id: 'Halaman Manajer SDM: tab status dengan jumlah (urut SLA terdekat), FilterBar dengan periode cuti yang beririsan, Table dengan karyawan, rekan tim yang juga cuti, hari kerja, saldo setelah pengajuan lain, sisa SLA; setujui dengan Urungkan, setujui massal dengan konfirmasi, tolak dengan alasan, Drawer detail dengan alur persetujuan, tampilan "Pengajuan saya" untuk membatalkan pengajuan sendiri, serta keadaan memuat, gagal, dan kosong.',
      en: 'HR manager page: status tabs with counts (nearest SLA first), FilterBar with an overlapping leave period, Table with the employee, team members also on leave, working days, the balance after other requests, the SLA left; approve with Undo, bulk approve with a confirmation, reject with a reason, a detail Drawer with the approval flow, a "My requests" view to cancel your own request, and the loading, failed and empty states.',
    },
    api: [],
  },
  {
    id: 'templates-hr-leave-form',
    group: 'templates',
    title: { id: 'Form pengajuan cuti', en: 'Leave request form' },
    description: {
      id: 'Halaman karyawan: jenis cuti, RangePicker dengan hitungan hari kerja, saldo cuti yang berubah langsung, delegasi, alasan, surat dokter khusus cuti sakit, dan rantai approval dari resolveApprovalMatrix di ApprovalFlow.',
      en: "Employee page: leave type, RangePicker with a working-day count, the leave balance updating live, a delegate, the reason, a doctor's note for sick leave only, and the approval chain from resolveApprovalMatrix in ApprovalFlow.",
    },
    api: [],
  },
  {
    id: 'templates-hr-dashboard',
    group: 'templates',
    title: { id: 'Dashboard SDM', en: 'HR dashboard' },
    description: {
      id: 'Dashboard SDM: kotak KPI karyawan dan kehadiran, Calendar jadwal cuti tim, siapa yang cuti hari ini, rincian kehadiran, ketidakhadiran per lokasi (Line), karyawan per departemen (Bar), dan antrean approval cuti terdekat SLA.',
      en: "HR dashboard: headcount and attendance KPI tiles, a Calendar with the team's leave, who is on leave today, today's attendance breakdown, absence per location (Line), headcount per department (Bar), and the leave approval queue closest to its SLA.",
    },
    api: [],
  },
  {
    id: 'templates-sales-pipeline',
    group: 'templates',
    title: { id: 'Pipeline penjualan', en: 'Sales pipeline' },
    description: {
      id: 'Papan pipeline: ringkasan nilai terbuka, perkiraan tertimbang, dan win rate; filter sales, perkiraan closing, dan pencarian; KanbanBoard dari Prospek sampai Menang/Kalah dengan total per tahap; alasan kalah lewat ReasonModal, detail deal di Drawer, dan tambah deal lewat Modal.',
      en: 'Pipeline board: a summary of open value, weighted forecast and win rate; filters for sales person, expected close and a search; a KanbanBoard from Prospect to Won/Lost with totals per stage; a lost reason through ReasonModal, deal detail in a Drawer, and adding a deal through a Modal.',
    },
    api: [],
  },
  {
    id: 'templates-sales-quotation',
    group: 'templates',
    title: { id: 'Form penawaran', en: 'Quotation form' },
    description: {
      id: 'Halaman penawaran: DocumentHeader dengan aksi, pelanggan dan masa berlaku, LineItems dengan harga daftar otomatis, diskon persen, TaxSummary dengan terbilang, syarat dan ketentuan; diskon di atas batas memakai resolveApprovalMatrix dan ApprovalFlow; kirim dengan ringkasan galat, dialog konfirmasi, dan jalur gagal; penawaran terkirim terkunci sampai dibuat revisi; pratinjau cetak dengan PrintLayout.',
      en: 'Quotation page: DocumentHeader with actions, customer and validity, LineItems with automatic list prices, a percent discount, TaxSummary with the amount in words, terms and conditions; a discount above the limit uses resolveApprovalMatrix and ApprovalFlow; sending with an error summary, a confirm dialog and a failure path; a sent quotation stays locked until a revision is made; print preview with PrintLayout.',
    },
    api: [],
  },
  {
    id: 'templates-sales-dashboard',
    group: 'templates',
    title: { id: 'Dashboard penjualan', en: 'Sales dashboard' },
    description: {
      id: 'Dashboard penjualan: filter periode dan waktu data, kotak KPI dengan pembanding yang sama panjang, kartu "Perlu ditindak", pencapaian target (Gauge), omzet dibanding target per bulan (Line), konversi tahap (Funnel), peringkat tenaga penjualan, dan tabel pelanggan teratas; angka membuka Pipeline atau Penawaran yang tersaring.',
      en: 'Sales dashboard: period filter and data time, KPI tiles with a same-length comparison, a "Needs action" card, target achievement (Gauge), revenue against target per month (Line), stage conversion (Funnel), a sales leaderboard, and a top customers table; numbers open the filtered Pipeline or Quotation list.',
    },
    api: [],
  },
  {
    id: 'templates-wh-stock',
    group: 'templates',
    title: { id: 'Stok barang', en: 'Stock list' },
    description: {
      id: 'Halaman stok gudang: kotak ringkasan yang menyaring daftar, barang paling mendesak di atas, filter lokasi gudang → rak (TreeSelect), pencarian dan scan kode atau bin, Table per lokasi dengan stok fisik, dialokasikan, dalam pemesanan, tersedia, dan minimum beserta satuannya, "Buat PR" dengan saran jumlah untuk stok rendah, keadaan memuat / gagal / kosong, waktu data, ekspor CSV / Excel, serta Drawer berisi label QRCode dan Barcode, stok di semua lokasi, kartu stok, dan form transfer.',
      en: 'Warehouse stock page: summary tiles that filter the list, the most urgent items on top, a warehouse → rack location filter (TreeSelect), search and scan by code or bin, a Table per location with on-hand, allocated, on-order, available and minimum stock with their units, "Create PR" with a suggested quantity for low stock, loading / failed / empty states, the data time, CSV / Excel export, and a Drawer with a QRCode and Barcode label, the stock at every location, the stock card and a transfer form.',
    },
    api: [],
  },
  {
    id: 'templates-wh-opname',
    group: 'templates',
    title: { id: 'Stok opname', en: 'Stock count' },
    description: {
      id: 'Halaman stok opname: pilih gudang, rak, dan lembar hitung, lembar hitung yang bisa dicetak, hitung buta (jumlah sistem dan selisih baru tampil saat diperiksa), pindai atau ketik kode barang, filter belum dihitung, lembar hitung di EditableGrid atau kartu per barang di HP, alasan wajib dan hitung ulang untuk selisih besar, simpan otomatis dengan penjaga perubahan, lalu pengajuan persetujuan dengan ringkasan, jalur gagal, dan status posting.',
      en: 'Stock count page: pick a warehouse, rack and count sheet, a printable count sheet, a blind count (system quantity and difference show only in review), scan or type an item code, a not-yet-counted filter, the count sheet in EditableGrid or one card per item on a phone, a required reason and a recount for large differences, autosave with a leave guard, then submission for approval with a summary, a failure path and the posting status.',
    },
    api: [],
  },
  {
    id: 'templates-wh-transfer',
    group: 'templates',
    title: { id: 'Transfer gudang', en: 'Warehouse transfer' },
    description: {
      id: 'Halaman transfer gudang: Steps status (draf, diajukan, disetujui, dalam perjalanan, diterima), Form gudang asal dan tujuan, barang di EditableGrid dengan cek stok tersedia dan kode ganda, ringkasan error dengan tautan ke isian atau sel, konfirmasi kirim dan terima yang menyebut perubahan stok, jumlah diterima dengan alasan selisih, batalkan transfer lewat ReasonModal, riwayat di Timeline, dan pratinjau surat jalan PrintLayout yang siap dicetak.',
      en: 'Transfer between warehouses: status Steps (draft, submitted, approved, in transit, received), a source and destination Form, items in EditableGrid checked against available stock and repeated codes, an error summary linking to the field or cell, ship and receive confirmations that name the stock change, received quantities with a difference reason, cancelling through a ReasonModal, history in a Timeline, and a PrintLayout delivery note preview ready to print.',
    },
    api: [],
  },
  {
    id: 'templates-itga-tickets',
    group: 'templates',
    title: { id: 'Tiket helpdesk', en: 'Helpdesk tickets' },
    description: {
      id: 'Antrean tiket IT: ringkasan angka yang bisa diklik, tab status dengan jumlah, filter cepat (CheckableTag) dan FilterBar, Table dengan sisa SLA, teknisi, serta tugaskan / tutup massal; di HP daftar kartu dengan SwipeAction (ambil / tutup).',
      en: 'IT ticket queue: clickable key numbers, status tabs with counts, quick filters (CheckableTag) and FilterBar, a Table with the SLA left, the technician, and bulk assign / close; on phones a card list with SwipeAction (take / close).',
    },
    api: [],
  },
  {
    id: 'templates-itga-ticket-detail',
    group: 'templates',
    title: { id: 'Detail tiket', en: 'Ticket detail' },
    description: {
      id: 'Detail tiket: DocumentHeader dengan aksi mengikuti status, Descriptions, percakapan dengan lampiran di CommentThread, dua SLA (respons dan penyelesaian), aset terkait, dan Timeline riwayat.',
      en: 'Ticket detail: DocumentHeader with actions that follow the status, Descriptions, the conversation with attachments in CommentThread, two SLAs (response and resolution), the related asset, and a history Timeline.',
    },
    api: [],
  },
  {
    id: 'templates-itga-booking',
    group: 'templates',
    title: { id: 'Pemesanan ruang', en: 'Room booking' },
    description: {
      id: 'Pemesanan ruang rapat dan alat: jadwal seminggu per ruang (jam dalam WIB), form di Drawer dengan cek bentrok, kapasitas, dan fasilitas serta saran ruang kosong, simpan yang menunggu dan memeriksa bentrok lagi, pesan gagal dengan "Coba lagi", pemesanan mingguan, persetujuan Bagian Umum, dan daftar pemesanan saya dengan batal yang bisa diurungkan.',
      en: 'Meeting room and equipment booking: a week schedule per room (times in WIB), a form in a Drawer that checks clashes, capacity and facilities and suggests free rooms, a save that waits and checks for clashes again, failure messages with "Coba lagi", weekly bookings, approval, and a list of my bookings with a cancel that can be undone.',
    },
    api: [],
  },
  {
    id: 'timepicker',
    group: 'dataEntry',
    title: 'TimePicker',
    description: {
      id: "Pilih jam: ketik (08:30, 08.30, 0830) atau pilih dari kolom jam dan menit, dengan langkah menit (mis. 15 atau 30), batas min/max, dan jam yang dinonaktifkan. Nilainya teks 24 jam 'HH:mm' ('HH:mm:ss' dengan detik). TimePicker.RangePicker memilih jam mulai dan selesai, dengan jam selesai selalu setelah jam mulai. Ketikan yang bukan jam, atau di luar min/max, tetap di field dengan pesan di bawahnya. Di kolom: Home/End ke item pertama/terakhir, PageUp/PageDown lompat 5 item.",
      en: "Pick a time of day: type it (08:30, 08.30, 0830) or pick it from hour and minute columns, with minute steps (e.g. 15 or 30), min/max limits, and disabled times. The value is a 24-hour string 'HH:mm' ('HH:mm:ss' with seconds). TimePicker.RangePicker picks a start and an end time, the end always after the start. Typing that is not a time, or is outside min/max, stays in the field with a message under it. In a column: Home/End go to the first/last item, PageUp/PageDown jump 5 items.",
    },
    api: [
      {
        name: 'TimePicker',
        props: [
          ['value / defaultValue', { id: "Jam 24 jam 'HH:mm' ('HH:mm:ss' dengan showSeconds)", en: "24-hour time 'HH:mm' ('HH:mm:ss' with showSeconds)" }, 'string | null', '-'],
          ['onChange', { id: 'Menerima nilai, atau null bila dihapus; timeString = teks jamnya, selalu dengan titik dua ("09:00")', en: 'Receives the value, or null when cleared; timeString = the time as text, always with a colon ("09:00")' }, '(value, timeString) => void', '-'],
          ['showSeconds', { id: 'Tambah kolom detik', en: 'Adds a seconds column' }, 'boolean', 'false'],
          ['use12Hours', { id: 'Teks 12 jam dengan kolom AM/PM; nilainya tetap 24 jam', en: '12-hour text with an AM/PM column; the value stays 24-hour' }, 'boolean', 'false'],
          ['hourStep / minuteStep / secondStep', { id: 'Jarak pilihan di tiap kolom, mis. minuteStep={15}; jam yang diketik dibulatkan ke langkah terdekat', en: 'Spacing of the options in each column, e.g. minuteStep={15}; typed times round to the nearest step' }, 'number', '1'],
          ['min / max', { id: "Jam paling awal / paling akhir yang bisa dipilih (termasuk), 'HH:mm'", en: "Earliest / latest selectable time (inclusive), 'HH:mm'" }, 'string', '-'],
          [
            'disabledTime',
            { id: 'Jam, menit, atau detik yang tidak bisa dipilih, mis. jam istirahat', en: 'Hours, minutes, or seconds that cannot be picked, e.g. a break' },
            '() => { disabledHours?: () => number[], disabledMinutes?: (hour) => number[], disabledSeconds?: (hour, minute) => number[] }',
            '-',
          ],
          ['allowClear', { id: 'Tombol hapus', en: 'Clear button' }, 'boolean', 'true'],
          ['readOnly', { id: 'Nilai tampil, panel tidak terbuka, tidak bisa dihapus', en: 'Shows the value; no panel, no clearing' }, 'boolean', 'false'],
          ['placeholder', { id: 'Teks saat kosong', en: 'Text when empty' }, 'string', "'Select time'"],
          ['id', { id: 'Id isian; Form.Item memberinya', en: 'Id of the input; Form.Item gives one' }, 'string', '-'],
          [
            'variant',
            { id: 'Tampilan: outlined, filled, underlined, borderless. Bisa diatur sekali di Form', en: 'Look: outlined, filled, underlined, borderless. Can be set once on Form' },
            "'outlined' | 'filled' | 'underlined' | 'borderless'",
            "'outlined'",
          ],
          ['size / status / disabled', { id: 'Sama seperti Input', en: 'Same as Input' }, '-', '-'],
          [
            'locale',
            {
              id: 'Teks: placeholder, startPlaceholder, endPlaceholder, selectTime (nama panel), hour, minute, second, period, am, pm, now, ok, clear, separator (":" atau "." di antara jam dan menit; id_ID memakai ".")',
              en: 'Texts: placeholder, startPlaceholder, endPlaceholder, selectTime (panel name), hour, minute, second, period, am, pm, now, ok, clear, separator (":" or "." between hours and minutes; id_ID uses ".")',
            },
            'object',
            "{ placeholder: 'Select time', now: 'Now', ... }",
          ],
          ['renderExtraFooter', { id: 'Isi tambahan di panel, di atas tombol Sekarang / OK, mis. jam kerja', en: 'Extra content in the panel above the Now / OK buttons, e.g. working hours' }, '() => ReactNode', '-'],
          ['popupClassName / popupStyle', { id: 'Sama dengan classNames.popup / styles.popup', en: 'Same as classNames.popup / styles.popup' }, 'string / React.CSSProperties', '-'],
          ...custom('time-picker', ['input', 'suffix', 'clear', 'popup', 'columns', 'column', 'column-title', 'cell', 'extra', 'footer', 'now', 'ok', 'message']),
        ],
      },
      {
        name: 'TimePicker.RangePicker',
        props: [
          ['value / defaultValue', { id: 'Jam mulai dan selesai; bagian yang belum diisi null, keduanya kosong = null', en: 'Start and end time; a part not filled in is null, both empty = null' }, '[string | null, string | null] | null', '-'],
          ['onChange', { id: 'Menerima rentang, atau null bila dihapus', en: 'Receives the range, or null when cleared' }, '(value, timeStrings) => void', '-'],
          ['order', { id: 'Jam selesai harus setelah jam mulai: kolom selesai hanya menawarkan jam sesudahnya, dan jam mulai yang lewat dari jam selesai mengosongkannya', en: 'End must be after start: the end column only offers later times, and a start past the end clears the end' }, 'boolean', 'true'],
          ['placeholder', { id: 'Teks kosong kedua input', en: 'Empty texts of both inputs' }, '[string, string]', "['Start time', 'End time']"],
          ['aria-label / aria-labelledby', { id: 'Nama grup; di dalam Form.Item label yang menamainya', en: 'Name of the group; inside Form.Item the label names it' }, 'string', '-'],
          ['id', { id: 'Id isian jam mulai; Form.Item memberinya', en: 'Id of the start input; Form.Item gives one' }, 'string', '-'],
          ['showSeconds / use12Hours / hourStep / minuteStep / secondStep / min / max / disabledTime / allowClear / readOnly / locale', { id: 'Sama seperti TimePicker', en: 'Same as TimePicker' }, '-', '-'],
          ['size / status / disabled / variant', { id: 'Sama seperti Input', en: 'Same as Input' }, '-', '-'],
          ['renderExtraFooter', { id: 'Isi tambahan di panel kedua jam, di atas tombol Sekarang / OK', en: 'Extra content in the panel of both times, above the Now / OK buttons' }, '() => ReactNode', '-'],
          ['popupClassName / popupStyle', { id: 'Sama dengan classNames.popup / styles.popup', en: 'Same as classNames.popup / styles.popup' }, 'string / React.CSSProperties', '-'],
          ...custom('time-range-picker', ['input', 'separator', 'suffix', 'clear', 'popup', 'columns', 'column', 'column-title', 'cell', 'extra', 'footer', 'now', 'ok', 'message']),
        ],
      },
      {
        name: 'Keyboard',
        props: [
          ['ArrowDown / Enter', { id: 'Buka panel (saat tertutup)', en: 'Open the panel (when closed)' }, '-', '-'],
          ['ArrowUp / ArrowDown', { id: 'Ganti nilai kolom aktif (melewati yang nonaktif)', en: 'Change the active column (skipping disabled ones)' }, '-', '-'],
          ['ArrowLeft / ArrowRight', { id: 'Pindah kolom', en: 'Switch column' }, '-', '-'],
          ['Enter / Esc / Tab', { id: 'Pilih / batal / simpan teks yang diketik lalu pindah', en: 'Pick / cancel / keep the typed text and move on' }, '-', '-'],
        ],
      },
      {
        name: 'parseTime / formatTime / snapTime / isTimeAllowed',
        props: [
          ['parseTime(text, { am, pm })', { id: "Teks ketikan -> detik sejak tengah malam, atau null ('8:30', '08.30', '0830', '8:30 pm')", en: "Typed text -> seconds since midnight, or null ('8:30', '08.30', '0830', '8:30 pm')" }, 'number | null', '-'],
          ['formatTime(seconds, { showSeconds, use12Hours, am, pm })', { id: 'Detik -> teks tampilan', en: 'Seconds -> display text' }, 'string', '-'],
          ['snapTime(seconds, { hourStep, minuteStep, secondStep, showSeconds })', { id: 'Bulatkan ke langkah terdekat (08:53 langkah 15 -> 09:00)', en: 'Round to the nearest step (08:53 with step 15 -> 09:00)' }, 'number', '-'],
          ['isTimeAllowed(value, { min, max, disabledTime, minuteStep, ... })', { id: "Apakah nilai 'HH:mm' valid, sesuai langkah, dan boleh dipilih (untuk validasi di server / form)", en: "Whether an 'HH:mm' value is valid, on step, and allowed (for server / form validation)" }, 'boolean', '-'],
        ],
      },
    ],
  },
  {
    id: 'scheduler',
    group: 'dataDisplay',
    title: 'Scheduler',
    description: {
      id: 'Jadwal per jam untuk sumber daya: ruang rapat, kendaraan, peralatan, atau orang, dalam satu hari atau satu minggu. Klik atau seret slot kosong untuk memesan, klik jadwal untuk membukanya; jadwal yang tumpang tindih ditumpuk dalam lajur, ada garis "sekarang", dan grid bisa dipakai penuh dengan keyboard. Jam ditulis sesuai bahasa (09.00 dalam bahasa Indonesia), jadwal yang bentrok dan statusnya ditulis dengan kata, dan ada keadaan memuat, gagal, dan kosong. Di bawah 640 px (HP, zoom 200 %) jadwal tampil sebagai daftar per sumber daya.',
      en: 'An hour-by-hour schedule of resources: meeting rooms, vehicles, equipment, or people, for a day or a week. Click or drag across free slots to book, click a booking to open it; overlapping bookings stack in lanes, a "now" line shows the time, and the grid works fully with the keyboard. Times follow the language (09.00 in Indonesian), clashes and status are written in words, and there are loading, failed and empty states. Below 640 px (phones, 200 % zoom) the schedule shows as a list per resource.',
    },
    api: [
      {
        name: 'Scheduler',
        props: [
          ['resources', { id: 'Baris jadwal; group mengelompokkan baris dengan judul', en: 'Schedule rows; group groups rows under a heading' }, '{ key, title, description?, group? }[]', '[]'],
          [
            'events',
            {
              id: "Jadwal. start / end: Date atau 'YYYY-MM-DDTHH:mm' (waktu lokal). color: primary, success, warning, danger, info, default, atau warna CSS. status ditulis di jadwal; 'tentative' bergaris putus-putus, 'pending' bertitik, 'cancelled' dicoret dan tidak dianggap bentrok. Jadwal yang tumpang tindih menulis \"Bentrok dengan ...\"; field lain ikut diteruskan",
              en: "Bookings. start / end: Date or 'YYYY-MM-DDTHH:mm' (local time). color: primary, success, warning, danger, info, default, or a CSS color. The status is written in the booking; 'tentative' gets a dashed border, 'pending' a dotted one, 'cancelled' is struck through and never clashes. Overlapping bookings say \"Conflicts with ...\"; other fields are passed along",
            },
            '{ key, resource, start, end, title, color?, status? }[]',
            '[]',
          ],
          ['view / defaultView', { id: 'Tampilan hari (jam ke samping) atau minggu (hari ke samping)', en: 'Day view (hours across) or week view (days across)' }, "'day' | 'week'", "'day'"],
          ['onViewChange', { id: 'Tampilan diganti lewat tombol', en: 'The view was switched with the toolbar' }, '(view) => void', '-'],
          ['views', { id: 'Tampilan yang bisa dipilih; tombol ganti tampil bila lebih dari satu', en: 'Views on offer; the switch shows when there is more than one' }, "('day' | 'week')[]", "['day', 'week']"],
          ['date / defaultDate', { id: 'Hari yang tampil (tampilan minggu: minggu yang memuat hari itu)', en: 'Day shown (week view: the week holding it)' }, "string 'YYYY-MM-DD' | Date", { id: 'hari ini', en: 'today' }],
          ['onDateChange', { id: 'Navigasi sebelumnya / Hari ini / berikutnya', en: 'Previous / Today / next navigation' }, "(date: 'YYYY-MM-DD') => void", '-'],
          ['startHour / endHour', { id: 'Jam kerja yang tampil (endHour 24 = tengah malam)', en: 'Working hours shown (endHour 24 = midnight)' }, 'number', '8 / 17'],
          ['slotMinutes', { id: 'Ukuran slot dalam menit', en: 'Slot size in minutes' }, 'number', '30'],
          ['weekStartsOn / weekDays', { id: 'Hari pertama minggu (1 = Senin) dan jumlah hari (5 = Senin-Jumat)', en: 'First day of the week (1 = Monday) and number of days (5 = Monday-Friday)' }, 'number', '1 / 7'],
          [
            'onSlotClick',
            {
              id: 'Slot kosong diklik, diseret, atau Enter. Tampilan minggu: slot kosong pertama hari itu (setelah sekarang bila hari ini). Waktu lokal, bisa dibandingkan sebagai teks',
              en: 'A free slot was clicked, dragged, or entered. Week view: the first free slot of that day (after now on today). Local times that compare as text',
            },
            "(slot: { resource, start: 'YYYY-MM-DDTHH:mm', end, date: 'YYYY-MM-DD' }) => void",
            '-',
          ],
          ['onEventClick', { id: 'Jadwal diklik; tanpa ini jadwal bukan tombol', en: 'A booking was clicked; without it bookings are not buttons' }, '(event) => void', '-'],
          ['selectable', { id: 'Seret beberapa slot dengan mouse, atau Shift+panah, untuk memilih rentang', en: 'Drag across slots with the mouse, or Shift+arrows, to pick a range' }, 'boolean', 'true'],
          ['slotDisabled', { id: 'Slot yang tidak bisa dipesan, mis. yang sudah lewat: ({ end }) => end <= sekarang', en: 'Slots that cannot be booked, e.g. past ones: ({ end }) => end <= now' }, '(slot) => boolean', '-'],
          [
            'slotDisabledReason',
            { id: 'Alasan slot nonaktif tidak bisa dipesan: dibacakan bersama slot, jadi tooltip, dan tampil saat slot diklik', en: 'Why a disabled slot cannot be booked: read out with the slot, shown as its tooltip and when it is clicked' },
            '(slot) => string | undefined',
            { id: 'locale.unavailable', en: 'locale.unavailable' },
          ],
          ['loading', { id: 'Jadwal sedang dimuat: kerangka di grid, "Memuat jadwal" dibacakan, booking ditunda; toolbar tetap bisa dipakai', en: 'Bookings are loading: placeholders in the grid, "Loading schedule" is read out, booking waits; the toolbar still works' }, 'boolean', 'false'],
          ['error', { id: 'Gagal memuat: true (teks bawaan) atau teks sendiri di tempat grid; fokus di grid pindah ke "Coba lagi"', en: 'Loading failed: true (default text) or own text in place of the grid; focus in the grid moves to "Try again"' }, 'boolean | ReactNode', '-'],
          ['onRetry', { id: 'Dengan error: tombol "Coba lagi" memanggilnya', en: 'With error: the "Try again" button calls it' }, '() => void', '-'],
          ['responsive', { id: 'Di bawah 640 px (HP, zoom 200 %) jadwal tampil sebagai daftar per sumber daya dengan jam, judul, status, dan tombol pesan', en: 'Below 640 px (phones, 200 % zoom) the schedule shows as a list per resource with times, titles, status and a book button' }, 'boolean', 'true'],
          [
            'eventRender',
            { id: 'Isi kustom jadwal; nama lengkap untuk pembaca layar tetap dibuat otomatis', en: 'Custom booking content; the full name for screen readers is still built automatically' },
            "(event, info: { view, resource, start: Date, end: Date }) => ReactNode",
            '-',
          ],
          ['resourceRender', { id: 'Isi kepala baris sumber daya sendiri (mis. foto mobil, kapasitas ruangan)', en: "Own content of a resource's row header (e.g. a vehicle photo, room capacity)" }, '(resource) => ReactNode', '-'],
          [
            'slotClassName',
            { id: 'Class tambahan per slot (tampilan hari) atau sel hari (tampilan minggu), mis. mewarnai jam istirahat', en: 'Extra classes per slot (day view) or day cell (week view), e.g. to tint lunch breaks' },
            "(slot: { resource, start: string, end: string, date: string, view: 'day' | 'week', disabled: boolean }) => string",
            '-',
          ],
          ['now', { id: 'Waktu garis "sekarang"; false menyembunyikan', en: 'Time of the "now" line; false hides it' }, 'Date | string | false', { id: 'waktu saat ini', en: 'the current time' }],
          ['toolbar', { id: 'Baris navigasi dan tombol tampilan', en: 'Navigation and view switch bar' }, 'boolean', 'true'],
          ['title', { id: 'Judul di toolbar', en: 'Title in the toolbar' }, 'ReactNode', { id: 'tanggal / rentang minggu', en: 'the date / week range' }],
          ['extra', { id: 'Isi tambahan di kanan toolbar', en: 'Extra content on the right of the toolbar' }, 'ReactNode', '-'],
          ['slotWidth / dayWidth', { id: 'Lebar minimum slot (tampilan hari) dan kolom hari (tampilan minggu), px; lebih sempit = geser ke samping', en: 'Minimum width of a slot (day view) and a day column (week view), px; narrower = horizontal scroll' }, 'number', '40 / 150'],
          ['laneHeight', { id: 'Tinggi satu lajur jadwal di tampilan hari (px pada ukuran teks bawaan; ikut membesar bersama teks)', en: 'Height of one booking lane in the day view (px at the default text size; grows with the text)' }, 'number', '44'],
          ['resourceWidth', { id: 'Lebar kolom nama (px); di layar sempit paling lebar 34vw', en: 'Width of the name column (px); at most 34vw on narrow screens' }, 'number', '200'],
          ['height', { id: 'Tinggi maksimum; lebih tinggi = gulir dengan judul kolom tetap', en: 'Maximum height; taller = scrolls with sticky column headings' }, 'number | string', '-'],
          [
            'locale',
            {
              id: 'Teks: today, day, week, view, prevDay, nextDay, prevWeek, nextWeek, resource, free, busy, events(n), noResources, status { tentative, pending, confirmed, cancelled }, loading, loadFailed, retry, conflict(names), conflictShort, noEvents, noEventsHint, noBookings, unavailable, noFreeSlot, firstFree(time), book(time), lang (juga format jam)',
              en: 'Texts: today, day, week, view, prevDay, nextDay, prevWeek, nextWeek, resource, free, busy, events(n), noResources, status { tentative, pending, confirmed, cancelled }, loading, loadFailed, retry, conflict(names), conflictShort, noEvents, noEventsHint, noBookings, unavailable, noFreeSlot, firstFree(time), book(time), lang (also the time format)',
            },
            'object',
            '-',
          ],
          ['aria-label', { id: 'Nama grid untuk pembaca layar (default judul)', en: 'Grid name for screen readers (default the title)' }, 'string', '-'],
          ...custom('scheduler', ['toolbar', 'title', 'body', 'header', 'header-cell', 'group', 'row', 'resource', 'slot', 'event', 'now', 'empty', 'state', 'notice', 'agenda']),
        ],
      },
      {
        name: 'Keyboard',
        props: [
          ['Tab', { id: 'Masuk ke grid slot (satu perhentian), lalu ke setiap jadwal', en: 'Into the slot grid (one stop), then to each booking' }, '-', '-'],
          ['Panah / Arrows', { id: 'Atas/bawah = sumber daya, kiri/kanan = slot atau hari', en: 'Up/down = resource, left/right = slot or day' }, '-', '-'],
          ['Home / End', { id: 'Slot pertama / terakhir; dengan Ctrl juga baris pertama / terakhir', en: 'First / last slot; with Ctrl also the first / last row' }, '-', '-'],
          ['Shift + kiri/kanan', { id: 'Tampilan hari: perpanjang rentang; Escape membatalkan', en: 'Day view: extend the range; Escape clears it' }, '-', '-'],
          ['Enter / Space', { id: 'onSlotClick untuk slot atau rentang terpilih', en: 'onSlotClick for the slot or picked range' }, '-', '-'],
        ],
      },
    ],
  },
];

/*
 * Menu pages, grouped by the part of an app you are building.
 * Similar components share one page; each component becomes a section with its own
 * title, examples, and API tables. The menu lists the component names under each page,
 * and old URLs (#/pagination, #/navigation, ...) still open the right page and section.
 */
const byId = Object.fromEntries(entries.map((p) => [p.id, p]));

const section = (id) => ({ id, title: byId[id].title, description: byId[id].description, api: byId[id].api });

/** A menu page holding one or more component sections. */
const page = (id, group, title, description, ids, aliases = []) => ({ id, group, title, description, sections: ids.map(section), aliases });

export const pages = [
  byId.introduction,
  byId['getting-started'],
  byId.frameworks,
  byId['theme-builder'],
  byId['ai-mcp'],
  byId.changelog,

  page('configprovider', 'layout', 'ConfigProvider', byId.configprovider.description, ['configprovider']),

  page(
    'admin-layout',
    'layout',
    { id: 'Kerangka Admin', en: 'Admin Shell' },
    {
      id: 'Kerangka halaman aplikasi admin: AdminLayout sebagai wadah, AppSidebar untuk menu samping, AppHeader untuk navbar atas, NotificationCenter untuk lonceng notifikasi, dan AppFooter.',
      en: 'The admin app page shell: AdminLayout as the frame, AppSidebar for the side menu, AppHeader for the top navbar, NotificationCenter for the notification bell, and AppFooter.',
    },
    ['adminlayout', 'appsidebar', 'appheader', 'notificationcenter']
  ),
  page(
    'grid-space',
    'layout',
    { id: 'Grid & Spasi', en: 'Grid & Space' },
    {
      id: 'Menyusun isi halaman: Row dan Col untuk grid 24 kolom yang responsif, Space untuk jarak antar elemen, Flex untuk baris atau kolom flex dengan jarak, Divider untuk garis pemisah antar bagian, Splitter untuk panel yang batasnya bisa diseret.',
      en: 'Arranging page content: Row and Col for a responsive 24-column grid, Space for gaps between elements, Flex for a flex row or column with a gap, Divider for a line between sections, Splitter for panels with draggable dividers.',
    },
    ['grid', 'space', 'flex', 'divider', 'splitter']
  ),
  page(
    'background',
    'layout',
    'Background',
    {
      id: 'Latar dekoratif untuk halaman login, hero, kartu ringkasan, atau halaman kosong: pola, bintang, gradasi, spotlight, mesh, dan aurora, murni CSS untuk keempat library.',
      en: 'A decorative background for login pages, heroes, summary cards, or empty pages: patterns, stars, gradients, spotlight, mesh and aurora, plain CSS in all four libraries.',
    },
    ['background']
  ),

  page(
    'tabs-menu',
    'navigation',
    { id: 'Tab & Menu', en: 'Tabs & Menus' },
    {
      id: 'Tabs untuk membagi isi dalam satu halaman, Dropdown untuk daftar aksi dari sebuah tombol, CommandPalette untuk mencari perintah dan halaman dengan Ctrl+K.',
      en: 'Tabs to split content within a page, Dropdown for a list of actions from a button, CommandPalette for finding commands and pages with Ctrl+K.',
    },
    ['tabs', 'dropdown', 'commandpalette'],
    ['navigation', 'tabs-dropdown']
  ),
  page(
    'trail-paging',
    'navigation',
    { id: 'Jejak & Halaman', en: 'Trail & Paging' },
    {
      id: 'Menunjukkan posisi pengguna: Breadcrumb untuk lokasi halaman, Pagination untuk berpindah halaman data, Steps untuk tahapan proses.',
      en: 'Showing where the user is: Breadcrumb for the page location, Pagination for moving through data pages, Steps for process stages.',
    },
    ['breadcrumb', 'pagination', 'steps']
  ),
  page(
    'anchor',
    'navigation',
    'Anchor & Affix',
    {
      id: 'Anchor untuk tautan ke bagian-bagian halaman yang panjang, dengan penanda bagian yang sedang dibaca. Affix menahan toolbar atau tombol aksi tetap terlihat saat halaman digulir.',
      en: 'Anchor for links to the sections of a long page, marking the section being read. Affix keeps a toolbar or action buttons in view while the page scrolls.',
    },
    ['anchor', 'affix']
  ),

  page(
    'button',
    'dataEntry',
    { id: 'Tombol', en: 'Button' },
    {
      id: 'Tombol untuk aksi, dan FloatButton untuk aksi yang selalu tersedia di pojok layar (termasuk kembali ke atas).',
      en: 'Buttons for actions, and FloatButton for actions always at hand in a corner of the screen (including back to top).',
    },
    ['button', 'floatbutton']
  ),
  page(
    'form',
    'dataEntry',
    { id: 'Form', en: 'Form' },
    {
      id: 'Form dengan validasi (Form, Form.Item, useForm) dan draft otomatis yang tersimpan di browser, LineItems untuk baris barang PR/PO beserta totalnya, SchemaForm untuk form yang disusun dari schema JSON (form persetujuan baru cukup dikonfigurasi), Upload untuk melampirkan file, ImportWizard untuk mengimpor master data dari file Excel / CSV (petakan kolom, periksa, perbaiki, impor), dan Signature untuk tanda tangan digital.',
      en: 'Forms with validation (Form, Form.Item, useForm) and an automatic draft kept in the browser, LineItems for purchase request / order lines with their totals, SchemaForm for forms built from a JSON schema (a new approval form is configured, not coded), Upload for attaching files, ImportWizard for importing master data from Excel / CSV files (map columns, review, fix, import), and Signature for a digital signature.',
    },
    ['form', 'schemaform', 'lineitems', 'upload', 'importwizard', 'signature']
  ),
  page(
    'text-input',
    'dataEntry',
    { id: 'Isian', en: 'Fields' },
    {
      id: 'Kotak isian untuk teks, angka, uang, kode, dan tanggal: Input (termasuk Password, TextArea, Search), InputNumber, Slider untuk angka atau rentang yang digeser, AutoComplete untuk teks bebas dengan saran, TagInput untuk daftar isian berbentuk chip, InputOTP untuk kode verifikasi, CurrencyInput, DatePicker (termasuk RangePicker dengan preset), serta TimePicker untuk jam (termasuk rentang jam).',
      en: 'Fields for text, numbers, money, codes, and dates: Input (including Password, TextArea, Search), InputNumber, Slider for a number or range you drag, AutoComplete for free text with suggestions, TagInput for a list of entries as chips, InputOTP for verification codes, CurrencyInput, DatePicker (including RangePicker with presets), plus TimePicker for a time of day (including a time range).',
    },
    ['input', 'inputnumber', 'slider', 'autocomplete', 'taginput', 'inputotp', 'currencyinput', 'datepicker', 'timepicker']
  ),
  page(
    'selection',
    'dataEntry',
    { id: 'Pilihan', en: 'Choices' },
    {
      id: 'Komponen untuk memilih dari beberapa opsi: Select (dropdown), Checkbox, Radio, Segmented untuk berpindah tampilan atau periode, Switch, dan Rate untuk penilaian bintang.',
      en: 'Components for choosing between options: Select (dropdown), Checkbox, Radio, Segmented for switching between views or periods, Switch, and Rate for star ratings.',
    },
    ['select', 'checkbox', 'radio', 'segmented', 'switch', 'rate']
  ),
  page(
    'advanced-selection',
    'dataEntry',
    { id: 'Pilihan Lanjutan', en: 'Advanced Choices' },
    {
      id: 'Memilih dari data bertingkat atau daftar panjang: TreeSelect (dropdown berisi pohon), Cascader (pilihan berjenjang, mis. Company → Plant → Gudang), Transfer untuk memindah item antar dua daftar, dan ColorPicker untuk memilih warna.',
      en: 'Choosing from nested data or long lists: TreeSelect (a dropdown holding a tree), Cascader (step-by-step choices, e.g. Company → Plant → Warehouse), Transfer for moving items between two lists, and ColorPicker for picking a color.',
    },
    ['treeselect', 'cascader', 'transfer', 'colorpicker']
  ),

  page(
    'table',
    'dataDisplay',
    { id: 'Tabel & Papan', en: 'Table & Board' },
    {
      id: 'Table untuk data berbaris: urut, filter, paging, grup dengan subtotal, pilihan kolom, ekspor CSV, dan cetak. SelectionBar untuk aksi massal atas baris terpilih. List untuk daftar sederhana tanpa kolom (orang, file, notifikasi) atau grid kartu. FilterBar untuk pencarian dan chip filter di atas daftar. KanbanBoard untuk memantau status dengan kartu yang bisa diseret antar kolom. EditableGrid untuk mengisi banyak baris seperti di spreadsheet (salin-tempel dari Excel, isi ke bawah, undo). Tree untuk data bertingkat yang bisa dibuka-tutup, mis. struktur organisasi atau kategori material.',
      en: 'Table for row data: sorting, filters, paging, groups with subtotals, a column chooser, CSV export, and print. SelectionBar for bulk actions on the selected rows. List for a simple list with no columns (people, files, notifications) or a grid of cards. FilterBar for search and filter chips above a list. KanbanBoard for following statuses with cards dragged between columns. EditableGrid for entering many rows like a spreadsheet (copy and paste from a spreadsheet, fill down, undo). Tree for nested data that opens and closes, e.g. an organization chart or material categories.',
    },
    ['table', 'selectionbar', 'list', 'editablegrid', 'filterbar', 'kanbanboard', 'tree']
  ),
  page(
    'card-statistic',
    'dataDisplay',
    { id: 'Kartu', en: 'Cards' },
    {
      id: 'Wadah konten: Card untuk kotak berjudul, Statistic untuk angka penting (taruh di dalam Card untuk kotak dashboard), Collapse/accordion untuk panel yang bisa dibuka-tutup, Carousel untuk slide yang tampil satu per satu, dan Image untuk gambar dengan pratinjau layar penuh.',
      en: 'Content containers: Card for titled boxes, Statistic for key numbers (put it in a Card for dashboard tiles), Collapse/accordion for panels that open and close, Carousel for slides shown one at a time, and Image for pictures with a full-screen preview.',
    },
    ['card', 'statistic', 'collapse', 'carousel', 'image']
  ),
  page(
    'chart',
    'dataDisplay',
    { id: 'Grafik', en: 'Charts' },
    {
      id: 'Grafik tanpa library tambahan, digambar dengan SVG: Column dan Bar untuk perbandingan, Line dan Area untuk tren, SCurve (kurva S) untuk progres rencana dibanding realisasi, SCurveSchedule untuk time schedule proyek dengan kurva S di atas tabelnya, DualAxes untuk dua ukuran yang berkaitan, Scatter untuk hubungan dua nilai, Pie untuk komposisi, Treemap untuk banyak bagian dari satu keseluruhan, Radar untuk membandingkan beberapa ukuran sekaligus, Funnel untuk tahapan proses, Sankey untuk aliran antar tahap, Waterfall untuk perubahan dari nilai awal ke akhir, Gauge untuk satu nilai terhadap batasnya, Heatmap untuk pola dua kategori atau harian, Tiny untuk grafik mini di kotak Statistic. Warna mengikuti tema dan mode gelap; arahkan kursor atau pakai tombol panah untuk melihat nilainya.',
      en: 'Charts with no extra library, drawn with SVG: Column and Bar for comparisons, Line and Area for trends, SCurve for planned against actual progress, SCurveSchedule for a project time schedule with the S-curve over its table, DualAxes for two related measures, Scatter for the relation between two values, Pie for composition, Treemap for many parts of a whole, Radar for comparing several measures at once, Funnel for process stages, Sankey for flows through stages, Waterfall for the steps from a start to an end amount, Gauge for one value against its limits, Heatmap for patterns over two categories or days, Tiny for small charts in Statistic tiles. Colors follow the theme and dark mode; hover or use the arrow keys to read the values.',
    },
    ['column', 'bar', 'line', 'area', 'scurve', 'scurveschedule', 'dualaxes', 'scatter', 'pie', 'treemap', 'radar', 'funnel', 'sankey', 'waterfall', 'gauge', 'heatmap', 'tiny']
  ),
  page(
    'descriptions-timeline',
    'dataDisplay',
    { id: 'Detail', en: 'Details' },
    {
      id: 'Untuk halaman detail data: Descriptions menampilkan rincian satu data, Timeline menampilkan riwayatnya, ApprovalFlow menampilkan rantai approver-nya, CommentThread untuk diskusi dan riwayat aktivitasnya, DiffViewer menunjukkan apa yang berubah antar revisinya, dan FlowDiagram menampilkan alur yang bercabang.',
      en: 'For record detail pages: Descriptions shows the details of one record, Timeline shows its history, ApprovalFlow shows its chain of approvers, CommentThread holds its discussion and activity log, DiffViewer shows what changed between its revisions, and FlowDiagram shows a route that branches.',
    },
    ['descriptions', 'timeline', 'approvalflow', 'commentthread', 'diffviewer', 'flowdiagram']
  ),
  page(
    'calendar',
    'dataDisplay',
    { id: 'Kalender & Jadwal', en: 'Calendar & Schedule' },
    {
      id: 'Calendar untuk tampilan bulan atau tahun berisi jadwal (pengiriman, jatuh tempo invoice, cuti approver), Gantt untuk rencana kerja dengan durasi, progres, dan ketergantungan antar tugas, dan Scheduler untuk jadwal per jam sumber daya (ruang rapat, kendaraan, peralatan, orang) dalam satu hari atau satu minggu.',
      en: 'Calendar for a month or year view holding schedules (deliveries, invoice due dates, approver leave), Gantt for work plans with durations, progress, and dependencies between tasks, and Scheduler for an hour-by-hour schedule of resources (meeting rooms, vehicles, equipment, people) over a day or a week.',
    },
    ['calendar', 'gantt', 'scheduler']
  ),
  page(
    'documents-labels',
    'dataDisplay',
    { id: 'Dokumen & Label', en: 'Documents & Labels' },
    {
      id: 'Untuk dokumen dan label fisik: DocumentViewer menampilkan pratinjau lampiran (PDF, gambar) di dalam halaman, Watermark memberi tanda tipis berulang di atas dokumen rahasia, QRCode dan Barcode membuat kode yang bisa dipindai untuk nomor dokumen, link, dan label aset.',
      en: 'For documents and physical labels: DocumentViewer previews attachments (PDF, pictures) inside the page, Watermark puts a faint repeated mark over confidential documents, QRCode and Barcode make scannable codes for document numbers, links, and asset labels.',
    },
    ['documentviewer', 'watermark', 'qrcode', 'barcode']
  ),
  page(
    'avatar-badge',
    'dataDisplay',
    'Avatar, Badge & Tag',
    {
      id: 'Avatar menampilkan foto, ikon, atau inisial user; Badge memberi angka atau titik kecil di pojok elemen; Badge.Ribbon memasang pita di pojok kartu; Tag adalah label kecil untuk status atau kategori; SlaBadge menghitung mundur sisa waktu menuju batas layanan.',
      en: "Avatar shows a user's photo, icon, or initials; Badge puts a small number or dot on an element's corner; Badge.Ribbon puts a ribbon on a card's corner; Tag is a small label for a status or category; SlaBadge counts down the time left to a service level deadline.",
    },
    ['avatar', 'badge', 'ribbon', 'tag', 'slabadge']
  ),
  page(
    'typography',
    'dataDisplay',
    { id: 'Tipografi', en: 'Typography' },
    byId.typography.description,
    ['typography']
  ),
  page(
    'codeblock',
    'dataDisplay',
    { id: 'Blok Kode', en: 'Code Block' },
    byId.codeblock.description,
    ['codeblock']
  ),
  page(
    'compare',
    'dataDisplay',
    { id: 'Pembanding', en: 'Compare' },
    byId.compare.description,
    ['compare']
  ),
  page(
    'icon',
    'dataDisplay',
    { id: 'Ikon', en: 'Icons' },
    byId.icon.description,
    ['icon']
  ),

  page(
    'approval-workspace',
    'business',
    { id: 'Approval', en: 'Approval' },
    {
      id: 'Blok siap pakai untuk alur persetujuan dokumen: DocumentHeader untuk kepala halaman dokumen dengan aksi sesuai status, ApprovalInbox untuk daftar dokumen yang menunggu persetujuan, ApprovalMatrix untuk mengatur siapa yang menyetujui per rentang nilai dan jenis dokumen, dan BudgetMeter untuk sisa budget cost center saat menyetujui.',
      en: 'Ready-made blocks for document approval: DocumentHeader for the top of a document page with actions per status, ApprovalInbox for the list of documents waiting for approval, ApprovalMatrix to set who approves per amount band and document type, and BudgetMeter for the cost center budget left while approving.',
    },
    ['documentheader', 'approvalinbox', 'approvalmatrix', 'budgetmeter']
  ),
  page(
    'procurement-control',
    'business',
    { id: 'Kontrol Pembelian', en: 'Procurement Control' },
    {
      id: 'Memeriksa dan mendokumentasikan pembelian: ThreeWayMatch mencocokkan PO, Good Receive, dan invoice; VendorScorecard menilai dan membandingkan vendor; PrintLayout membuat dokumen siap cetak (PO, PR, surat jalan); TaxSummary menghitung PPN, DPP, dan PPh untuk total dokumen; AmountInWords menuliskan nominal dengan huruf (terbilang).',
      en: 'Checking and documenting purchases: ThreeWayMatch matches PO, goods receipt, and invoice; VendorScorecard rates and compares vendors; PrintLayout makes print-ready documents (PO, PR, delivery note); TaxSummary works out PPN (VAT), DPP, and PPh withholding for document totals; AmountInWords writes an amount in words.',
    },
    ['threewaymatch', 'vendorscorecard', 'printlayout', 'taxsummary', 'amountinwords']
  ),
  page(
    'ai',
    'business',
    { id: 'Fitur AI', en: 'AI Features' },
    {
      id: 'Komponen untuk fitur AI di aplikasi bisnis: SmartFilter mengubah kalimat jadi filter, AISummary menampilkan ringkasan dokumen yang mengalir, ExtractReview memeriksa field hasil baca dokumen, dan AISuggestion menampilkan saran nilai di field atau baris. Semuanya tidak memanggil layanan AI sendiri: aplikasi memberikan fungsi atau datanya, jadi bebas memakai model dan server apa pun.',
      en: 'Components for AI features in business apps: SmartFilter turns a sentence into filters, AISummary shows a streaming document summary, ExtractReview checks fields read from a document, and AISuggestion shows suggested values on a field or row. None of them calls an AI service itself: the app passes its own functions or data, so any model and server can be used.',
    },
    ['smartfilter', 'aisummary', 'extractreview', 'aisuggestion']
  ),
  page(
    'mobile',
    'business',
    { id: 'Seluler', en: 'Mobile' },
    {
      id: 'Untuk approver di HP: SwipeAction untuk menyetujui atau menolak dengan menggeser baris atau kartu, BottomSheet untuk panel dari bawah layar dengan titik henti, dan PullToRefresh untuk memuat ulang daftar dengan menariknya ke bawah. Semuanya tetap bisa dipakai dengan mouse dan keyboard.',
      en: 'For approvers on their phones: SwipeAction to approve or reject by swiping a row or card, BottomSheet for a panel from the bottom of the screen with snap points, and PullToRefresh to reload a list by pulling it down. All of them still work with a mouse and the keyboard.',
    },
    ['swipeaction', 'bottomsheet', 'pulltorefresh']
  ),
  page(
    'chat',
    'business',
    { id: 'Chat', en: 'Chat' },
    {
      id: 'Untuk percakapan di dalam aplikasi: Chat sebagai jendela percakapan (pesan, balasan, lampiran, status kirim) dan Conversations sebagai daftar percakapan di sampingnya. Untuk diskusi yang menempel pada satu dokumen dengan riwayat aktivitasnya, pakai CommentThread.',
      en: 'For conversations inside the app: Chat as the conversation window (messages, replies, files, delivery state) and Conversations as the list of chats beside it. For a discussion attached to one document with its activity log, use CommentThread.',
    },
    ['chat', 'conversations']
  ),

  page(
    'status',
    'feedback',
    { id: 'Status', en: 'Status' },
    {
      id: 'Memberi tahu keadaan: Alert untuk pesan penting di halaman, message dan notification untuk pemberitahuan yang hilang sendiri, Progress untuk kemajuan proses, LoadingBar, Spin, dan Skeleton selama data dimuat.',
      en: 'Telling users what is going on: Alert for important messages on the page, message and notification for notices that close by themselves, Progress for how far a process has gone, LoadingBar, Spin, and Skeleton while data loads.',
    },
    ['alert', 'message', 'notification', 'progress', 'loadingbar', 'spin', 'skeleton'],
    ['alert-progress']
  ),
  page(
    'result-empty',
    'feedback',
    { id: 'Hasil & Kosong', en: 'Result & Empty' },
    {
      id: 'Keadaan satu halaman atau bagian: Result untuk hasil proses dan halaman 403/404/500, Empty saat belum ada data.',
      en: 'The state of a page or section: Result for the outcome of an action and 403/404/500 pages, Empty when there is no data yet.',
    },
    ['result', 'empty']
  ),
  page(
    'popups',
    'feedback',
    { id: 'Popup', en: 'Popups' },
    {
      id: 'Gelembung kecil di samping elemen: Tooltip untuk petunjuk singkat, Popover untuk kartu informasi, Popconfirm untuk konfirmasi cepat.',
      en: 'Small bubbles next to an element: Tooltip for short hints, Popover for info cards, Popconfirm for quick confirmations.',
    },
    ['tooltip', 'popover', 'popconfirm']
  ),
  page(
    'modal-drawer',
    'feedback',
    { id: 'Dialog', en: 'Dialogs' },
    {
      id: 'Jendela di atas halaman: Modal untuk dialog dan konfirmasi di tengah layar, ReasonModal untuk konfirmasi yang meminta alasan (tolak/revisi), Drawer untuk panel yang muncul dari tepi layar, Tour untuk panduan langkah demi langkah bagi pengguna baru.',
      en: 'Windows above the page: Modal for dialogs and confirmations in the middle of the screen, ReasonModal for confirmations that ask why (reject / revise), Drawer for panels that slide in from an edge, Tour for a step-by-step guide for new users.',
    },
    ['modal', 'reasonmodal', 'drawer', 'tour']
  ),
  page(
    'templates',
    'templates',
    { id: 'Pembelian', en: 'Purchasing' },
    {
      id: 'Halaman lengkap siap salin untuk divisi pembelian, dibangun hanya dari komponen ESSENTIAL UI: daftar, detail, dan form Purchase Request, Purchase Order, penerimaan barang, perbandingan penawaran vendor, profil vendor, dashboard purchasing, serta pengaturan. Bingkai aplikasi (AdminLayout, header, sidebar) dan data contoh ada di templates-shared, terlihat sebagai tab di Lihat kode.',
      en: 'Complete pages ready to copy for the purchasing division, built only from ESSENTIAL UI components: purchase request list, detail and form, a purchase order, goods receipt, a vendor quotation comparison, a vendor profile, a purchasing dashboard, and settings. The app frame (AdminLayout, header, sidebar) and sample data live in templates-shared, shown as tabs under Show code.',
    },
    ['templates-pr-list', 'templates-pr-detail', 'templates-pr-form', 'templates-po-form', 'templates-goods-receipt', 'templates-rfq-compare', 'templates-vendor-detail', 'templates-dashboard', 'templates-settings']
  ),
  page(
    'templates-common',
    'templates',
    { id: 'Halaman umum', en: 'Common pages' },
    {
      id: 'Halaman yang dipakai hampir semua modul aplikasi bisnis, siap salin dan hanya memakai komponen ESSENTIAL UI: master data, kotak masuk persetujuan, laporan, pengguna dan hak akses, riwayat aktivitas, serta login dan halaman error. Menu dan data contoh ada di templates-common-shared; bingkai aplikasi memakai templates-shared yang sama dengan template lain.',
      en: 'Pages almost every module of a business app needs, ready to copy and built only from ESSENTIAL UI components: master data, an approval inbox, a report, users and permissions, an audit log, and sign-in and error pages. The menu and sample data live in templates-common-shared; the app frame is the same templates-shared as the other templates.',
    },
    ['templates-master-data', 'templates-approval-inbox', 'templates-report', 'templates-roles', 'templates-audit-log', 'templates-auth']
  ),
  page(
    'templates-finance',
    'templates',
    { id: 'Keuangan', en: 'Finance' },
    {
      id: 'Halaman keuangan siap salin, dibangun hanya dari komponen ESSENTIAL UI: form reimbursement karyawan, antrean pembayaran hutang usaha, dan dashboard anggaran. Bingkai aplikasi memakai Shell dari templates-shared dengan menu keuangan di templates-fin-shared, terlihat sebagai tab di Lihat kode.',
      en: 'Ready-to-copy finance pages, built only from ESSENTIAL UI components: an employee reimbursement form, an accounts payable payment queue, and a budget dashboard. The app frame uses the Shell from templates-shared with the finance menu from templates-fin-shared, shown as tabs under Show code.',
    },
    ['templates-fin-reimburse', 'templates-fin-payables', 'templates-fin-budget']
  ),
  page(
    'templates-hr',
    'templates',
    { id: 'SDM', en: 'HR' },
    {
      id: 'Halaman SDM lengkap siap salin, dibangun hanya dari komponen ESSENTIAL UI: daftar pengajuan cuti untuk approver, form pengajuan cuti untuk karyawan, dan dashboard SDM. Bingkai aplikasi memakai Shell dari templates-shared dengan menu SDM di templates-hr-shared/_menu.jsx; data contoh ada di templates-hr-shared/_data.js.',
      en: 'Complete HR pages ready to copy, built only from ESSENTIAL UI components: a leave request list for approvers, a leave request form for employees, and an HR dashboard. The app frame uses the Shell from templates-shared with the HR menu in templates-hr-shared/_menu.jsx; sample data lives in templates-hr-shared/_data.js.',
    },
    ['templates-hr-leave-list', 'templates-hr-leave-form', 'templates-hr-dashboard']
  ),
  page(
    'templates-sales',
    'templates',
    { id: 'Penjualan', en: 'Sales' },
    {
      id: 'Halaman lengkap untuk divisi penjualan, siap salin dan hanya memakai komponen ESSENTIAL UI: pipeline deal, form penawaran harga dengan persetujuan diskon, dan dashboard penjualan. Menu, pengguna, dan data contoh penjualan ada di templates-sales-shared; bingkai aplikasi memakai templates-shared yang sama dengan template lain.',
      en: 'Complete pages for the sales team, ready to copy and built only from ESSENTIAL UI components: a deal pipeline, a quotation form with discount approval, and a sales dashboard. The sales menu, user and sample data live in templates-sales-shared; the app frame is the same templates-shared as the other templates.',
    },
    ['templates-sales-pipeline', 'templates-sales-quotation', 'templates-sales-dashboard']
  ),
  page(
    'templates-warehouse',
    'templates',
    { id: 'Gudang', en: 'Warehouse' },
    {
      id: 'Halaman lengkap siap salin untuk divisi gudang dan persediaan: daftar stok dengan label QR / barcode, stok opname dengan lembar hitung dan persetujuan selisih, serta transfer antar gudang dengan surat jalan. Bingkai aplikasi memakai templates-shared/_shell.jsx; menu, pengguna, dan data contoh gudang ada di templates-wh-shared.',
      en: 'Complete pages ready to copy for the warehouse and inventory team: a stock list with QR / barcode labels, a stock count with a count sheet and variance approval, and a transfer between warehouses with a delivery note. The app frame is templates-shared/_shell.jsx; the warehouse menu, user and sample data live in templates-wh-shared.',
    },
    ['templates-wh-stock', 'templates-wh-opname', 'templates-wh-transfer']
  ),
  page(
    'templates-itga',
    'templates',
    { id: 'IT & GA', en: 'IT & GA' },
    {
      id: 'Halaman lengkap siap salin untuk divisi IT dan Bagian Umum: antrean tiket helpdesk, detail tiket dengan percakapan dan SLA, serta pemesanan ruang rapat dan alat. Memakai bingkai aplikasi yang sama (templates-shared) dengan menu, pengguna, dan data contoh sendiri di templates-itga-shared.',
      en: 'Complete pages ready to copy for the IT and General Affairs teams: a helpdesk ticket queue, a ticket detail with conversation and SLA, and meeting room and equipment booking. They use the same app frame (templates-shared) with their own menu, user and sample data in templates-itga-shared.',
    },
    ['templates-itga-tickets', 'templates-itga-ticket-detail', 'templates-itga-booking']
  ),
];

/** Component names on a page, shown under its menu item so every component is easy to find. */
export const componentsOf = (p) => (p.sections ?? []).map((s) => (typeof s.title === 'string' ? s.title : s.title.en));

/** Finds the page for a URL id: a page id or alias, or the id of a section inside a page. */
export function findPage(id) {
  const found = pages.find((p) => p.id === id || p.aliases?.includes(id));
  if (found) return { page: found };
  const parent = pages.find((p) => p.sections?.some((s) => s.id === id));
  return parent ? { page: parent, sectionId: id } : { page: pages[0] };
}
