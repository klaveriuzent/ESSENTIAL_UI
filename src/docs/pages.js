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
  ['type', { id: 'Warna sesuai arti', en: 'Color by meaning' }, "'secondary' | 'success' | 'warning' | 'danger'", '-'],
  ['disabled', { id: 'Abu-abu dan tidak bisa dipilih', en: 'Greyed out and not selectable' }, 'boolean', 'false'],
  ['strong / italic / underline / delete', { id: 'Tebal / miring / garis bawah / dicoret', en: 'Bold / italic / underlined / struck through' }, 'boolean', 'false'],
  ['mark', { id: 'Diberi warna stabilo', en: 'Highlighted with a marker' }, 'boolean', 'false'],
  ['code', { id: 'Kode sebaris', en: 'Inline code' }, 'boolean', 'false'],
  ['keyboard', { id: 'Tombol keyboard', en: 'A keyboard key' }, 'boolean', 'false'],
  ['copyable', { id: 'Tombol salin setelah teks; lihat tabel TypographyCopyable', en: 'A copy button after the text; see the TypographyCopyable table' }, 'boolean | TypographyCopyable', 'false'],
  ['locale', { id: 'Teks: copy, copied, copyFailed, expand, collapse', en: 'Texts: copy, copied, copyFailed, expand, collapse' }, 'object', '-'],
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
  ['loading', { id: 'Tampilkan indikator muat di atas grafik terakhir', en: 'Show a loading indicator over the last drawing' }, 'boolean', 'false'],
  ['aria-label', { id: 'Nama grafik untuk pembaca layar', en: 'Chart name for screen readers' }, 'string', '-'],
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
          ['loading', { id: 'Tampilkan putaran dan tahan klik', en: 'Show a spinner and block clicks' }, 'boolean', 'false'],
          ['disabled', { id: 'Tombol tidak bisa diklik', en: 'Makes the button unclickable' }, 'boolean', 'false'],
          ['block', { id: 'Lebar penuh', en: 'Full width' }, 'boolean', 'false'],
          ['htmlType', { id: 'Atribut type pada <button>', en: 'The type attribute of <button>' }, "'button' | 'submit' | 'reset'", "'button'"],
          ['href', { id: 'Jadikan link <a>', en: 'Render as an <a> link' }, 'string', '-'],
          ['hold', { id: 'Tekan tahan sebelum onClick jalan, untuk aksi yang sulit dibatalkan: angka (ms, mis. 1000), true (1000 ms), atau objek ButtonHold (lihat tabel di bawah). Isi tombol terisi selama ditahan; dilepas sebelum penuh tidak menjalankan onClick. Bisa dengan pointer atau menahan Enter / Spasi', en: 'Press and hold before onClick runs, for an action that is hard to undo: a number (ms, e.g. 1000), true (1000 ms), or a ButtonHold object (see the table below). A fill grows while held; letting go before it is full does not run onClick. Works with the pointer or by holding Enter / Space' }, 'number | boolean | ButtonHold', '-'],
          ['onClick', { id: 'Dipanggil saat tombol diklik (dengan hold: saat tahanan selesai)', en: 'Called when the button is clicked (with hold: once the hold is complete)' }, '(event) => void', '-'],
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
          ['onFinish', { id: 'Dipanggil dengan semua nilai bila validasi lolos', en: 'Called with all values when validation passes' }, '(values) => void', '-'],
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
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ field, required, email, url, number, len, min, max, pattern, optional }', '-'],
          [
            'draft',
            {
              id: 'Simpan isian yang belum dikirim di browser: nama draft, atau pengaturan (lihat tabel FormDraftConfig). Disimpan sebentar setelah tiap perubahan, ditawarkan kembali saat form dibuka lagi, dan dihapus setelah submit berhasil atau reset. Teks pemberitahuannya diatur lewat locale FormDraft di ConfigProvider',
              en: 'Keep unsent values in the browser: the name of the draft, or settings (see the FormDraftConfig table). Saved a short while after each change, offered back when the form opens again, and cleared after a successful submit or a reset. The notice texts are set through the FormDraft locale on ConfigProvider',
            },
            'string | FormDraftConfig',
            '-',
          ],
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
          ['exclude', { id: 'Field yang tidak pernah disimpan (password, lampiran); file dan fungsi memang tidak pernah disimpan', en: 'Fields never saved (passwords, attachments); files and functions are never saved anyway' }, 'string[]', '-'],
          ['onRestore / onDiscard / onSave', { id: 'Draft diisi ke form / dibuang dari pemberitahuan / disimpan', en: 'The draft was filled into the form / thrown away from the notice / saved' }, '(values) => void / () => void / (savedAt) => void', '-'],
        ],
      },
      {
        name: 'Form.DraftStatus',
        props: [['className / style', { id: 'Baris singkat "Menyimpan draft..." lalu "Draft tersimpan 10.32" untuk form yang punya draft; taruh mis. di samping tombol submit', en: 'A short line "Saving draft..." then "Draft saved 10:32" for a form with a draft; put it e.g. next to the submit button' }, 'string / React.CSSProperties', '-']],
      },
      {
        name: 'Form.Item',
        props: [
          ['name', { id: 'Nama field di nilai form', en: 'Field name in the form values' }, 'string', '-'],
          ['label', { id: 'Label field', en: 'Field label' }, 'ReactNode', '-'],
          ['rules', { id: 'Aturan validasi', en: 'Validation rules' }, 'Rule[]', '-'],
          ['required', { id: 'Tampilkan * tanpa rule required', en: 'Show * without a required rule' }, 'boolean', '-'],
          ['valuePropName', { id: "Nama prop nilai anak; 'checked' untuk Checkbox/Switch", en: "Child's value prop; 'checked' for Checkbox/Switch" }, 'string', "'value'"],
          ['trigger', { id: 'Nama event perubahan nilai pada anak', en: "Child's change event prop" }, 'string', "'onChange'"],
          ['getValueFromEvent', { id: 'Cara sendiri membaca nilai dari argumen event perubahan', en: "Your own way to read the value from the change event's arguments" }, '(...args) => any', '-'],
          ['extra', { id: 'Petunjuk di bawah field', en: 'Hint below the field' }, 'ReactNode', '-'],
          ['help', { id: 'Teks di bawah field, menggantikan pesan error', en: 'Text below the field, replaces error messages' }, 'ReactNode', '-'],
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
          ['submit', { id: 'Kirim form (validasi lalu onFinish)', en: 'Submit (validate, then onFinish)' }, '() => Promise<void>', '-'],
        ],
      },
    ],
  },
  {
    id: 'input',
    group: 'dataEntry',
    title: 'Input',
    description: {
      id: 'Kotak isian teks, termasuk Input.Password, Input.TextArea, dan Input.Search.',
      en: "A text field, including Input.Password, Input.TextArea, and Input.Search.",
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
          ['status', { id: 'Warna status', en: 'Status color' }, "'error' | 'warning'", '-'],
          [
            'variant',
            {
              id: 'Tampilan: outlined, filled (latar abu, jadi putih saat fokus), underlined (garis bawah saja), borderless. Bisa diatur sekali di Form',
              en: 'Look: outlined, filled (grey background, white when focused), underlined (bottom line only), borderless. Can be set once on Form',
            },
            "'outlined' | 'filled' | 'underlined' | 'borderless'",
            "'outlined'",
          ],
          ['prefix / suffix', { id: 'Ikon/teks di dalam kotak', en: 'Icon/text inside the box' }, 'ReactNode', '-'],
          ['addonBefore / addonAfter', { id: 'Kotak abu-abu di luar', en: 'Grey boxes outside' }, 'ReactNode', '-'],
          ['allowClear', { id: 'Tombol hapus isi; { clearIcon } mengganti ikonnya', en: 'Clear button; { clearIcon } replaces its icon' }, 'boolean | { clearIcon: ReactNode }', 'false'],
          ['maxLength / showCount', { id: 'Batas & hitungan karakter', en: 'Character limit & count' }, 'number / boolean', '-'],
          ['disabled', { id: 'Nonaktif', en: 'Disabled' }, 'boolean', 'false'],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ clear, search, showPassword, hidePassword }', '-'],
          ['name / autoComplete / aria-* / ...', { id: 'Prop lain diteruskan ke elemen <input>', en: 'Other props go to the <input> element' }, '-', '-'],
          ...custom('input', ['box', 'input', 'prefix', 'suffix', 'clear', 'count', 'addon-before', 'addon-after']),
          ['classNames.box', { id: 'Kotak bergaris. Tanpa addon, kotak ini adalah elemen terluar, jadi box dan root jatuh di elemen yang sama', en: 'The bordered box. Without addons it is the outer element, so box and root land on the same element' }, 'string', '-'],
        ],
      },
      {
        name: 'Input.TextArea',
        props: [
          ['rows', { id: 'Jumlah baris', en: 'Number of rows' }, 'number', '4'],
          ['autoSize', { id: 'Tinggi mengikuti isi; { minRows, maxRows } membatasi jumlah baris (lebih dari maxRows bisa di-scroll)', en: 'Height follows the content; { minRows, maxRows } limits the rows (beyond maxRows it scrolls)' }, 'boolean | { minRows?, maxRows? }', 'false'],
          ['maxLength / showCount', { id: 'Batas & hitungan karakter', en: 'Character limit & count' }, 'number / boolean', '-'],
          ...custom('textarea', ['textarea', 'count']),
          ['...', { id: 'Props lain sama seperti Input (value / defaultValue, onChange, size, status, variant, disabled)', en: 'Other props same as Input (value / defaultValue, onChange, size, status, variant, disabled)' }, '-', '-'],
        ],
      },
      {
        name: 'Input.Search',
        props: [
          ['onSearch', { id: 'Dipanggil saat Enter atau tombol cari diklik', en: 'Called on Enter or search button click' }, '(value, e) => void', '-'],
          ['enterButton', { id: 'Tombol biru di kanan; isi teks untuk labelnya', en: 'Blue button on the right; pass text for its label' }, 'boolean | ReactNode', 'false'],
          ['loading', { id: 'Ikon putar', en: 'Spinner icon' }, 'boolean', 'false'],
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
          ['min / max', { id: 'Batas nilai', en: 'Value limits' }, 'number', '-'],
          ['step', { id: 'Kenaikan tombol & panah keyboard', en: 'Increment of buttons & arrow keys' }, 'number', '1'],
          ['precision', { id: 'Jumlah desimal', en: 'Decimal places' }, 'number', '-'],
          ['controls', { id: 'Tampilkan tombol langkah', en: 'Show the step buttons' }, 'boolean', 'true'],
          [
            'controlsLayout',
            {
              id: 'sides: tombol − / + selalu terlihat di kedua sisi, angka di tengah; stacked: tombol ▲▼ kecil di kanan, muncul saat kursor di atasnya',
              en: 'sides: − / + buttons always visible at both ends, the number centered; stacked: small ▲▼ buttons at the right, shown on hover',
            },
            "'sides' | 'stacked'",
            "'sides'",
          ],
          ['prefix', { id: 'Teks/ikon di dalam kotak', en: 'Text/icon inside the box' }, 'ReactNode', '-'],
          ['addonBefore / addonAfter', { id: 'Kotak abu-abu di luar', en: 'Grey boxes outside' }, 'ReactNode', '-'],
          ['size / status / disabled', { id: 'Sama seperti Input', en: 'Same as Input' }, '-', '-'],
          ['formatter', { id: 'Teks yang tampil saat kotak tidak sedang diketik, mis. titik ribuan atau satuan; saat diketik angka polos yang tampil', en: 'Text shown while the field is not being typed in, e.g. thousands dots or a unit; while typing the plain number shows' }, '(text: string) => string', '-'],
          ['parser', { id: 'Membaca teks ketikan kembali menjadi angka; pasangkan dengan formatter bila teksnya berisi selain angka', en: 'Reads typed text back into a number; pair it with formatter when the text holds more than digits' }, '(text: string) => string | number', '-'],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ increase, decrease }', '-'],
          ...custom('input-number', ['box', 'input', 'prefix', 'decrease', 'increase', 'controls', 'addon-before', 'addon-after']),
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
          ['disabled', { id: 'Nonaktif; bisa diatur sekali di Form', en: 'Disabled; can be set once on Form' }, 'boolean', 'false'],
          ['aria-label', { id: 'Nama untuk pembaca layar; range: satu teks atau [awal, akhir]', en: 'Name for screen readers; range: one text or [start, end]' }, 'string | [string, string]', '-'],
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
      id: 'Pilihan dropdown dengan pencarian, pilihan ganda, dan daftar berkolom untuk memilih dari master data.',
      en: "A dropdown with search, multiple selection, and a column list for picking from master data.",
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
          ['allowClear', { id: 'Tombol hapus pilihan', en: 'Clear button' }, 'boolean', 'false'],
          ['placeholder', { id: 'Teks petunjuk', en: 'Placeholder text' }, 'ReactNode', '-'],
          ['loading', { id: 'Ikon putar', en: 'Spinner icon' }, 'boolean', 'false'],
          ['notFoundContent', { id: 'Teks saat tidak ada pilihan', en: 'Text when nothing matches' }, 'ReactNode', "'No data'"],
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
          ...custom('select', ['value', 'placeholder', 'tag', 'search', 'arrow', 'clear', 'popup', 'header', 'list', 'group', 'option', 'empty']),
          ['size / status / disabled', { id: 'Sama seperti Input', en: 'Same as Input' }, '-', '-'],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ notFound, clear, remove }', '-'],
          ['aria-label', { id: 'Nama untuk pembaca layar bila tidak ada label (di dalam Form.Item label dipakai otomatis)', en: 'Name for screen readers when there is no label (inside a Form.Item its label is used)' }, 'string', '-'],
          ['aria-labelledby', { id: 'Id elemen yang menamai field', en: 'Id of the element that names the field' }, 'string', '-'],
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
          ['children', { id: 'Label', en: 'Label' }, 'ReactNode', '-'],
          ...custom('checkbox', ['control', 'indicator', 'label']),
        ],
      },
      {
        name: 'Checkbox.Group',
        props: [
          ['options', { id: 'Daftar pilihan', en: 'Options' }, '(string | { label, value, disabled? })[]', '[]'],
          ['value / defaultValue', { id: 'Nilai yang dicentang', en: 'Checked values' }, 'any[]', '[]'],
          ['onChange', { id: 'Menerima array nilai', en: 'Receives the array of values' }, '(checkedValues) => void', '-'],
          ['disabled', { id: 'Nonaktifkan semua', en: 'Disable all' }, 'boolean', 'false'],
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
          ['options', { id: 'Daftar pilihan', en: 'Options' }, '(string | { label, value, disabled? })[]', '-'],
          ['value / defaultValue', { id: 'Nilai terpilih', en: 'Selected value' }, 'any', '-'],
          ['onChange', { id: 'e.target.value berisi nilai terpilih', en: 'e.target.value holds the selected value' }, '(e) => void', '-'],
          ['optionType', { id: "'button' = segmen dalam satu jalur abu", en: "'button' = segments of one grey track" }, "'default' | 'button'", "'default'"],
          ['buttonStyle', { id: 'Segmen terpilih: putih terangkat (outline) atau primary (solid)', en: 'Chosen segment: raised white (outline) or primary (solid)' }, "'outline' | 'solid'", "'outline'"],
          ['size', { id: 'Ukuran (gaya tombol)', en: 'Size (button style)' }, "'large' | 'middle' | 'small'", "'middle'"],
          ['disabled', { id: 'Nonaktifkan semua', en: 'Disable all' }, 'boolean', 'false'],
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
          ['onChange', { id: 'Dipanggil saat berubah', en: 'Called on change' }, '(checked, e) => void', '-'],
          ['size', { id: 'Ukuran', en: 'Size' }, "'default' | 'small'", "'default'"],
          ['loading', { id: 'Ikon putar & tidak bisa diklik', en: 'Spinner & not clickable' }, 'boolean', 'false'],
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
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ on, off }', '-'],
          ...custom('switch', ['label', 'thumb', 'option']),
          ['aria-label', { id: 'Nama untuk pembaca layar bila tidak ada label (di dalam Form.Item label dipakai otomatis)', en: 'Name for screen readers when there is no label (inside a Form.Item its label is used)' }, 'string', '-'],
        ],
      },
    ],
  },
  {
    id: 'datepicker',
    group: 'dataEntry',
    title: 'DatePicker',
    description: {
      id: "Pilih tanggal, minggu, bulan, atau jam. Tanggal memakai panel kalender sendiri; minggu, bulan, dan jam memakai input bawaan browser. Nilainya berupa teks biasa ('YYYY-MM-DD').",
      en: "Pick a date, week, month, or time. Dates use their own calendar panel; week, month, and time use the browser's input. Values are plain strings ('YYYY-MM-DD').",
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
          ['min / max', { id: 'Batas nilai yang bisa dipilih', en: 'Selectable range' }, 'string', '-'],
          ['allowClear', { id: 'Tombol hapus', en: 'Clear button' }, 'boolean', 'true'],
          ['placeholder', { id: 'Teks saat kosong', en: 'Text when empty' }, 'string', "'Select date'"],
          [
            'locale',
            {
              id: "Teks panel kalender: placeholder, today, months (12 nama), weekdays (Minggu dulu), prevMonth/nextMonth/prevYear/nextYear",
              en: 'Calendar panel texts: placeholder, today, months (12 names), weekdays (Sunday first), prevMonth/nextMonth/prevYear/nextYear',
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
          ...custom('date-picker', ['input', 'suffix', 'clear', 'popup', 'header', 'body', 'weekday', 'cell', 'extra', 'footer']),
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
              id: "Pilihan cepat di kiri panel. true = Hari ini, 7 & 30 hari terakhir, Bulan ini, Bulan lalu, Kuartal ini, Tahun ini. Atau daftar nama bawaan ('today', 'yesterday', 'last7Days', 'last30Days', 'thisWeek', 'lastWeek', 'thisMonth', 'lastMonth', 'thisQuarter', 'lastQuarter', 'thisYear', 'lastYear') dan { label, value }; minggu dihitung Senin sampai Minggu",
              en: "Quick ranges on the panel's left. true = Today, Last 7 & 30 days, This month, Last month, This quarter, This year. Or a list of built-in names ('today', 'yesterday', 'last7Days', 'last30Days', 'thisWeek', 'lastWeek', 'thisMonth', 'lastMonth', 'thisQuarter', 'lastQuarter', 'thisYear', 'lastYear') and { label, value }; weeks run Monday to Sunday",
            },
            'true | (string | { label, value: [start, end] | (today: Date) => [start, end] })[]',
            '-',
          ],
          ['placeholder', { id: 'Teks kosong kedua input', en: 'Empty texts of both inputs' }, '[string, string]', "['Start date', 'End date']"],
          ['min / max / allowClear', { id: 'Sama seperti DatePicker', en: 'Same as DatePicker' }, '-', '-'],
          ['locale', { id: 'Teks: placeholder, months, weekdays, presets (label per nama), days(n), pickEnd', en: 'Texts: placeholders, months, weekdays, presets (label per name), days(n), pickEnd' }, 'object', '-'],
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
          ...custom('range-picker', ['input', 'separator', 'suffix', 'clear', 'popup', 'presets', 'preset', 'panel', 'header', 'body', 'weekday', 'cell', 'extra', 'footer']),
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
          ['alt', { id: 'Teks alternatif gambar', en: 'Image alt text' }, 'string', "''"],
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
          ['onClose', { id: 'Saat ditutup; e.preventDefault() membatalkan', en: 'On close; e.preventDefault() cancels it' }, '(e) => void', '-'],
          ['shape', { id: 'Bentuk sudut; round = ujung membulat penuh seperti kapsul', en: 'Corner shape; round = fully rounded ends, like a pill' }, "'default' | 'round'", "'default'"],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ close }', '-'],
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
          ['hoverable', { id: 'Efek saat kursor di atas kartu', en: 'Effect when the pointer is over the card' }, 'boolean', 'false'],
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
          ['onReload', { id: 'Tombol reload; bila mengembalikan Promise, isi menampilkan placeholder sampai selesai', en: 'Reload button; when it returns a Promise, the body shows the placeholder until it settles' }, '() => void | Promise', '-'],
          ['onClose', { id: 'Tombol close; e.preventDefault() membatalkan', en: 'Close button; e.preventDefault() cancels it' }, '(e) => void', '-'],
          ['toolLabels', { id: 'Nama tombol untuk pembaca layar', en: 'Screen reader names of the buttons' }, '{ collapse, expand, maximize, restore, reload, close }', '-'],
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
          ['groupSeparator', { id: 'Pemisah ribuan', en: 'Thousands separator' }, 'string', "','"],
          ['decimalSeparator', { id: 'Pemisah desimal', en: 'Decimal separator' }, 'string', "'.'"],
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
          ...custom('statistic', ['icon', 'body', 'title', 'value', 'prefix', 'suffix', 'trend']),
        ],
      },
      {
        name: 'Statistic.Countdown',
        props: [
          ['value', { id: 'Deadline', en: 'The deadline' }, 'Date | string | number', '-'],
          ['format', { id: 'D (hari), H/HH, m/mm, s/ss, SSS dan [teks]; satuan yang tidak ada ikut ke satuan di bawahnya', en: 'D (days), H/HH, m/mm, s/ss, SSS and [text]; a missing unit folds into the next smaller one' }, 'string', "'HH:mm:ss'"],
          ['onFinish', { id: 'Sekali, saat mencapai nol', en: 'Once, at zero' }, '() => void', '-'],
          ['onChange', { id: 'Setiap detik, dengan sisa ms', en: 'Every tick, with the ms left' }, '(remaining) => void', '-'],
          ['title / prefix / suffix / valueStyle / variant / icon / color / trend / loading', { id: 'Sama seperti Statistic', en: 'Same as Statistic' }, '-', '-'],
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
          ['xField', { id: 'Field kategori (sumbu x)', en: 'Category field (x axis)' }, 'string', '-'],
          ['yField', { id: 'Field nilai (sumbu y)', en: 'Value field (y axis)' }, 'string', '-'],
          ['colorField', { id: 'Field pemisah seri; seriesField juga diterima', en: 'Field that splits rows into series; seriesField is accepted too' }, 'string', '-'],
          ['stack', { id: 'Tumpuk seri; tanpa ini seri berdampingan', en: 'Stack the series; otherwise they sit side by side' }, 'boolean', 'false'],
          ['label', { id: 'Angka di atas batang (atau total tumpukan) bila muat', en: 'Value above each column (or stack total) when it fits' }, 'boolean', 'false'],
          ['maxColumnWidth', { id: 'Lebar batang maksimum (px)', en: 'Maximum column width (px)' }, 'number', '24'],
          barAxisRow('yAxis'),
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
          barAxisRow('xAxis'),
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
          ['stack', { id: 'Tumpuk seri; tiap garis duduk di atas garis di bawahnya, nilai kosong dihitung 0', en: 'Stack the series; each line sits on the one below, missing values count as 0' }, 'boolean', 'false'],
          ['areaOpacity', { id: 'Kepekatan arsiran (dengan area)', en: 'Fill opacity (with area)' }, 'number', '0.2 / 0.12'],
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
          ['stack', { id: 'Tumpuk seri; nilai kosong dihitung 0', en: 'Stack the series; missing values count as 0' }, 'boolean', 'false'],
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
          ['point', { id: 'Titik di setiap nilai (jari-jari yang disorot selalu menampilkannya)', en: 'Dot on every value (the hovered spoke always shows them)' }, 'boolean', 'false'],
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
          ['today', { id: 'Periode garis hari ini, atau false', en: 'Period of the today line, or false' }, 'string | false', { id: 'periode terakhir yang ada realisasinya', en: 'the last period with an actual' }],
          ['tolerance', { id: 'Selisih sekecil ini (0.01 = 1%) masih dianggap sesuai rencana', en: 'A gap this small (0.01 = 1%) still counts as on track' }, 'number', '0.01'],
          ['summary', { id: 'Baris ringkasan di atas grafik: realisasi, rencana, dan status', en: 'Summary line above the chart: actual, plan and status' }, 'boolean', 'true'],
          ['locale', { id: 'Teks: plan, actual, today, gap, ahead(gap), behind(gap), onTrack', en: 'Texts: plan, actual, today, gap, ahead(gap), behind(gap), onTrack' }, 'object', '-'],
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
          ['onItemsChange', { id: 'Dipanggil dengan items yang sudah diubah setelah tiap perubahan (berikan kembali sebagai items untuk menyimpannya)', en: 'Called with the changed items after each edit (pass them back as items to keep them)' }, '(items: ScheduleItem[]) => void', '-'],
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
            '{ no, name, weight, value, duration, durationUnit, period(n), planPerPeriod, planCumulative, actualPerPeriod, actualCumulative, deviation, plan, actual, today, export, sheet, chartTitle, expandAll, collapseAll, progress, level: { ok, warning, critical }, forecast, finish(date), late(amount), early(amount), baseline, baselineCumulative, weightTotal(total), plannedValue, earnedValue, actualCost, spiHint, cpiHint, estimate, overBudget, underBudget, edit(name), startPeriod, endPeriod, progressAt, save, cancel, editHint, legend, summary, zoom, zoomIn, zoomOut, zoomReset(percent), zoomFit }',
            '-',
          ],
          ...custom('s-curve-schedule', ['bar', 'summary', 'legend', 'legend-item', 'scroll', 'table', 'head', 'row', 'cell', 'foot', 'curve', 'tooltip']),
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
          ['label', { id: 'Persentase di dalam irisan yang cukup lebar', en: 'Percentage inside slices wide enough for it' }, 'boolean', 'true'],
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
          ['aria-label', { id: 'Nama untuk pembaca layar; bawaan jenis grafik dan nilai terakhir', en: 'Name for screen readers; default: the chart type and the last value' }, 'string', '-'],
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
      id: 'Isian uang yang langsung terformat saat diketik (Rp 1.250.000) dan mengembalikan angka mentah. Bawaan mengikuti Rupiah; pemisah dan desimal bisa diatur.',
      en: 'A money field that formats as you type (Rp 1.250.000) and hands back the plain number. Defaults follow rupiah; separators and decimals can be changed.',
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
          ['min / max', { id: 'Batas nilai, diterapkan saat isian ditinggalkan', en: 'Value limits, applied when the field loses focus' }, 'number', '-'],
          ['allowNegative', { id: 'Boleh bernilai minus', en: 'Allow negative values' }, 'boolean', 'false'],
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
              id: 'Mode record: field yang dibandingkan, berurutan. render memformat nilai (mis. Rupiah), isEqual untuk cara banding sendiri. Tanpa ini semua key dipakai',
              en: 'Record mode: the fields to compare, in order. render formats a value (e.g. currency), isEqual compares your own way. Without it every key is used',
            },
            '{ key, label?, render?, isEqual? }[]',
            '-',
          ],
          ['hideUnchanged', { id: 'Mode record: tampilkan hanya field yang berubah', en: 'Record mode: list only the changed fields' }, 'boolean', 'false'],
          ['splitView', { id: 'Mode teks: lama dan baru berdampingan; false = satu kolom', en: 'Text mode: old and new side by side; false = one column' }, 'boolean', 'true'],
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
          ['locale', { id: 'Teks: before, after, field, noChanges, unchanged(n), unchangedFields(n), added, removed, changed, tooLarge (catatan bila teks terlalu besar untuk dibandingkan per baris)', en: 'Texts: before, after, field, noChanges, unchanged(n), unchangedFields(n), added, removed, changed, tooLarge (note shown when the texts are too large to compare line by line)' }, 'object', '-'],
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
          ['controls', { id: 'Tombol zoom dan fit di pojok', en: 'Zoom and fit buttons in the corner' }, 'boolean', 'true'],
          ['aria-label', { id: 'Nama diagram untuk pembaca layar (langkah juga dibacakan sebagai daftar)', en: 'Diagram name for screen readers (the steps are also read as a list)' }, 'string', "'Steps'"],
          ['locale', { id: 'Teks tombol', en: 'Button texts' }, '{ zoomIn, zoomOut, fit, steps, addStep, addAfter, undo, redo, remove, newStep, duplicate, disconnect, addToGroup, newGroup, removeFromGroup, editGroup, groupColor, ungroup, groupTitle, groupDescription, colors, close, editLabel, label, issueCount, noIssues, issueUnlinked, issueOpenOutput, issueUnreachable, issueNoEnd, copy, cut, paste, selectAll, tidy, addHere, addNote, editNote, notePlaceholder, minimap, copyItems, duplicateItems, deleteItems }', '-'],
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
      id: 'Papan berkolom dengan kartu yang bisa diseret antar kolom dan diurutkan, mis. PR yang bergerak dari Draft ke Submitted, Approved, lalu Ordered. Gaya kolom dan kartu dipilih terpisah, bisa memakai swimlane atau tata letak daftar, dan bisa dipakai dengan mouse, layar sentuh, maupun keyboard.',
      en: 'A board of columns with cards that can be dragged between columns and reordered, e.g. requests moving from Draft to Submitted, Approved, and Ordered. Column and card styles are chosen apart, it can use swimlanes or a list layout, and it works with a mouse, touch, and the keyboard.',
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
          ['onChange', { id: 'Setelah kartu dipindah, dengan array baru', en: 'After a card moved, with the new array' }, '(items, { item, from, to, fromLane?, toLane?, index }) => void', '-'],
          ['canMove', { id: 'Kembalikan false untuk menolak perpindahan', en: 'Return false to refuse a move' }, '(item, from, to, { fromLane, toLane }) => boolean', '-'],
          ['rowKey / columnField', { id: 'Nama field kunci dan kolom', en: 'Key and column field names' }, 'string', "'key' / 'column'"],
          ['lanes / laneField', { id: 'Swimlane: satu baris per lane; kartu menyimpan lane-nya di laneField', en: 'Swimlanes: one row per lane; cards keep their lane in laneField' }, "{ key, title, color? }[] / string", "- / 'lane'"],
          ['layout', { id: 'board = kolom berdampingan, list = kolom bertumpuk sebagai kelompok (layar sempit)', en: 'board = columns side by side, list = columns stacked as groups (narrow screens)' }, "'board' | 'list'", "'board'"],
          ['variant', { id: 'Gaya kolom: filled, outlined, colored, minimal', en: 'Column style: filled, outlined, colored, minimal' }, "'filled' | 'outlined' | 'colored' | 'minimal'", "'filled'"],
          ['cardVariant', { id: 'Gaya kartu, dipilih terpisah dari kolom: elevated, outlined, filled, accent (strip tebal berwarna)', en: 'Card style, chosen apart from the columns: elevated, outlined, filled, accent (thick colored stripe)' }, "'elevated' | 'outlined' | 'filled' | 'accent'", "'elevated'"],
          ['size', { id: 'small = kartu dan teks lebih rapat', en: 'small = tighter cards and text' }, "'default' | 'small'", "'default'"],
          ['colorField', { id: 'Field item berisi warna untuk strip di kiri kartu (mis. prioritas)', en: "Item field holding a color for a stripe on the card's left (e.g. priority)" }, 'string', "'color'"],
          ['collapsible', { id: 'Kolom (dan baris swimlane) bisa dilipat; kolom terlipat tetap menerima kartu', en: 'Columns (and swimlane rows) fold; a folded column still takes cards' }, 'boolean', 'false'],
          ['collapsedColumns / defaultCollapsedColumns / onCollapse', { id: 'Kolom yang terlipat (terkontrol / awal) dan event-nya', en: 'Folded columns (controlled / initial) and its event' }, 'string[] / (keys) => void', '[]'],
          ['onAddItem', { id: 'Menampilkan "+ Add card" di bawah setiap kolom / sel', en: 'Shows "+ Add card" at the bottom of every column / cell' }, '(column, lane) => void', '-'],
          ['itemRender', { id: 'Isi kartu sendiri (menggantikan field bawaan). Seret, tombol keyboard dan klik tetap jalan di kartunya', en: 'Own card content (replaces the built-in fields). Dragging, keys and clicks keep working on the card' }, '(item, info: { column, lane }) => ReactNode', '-'],
          ['columnHeaderRender', { id: 'Judul kolom sendiri (menggantikan judul, titik warna dan jumlah); columnExtra dan tombol lipat tetap ada', en: 'Own column title (replaces the title, color dot and count); columnExtra and the fold button stay' }, '(column, count, items) => ReactNode', '-'],
          ['onItemClick', { id: 'Saat kartu diklik atau disentuh (bukan diseret), atau Enter ditekan pada kartu yang terfokus. Spasi tetap mengangkat kartu untuk dipindah dengan panah', en: 'When a card is clicked or tapped (not dragged), or Enter is pressed on a focused card. Space still picks the card up to move it with the arrow keys' }, '(item) => void', '-'],
          ['columnExtra', { id: 'Isi di kanan judul kolom, mis. total', en: 'Content at the right of a column title, e.g. a total' }, '(column, items) => ReactNode', '-'],
          ['columnWidth', { id: "'auto' = kolom berbagi lebar papan (minimal 12rem, lalu di-scroll); atau lebar tetap", en: "'auto' = columns share the board's width (at least 12rem, then it scrolls); or a fixed width" }, "'auto' | number | string", "'auto'"],
          ['height', { id: 'Tinggi maksimum daftar kartu (lalu di-scroll)', en: 'Max height of the card lists (they scroll beyond it)' }, 'number | string', '-'],
          ['disabled', { id: 'Tidak bisa diseret', en: 'No dragging' }, 'boolean', 'false'],
          ['locale', { id: 'Teks, termasuk pengumuman untuk pembaca layar', en: 'Texts, incl. screen reader announcements' }, 'object', '-'],
          ...custom('kanban-board', ['column', 'column-header', 'column-title', 'count', 'wip', 'list', 'card', 'add', 'empty', 'lane', 'lane-header', 'folded']),
        ],
      },
    ],
  },
  {
    id: 'signature',
    group: 'dataEntry',
    title: 'Signature',
    description: {
      id: 'Tanda tangan digital dengan mouse, jari, atau pena, mis. saat menyetujui PR atau menerima barang. Nilainya gambar PNG (data URL) sehingga bisa langsung dikirim ke server, dan bisa dipakai di dalam Form.Item. Latarnya selalu putih dengan tinta gelap, juga di mode gelap, supaya hasilnya rapi saat dicetak.',
      en: 'A digital signature drawn with a mouse, finger, or pen, e.g. when approving a request or receiving goods. The value is a PNG image (data URL) that can go to the server as is, and it works inside Form.Item. The pad is always white with dark ink, also in dark mode, so the result prints well.',
    },
    api: [
      {
        name: 'Signature',
        props: [
          ['value / defaultValue', { id: 'Gambar PNG (data URL); tanda tangan lama tampil sebagai gambar', en: 'PNG image (data URL); an earlier signature shows as an image' }, 'string | null', 'null'],
          ['onChange', { id: 'Setelah setiap goresan; null setelah dihapus', en: 'After every stroke; null after clearing' }, '(dataUrl) => void', '-'],
          ['height', { id: 'Tinggi dalam px (lebar mengikuti wadah)', en: 'Height in px (the width follows the container)' }, 'number', '160'],
          ['penColor / strokeWidth', { id: 'Warna dan tebal tinta', en: 'Ink color and width' }, 'string / number', "'#1f2937' / 2.5"],
          ['placeholder', { id: 'Teks di area kosong', en: 'Text on the empty pad' }, 'ReactNode', "'Sign here'"],
          ['allowClear', { id: 'Tombol hapus', en: 'Clear button' }, 'boolean', 'true'],
          ['disabled / readOnly', { id: 'Tidak bisa digambari', en: 'Cannot be drawn on' }, 'boolean', 'false'],
          ['status', { id: 'Garis merah / kuning (otomatis di dalam Form.Item)', en: 'Red / yellow border (set automatically inside Form.Item)' }, "'error' | 'warning'", '-'],
          ['locale', { id: 'Teks tombol dan label pembaca layar', en: 'Button texts and screen reader label' }, '{ clear, undo, label }', '-'],
          ...custom('signature', ['canvas', 'line', 'placeholder', 'toolbar', 'undo', 'clear']),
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
          ['layout', { id: 'auto: bertumpuk (satu blok per baris) bila lebar wadah di bawah 560px, selain itu tabel; table / stacked memaksa salah satunya. Di tabel kolom barang minimal 240px dan nama panjang turun baris', en: 'auto: stacked (one block per line) when the container is under 560px wide, else a table; table / stacked force one of them. In the table the item column keeps at least 240px and long names wrap' }, "'auto' | 'table' | 'stacked'", "'auto'"],
          ['onTotalsChange', { id: 'Dipanggil saat angka total berubah', en: 'Called when the totals change' }, '({ subtotal, discount, tax, total }) => void', '-'],
          [
            'columns',
            {
              id: 'Kolom tambahan per baris, tampil sebelum kolom jumlah (bertumpuk: di bawah harga). Tanpa render: kotak isian teks saat bisa diedit, selain itu nilainya. render menggambar isi sendiri dan bisa mengubah baris lewat update',
              en: 'Extra fields per line, shown before the amount (stacked: under the price). Without render: a text input while editable, else the value. render draws your own content and can change the line through update',
            },
            '{ key?: string; dataIndex: string; title: ReactNode; width?: number; align?: string; render?: ((value, line, info: { update, editable, index }) => ReactNode) }[]',
            '-',
          ],
          [
            'summaryRender',
            { id: 'Ringkasan sendiri di bawah baris barang, menggantikan baris subtotal, pajak, dan total bawaan', en: 'Your own summary under the lines, in place of the built-in subtotal, tax and total rows' },
            '(totals: { subtotal, discount, tax, total }, info: { lines, money }) => ReactNode',
            '-',
          ],
          ['locale', { id: 'Ganti teks bawaan (judul kolom, tombol, label total)', en: 'Override built-in texts (column titles, buttons, total labels)' }, 'object', '-'],
          ...custom('line-items', ['table', 'row', 'cell', 'summary', 'summary-row', 'total', 'add', 'empty']),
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
          ['orientation', { id: 'Arah susunan', en: 'Layout direction' }, "'vertical' | 'horizontal'", "'vertical'"],
          ['locale', { id: 'Label status', en: 'Status labels' }, '{ approved, rejected, revision, pending, waiting, skipped }', '-'],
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
            '(step, info: { index, status, label, color, last, avatar, statusTag }) => ReactNode',
            '-',
          ],
          ...custom('approval-flow', ['step', 'connector', 'avatar', 'badge', 'title', 'time', 'name', 'description', 'status', 'note']),
        ],
      },
      {
        name: 'ApprovalItem',
        props: [
          ['title', { id: 'Nama level, mis. "Department head"', en: 'Level name, e.g. "Department head"' }, 'ReactNode', '-'],
          ['approver', { id: 'Yang memutuskan; avatar = URL gambar (tanpa itu: inisial bergradien)', en: 'Who decides; avatar = image URL (otherwise initials on a gradient)' }, '{ name, avatar?, description? }', '-'],
          [
            'status',
            {
              id: 'Keputusan. Kosong: level sebelum yang pertama belum diputuskan dianggap approved, level itu pending, sisanya waiting',
              en: 'The decision. Left out: levels before the first undecided one count as approved, that one as pending, the rest as waiting',
            },
            "'approved' | 'rejected' | 'revision' | 'pending' | 'waiting' | 'skipped'",
            '-',
          ],
          ['time', { id: 'Waktu keputusan', en: 'When it was decided' }, 'ReactNode', '-'],
          ['comment', { id: 'Catatan approver', en: "The approver's note" }, 'ReactNode', '-'],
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
              id: 'Menerima gabungan alasan dan catatan; mengembalikan Promise membuat tombol OK loading sampai selesai',
              en: 'Receives the reasons and note joined; returning a Promise keeps the OK button loading until it settles',
            },
            '(reason, { reasons, note }) => void | Promise',
            '-',
          ],
          ['onCancel', { id: 'Saat dibatalkan', en: 'On cancel' }, '() => void', '-'],
          ['okText / danger', { id: 'Teks tombol OK; danger = tombol merah (tolak)', en: 'OK button text; danger = red button (reject)' }, 'ReactNode / boolean', "'OK' / false"],
          ['maxLength', { id: 'Batas panjang catatan', en: 'Note length limit' }, 'number', '500'],
          ['locale', { id: 'Ganti teks bawaan', en: 'Override built-in texts' }, '{ quickReasons, note, placeholder, required, cancel }', '-'],
          ['...', { id: 'Props lain sama seperti Modal (width, centered, closable, footer, zIndex, ...)', en: 'Other props same as Modal (width, centered, closable, footer, zIndex, ...)' }, '-', '-'],
          ['className / style', { id: 'Class / style tambahan di panel dialog; class Anda menang atas class bawaan untuk properti yang sama', en: 'Extra class / style on the dialog panel; your classes win over the built-in ones for the same property' }, 'string / React.CSSProperties', '-'],
          [
            'classNames / styles',
            {
              id: 'Class / style per bagian. Bagian dialog diteruskan ke Modal: root (panel), mask, wrapper, header, title, close, body, footer (data-slot="modal-<bagian>"). Bagian sendiri: description, reasons, reasons-label, reason (tombol alasan), label, note (kotak catatan), error (data-slot="reason-modal-<bagian>")',
              en: 'Class / style per part. Dialog parts are passed to the Modal: root (the panel), mask, wrapper, header, title, close, body, footer (data-slot="modal-<part>"). Own parts: description, reasons, reasons-label, reason (a reason button), label, note (the note box), error (data-slot="reason-modal-<part>")',
            },
            "Partial<Record<'root' | 'mask' | 'wrapper' | 'header' | 'title' | 'close' | 'body' | 'footer' | 'description' | 'reasons' | 'reasons-label' | 'reason' | 'label' | 'note' | 'error', string>> / Partial<Record<'root' | 'mask' | 'wrapper' | 'header' | 'title' | 'close' | 'body' | 'footer' | 'description' | 'reasons' | 'reasons-label' | 'reason' | 'label' | 'note' | 'error', React.CSSProperties>>",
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
          ['onHiddenColumnsChange', { id: 'Saat kolom disembunyikan / ditampilkan', en: 'When columns are hidden / shown' }, '(hiddenKeys) => void', '-'],
          ['exportable', { id: "Tombol unduh semua baris yang tersaring dan terurut. formats: ['csv'] (bawaan), ['xlsx'], atau keduanya (jadi menu). Excel menyimpan angka dan tanggal sebagai angka dan tanggal sungguhan, header tebal dan dibekukan; sheetName memberi nama sheet. separator ';' untuk CSV di Excel berbahasa Indonesia", en: "Button that downloads every filtered, sorted row. formats: ['csv'] (default), ['xlsx'], or both (a menu). Excel keeps numbers and dates as real numbers and dates, with a bold, frozen header; sheetName names the sheet. separator ';' for CSV in Excel set to Indonesian" }, "boolean | { filename?, formats?: ('csv' | 'xlsx')[], sheetName?, separator? }", 'false'],
          ['printable', { id: 'Tombol cetak baris yang sama sebagai tabel polos', en: 'Button that prints the same rows as a plain table' }, 'boolean | { title? }', 'false'],
          [
            'variant',
            { id: 'filled: header berlatar abu lembut; clean: header tanpa latar. Keduanya memakai judul kecil kapital dengan garis bawah tegas', en: 'filled: a soft grey header band; clean: a header without a fill. Both use small uppercase titles with a firm line under them' },
            "'filled' | 'clean'",
            "'filled'",
          ],
          ['loading', { id: 'Tampilkan indikator muat', en: 'Show a loading indicator' }, 'boolean', 'false'],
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
          ['onRow', { id: 'Props tambahan untuk tiap baris, mis. onClick, onDoubleClick, className, style', en: 'Extra props for each row, e.g. onClick, onDoubleClick, className, style' }, '(record, index) => object', '-'],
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
          ...custom('table', ['title', 'toolbar', 'selection-bar', 'container', 'scroll', 'table', 'thead', 'header-row', 'header-cell', 'filter-row', 'filter-cell', 'sorter', 'filter', 'tbody', 'row', 'cell', 'selection', 'expand', 'expanded-row', 'expanded-cell', 'group-row', 'subtotal-row', 'empty', 'summary', 'footer', 'pagination', 'loading']),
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
          ['showTotal', { id: 'Teks jumlah data', en: 'Item count text' }, '(total, [from, to]) => ReactNode', '-'],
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
          ['getCheckboxProps', { id: 'Mis. nonaktifkan baris tertentu', en: 'E.g. disable some rows' }, '(record) => { disabled? }', '-'],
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
          ['selectAll', { id: '"Pilih semua N" di bilah memilih semua baris di semua halaman (baris yang checkbox-nya nonaktif tidak ikut)', en: '"Select all N" in the bar picks every row of every page (rows with a disabled checkbox stay out)' }, 'boolean', 'true'],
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
          ['filterConfirm / filterReset', { id: 'Tombol menu filter', en: 'Filter menu buttons' }, 'string', "'OK' / 'Reset'"],
          ['filterTitle / filterOperator', { id: 'Nama tombol filter dan pilihan operator untuk pembaca layar', en: 'Name of the filter button and the operator select for screen readers' }, 'string', "'Filter' / 'Operator'"],
          ['itemsPerPage', { id: 'Teks di pilihan jumlah baris', en: 'Page size select text' }, 'string', "'/ page'"],
          ['prevPage / nextPage', { id: 'Label tombol halaman', en: 'Page button labels' }, 'string', '-'],
          ['expand / collapse', { id: 'Label tombol buka/tutup baris', en: 'Expand / collapse button labels' }, 'string', "'Expand row' / 'Collapse row'"],
          ['selectAll / selectRow', { id: 'Nama checkbox pilih semua / pilih baris untuk pembaca layar', en: 'Name of the select-all / select-row checkbox for screen readers' }, 'string', "'Select all rows on this page' / 'Select row'"],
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
          ['onCancel', { id: 'Tombol Cancel, ×, klik di luar, atau Esc', en: 'Cancel, ×, outside click, or Esc' }, '(e) => void', '-'],
          ['okText / cancelText', { id: 'Teks tombol', en: 'Button texts' }, 'ReactNode', "'OK' / 'Cancel'"],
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
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ okText, cancelText, close }', '-'],
          ...custom('modal', ['mask', 'wrapper', 'header', 'title', 'close', 'body', 'footer']),
          ['(root)', { id: 'Untuk Modal, root dan className / style mengenai panel dialog (role="dialog"); wrapper adalah kotak gulir di sekeliling panel', en: 'For Modal, root and className / style target the dialog panel (role="dialog"); wrapper is the scroll box around the panel' }, '-', '-'],
        ],
      },
      {
        name: 'Modal.confirm / info / success / warning / error',
        props: [
          ['title / content', { id: 'Judul dan isi', en: 'Title and content' }, 'ReactNode', '-'],
          ['onOk', { id: 'Bila mengembalikan Promise, tombol OK berputar sampai selesai', en: 'If it returns a Promise, OK spins until it settles' }, '() => void | Promise', '-'],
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
          ['onClose', { id: 'Tombol ×, klik di luar, atau Esc', en: '×, outside click, or Esc' }, '(e) => void', '-'],
          ['placement', { id: 'Sisi munculnya', en: 'Edge it slides in from' }, "'right' | 'left' | 'top' | 'bottom'", "'right'"],
          ['size', { id: 'default 378px, large 736px', en: 'default 378px, large 736px' }, "'default' | 'large'", "'default'"],
          ['width / height', { id: 'Ukuran sendiri (kiri/kanan pakai width, atas/bawah pakai height)', en: 'Custom size (left/right use width, top/bottom use height)' }, 'number | string', '-'],
          ['extra', { id: 'Tombol di kanan judul', en: 'Buttons on the right of the title' }, 'ReactNode', '-'],
          ['footer', { id: 'Bagian bawah', en: 'Bottom section' }, 'ReactNode', '-'],
          ['closable', { id: 'Tampilkan tombol ×', en: 'Show the × button' }, 'boolean', 'true'],
          ['closeIcon', { id: 'Ganti ikon ×; false atau null menyembunyikan tombolnya', en: 'Replaces the × icon; false or null hides the button' }, 'ReactNode | false', '-'],
          ['mask / maskClosable', { id: 'Lapisan gelap & klik di luar menutup', en: 'Dark mask & outside click closes' }, 'boolean', 'true'],
          ['keyboard', { id: 'Esc menutup drawer', en: 'Esc closes it' }, 'boolean', 'true'],
          ['destroyOnHidden', { id: 'Hapus isi saat tertutup (destroyOnClose juga bisa)', en: 'Unmount content when closed (destroyOnClose works too)' }, 'boolean', 'false'],
          ['afterOpenChange', { id: 'Setelah animasi buka/tutup selesai', en: 'After the open/close animation' }, '(open) => void', '-'],
          ['drawerRender', { id: 'Membungkus panel drawer', en: 'Wraps the drawer panel' }, '(node) => ReactNode', '-'],
          ['zIndex', { id: 'Lapisan tampilan', en: 'Stacking order' }, 'number', '1000'],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ close }', '-'],
          ...custom('drawer', ['mask', 'header', 'close', 'title', 'extra', 'body', 'footer']),
          ['(root)', { id: 'Untuk Drawer, root dan className / style mengenai panel drawer (role="dialog")', en: 'For Drawer, root and className / style target the drawer panel (role="dialog")' }, '-', '-'],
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
              id: 'Tampilkan LoadingBar di paling atas jendela, mis. selama data halaman dimuat setelah pindah menu (tampilkan Skeleton di isi halaman)',
              en: "Shows a LoadingBar along the top of the window, e.g. while a page's data loads after navigation (show Skeleton in the content)",
            },
            'boolean',
            'false',
          ],
          ['children', { id: 'Isi halaman', en: 'Page content' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ skipLink }', '-'],
          ...custom('admin-layout', ['skip-link', 'body', 'main', 'page-header', 'title', 'breadcrumb', 'content', 'backdrop']),
        ],
      },
      {
        name: 'AppFooter',
        props: [
          ['children', { id: 'Isi kiri, mis. copyright', en: 'Left content, e.g. copyright' }, 'ReactNode', '-'],
          ['extra', { id: 'Isi kanan, disembunyikan di layar sangat kecil', en: 'Right content, hidden on very small screens' }, 'ReactNode', '-'],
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
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ menu }', '-'],
          ...custom('app-sidebar', ['brand', 'logo', 'title', 'menu', 'menu-item', 'icon', 'label', 'extra', 'arrow', 'submenu', 'group', 'group-title', 'divider']),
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
          ['href', { id: 'Alamat link; tanpa href, klik tidak berpindah halaman', en: 'Link URL; without it, clicking does not navigate' }, 'string', '-'],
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
          ['menuItems', { id: 'Link di kiri (disembunyikan di layar kecil)', en: 'Links on the left (hidden on small screens)' }, '{ key, label, href?, onClick? }[]', '[]'],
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
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ toggleSidebar, toggleFullscreen }', '-'],
          ...custom('app-header', ['bar', 'toggle', 'menu', 'menu-item', 'actions', 'action', 'user', 'sub']),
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
          ['badge', { id: 'Props Badge, mis. { count: 5 } atau { dot: true }', en: 'Badge props, e.g. { count: 5 } or { dot: true }' }, 'BadgeProps', '-'],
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
          ['danger', { id: 'Warna merah, mis. untuk Sign out', en: 'Red color, e.g. for Sign out' }, 'boolean', 'false'],
          ['disabled', { id: 'Tidak bisa diklik', en: 'Cannot be clicked' }, 'boolean', 'false'],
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
      id: 'Daftar link ke bagian-bagian halaman yang panjang ("Di halaman ini"): bagian yang sedang dibaca ditandai saat halaman digulir, dan klik link menggulir ke bagiannya dengan halus. Untuk form panjang, halaman detail, kebijakan, atau halaman bantuan. Vertikal di samping isi atau horizontal di atasnya.',
      en: 'Links to the sections of a long page ("On this page"): the section being read is marked while the page scrolls, and a click scrolls smoothly to its section. For long forms, detail pages, policies, or help pages. Vertical beside the content or horizontal above it.',
    },
    api: [
      {
        name: 'Anchor',
        props: [
          ['items', { id: 'Link: href "#id" bagian di halaman ini, title, children untuk sub-link. Href lain (mis. "/bantuan") tetap jadi link biasa', en: 'Links: href "#id" of a section on this page, title, children for sub-links. Other hrefs (e.g. "/help") stay plain links' }, '{ key?, href, title, children? }[]', '-'],
          ['direction', { id: 'vertical = daftar dengan garis di kiri, di samping isi; horizontal = satu baris di atas isi (tanpa sub-link)', en: 'vertical = a list with a rail on the left, beside the content; horizontal = one row above the content (no sub-links)' }, "'vertical' | 'horizontal'", "'vertical'"],
          ['affix', { id: 'Tetap terlihat saat halaman digulir (position: sticky)', en: 'Stays in view while the page scrolls (position: sticky)' }, 'boolean', 'true'],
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
          ['replace', { id: 'Mengganti entri riwayat browser, bukan menambah', en: 'Replace the browser history entry instead of adding one' }, 'boolean', 'false'],
          ['updateHash', { id: 'Menulis link ke alamat halaman. Matikan untuk aplikasi yang router-nya memakai hash (#/halaman)', en: 'Write the link to the address bar. Turn off for apps whose router uses the hash (#/page)' }, 'boolean', 'true'],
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
          ['onEdit', { id: 'editable-card: tombol + atau × diklik', en: 'editable-card: + or × clicked' }, "(key, 'add' | 'remove') => void", '-'],
          ['hideAdd', { id: 'Sembunyikan tombol +', en: 'Hide the + button' }, 'boolean', 'false'],
          ['destroyOnHidden', { id: 'Hapus isi tab yang tidak aktif (default: tab yang pernah dibuka tetap tersimpan); destroyInactiveTabPane juga bisa', en: 'Unmount inactive panes (default: visited panes stay mounted); destroyInactiveTabPane works too' }, 'boolean', 'false'],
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
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ close, tab, add }', '-'],
          ...custom('tabs', ['nav', 'list', 'item', 'tab', 'indicator', 'extra', 'add', 'remove', 'panels', 'panel']),
          [
            '(parts)',
            {
              id: 'nav = seluruh bar tab, list = deretan tab (role="tablist"), item = kotak satu tab beserta tombol ×, tab = tombol tab, panels = wadah semua panel. Tab aktif dan kotaknya bertanda aria-selected / data-active, jadi class seperti aria-selected:text-danger atau data-active:bg-page langsung berlaku',
              en: 'nav = the whole tab bar, list = the row of tabs (role="tablist"), item = the box of one tab with its × button, tab = the tab button, panels = the holder of all panels. The active tab and its box carry aria-selected / data-active, so classes like aria-selected:text-danger or data-active:bg-page just work',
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
          ['disabled', { id: 'Tab tidak bisa dipilih', en: 'Tab cannot be selected' }, 'boolean', 'false'],
          ['closable', { id: 'editable-card: tampilkan ×', en: 'editable-card: show ×' }, 'boolean', 'true'],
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
          ['trigger', { id: 'Cara membuka', en: 'How it opens' }, "('hover' | 'click' | 'contextMenu')[]", "['hover']"],
          ['placement', { id: 'Posisi menu; pindah otomatis bila tidak muat', en: 'Menu position; flips when it does not fit' }, "'bottomLeft' | 'bottom' | 'bottomRight' | 'topLeft' | 'top' | 'topRight'", "'bottomLeft'"],
          ['arrow', { id: 'Panah kecil ke arah tombol', en: 'Small pointer to the trigger' }, 'boolean', 'false'],
          ['open / onOpenChange', { id: 'Status terbuka (controlled)', en: 'Open state (controlled)' }, 'boolean / (open) => void', '-'],
          ['popupRender', { id: 'Bungkus atau ganti isi menu (dropdownRender juga bisa)', en: 'Wrap or replace the menu (dropdownRender works too)' }, '(menuNode) => ReactNode', '-'],
          ['disabled', { id: 'Nonaktif', en: 'Disabled' }, 'boolean', 'false'],
          ['popupClassName', { id: 'Class untuk kotak menu yang muncul (sama dengan classNames.popup)', en: 'Class for the popup box (same as classNames.popup)' }, 'string', '-'],
          ...custom('dropdown', ['popup', 'arrow', 'menu', 'item', 'label', 'extra', 'divider', 'group', 'group-title']),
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
          ['danger / disabled', { id: 'Merah / tidak bisa diklik', en: 'Red / not clickable' }, 'boolean', 'false'],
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
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ label }', '-'],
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
          ['menu', { id: 'Menu dropdown halaman sejenis (bentuk menu Dropdown)', en: 'Dropdown menu of sibling pages (Dropdown menu shape)' }, '{ items, onClick? }', '-'],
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
          ['showQuickJumper', { id: 'Kotak "Go to" untuk lompat halaman', en: '"Go to" box to jump to a page' }, 'boolean', 'false'],
          ['showTotal', { id: 'Teks jumlah data', en: 'Item count text' }, '(total, [from, to]) => ReactNode', '-'],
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
          ['locale', { id: 'Ganti teks bawaan', en: 'Override built-in texts' }, '{ itemsPerPage, jumpTo, prevPage, nextPage, prevText, nextText, pageOf }', '-'],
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
          ['color', { id: 'Nama warna tema atau warna CSS', en: 'Theme color name or any CSS color' }, 'string', '-'],
          ['arrow', { id: 'Tampilkan panah', en: 'Show the arrow' }, 'boolean', 'true'],
          ['mouseEnterDelay / mouseLeaveDelay', { id: 'Jeda muncul / hilang (detik)', en: 'Show / hide delay (seconds)' }, 'number', '0.1'],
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
          ['trigger', { id: 'Cara membuka', en: 'How it opens' }, "'hover' | 'focus' | 'click' | array", "'hover'"],
          ['placement / open / onOpenChange / arrow / mouseEnterDelay / mouseLeaveDelay', { id: 'Sama seperti Tooltip', en: 'Same as Tooltip' }, '-', '-'],
          ...custom('popover', ['arrow', 'title', 'content']),
          ['popupClassName / popupStyle', { id: 'Nama lain untuk className / style: keduanya mengenai kartu yang muncul (juga classNames.popup)', en: 'Other names for className / style: both style the popup card (so does classNames.popup)' }, 'string / React.CSSProperties', '-'],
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
          ['onConfirm', { id: 'OK diklik; Promise = tombol berputar sampai selesai', en: 'OK clicked; a Promise spins the button until it settles' }, '(e) => void | Promise', '-'],
          ['onCancel', { id: 'Cancel diklik', en: 'Cancel clicked' }, '(e) => void', '-'],
          ['okText / cancelText', { id: 'Teks tombol', en: 'Button texts' }, 'ReactNode', "'OK' / 'Cancel'"],
          ['okType', { id: 'Jenis tombol OK', en: 'OK button type' }, 'ButtonType', "'primary'"],
          ['okButtonProps / cancelButtonProps', { id: 'Props tambahan tombol, mis. { danger: true }', en: 'Extra button props, e.g. { danger: true }' }, 'ButtonProps', '-'],
          ['icon', { id: 'Ikon di depan judul; null menyembunyikannya', en: 'Icon before the title; null hides it' }, 'ReactNode', '<CircleAlert />'],
          ['showCancel', { id: 'Tampilkan tombol Cancel', en: 'Show the Cancel button' }, 'boolean', 'true'],
          ['placement', { id: 'Posisi', en: 'Placement' }, 'string', "'top'"],
          ['arrow', { id: 'Tampilkan panah', en: 'Show the arrow' }, 'boolean', 'true'],
          ['open / onOpenChange', { id: 'Status terbuka (controlled)', en: 'Open state (controlled)' }, 'boolean / (open) => void', '-'],
          ['disabled', { id: 'Klik tidak membuka konfirmasi', en: 'Clicking does not open it' }, 'boolean', 'false'],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ okText, cancelText }', '-'],
          ...custom('popconfirm', ['arrow', 'body', 'icon', 'title', 'description', 'buttons']),
          ['popupClassName / popupStyle', { id: 'Nama lain untuk className / style: keduanya mengenai kotak konfirmasi (juga classNames.popup)', en: 'Other names for className / style: both style the confirmation box (so does classNames.popup)' }, 'string / React.CSSProperties', '-'],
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
            { id: 'false = tambah tanpa upload; Upload.LIST_IGNORE = abaikan file; Promise ditolak = batal', en: 'false = add without uploading; Upload.LIST_IGNORE = drop the file; rejected Promise = skip' },
            '(file, fileList) => boolean | Promise | LIST_IGNORE',
            '-',
          ],
          ['accept', { id: 'Jenis file yang boleh, mis. ".pdf,image/*"', en: 'Allowed file types, e.g. ".pdf,image/*"' }, 'string', '-'],
          ['multiple', { id: 'Boleh pilih beberapa file', en: 'Allow several files' }, 'boolean', 'false'],
          ['maxCount', { id: 'Batas jumlah file; 1 = file baru menggantikan', en: 'Max files; 1 = a new file replaces the old one' }, 'number', '-'],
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
              id: 'Baris file buatan sendiri. originNode adalah baris bawaan (bisa ditaruh di dalamnya), actions.remove / actions.preview menjalankan hapus / pratinjau',
              en: 'Your own row per file. originNode is the built-in row (you can place it inside yours), actions.remove / actions.preview run remove / preview',
            },
            '(originNode: ReactNode, file: UploadFile, fileList: UploadFile[], actions: { remove: () => void, preview: () => void }) => ReactNode',
            '-',
          ],
          ['onRemove', { id: 'Kembalikan false untuk membatalkan hapus', en: 'Return false to keep the file' }, '(file) => boolean | void', '-'],
          ['onPreview', { id: 'Klik nama / tombol pratinjau', en: 'Name or preview button clicked' }, '(file) => void', '-'],
          ['name / data / headers / withCredentials', { id: 'Pengaturan request bawaan', en: 'Built-in request settings' }, '-', "name: 'file'"],
          ['method', { id: 'Metode HTTP request bawaan', en: 'HTTP method of the built-in request' }, 'string', "'post'"],
          ['disabled', { id: 'Nonaktif', en: 'Disabled' }, 'boolean', 'false'],
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ remove, preview }', '-'],
          ...custom('upload', ['trigger', 'list', 'item', 'item-icon', 'item-name', 'item-actions', 'item-action', 'progress']),
        ],
      },
      {
        name: 'UploadFile',
        props: [
          ['uid / name', { id: 'Penanda unik dan nama file', en: 'Unique id and file name' }, 'string', '-'],
          ['status', { id: 'Status upload', en: 'Upload status' }, "'uploading' | 'done' | 'error'", '-'],
          ['percent', { id: 'Progres 0-100', en: 'Progress 0-100' }, 'number', '-'],
          ['url / thumbUrl', { id: 'Link file / gambar kecil', en: 'File link / thumbnail' }, 'string', '-'],
          ['response / error', { id: 'Balasan server / error', en: 'Server response / error' }, 'any', '-'],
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
          ['onChange', { id: 'Membuat langkah bisa diklik', en: 'Makes the steps clickable' }, '(current) => void', '-'],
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
          ['stepLabel', { id: 'Keterangan di atas judul pada type bar', en: 'Caption above each title in the bar type' }, '(n) => ReactNode', '(n) => `Step ${n}`'],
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
              id: 'Berpindah sendiri. dotDuration: titik aktif terisi seiring waktu. Berhenti sementara saat disorot, difokus dengan keyboard, digeser, tab di latar belakang, atau bila pengguna memilih kurangi gerakan',
              en: 'Move on by itself. dotDuration: the active dot fills as the time runs. Pauses while hovered, keyboard-focused, dragged, in a background tab, or when the user prefers reduced motion',
            },
            'boolean | { dotDuration?: boolean }',
            'false',
          ],
          ['autoplaySpeed', { id: 'Lama tiap slide dengan autoplay (ms)', en: 'Time per slide with autoplay (ms)' }, 'number', '3000'],
          ['speed', { id: 'Lama animasi geser / pudar (ms)', en: 'Slide / fade animation time (ms)' }, 'number', '500'],
          ['effect', { id: 'Geser ke samping atau memudar', en: 'Slide sideways or fade' }, "'scrollx' | 'fade'", "'scrollx'"],
          ['dots', { id: 'Titik untuk melompat ke slide', en: 'Dots to jump to a slide' }, 'boolean', 'true'],
          ['dotPlacement', { id: 'Posisi titik', en: 'Dot position' }, "'bottom' | 'top'", "'bottom'"],
          ['arrows', { id: 'Tombol sebelumnya / berikutnya di kedua sisi', en: 'Previous / next buttons on both sides' }, 'boolean', 'false'],
          ['infinite', { id: 'Setelah slide terakhir kembali ke yang pertama', en: 'After the last slide comes the first' }, 'boolean', 'true'],
          ['initialSlide', { id: 'Slide pertama yang tampil', en: 'Slide shown first' }, 'number', '0'],
          ['draggable', { id: 'Bisa digeser dengan mouse juga (swipe di layar sentuh selalu aktif)', en: 'Drag with the mouse too (touch swipe always works)' }, 'boolean', 'false'],
          ['beforeChange', { id: 'Sebelum berpindah', en: 'Before moving' }, '(from, to) => void', '-'],
          ['afterChange', { id: 'Setelah animasi selesai', en: 'After the animation has finished' }, '(current) => void', '-'],
          ['ref', { id: 'Kendali dari luar', en: 'Control from outside' }, '{ goTo(index, dontAnimate?), next(), prev() }', '-'],
          ['aria-label', { id: 'Nama untuk pembaca layar', en: 'Name for screen readers' }, 'string', "'Carousel'"],
          ['dotRender', { id: 'Isi sendiri di dalam tiap tombol titik; active = titik slide yang tampil', en: 'Own content inside each dot button; active = the dot of the shown slide' }, '(index: number, active: boolean) => ReactNode', '-'],
          ['prevArrow / nextArrow', { id: 'Ikon sendiri untuk tombol panah', en: 'Own icons for the arrow buttons' }, 'ReactNode / ReactNode', '-'],
          ...custom('carousel', ['viewport', 'track', 'slide', 'arrow', 'dots', 'dot', 'indicator']),
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ label, prev, next, slide }', '-'],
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
          ['destroyOnHidden', { id: 'Hapus isi panel yang tertutup', en: 'Unmount closed panels' }, 'boolean', 'false'],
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
          ['forceRender', { id: 'Render isi walau belum pernah dibuka', en: 'Render content even if never opened' }, 'boolean', 'false'],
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
          ['pending', { id: 'Tambah langkah terakhir yang sedang berjalan', en: 'Adds a last in-progress step' }, 'boolean | ReactNode', '-'],
          ['pendingDot', { id: 'Ikon langkah pending', en: 'Icon of the pending step' }, 'ReactNode', '<Loader2 />'],
          ['reverse', { id: 'Urutan terbalik (terbaru di atas)', en: 'Reverse order (newest first)' }, 'boolean', 'false'],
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
            { id: 'Warna titik; di variant steps hijau = selesai (✓), merah = gagal (✕)', en: 'Dot color; in the steps variant green = finished (✓), red = failed (✕)' },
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
          ['showIcon', { id: 'Tampilkan ikon', en: 'Show an icon' }, 'boolean', 'false (true for banner)'],
          ['icon', { id: 'Ikon kustom', en: 'Custom icon' }, 'ReactNode', '-'],
          ['closable', { id: 'Tampilkan tombol tutup', en: 'Show a close button' }, 'boolean', 'false'],
          [
            'closeIcon',
            { id: 'Ikon tombol tutup (mengisinya juga memunculkan tombol); false menyembunyikan tombol walau closable', en: 'Close button icon (setting it also shows the button); false hides the button even when closable' },
            'ReactNode | false',
            '-',
          ],
          ['onClose / afterClose', { id: 'Saat ditutup / setelah animasi selesai', en: 'On close / after the animation' }, '(e) => void / () => void', '-'],
          ['action', { id: 'Isi di kanan, mis. tombol', en: 'Content on the right, e.g. a button' }, 'ReactNode', '-'],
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
          ['locale', { id: 'Teks komponen ini; bisa juga diatur untuk semua lewat ConfigProvider', en: "This component's texts; can also be set for all of them through ConfigProvider" }, '{ close }', '-'],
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
      id: 'Pesan singkat di atas halaman yang hilang sendiri, mis. "Data tersimpan". Dipanggil sebagai fungsi tanpa JSX.',
      en: 'A short message at the top of the page that closes by itself, e.g. "Saved". Called as a function without JSX.',
    },
    api: [
      {
        name: 'message.success / info / warning / error / loading',
        props: [
          ['content', { id: 'Isi pesan (argumen pertama), atau objek config', en: 'Message text (first argument), or a config object' }, 'ReactNode | MessageConfig', '-'],
          ['duration', { id: 'Detik sebelum tertutup; 0 = tetap tampil', en: 'Seconds before it closes; 0 = stays open' }, 'number', '3'],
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
          ['duration', { id: 'Detik sebelum tertutup; 0 = tetap tampil', en: 'Seconds before it closes; 0 = stays open' }, 'number', '3'],
          ['key', { id: 'Pesan dengan key sama diperbarui di tempat', en: 'A message with the same key is updated in place' }, 'string', '-'],
          ['icon', { id: 'Ikon kustom', en: 'Custom icon' }, 'ReactNode', '-'],
          ['onClick / onClose', { id: 'Saat diklik / setelah tertutup', en: 'On click / after it closes' }, '() => void', '-'],
          ...custom('message', ['icon', 'content']),
        ],
      },
      {
        name: 'message.destroy / message.config',
        props: [
          ['destroy(key?)', { id: 'Tutup satu pesan, atau semua tanpa key', en: 'Close one message, or all without a key' }, '(key?) => void', '-'],
          ['config({ top, duration, maxCount })', { id: 'Pengaturan global: jarak dari atas, durasi bawaan, jumlah maksimum', en: 'Global settings: distance from the top, default duration, maximum count' }, '(options) => void', '{ top: 8, duration: 3 }'],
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
          ['duration', { id: 'Detik sebelum tertutup; 0 = tetap tampil', en: 'Seconds before it closes; 0 = stays open' }, 'number', '4.5'],
          ['pauseOnHover', { id: 'Hentikan hitungan saat kursor di atasnya', en: 'Pause the timer while the pointer is over it' }, 'boolean', 'true'],
          ['key', { id: 'Untuk memperbarui atau menutup notifikasi tertentu', en: 'To update or close a specific notification' }, 'string', '-'],
          ['icon', { id: 'Ikon kustom', en: 'Custom icon' }, 'ReactNode', '-'],
          ['closable / closeIcon', { id: 'Tombol tutup; closeIcon={null} menyembunyikannya', en: 'Close button; closeIcon={null} hides it' }, 'boolean / ReactNode', 'true'],
          ['onClick / onClose', { id: 'Saat diklik / setelah tertutup', en: 'On click / after it closes' }, '() => void', '-'],
          ...custom('notification', ['strip', 'icon', 'content', 'title', 'description', 'actions', 'close']),
        ],
      },
      {
        name: 'notification.destroy / notification.config',
        props: [
          ['destroy(key?)', { id: 'Tutup satu notifikasi, atau semua tanpa key', en: 'Close one notification, or all without a key' }, '(key?) => void', '-'],
          [
            'config({ placement, top, bottom, duration, maxCount })',
            { id: 'Pengaturan global', en: 'Global settings' },
            '(options) => void',
            "{ placement: 'topRight', top: 24, bottom: 24, duration: 4.5 }",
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
          ['delay', { id: 'Tunggu (ms) sebelum tampil, agar loading yang sangat cepat tidak berkedip', en: "Wait (ms) before showing, so very quick loads don't flash" }, 'number', '0'],
          ['percent', { id: 'Progres sungguhan (0-100) bila diketahui, misalnya jumlah file yang sudah dimuat dari semuanya. Bar mengikutinya dengan laju yang rata (tidak melesat di awal, tidak melompat di akhir) dan merayap pelan saat menunggu. Tanpa ini bar menebak: cepat di awal, makin lama makin pelan', en: 'Real progress (0-100) when known, e.g. files loaded out of all. The bar follows it at one steady pace (no rush at the start, no jump at the end) and creeps slowly while it waits. Without it the bar guesses: fast at first, slower and slower' }, 'number', '-'],
          ['aria-label', { id: 'Nama untuk pembaca layar', en: 'Name for screen readers' }, 'string', "'Loading'"],
          ...custom('loading-bar', ['bar', 'glow']),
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
          ['percent', { id: 'Persentase 0-100', en: 'Percentage 0-100' }, 'number', '0'],
          ['type', { id: 'Bentuk', en: 'Shape' }, "'line' | 'circle' | 'dashboard'", "'line'"],
          [
            'variant',
            {
              id: 'bold: bar / lingkaran lebih tebal, persen tebal yang berwarna sesuai status; classic: lebih tipis dengan ikon ✓ / ✕',
              en: 'bold: thicker bar / ring, a bold percentage colored by status; classic: thinner, with ✓ / ✕ icons',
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
          ['aria-label', { id: 'Nama untuk pembaca layar, mis. apa yang diukur', en: 'Name for screen readers, e.g. what is measured' }, 'string', '-'],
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
          ['loading', { id: 'true = kerangka, false = children', en: 'true = placeholder, false = children' }, 'boolean', 'true'],
          ['active', { id: 'Efek kilau', en: 'Shimmer animation' }, 'boolean', 'false'],
          ['avatar', { id: 'Lingkaran avatar di kiri', en: 'Avatar circle on the left' }, "boolean | { size?, shape? }", 'false'],
          ['title', { id: 'Baris judul', en: 'Title line' }, 'boolean | { width? }', 'true'],
          ['paragraph', { id: 'Baris paragraf; width per baris atau baris terakhir', en: 'Paragraph lines; width per row or of the last row' }, 'boolean | { rows?, width? }', 'true'],
          ['round', { id: 'Baris membulat', en: 'Rounded lines' }, 'boolean', 'false'],
          ['children', { id: 'Isi asli, tampil saat loading={false}', en: 'Real content, shown when loading={false}' }, 'ReactNode', '-'],
          ...custom('skeleton', ['avatar', 'content', 'title', 'paragraph', 'line']),
        ],
      },
      {
        name: 'Skeleton.Avatar / Button / Input / Image / Node',
        props: [
          ['active', { id: 'Efek kilau', en: 'Shimmer animation' }, 'boolean', 'false'],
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
            { id: 'Jarak antar kolom (px); [horizontal, vertikal]; atau objek responsif { xs: 8, md: 16 }', en: 'Space between columns (px); [horizontal, vertical]; or a responsive object { xs: 8, md: 16 }' },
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
          ['order', { id: 'Urutan tampil', en: 'Display order' }, 'number', '-'],
          ['push / pull', { id: 'Geser ke kanan / kiri sejumlah kolom', en: 'Move right / left by a number of columns' }, 'number', '0'],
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
          ['ellipsis', { id: 'Potong jadi satu baris dengan "…"; { tooltip } menampilkan teks lengkap saat disorot', en: 'Cut to one line with "…"; { tooltip } shows the full text on hover' }, 'boolean | { tooltip }', 'false'],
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
          ...TYPO_COMMON.filter((r) => !['type', 'mark', 'code', 'keyboard'].includes(r[0])),
          ['ellipsis', { id: 'Potong jadi satu baris dengan "…"', en: 'Cut to one line with "…"' }, 'boolean | { tooltip }', 'false'],
        ],
      },
      {
        name: 'TypographyCopyable',
        props: [
          ['text', { id: 'Teks yang disalin; boleh fungsi (juga async). Default: teks yang tampil', en: 'Text to copy; may be a function (async too). Default: the text shown' }, 'string | (() => string | Promise<string>)', '-'],
          ['onCopy', { id: 'Dipanggil setelah berhasil menyalin', en: 'Called after copying' }, '(event) => void', '-'],
          ['icon', { id: 'Ikon tombol: [sebelum, sesudah menyalin]', en: 'Button icons: [before, after copying]' }, '[ReactNode, ReactNode]', '-'],
          ['tooltips', { id: 'Tooltip: [sebelum, sesudah menyalin]; false = tanpa tooltip', en: 'Tooltips: [before, after copying]; false = none' }, 'false | [ReactNode, ReactNode]', '["Salin", "Tersalin"]'],
        ],
      },
      {
        name: 'TypographyEllipsis',
        props: [
          ['rows', { id: 'Jumlah baris sebelum dipotong', en: 'Lines shown before the cut' }, 'number', '1'],
          ['expandable', { id: 'Tombol "selengkapnya" membuka teks penuh; \'collapsible\' juga menambah tombol untuk menutupnya lagi', en: '"more" opens the full text; \'collapsible\' also adds a button to close it again' }, "boolean | 'collapsible'", 'false'],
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
      id: 'Deretan pilihan dalam satu jalur untuk berpindah tampilan atau periode (Daftar / Papan, Harian / Mingguan / Bulanan). Pilihan aktif duduk di atas penanda yang bergeser halus. Bekerja seperti radio: tombol panah memindah pilihan.',
      en: 'A row of options in one track for switching between views or periods (List / Board, Daily / Weekly / Monthly). The chosen option sits on a thumb that slides smoothly. Works like a radio group: the arrow keys move the choice.',
    },
    api: [
      {
        name: 'Segmented',
        props: [
          ['options', { id: 'Pilihan: nilai biasa, atau objek { value, label, icon, disabled, title, className }', en: 'Options: plain values, or objects { value, label, icon, disabled, title, className }' }, '(string | number | SegmentedOptionType)[]', '-'],
          ['value', { id: 'Nilai terpilih (dikontrol)', en: 'Chosen value (controlled)' }, 'string | number', '-'],
          ['defaultValue', { id: 'Nilai terpilih di awal', en: 'Value chosen at first' }, 'string | number', { id: 'pilihan pertama', en: 'the first option' }],
          ['onChange', { id: 'Pilihan lain dipilih', en: 'Another option was chosen' }, '(value) => void', '-'],
          ['block', { id: 'Selebar wadahnya; pilihan berbagi lebar sama rata', en: 'Fill the width of the parent; options share it evenly' }, 'boolean', 'false'],
          ['disabled', { id: 'Semua pilihan nonaktif', en: 'All options disabled' }, 'boolean', 'false'],
          ['size', { id: 'Tinggi dan ukuran teks', en: 'Height and text size' }, "'small' | 'middle' | 'large'", "'middle'"],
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
          ['renderItem', { id: 'Menggambar satu item, biasanya <List.Item>', en: 'Draws one item, usually a <List.Item>' }, '(item, index) => ReactNode', '-'],
          ['rowKey', { id: 'Kunci item: nama field atau fungsi', en: 'Key of an item: a field name or a function' }, 'string | (item) => Key', "'key'"],
          ['header / footer', { id: 'Pita di atas / di bawah item', en: 'Band above / below the items' }, 'ReactNode', '-'],
          ['bordered', { id: 'Bingkai di sekeliling daftar', en: 'Border around the list' }, 'boolean', 'false'],
          ['split', { id: 'Garis di antara item', en: 'Lines between items' }, 'boolean', 'true'],
          ['size', { id: 'Kerapatan item', en: 'Item spacing' }, "'small' | 'default' | 'large'", "'default'"],
          ['itemLayout', { id: 'horizontal: aksi di kanan; vertical: aksi di bawah isi dan ruang untuk extra besar (gambar)', en: 'horizontal: actions on the right; vertical: actions under the content and room for a large extra (a picture)' }, "'horizontal' | 'vertical'", "'horizontal'"],
          ['grid', { id: 'Item sebagai grid kartu: { gutter, column, xs, sm, md, lg, xl, xxl }', en: 'Items as a grid of cards: { gutter, column, xs, sm, md, lg, xl, xxl }' }, 'ListGridConfig', '-'],
          ['loading', { id: 'Memuat: spinner di atas item (true atau props Spin)', en: 'Loading: a spinner over the items (true or Spin props)' }, 'boolean | SpinProps', 'false'],
          ['pagination', { id: 'Paging: props Pagination plus position (top | bottom | both), atau false. Dengan total, data dianggap satu halaman dari server dan tidak dipotong', en: 'Paging: Pagination props plus position (top | bottom | both), or false. With total the data is one server page and is not cut' }, 'false | ListPaginationConfig', 'false'],
          ['loadMore', { id: 'Di bawah item, mis. tombol "Muat lagi"', en: 'Under the items, e.g. a "Load more" button' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks: emptyText berupa teks (tampil di Empty) atau elemen', en: 'Texts: emptyText as text (shown in an Empty) or any element' }, '{ emptyText }', '-'],
          ['children', { id: 'Item yang ditulis langsung, tanpa dataSource', en: 'Items written by hand, without dataSource' }, 'ReactNode', '-'],
          ...custom('list', ['header', 'items', 'footer', 'loadMore', 'pagination', 'empty']),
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
      id: 'Menahan isinya tetap terlihat saat halaman digulir: toolbar atau tombol Simpan / Ajukan di form panjang tetap menempel di atas (offsetTop) atau bawah (offsetBottom) layar. Lebar isi dan tempat aslinya di halaman tetap, jadi tidak ada yang melompat.',
      en: 'Keeps its content in view while the page scrolls: a toolbar or the Save / Submit buttons of a long form stay at the top (offsetTop) or bottom (offsetBottom) of the screen. The content keeps its width and its place in the page keeps its height, so nothing jumps.',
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
      id: 'Bilah untuk bertindak atas banyak item terpilih sekaligus: jumlah yang dipilih dan tombol seperti Setujui, Ekspor, atau Hapus, plus "Pilih semua N" dan "Batal". Di atas daftar, atau melayang di bawah layar. Table menampilkannya sendiri lewat rowSelection.actions; pakai SelectionBar langsung untuk List, KanbanBoard, atau daftar buatan sendiri.',
      en: 'A bar for acting on many selected items at once: the selected count and buttons such as Approve, Export or Delete, plus "Select all N" and "Clear". Above a list, or floating at the bottom of the screen. Table shows one by itself through rowSelection.actions; use SelectionBar directly for a List, a KanbanBoard or a list of your own.',
    },
    api: [
      {
        name: 'SelectionBar',
        props: [
          ['count', { id: 'Jumlah item terpilih; bilah tampil bila lebih dari 0', en: 'How many items are selected; the bar shows when above 0' }, 'number', '-'],
          ['total', { id: 'Jumlah semua item; dengan onSelectAll muncul tombol "Pilih semua N" selama count < total', en: 'How many items there are in all; with onSelectAll a "Select all N" button shows while count < total' }, 'number', '-'],
          ['actions', { id: 'Aksi untuk item terpilih: { key, label, icon, danger, type, disabled, confirm, onClick }. confirm meminta konfirmasi dulu; onClick yang mengembalikan Promise memberi spinner', en: 'Actions for the selected items: { key, label, icon, danger, type, disabled, confirm, onClick }. confirm asks first; an onClick that returns a Promise shows a spinner' }, 'SelectionBarAction[]', '-'],
          ['onClear', { id: 'Mengosongkan pilihan (tombol "Batal", dan Esc di dalam bilah)', en: 'Clears the selection ("Clear" button, and Esc inside the bar)' }, '() => void', '-'],
          ['onSelectAll', { id: 'Memilih semua item, termasuk di halaman lain', en: 'Selects every item, also on other pages' }, '() => void', '-'],
          ['placement', { id: 'top: pita di atas daftar; bottom: melayang di bawah layar', en: 'top: a band above the list; bottom: floating at the bottom of the screen' }, "'top' | 'bottom'", "'top'"],
          ['open', { id: 'Tampil atau tidak', en: 'Shown or hidden' }, 'boolean', 'count > 0'],
          ['extra', { id: 'Isi di antara jumlah dan aksi, mis. total nominal', en: 'Content between the count and the actions, e.g. a total amount' }, 'ReactNode', '-'],
          ['children', { id: 'Tombol sendiri setelah aksi', en: 'Own buttons after the actions' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks: selected(n), selectedOf(n, total), selectAll(total), clear, label', en: 'Texts: selected(n), selectedOf(n, total), selectAll(total), clear, label' }, 'object', '-'],
          ...custom('selection-bar', ['count', 'actions', 'clear', 'selectAll']),
        ],
      },
    ],
  },
  {
    id: 'documentviewer',
    group: 'dataDisplay',
    title: 'DocumentViewer',
    description: {
      id: 'Pratinjau lampiran (PDF, gambar, teks) langsung di halaman, mis. di samping form persetujuan, tanpa perlu mengunduh dulu. PDF dibuka dengan penampil bawaan browser; gambar bisa diperbesar, diperkecil, dan diputar; berkas lain menampilkan tombol unduh. Beberapa berkas mendapat deretan tab.',
      en: "Previews attachments (PDF, pictures, text) inside the page, e.g. next to an approval form, without downloading them first. PDFs open in the browser's own viewer; pictures can be zoomed and rotated; other files show a download button. Several files get a strip of tabs.",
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
          ['locale', { id: 'Teks tombol dan pesan, position(n, total)', en: 'Button and message texts, position(n, total)' }, 'object', '-'],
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
          ['hotkey', { id: 'Tombol pintas untuk membuka dan menutup dari mana saja; mod = Ctrl, atau Cmd di Mac; false = tanpa', en: 'Shortcut that opens and closes it from anywhere; mod = Ctrl, or Cmd on a Mac; false = none' }, 'string | false', "'mod+k'"],
          ['search', { id: 'Hasil tambahan untuk teks yang diketik, mis. dokumen dari server; dipanggil 200 ms setelah berhenti mengetik', en: 'Extra results for the typed text, e.g. documents from the server; called 200 ms after typing stops' }, '(query) => CommandPaletteItem[] | Promise<CommandPaletteItem[]>', '-'],
          ['limit', { id: 'Jumlah perintah terbanyak yang ditampilkan', en: 'Most commands listed at once' }, 'number', '50'],
          ['closeOnSelect', { id: 'Tutup setelah perintah dipilih', en: 'Close after a command is chosen' }, 'boolean', 'true'],
          ['width', { id: 'Lebar dialog (angka = px)', en: 'Width of the dialog (number = px)' }, 'number | string', '640'],
          ['footer', { id: 'Petunjuk keyboard di bawah; false = tanpa; elemen = isi sendiri', en: 'Keyboard hints at the bottom; false = none; an element = your own' }, 'boolean | ReactNode', 'true'],
          ['locale', { id: 'Teks: placeholder, label, emptyText, searching, navigate, choose, close, results(n)', en: 'Texts: placeholder, label, emptyText, searching, navigate, choose, close, results(n)' }, 'object', '-'],
          ...custom('command-palette', ['mask', 'panel', 'search', 'input', 'list', 'group', 'groupTitle', 'item', 'icon', 'label', 'description', 'shortcut', 'empty', 'footer']),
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
          ['href', { id: 'Halaman yang dibuka bila dipilih dan onSelect tidak ada', en: 'Page opened when chosen and onSelect is not given' }, 'string', '-'],
          ['onSelect', { id: 'Dijalankan saat dipilih', en: 'Runs when chosen' }, '() => void', '-'],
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
          ['wrap', { id: 'Turun baris bila penuh (horizontal)', en: 'Wrap when full (horizontal)' }, 'boolean', 'false'],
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
          ['fullscreen', { id: 'Lapisan gelap di seluruh halaman', en: 'Dark overlay over the whole page' }, 'boolean', 'false'],
          ['children', { id: 'Konten yang ditutupi selama memuat', en: 'Content covered while loading' }, 'ReactNode', '-'],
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
          ['size', { id: 'Lebar dan tinggi dalam px', en: 'Width and height in px' }, 'number | string', '24'],
          ['color', { id: 'Warna garis', en: 'Stroke color' }, 'string', "'currentColor'"],
          ['strokeWidth', { id: 'Tebal garis', en: 'Stroke width' }, 'number', '2'],
          ['className', { id: 'Class tambahan, mis. size-4 text-primary', en: 'Extra classes, e.g. size-4 text-primary' }, 'string', '-'],
          [
            'aria-label / title',
            {
              id: 'Nama ikon untuk pembaca layar. Tanpa ini ikon dianggap hiasan dan disembunyikan dari pembaca layar',
              en: 'Name for screen readers. Without it the icon counts as decoration and is hidden from screen readers',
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
      id: 'Tampilan saat belum ada data, bisa dengan tombol aksi.',
      en: "What to show when there is no data yet, optionally with an action button.",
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
          ['description', { id: 'Teks; false menyembunyikan', en: 'Text; false hides it' }, 'ReactNode | false', "'No data'"],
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
          ['title', { id: 'Judul', en: 'Title' }, 'ReactNode', '-'],
          ['subTitle', { id: 'Penjelasan di bawah judul', en: 'Explanation below the title' }, 'ReactNode', '-'],
          ['extra', { id: 'Aksi, mis. tombol', en: 'Actions, e.g. buttons' }, 'ReactNode', '-'],
          ['icon', { id: 'Ikon kustom; di 403/404/500 mengganti lencana di atas angka', en: 'Custom icon; on 403/404/500 it replaces the badge on the number' }, 'ReactNode', '-'],
          ['children', { id: 'Rincian tambahan dalam kotak abu-abu', en: 'Extra details in a grey box' }, 'ReactNode', '-'],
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
          ['searchValue / defaultSearchValue / onSearch', { id: 'Teks pencarian (terkontrol / awal) dan event-nya, di setiap ketikan', en: 'Search text (controlled / initial) and its event, on every keystroke' }, 'string / (text) => void', "''"],
          ['savedFilters', { id: 'Menampilkan menu filter tersimpan', en: 'Shows the saved filters menu' }, '{ key, label, value }[]', '-'],
          ['onSaveFilter', { id: 'Pengguna bisa menyimpan filter aktif dengan nama', en: 'Lets users save the active filters under a name' }, '(label, filters) => void', '-'],
          ['onDeleteSavedFilter', { id: 'Tombol hapus di setiap filter tersimpan', en: 'A delete button on each saved filter' }, '(key) => void', '-'],
          ['extra', { id: 'Isi di kanan, mis. jumlah hasil', en: 'Content on the right, e.g. the result count' }, 'ReactNode', '-'],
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
            "{ key, type?, author, content, time, attachments?: { name, url?, size? }[], replies?, icon?, color? }[]",
            '[]',
          ],
          ['onSubmit', { id: 'Menampilkan kotak tulis; Promise yang gagal mempertahankan teksnya', en: 'Shows the composer; a rejected Promise keeps the text' }, '(text, { mentions, replyTo? }) => void | Promise', '-'],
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
              id: "Pesan, yang lama di atas. author berupa nama atau { name, src }; type 'system' = catatan di tengah. status hanya tampil pada pesan Anda. replyTo = key pesan yang dibalas (dikutip di atas teks). thumb pada lampiran = gambar pratinjau",
              en: "The messages, oldest first. author is a name or { name, src }; type 'system' = a centered note. status shows on your own messages only. replyTo = key of the message answered (quoted above the text). thumb on a file = a preview picture",
            },
            "{ key, type?, author, content, time, status?: 'sending' | 'sent' | 'delivered' | 'read' | 'failed', attachments?: { name, url?, size?, thumb? }[], replyTo? }[]",
            '[]',
          ],
          ['currentUser', { id: 'Anda; pesan dari author ini tampil di kanan', en: 'You; messages from this author show on the right' }, 'string | { name, src? }', '-'],
          ['onSend', { id: 'Menampilkan kotak tulis. Enter mengirim, Shift + Enter baris baru; Promise yang gagal mempertahankan teks dan file', en: 'Shows the composer. Enter sends, Shift + Enter adds a line; a rejected Promise keeps the text and files' }, '(text, { replyTo?, files: File[] }) => void | Promise', '-'],
          ['onRetry', { id: 'Tombol Coba lagi pada pesan Anda yang gagal', en: 'Retry button on your failed messages' }, '(message) => void', '-'],
          ['attachment', { id: 'Tombol lampiran di kotak tulis; file ikut di onSend', en: 'Attach button in the composer; the files come with onSend' }, 'boolean | { accept?, multiple? }', 'false'],
          ['typing', { id: 'Orang yang sedang mengetik', en: 'People typing now' }, '(string | { name })[]', '[]'],
          ['title / description / extra', { id: 'Kepala chat: judul, baris di bawahnya, tombol di kanan', en: 'Chat header: title, the line under it, buttons on the right' }, 'ReactNode', '-'],
          ['avatar', { id: 'Avatar di kepala chat; judul berupa teks memakai inisialnya, false menyembunyikan', en: 'Header avatar; a text title uses its initials, false hides it' }, 'ReactNode | false', { id: 'inisial judul', en: 'title initials' }],
          ['hasMore / onLoadMore', { id: 'Tombol "Muat pesan sebelumnya"; taruh pesan lama di depan, posisi gulir tetap. onLoadMore boleh mengembalikan Promise', en: 'A "Load earlier messages" button; put older messages in front, the scroll position stays. onLoadMore may return a Promise' }, 'boolean / () => void | Promise', 'false / -'],
          ['unreadFrom', { id: 'Key pesan belum dibaca pertama: garis "Pesan belum dibaca" dan chat dibuka di sana', en: 'Key of the first unread message: an "Unread messages" line, and the chat opens there' }, 'string | number', '-'],
          ['allowReply', { id: 'Tombol Balas pada pesan', en: 'Reply button on messages' }, 'boolean', 'true'],
          ['showAvatar', { id: 'Avatar di samping pesan orang lain', en: "Avatars beside other people's messages" }, 'boolean', 'true'],
          ['showName', { id: 'Nama pengirim di atas pesan orang lain', en: "Sender names above other people's messages" }, 'boolean', { id: 'bila lebih dari satu orang lain', en: 'when more than one other person writes' }],
          ['gap', { id: 'Pesan satu pengirim yang jaraknya di bawah ini (ms) digabung', en: 'Messages of one sender closer than this (ms) are joined' }, 'number', '300000'],
          ['height', { id: "Tinggi chat; pesan bergulir di dalamnya. '100%' mengisi induknya", en: "Height of the chat; the messages scroll inside it. '100%' fills the parent" }, 'number | string', '480'],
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
            '{ key, title, description?, time?, avatar?, unread?, muted?, pinned?, online?, disabled? }[]',
            '[]',
          ],
          ['activeKey / defaultActiveKey', { id: 'Percakapan yang terbuka', en: 'The open conversation' }, 'string | number', '-'],
          ['onActiveChange', { id: 'Percakapan dipilih', en: 'A conversation was picked' }, '(key, item) => void', '-'],
          ['showSearch', { id: 'Kotak cari yang menyaring judul dan deskripsi (teks)', en: 'Search box that filters by title and description (text)' }, 'boolean', 'false'],
          ['onSearch', { id: 'Teks cari berubah, mis. untuk mencari juga di server', en: 'The search text changed, e.g. to search on a server too' }, '(value) => void', '-'],
          ['title / extra', { id: 'Judul di atas daftar dan tombol di sampingnya', en: 'Title above the list and buttons beside it' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks dan lang untuk waktu', en: 'Texts and lang for times' }, 'object', "{ lang: 'en', ... }"],
          ['itemRender', { id: 'Isi baris sendiri; baris tetap tombol yang membuka percakapan', en: 'Own row content; the row stays a button that opens the conversation' }, '(item, { active }) => ReactNode', '-'],
          ...custom('conversations', ['header', 'search', 'list', 'item', 'avatar', 'title', 'description', 'time', 'count', 'empty']),
        ],
      },
    ],
  },
  {
    id: 'slabadge',
    group: 'dataDisplay',
    title: 'SlaBadge',
    description: {
      id: 'Sisa waktu menuju batas layanan (SLA), mis. approval yang harus selesai dalam 24 jam atau balasan vendor. Menghitung mundur sendiri, kuning saat mendekati batas dan merah saat terlewat; setelah selesai menunjukkan lebih cepat atau terlambat.',
      en: 'Time left until a service level deadline (SLA), e.g. an approval due within 24 hours or a vendor reply. It counts down by itself, turns yellow when the deadline is near and red once it has passed; when done it shows early or late.',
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
          ['locale', { id: 'Teks: left(d), overdue(d), doneEarly(d), doneOnTime, doneLate(d), due, units, lang', en: 'Texts: left(d), overdue(d), doneEarly(d), doneOnTime, doneLate(d), due, units, lang' }, 'object', '-'],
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
          ['groupByDay', { id: 'Kelompok Today / Yesterday / Earlier this week / Older', en: 'Today / Yesterday / Earlier this week / Older groups' }, 'boolean', 'true'],
          ['tabs', { id: 'Tab All / Unread', en: 'All / Unread tabs' }, 'boolean', 'true'],
          ['count', { id: 'Angka di lonceng', en: 'Number on the bell' }, 'number', { id: 'jumlah belum dibaca', en: 'unread count' }],
          ['open / onOpenChange', { id: 'Panel terbuka (terkontrol)', en: 'Panel open (controlled)' }, 'boolean / (open) => void', '-'],
          ['placement', { id: 'Posisi panel', en: 'Panel position' }, 'string', "'bottomRight'"],
          ['title', { id: 'Judul panel', en: 'Panel title' }, 'ReactNode', "'Notifications'"],
          ['maxHeight', { id: 'Tinggi maksimal daftar sebelum bisa digulir', en: 'Maximum list height before it scrolls' }, 'number | string', "'26rem'"],
          ['children', { id: 'Pemicu sendiri menggantikan lonceng', en: 'Own trigger instead of the bell' }, 'ReactNode', '-'],
          ['itemRender', { id: 'Gambar isi satu notifikasi sendiri; tetap di dalam baris yang bisa diklik. origin adalah isi bawaannya', en: "Draw one notification's content yourself; it stays inside the clickable row. origin is the built-in content" }, '(item, info: { read: boolean, origin: ReactNode }) => ReactNode', '-'],
          ['locale', { id: 'Teks dan lang untuk waktu relatif', en: 'Texts and lang for relative times' }, 'object', '-'],
          ...custom('notification-center', ['trigger', 'badge', 'popup', 'header', 'title', 'count', 'read-all', 'tabs', 'tab', 'list', 'group', 'group-title', 'item', 'item-icon', 'item-content', 'item-title', 'item-description', 'item-time', 'item-dot', 'empty', 'footer']),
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
          ['disabledDate', { id: 'Tanggal yang tidak bisa dipilih', en: 'Dates that cannot be picked' }, '(date: string, d: Date) => boolean', '-'],
          ['validRange', { id: 'Tanggal paling awal dan paling akhir yang bisa dipilih; navigasi juga dibatasi', en: 'Earliest and latest selectable date; navigation is limited too' }, '[string, string]', '-'],
          ['firstDayOfWeek', { id: 'Hari pertama minggu: 0 = Minggu, 1 = Senin', en: 'First day of the week: 0 = Sunday, 1 = Monday' }, 'number', '0'],
          [
            'locale',
            { id: 'Teks: today, month, year, months, monthsShort, weekdays, weekdaysNarrow, more(n), events(n), prev/next', en: 'Texts: today, month, year, months, monthsShort, weekdays, weekdaysNarrow, more(n), events(n), prev/next' },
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
          ['onComplete', { id: 'Dipanggil sekali saat semua kotak terisi', en: 'Called once every box is filled' }, '(value: string) => void', '-'],
          ['type', { id: 'Karakter yang diterima; numeric memunculkan keyboard angka di HP', en: 'Accepted characters; numeric brings up the number keyboard on phones' }, "'numeric' | 'alphanumeric' | 'alphabetic'", "'numeric'"],
          ['formatter', { id: 'Mengubah tiap karakter, mis. jadi huruf besar', en: 'Changes each character, e.g. to upper case' }, '(char: string) => string', '-'],
          ['mask', { id: "Sembunyikan karakter (true = '•', atau karakter sendiri)", en: "Hide the characters (true = '•', or your own character)" }, 'boolean | string', 'false'],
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
          ['size / status / variant / disabled', { id: 'Sama seperti Input; bisa diatur sekali di Form', en: 'Same as Input; can be set once on Form' }, '-', '-'],
          ['locale', { id: 'Teks: digit(i, n) untuk nama tiap kotak', en: 'Texts: digit(i, n), the name of each box' }, 'object', '-'],
          ['aria-label', { id: 'Nama kelompok kotak', en: 'Name of the group of boxes' }, 'string', '-'],
          ['id', { id: 'Id kotak pertama (Form.Item memberinya, terhubung ke label)', en: 'Id of the first box (Form.Item gives one, linked to its label)' }, 'string', '-'],
          ...custom('input-otp', ['cell', 'separator']),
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
          ['allowClear', { id: 'Klik nilai yang sama untuk mengosongkan', en: 'Click the same value again to clear it' }, 'boolean', 'true'],
          ['character', { id: 'Simbol pengganti bintang', en: 'Symbol instead of the star' }, 'ReactNode | ({ index, value }) => ReactNode', '-'],
          ['tooltips', { id: 'Keterangan per bintang', en: 'Hint per star' }, 'string[]', '-'],
          ['readOnly', { id: 'Hanya menampilkan nilai', en: 'Only shows the value' }, 'boolean', 'false'],
          ['disabled', { id: 'Nonaktif; bisa diatur sekali di Form', en: 'Disabled; can be set once on Form' }, 'boolean', 'false'],
          ['size', { id: 'Ukuran', en: 'Size' }, "'small' | 'middle' | 'large'", "'middle'"],
          ['color', { id: 'Warna terisi (warna CSS); bawaan kuning', en: 'Filled color (a CSS color); default amber' }, 'string', '-'],
          ['aria-label', { id: 'Nama untuk pembaca layar', en: 'Name for screen readers' }, 'string', '-'],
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
          ['presets', { id: 'Kelompok warna siap pilih', en: 'Groups of ready colors' }, '{ label, colors: string[] }[]', '-'],
          ['allowClear', { id: 'Tombol Hapus; nilai jadi null', en: 'A Clear button; the value becomes null' }, 'boolean', 'false'],
          ['disabledAlpha', { id: 'Tanpa opacity', en: 'No opacity' }, 'boolean', 'false'],
          ['showText', { id: 'Teks warna di samping kotak', en: 'Color text next to the swatch' }, 'boolean | (color) => ReactNode', 'false'],
          ['open / onOpenChange', { id: 'Panel terbuka (controlled)', en: 'Panel open (controlled)' }, 'boolean / (open) => void', '-'],
          ['placement', { id: 'Posisi panel', en: 'Panel position' }, 'string', "'bottomLeft'"],
          ['size / status / disabled', { id: 'Sama seperti Input; bisa diatur sekali di Form', en: 'Same as Input; can be set once on Form' }, '-', '-'],
          ['children', { id: 'Pemicu sendiri sebagai ganti kotak warna', en: 'Your own trigger instead of the swatch' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks: picker, area, hue, alpha, clear, empty, hex, rgb, hsb, ...', en: 'Texts: picker, area, hue, alpha, clear, empty, hex, rgb, hsb, ...' }, 'object', '-'],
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
          ['loadData', { id: 'Dipanggil untuk opsi isLeaf: false tanpa children; tambahkan anaknya ke options. Selama menunggu ada ikon putar', en: 'Called for an isLeaf: false option without children; add its children to options. A spinner shows meanwhile' }, '(selectedOptions) => void', '-'],
          ['separator', { id: 'Pemisah label di field dan hasil cari', en: 'Label separator in the field and search results' }, 'string', "' / '"],
          ['allowClear', { id: 'Tombol hapus pilihan', en: 'Clear button' }, 'boolean', 'false'],
          ['placeholder / notFoundContent', { id: 'Teks saat kosong / saat pencarian tanpa hasil', en: 'Text when empty / when a search finds nothing' }, 'ReactNode', '-'],
          ['listHeight', { id: 'Tinggi maksimal tiap kolom (px)', en: 'Max height of each column (px)' }, 'number', '256'],
          ['locale', { id: 'Teks: notFound, clear, level(n)', en: 'Texts: notFound, clear, level(n)' }, 'object', '-'],
          ['size / status / disabled', { id: 'Sama seperti Select; bisa diatur sekali di Form', en: 'Same as Select; can be set once on Form' }, '-', '-'],
          ['optionRender', { id: 'Isi baris pilihan di kolom; level = tingkat kolom (mulai 0)', en: 'Content of an option row in a column; level = the column level (from 0)' }, '(option, info: { level: number, active: boolean, chosen: boolean }) => ReactNode', '-'],
          ['popupRender', { id: 'Membungkus kolom-kolom, mis. menambah tombol di bawahnya', en: 'Wraps the columns, e.g. to add a button below them' }, '(menu: ReactNode) => ReactNode', '-'],
          ['popupClassName / popupStyle', { id: 'Sama dengan classNames.popup / styles.popup', en: 'Same as classNames.popup / styles.popup' }, 'string / React.CSSProperties', '-'],
          ['aria-label', { id: 'Nama untuk pembaca layar bila tidak ada label (di dalam Form.Item label dipakai otomatis)', en: 'Name for screen readers when there is no label (inside a Form.Item its label is used)' }, 'string', '-'],
          ['aria-labelledby', { id: 'Id elemen yang menamai field', en: 'Id of the element that names the field' }, 'string', '-'],
          ...custom('cascader', ['value', 'placeholder', 'search', 'arrow', 'clear', 'popup', 'column', 'list', 'option', 'empty']),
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
          ['maxCount', { id: 'Jumlah tag maksimal', en: 'Most tags allowed' }, 'number', '-'],
          ['caseSensitive', { id: "'A' dan 'a' dianggap berbeda", en: "'A' and 'a' count as different" }, 'boolean', 'false'],
          ['addOnBlur', { id: 'Teks sisa jadi tag saat keluar dari field', en: 'Leftover text becomes a tag when leaving the field' }, 'boolean', 'true'],
          ['tagProps', { id: 'className / title per chip, mis. warna untuk alamat di luar perusahaan', en: 'className / title per chip, e.g. a color for outside addresses' }, '(tag, index) => { className?, title? }', '-'],
          ['onReject', { id: 'Isian yang ditolak beserta alasannya', en: 'Rejected entries with their reason' }, "(rejected: { value, reason: 'invalid' | 'duplicate' | 'max', message? }[]) => void", '-'],
          ['prefix / placeholder', { id: 'Ikon di awal / teks saat kosong', en: 'Icon at the start / text when empty' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks: remove(tag), duplicate(tag), invalid(tag), max(n)', en: 'Texts: remove(tag), duplicate(tag), invalid(tag), max(n)' }, 'object', '-'],
          ['size / status / disabled', { id: 'Sama seperti Input; bisa diatur sekali di Form', en: 'Same as Input; can be set once on Form' }, '-', '-'],
          ['tagRender', { id: 'Gambar chip sendiri; panggil onClose untuk menghapusnya', en: 'Draw a chip yourself; call onClose to remove it' }, '(props: { value: string, index: number, closable: boolean, onClose: () => void }) => ReactNode', '-'],
          ['aria-label', { id: 'Nama isian untuk pembaca layar', en: 'Name of the input for screen readers' }, 'string', '-'],
          ...custom('tag-input', ['box', 'prefix', 'tag', 'remove', 'input', 'error']),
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
          ['loading', { id: 'Ikon putar selama menunggu hasil', en: 'Spinner while results are on the way' }, 'boolean', 'false'],
          ['backfill', { id: 'Panah atas/bawah mengisi field dengan saran yang disorot; Esc mengembalikan teks ketikan', en: 'Up / down fill the field with the highlighted suggestion; Esc brings back the typed text' }, 'boolean', 'false'],
          ['highlight', { id: 'Tebalkan teks yang cocok di label string', en: 'Bold the matching text in string labels' }, 'boolean', 'true'],
          ['defaultActiveFirstOption', { id: 'Enter langsung memilih saran pertama', en: 'Enter picks the first suggestion right away' }, 'boolean', 'true'],
          ['allowClear / prefix / placeholder', { id: 'Tombol hapus / ikon di awal / teks saat kosong', en: 'Clear button / icon at the start / text when empty' }, 'boolean / ReactNode / string', '-'],
          ['notFoundContent', { id: 'Isi daftar saat tidak ada saran; null = daftar tidak dibuka', en: 'List content when nothing matches; null = the list stays closed' }, 'ReactNode', '-'],
          ['listHeight', { id: 'Tinggi maksimal daftar (px)', en: 'Max list height (px)' }, 'number', '256'],
          ['locale', { id: 'Teks: notFound, loading, clear', en: 'Texts: notFound, loading, clear' }, 'object', '-'],
          ['size / status / disabled', { id: 'Sama seperti Input; bisa diatur sekali di Form', en: 'Same as Input; can be set once on Form' }, '-', '-'],
          ['optionRender', { id: 'Isi baris saran; query = teks yang diketik', en: 'Content of a suggestion row; query = the typed text' }, '(option, info: { active: boolean, index: number, query: string }) => ReactNode', '-'],
          ['popupRender', { id: 'Membungkus daftar saran, mis. menambah tombol di bawahnya', en: 'Wraps the suggestion list, e.g. to add a button below it' }, '(menu: ReactNode) => ReactNode', '-'],
          ['popupClassName / popupStyle', { id: 'Sama dengan classNames.popup / styles.popup', en: 'Same as classNames.popup / styles.popup' }, 'string / React.CSSProperties', '-'],
          ['name', { id: 'Nama isian (untuk kirim form)', en: 'Name of the input (form submit)' }, 'string', '-'],
          ['onFocus / onBlur', { id: 'Isian mendapat / kehilangan fokus', en: 'The input gains / loses focus' }, '(e) => void', '-'],
          ['aria-label', { id: 'Nama field dan daftar saran untuk pembaca layar', en: 'Name of the field and the list for screen readers' }, 'string', '-'],
          ...custom('auto-complete', ['prefix', 'input', 'loading', 'clear', 'popup', 'list', 'option', 'label', 'description', 'empty']),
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
          ['locale', { id: 'Teks: empty', en: 'Texts: empty' }, '{ empty }', '-'],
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
          ['maxTagCount', { id: 'Jumlah tag yang tampil; sisanya jadi +n', en: 'Tags shown; the rest fold into +n' }, 'number', '-'],
          ['allowClear', { id: 'Tombol hapus nilai', en: 'Clear button' }, 'boolean', 'false'],
          ['placeholder', { id: 'Teks saat kosong', en: 'Text when empty' }, 'ReactNode', '-'],
          ['listHeight / popupWidth', { id: 'Tinggi maksimal / lebar dropdown (px)', en: 'Dropdown max height / width (px)' }, 'number', '300 / -'],
          ['size / status / variant / disabled', { id: 'Sama seperti Select; bisa diatur sekali di Form', en: 'Same as Select; can be set once on Form' }, '-', '-'],
          ['locale', { id: 'Teks: empty, clear, remove(label), more(n)', en: 'Texts: empty, clear, remove(label), more(n)' }, 'object', '-'],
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
      id: 'Dua daftar berdampingan untuk memindahkan item kiri ⇄ kanan, mis. user yang masuk grup approver atau material yang masuk kontrak.',
      en: 'Two lists side by side for moving items left ⇄ right, e.g. which users join an approver group or which materials a contract covers.',
    },
    api: [
      {
        name: 'Transfer',
        props: [
          ['dataSource', { id: 'Semua item', en: 'Every item' }, '{ key, title, description?, disabled? }[]', '[]'],
          ['targetKeys / defaultTargetKeys', { id: 'Key di daftar kanan (nilainya)', en: 'Keys in the right list (the value)' }, 'string[]', '[]'],
          ['onChange', { id: 'Setelah item dipindah', en: 'After items move' }, "(targetKeys, direction: 'left' | 'right', moveKeys) => void", '-'],
          ['selectedKeys / defaultSelectedKeys', { id: 'Key yang dicentang di kedua sisi', en: 'Ticked keys on both sides' }, 'string[]', '[]'],
          ['onSelectChange', { id: 'Saat centang berubah', en: 'When the ticks change' }, '(sourceSelectedKeys, targetSelectedKeys) => void', '-'],
          ['titles', { id: 'Judul kedua daftar', en: 'Titles of both lists' }, '[ReactNode, ReactNode]', '-'],
          ['render', { id: 'Isi baris sendiri (bawaan: judul + deskripsi)', en: 'Custom row content (default: title + description)' }, '(item) => ReactNode', '-'],
          ['showSearch', { id: 'Kotak cari per daftar (judul atau deskripsi). Centang tetap ada saat pencarian berubah; tombol pindah memindah semua item yang dicentang, juga yang sedang tersembunyi oleh pencarian (hitungan di judul ikut menghitungnya)', en: 'A search box per list (title or description). Ticks stay when the search changes; the move button moves every ticked item, also ones the search hides (the count in the header includes them)' }, 'boolean', 'false'],
          ['filterOption', { id: 'Cara cocok sendiri', en: 'Custom match' }, '(query, item) => boolean', '-'],
          ['oneWay', { id: 'Hanya pindah ke kanan; baris kanan punya tombol hapus', en: 'Only move right; right rows get a remove button' }, 'boolean', 'false'],
          ['listHeight', { id: 'Tinggi tiap daftar (px)', en: 'Height of each list (px)' }, 'number', '240'],
          [
            'footer',
            { id: "Isi di bawah tiap daftar, mis. tombol atau catatan; direction 'left' / 'right' menunjukkan daftar mana. Kembalikan null untuk tanpa footer", en: "Content under each list, e.g. a button or a note; direction 'left' / 'right' tells which list. Return null for no footer" },
            "(info: { direction: 'left' | 'right' }) => ReactNode",
            '-',
          ],
          ['disabled / status', { id: 'Nonaktif / status validasi; bisa diatur dari Form', en: 'Disabled / validation status; can come from Form' }, 'boolean / string', '-'],
          ['locale', { id: 'Teks: items(n), selected(n, total), searchPlaceholder, notFound, selectAll, moveRight, moveLeft, remove(title)', en: 'Texts: items(n), selected(n, total), searchPlaceholder, notFound, selectAll, moveRight, moveLeft, remove(title)' }, 'object', '-'],
          ...custom('transfer', ['list', 'list-header', 'list-title', 'search', 'list-body', 'item', 'list-footer', 'operation']),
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
          ['animated', { id: 'Gerakan pelan (stars berkelip, gradient, spotlight, mesh, aurora); berhenti bila sistem meminta gerakan dikurangi', en: 'Slow movement (stars twinkle, gradient, spotlight, mesh, aurora); stops when the system asks for reduced motion' }, 'boolean', 'false'],
          ['speed', { id: 'Kecepatan gerakan; 2 = dua kali lebih cepat', en: 'Speed of the movement; 2 = twice as fast' }, 'number', '1'],
          ['angle', { id: 'Arah dalam derajat (gradient, lines)', en: 'Direction in degrees (gradient, lines)' }, 'number', { id: '135 (lines 45)', en: '135 (lines 45)' }],
          ['children', { id: 'Isi yang tampil di atas latar', en: 'Content shown above the background' }, 'ReactNode', '-'],
          ...custom('background', ['layer', 'paint', 'grain']),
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
          ['before', { id: 'Keadaan sebelum: gambar, peta, video, atau konten apa saja. Tampil di sisi kiri / atas pembatas', en: 'The earlier state: an image, map, video or any content. Shown left of / above the divider' }, 'ReactNode', '-'],
          ['after', { id: 'Keadaan sesudah, ukurannya sama dengan before. Tampil di sisi kanan / bawah; tingginya menentukan tinggi area bila height kosong', en: 'The later state, the same size as before. Shown right of / below the divider; its height sets the height of the area when height is empty' }, 'ReactNode', '-'],
          ['value / defaultValue', { id: 'Posisi pembatas dalam persen, 0-100 (terkendali) / posisi awal', en: 'Divider position in percent, 0-100 (controlled) / the position at first' }, 'number', '50'],
          ['onChange', { id: 'Pembatas digeser (seret, panah, PageUp/PageDown, Home, End, atau arahkan kursor pada trigger hover)', en: 'The divider moved (drag, arrows, PageUp/PageDown, Home, End, or pointing with trigger hover)' }, '(value: number) => void', '-'],
          ['layout', { id: 'horizontal: sebelum di kiri, sesudah di kanan; vertical: sebelum di atas', en: 'horizontal: before on the left, after on the right; vertical: before on top' }, "'horizontal' | 'vertical'", "'horizontal'"],
          ['trigger', { id: 'drag: pembatas diseret langsung pada garisnya, isi tetap bisa dipakai (mis. peta yang bisa di-zoom); hover: pembatas mengikuti kursor', en: 'drag: the divider moves by dragging its line and the content stays usable (e.g. a zoomable map); hover: the divider follows the pointer' }, "'drag' | 'hover'", "'drag'"],
          ['step', { id: 'Langkah tombol panah, dalam persen (PageUp/PageDown 10 kali lipat)', en: 'Step of the arrow keys, in percent (PageUp/PageDown ten times as much)' }, 'number', '1'],
          ['handle', { id: 'Tampilkan pegangan bulat berpanah di tengah pembatas. Bawaannya hanya garis pembatas, yang diseret atau difokus langsung untuk tombol panah, sehingga tidak ada yang menutupi isi', en: 'Show a round handle with arrows on the divider. By default only the divider line shows, dragged or focused itself for the arrow keys, so nothing covers the content' }, 'boolean', 'false'],
          ['beforeLabel / afterLabel', { id: 'Label di pojok tiap sisi, mis. "2024" dan "2026"; memudar saat pembatas hampir menutupinya', en: 'A label in the corner of each side, e.g. "2024" and "2026"; it fades when the divider is about to cover it' }, 'ReactNode', '-'],
          ['height', { id: 'Tinggi area (angka = px); isi gambar/video diregangkan memenuhi area (object-fit cover)', en: 'Height of the area (number = px); image / video content fills it (object-fit cover)' }, 'number | string', { id: 'tinggi isi after', en: 'the height of after' }],
          ['locale', { id: 'Teks: label (nama slider untuk pembaca layar)', en: 'Texts: label (the slider name for screen readers)' }, 'object', '-'],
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
          ['wrap', { id: 'Baris panjang turun ke bawah, bukan digeser ke samping', en: 'Long lines wrap instead of scrolling sideways' }, 'boolean', 'false'],
          ['maxHeight', { id: 'Batas tinggi; kode yang lebih panjang bisa digulir', en: 'Height limit; longer code scrolls' }, 'number | string', '-'],
          ['variant', { id: 'dark = panel gelap di kedua mode; light = ikut permukaan halaman (gelap di mode gelap)', en: 'dark = a dark panel in both modes; light = the page surface (dark in dark mode)' }, "'dark' | 'light'", "'dark'"],
          ['locale', { id: 'Teks: copy, copied, copyFailed, tabs', en: 'Texts: copy, copied, copyFailed, tabs' }, 'object', '-'],
          ...custom('code-block', ['header', 'title', 'tabs', 'tab', 'indicator', 'copy', 'body', 'line', 'lineNumber']),
        ],
      },
    ],
  },
  {
    id: 'watermark',
    group: 'dataDisplay',
    title: 'Watermark',
    description: {
      id: 'Teks atau gambar tipis yang miring dan berulang di atas isi, mis. "RAHASIA" atau nama pembaca dan tanggal di dokumen PO, agar tangkapan layar bisa dilacak.',
      en: 'A faint, tilted text or image repeated over content, e.g. "CONFIDENTIAL" or the reader\'s name and date on a PO document, so screenshots can be traced.',
    },
    api: [
      {
        name: 'Watermark',
        props: [
          ['content', { id: 'Teks tanda; array = satu baris per item', en: 'Mark text; an array gives one line per item' }, 'string | string[]', '-'],
          ['image', { id: 'URL gambar sebagai pengganti teks (PNG / SVG transparan)', en: 'Image URL instead of text (transparent PNG / SVG)' }, 'string', '-'],
          ['width / height', { id: 'Ukuran satu tanda (px)', en: 'Size of one mark (px)' }, 'number', { id: 'ukuran teks; gambar 120 × 64', en: 'the text size; image 120 × 64' }],
          ['rotate', { id: 'Kemiringan dalam derajat', en: 'Tilt in degrees' }, 'number', '-22'],
          ['gap', { id: 'Jarak antar tanda [x, y] (px)', en: 'Space between marks [x, y] (px)' }, '[number, number]', '[100, 100]'],
          ['offset', { id: 'Geser pola dari kiri atas [x, y] (px)', en: 'Shift of the pattern from the top left [x, y] (px)' }, '[number, number]', '[0, 0]'],
          [
            'font',
            { id: 'Gaya teks. Warna bawaan: hitam tipis, atau putih tipis di mode gelap', en: 'Text style. Default color: faint black, or faint white in dark mode' },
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
            { id: 'Ketahanan terhadap kerusakan: L 7%, M 15%, Q 25%, H 30%. Naik ke H otomatis bila ada icon', en: 'How much damage it survives: L 7%, M 15%, Q 25%, H 30%. Goes up to H by itself with an icon' },
            "'L' | 'M' | 'Q' | 'H'",
            "'M'",
          ],
          ['color / bgColor', { id: 'Warna kotak gelap / latar; tetap gelap di atas terang agar mudah dipindai', en: 'Dark module / background color; keep dark on light for scanners' }, 'string', "'#000000' / '#ffffff'"],
          ['bordered', { id: 'Bingkai putih bergaris', en: 'White framed box' }, 'boolean', 'true'],
          ['icon / iconSize', { id: 'URL gambar di tengah dan ukurannya (px)', en: 'Image URL in the middle and its size (px)' }, 'string / number', '- / 40'],
          ['margin', { id: 'Ruang kosong di tepi, dalam jumlah kotak', en: 'Blank margin around the code, in modules' }, 'number', { id: '1 dengan bingkai, 4 tanpa', en: '1 with a frame, 4 without' }],
          ['status', { id: 'Lapisan di atas kode', en: 'Layer over the code' }, "'active' | 'loading' | 'expired' | 'scanned'", "'active'"],
          ['onRefresh', { id: 'Tombol Refresh saat status expired', en: 'Refresh button when the status is expired' }, '() => void', '-'],
          ['locale', { id: 'Teks: label, expired, refresh, scanned, loading, tooLong', en: 'Texts: label, expired, refresh, scanned, loading, tooLong' }, 'object', '-'],
          ['aria-label', { id: 'Nama untuk pembaca layar (bawaan: "QR code: <value>")', en: 'Name for screen readers (default "QR code: <value>")' }, 'string', '-'],
          ...custom('qrcode', ['code', 'icon', 'status', 'refresh']),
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
          ['barWidth', { id: 'Lebar garis tersempit (px)', en: 'Width of the narrowest bar (px)' }, 'number', '2'],
          ['margin', { id: 'Ruang kosong kiri / kanan, dalam lebar garis tersempit', en: 'Blank space left / right, in narrowest-bar widths' }, 'number', '10'],
          ['color / bgColor', { id: 'Warna garis dan teks / latar', en: 'Bar and text color / background' }, 'string', "'#000000' / '#ffffff'"],
          ['showText / fontSize', { id: 'Teks nilai di bawah garis dan ukurannya (px)', en: 'The value as text under the bars and its size (px)' }, 'boolean / number', 'true / 14'],
          ['locale', { id: 'Teks: label, invalid', en: 'Texts: label, invalid' }, 'object', '-'],
          ['aria-label', { id: 'Nama untuk pembaca layar (bawaan: "Barcode: <value>")', en: 'Name for screen readers (default "Barcode: <value>")' }, 'string', '-'],
          ...custom('barcode', ['bars', 'text', 'error']),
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
          ['locale', { id: 'Teks: resize, collapse, expand', en: 'Texts: resize, collapse, expand' }, 'object', '-'],
          [
            'handleRender',
            { id: 'Ganti pegangan kecil di tengah pembatas, mis. ikon titik-titik', en: 'Replaces the small grip in the middle of a divider, e.g. a dotted icon' },
            '(info: { index: number; dragging: boolean; vertical: boolean }) => ReactNode',
            '-',
          ],
          ...custom('splitter', ['panel', 'divider', 'handle', 'collapse']),
        ],
      },
      {
        name: 'Splitter.Panel',
        props: [
          ['defaultSize', { id: 'Ukuran awal: px (240) atau persen (\'30%\'); tanpa ini panel berbagi sisa ruang', en: "Starting size: px (240) or percent ('30%'); without it panels share the space left" }, 'number | string', '-'],
          ['size', { id: 'Ukuran terkendali; perbarui dari onResize', en: 'Controlled size; update it from onResize' }, 'number | string', '-'],
          ['min / max', { id: 'Batas ukuran, px atau persen', en: 'Size limits, px or percent' }, 'number | string', '-'],
          ['collapsible', { id: 'Tombol di pembatas untuk melipat dan membuka panel (Enter pada pembatas juga)', en: 'A button on the divider folds the panel away and back (Enter on the divider too)' }, 'boolean', 'false'],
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
          ['src / alt', { id: 'Alamat gambar dan teks alternatif', en: 'Image address and alternative text' }, 'string', '-'],
          ['width / height', { id: 'Ukuran kotak gambar', en: 'Size of the image box' }, 'number | string', '-'],
          ['fallback', { id: 'Gambar pengganti bila src gagal dimuat', en: 'Image shown when src fails to load' }, 'string', '-'],
          ['placeholder', { id: 'true: kotak abu berdenyut selama dimuat; node: placeholder sendiri; false: tanpa', en: 'true: a pulsing grey box while loading; a node: your own; false: none' }, 'boolean | ReactNode', 'true'],
          [
            'preview',
            {
              id: 'false mematikan pratinjau. src: gambar lain (mis. resolusi tinggi) untuk pratinjau; open / onOpenChange: terkendali; download: tombol unduh; mask: isi sendiri lapisan saat disorot (bawaan ikon mata dan "Preview")',
              en: 'false turns the preview off. src: another image (e.g. high resolution) for the preview; open / onOpenChange: controlled; download: a download button; mask: own content of the hover layer (default an eye icon and "Preview")',
            },
            'boolean | { src?: string, open?: boolean, onOpenChange?: ((open: boolean) => void), download?: boolean, mask?: ReactNode }',
            'true',
          ],
          ['rootClassName / rootStyle', { id: 'Class / style kotak luar (mis. rounded-lg, aspect-square); sama dengan classNames.root / styles.root', en: 'Outer box class / style (e.g. rounded-lg, aspect-square); same as classNames.root / styles.root' }, 'string / React.CSSProperties', '-'],
          ['className / style', { id: 'Class / style elemen <img> (bukan kotak luar)', en: 'Class / style of the <img> (not the outer box)' }, 'string / React.CSSProperties', '-'],
          custom('image', ['img', 'placeholder', 'error', 'mask', 'preview', 'toolbar'])[1],
          [
            'locale',
            { id: 'Teks: preview, dialog, close, previous, next, zoomIn, zoomOut, rotateLeft, rotateRight, flipHorizontal, flipVertical, reset, download, error, counter(i, n)', en: 'Texts: preview, dialog, close, previous, next, zoomIn, zoomOut, rotateLeft, rotateRight, flipHorizontal, flipVertical, reset, download, error, counter(i, n)' },
            'object',
            '-',
          ],
        ],
      },
      {
        name: 'Image.PreviewGroup',
        props: [
          ['children', { id: 'Image di dalamnya berbagi satu pratinjau dengan penghitung dan tombol sebelumnya / berikutnya (juga panah kiri/kanan)', en: 'Images inside share one preview with a counter and previous / next (left / right arrows too)' }, 'ReactNode', '-'],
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
          ['tooltip', { id: 'Keterangan saat disorot', en: 'Hint on hover' }, 'ReactNode', '-'],
          ['type', { id: 'Tampilan', en: 'Look' }, "'default' | 'primary'", "'default'"],
          ['shape', { id: 'Bentuk', en: 'Shape' }, "'circle' | 'square'", "'circle'"],
          ['badge', { id: 'Angka atau titik di pojok (props Badge)', en: 'Number or dot on the corner (Badge props)' }, '{ count?, dot?, color?, overflowCount?, showZero? }', '-'],
          ['href / target', { id: 'Jadikan tautan', en: 'Render as a link' }, 'string', '-'],
          ['onClick', { id: 'Saat diklik', en: 'On click' }, '(e) => void', '-'],
          [
            'position',
            { id: 'fixed: menempel di jendela; absolute: di dalam induk yang relative. Atur letak lewat style (right / bottom / left / top)', en: 'fixed: pinned to the window; absolute: inside a relative parent. Place it with style (right / bottom / left / top)' },
            "'fixed' | 'absolute'",
            "'fixed' (right 24, bottom 48)",
          ],
          ['color', { id: 'Warna latar: nama warna tema atau warna CSS apa saja (ikon jadi putih)', en: 'Background: a theme color name or any CSS color (white icon)' }, 'string', '-'],
          ...custom('float-button', ['icon', 'description', 'badge']),
          ['style', { id: 'Tombol tunggal: mengatur letak bungkusnya (right / bottom); di dalam Group: gaya tombolnya. Gaya tombol tunggal lewat styles.root', en: 'Standalone: places its wrapper (right / bottom); inside a Group: styles the button. Style a standalone button through styles.root' }, 'React.CSSProperties', '-'],
        ],
      },
      {
        name: 'FloatButton.Group',
        props: [
          ['trigger', { id: 'Buka daftar dengan klik atau hover; tanpa trigger tombol selalu tampil', en: 'Open the list on click or hover; without it the buttons are always shown' }, "'click' | 'hover'", '-'],
          ['open / onOpenChange', { id: 'Terkendali', en: 'Controlled' }, 'boolean / (open) => void', '-'],
          ['placement', { id: 'Arah daftar terbuka', en: 'Direction the list opens' }, "'top' | 'bottom' | 'left' | 'right'", "'top'"],
          ['icon / closeIcon', { id: 'Ikon tombol utama saat tertutup / terbuka', en: 'Main button icon when closed / open' }, 'ReactNode', '+ / ×'],
          ['shape', { id: 'Bentuk tombol; square tanpa trigger menyatukannya dalam satu panel', en: 'Button shape; square without a trigger joins them in one panel' }, "'circle' | 'square'", "'circle'"],
          ['type / tooltip / description / badge', { id: 'Untuk tombol utama', en: 'For the main button' }, '-', '-'],
          ['position', { id: 'Sama seperti FloatButton; style mengatur letak grup', en: 'Same as FloatButton; style places the group' }, "'fixed' | 'absolute'", "'fixed'"],
          ['locale', { id: 'Teks: open, close', en: 'Texts: open, close' }, 'object', '-'],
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
          ['locale', { id: 'Teks: backTop', en: 'Texts: backTop' }, 'object', '-'],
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
          ['onClose', { id: 'Tombol ×, Esc, dan setelah Selesai', en: 'The × button, Esc, and after Finish' }, '(current) => void', '-'],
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
          ['mask', { id: 'Redupkan halaman di sekitar sorotan', en: 'Dim the page around the highlight' }, 'boolean', 'true'],
          ['arrow', { id: 'Panah ke arah target', en: 'Arrow pointing at the target' }, 'boolean', 'true'],
          ['placement', { id: 'Sisi panel; pindah sendiri bila tidak muat', en: 'Panel side; switches when it does not fit' }, "'top' | 'bottom' | 'left' | 'right' (+ Left / Right / Top / Bottom)", "'bottom'"],
          ['gap', { id: 'Jarak di sekitar target dan sudut sorotan', en: 'Space around the target and the highlight corner radius' }, '{ offset?: number, radius?: number }', '{ offset: 6, radius: 8 }'],
          ['type', { id: 'primary: panel berwarna tema', en: 'primary: a panel in the theme color' }, "'default' | 'primary'", "'default'"],
          ['indicatorsRender', { id: 'Ganti penanda langkah', en: 'Replace the step indicator' }, '(current, total) => ReactNode', '-'],
          ['scrollIntoViewOptions', { id: 'Gulir target ke layar bila belum terlihat', en: 'Scroll the target into view when it is not visible' }, 'boolean | ScrollIntoViewOptions', 'true'],
          ['zIndex', { id: 'Lapisan', en: 'Layer' }, 'number', '1001'],
          ['locale', { id: 'Teks: next, previous, finish, close, counter(i, n)', en: 'Texts: next, previous, finish, close, counter(i, n)' }, 'object', '-'],
          ...custom('tour', ['mask', 'arrow', 'cover', 'close', 'header', 'title', 'description', 'footer', 'indicators', 'indicator', 'prev', 'next']),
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
              id: 'Aksi. statuses: hanya tampil pada status itu; can: false / (status) => boolean untuk izin; overflow: selalu di menu; type primary didahulukan jadi tombol',
              en: 'Actions. statuses: shown only in those statuses; can: false / (status) => boolean for permissions; overflow: always in the menu; primary ones get a button first',
            },
            '{ key, label, icon?, type?, danger?, onClick?, disabled?, loading?, statuses?, can?, hidden?, overflow? }[]',
            '[]',
          ],
          ['maxActions', { id: 'Jumlah tombol sebelum sisanya masuk menu', en: 'Buttons shown before the rest go into the menu' }, 'number', '3'],
          ['collapseBelow', { id: 'Lebar header (px) di bawahnya aksi dilipat jadi satu tombol + menu', en: 'Header width (px) below which actions fold into one button + menu' }, 'number', '640'],
          ['onBack', { id: 'Menampilkan tombol kembali', en: 'Shows a back button' }, '() => void', '-'],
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
          ['locale', { id: 'Teks: back, more, actions', en: 'Texts: back, more, actions' }, 'object', '-'],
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
          ['onApprove', { id: 'Setujui satu atau beberapa dokumen; boleh mengembalikan Promise (tombol loading)', en: 'Approve one or more documents; may return a Promise (loading button)' }, '(keys) => void | Promise', '-'],
          ['onReject', { id: 'Tolak dengan alasan dari dialog', en: 'Reject with the reason from the dialog' }, '(keys, reason, detail) => void | Promise', '-'],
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
            '(item, actions: { approve, reject, open, toggle, selected, urgent, busy, amount, checkbox, buttons }) => ReactNode',
            '-',
          ],
          ...custom('approval-inbox', ['delegation', 'tabs', 'count', 'search', 'toolbar', 'list', 'item', 'item-check', 'item-body', 'item-title', 'item-meta', 'amount', 'sla', 'actions', 'action', 'empty']),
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
          ['size', { id: 'small: bar tipis satu baris untuk sel tabel', en: 'small: a thin one-line bar for table cells' }, "'default' | 'small'", "'default'"],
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
          ['locale', { id: 'Teks: budget, actual, committed, request, remaining, over, overBy(a), nearLimit, used(p), total', en: 'Texts: budget, actual, committed, request, remaining, over, overBy(a), nearLimit, used(p), total' }, 'object', '-'],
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
          ['acceptedKeys / onAccept', { id: 'Baris yang selisihnya diterima, dan tombol untuk menerimanya', en: 'Lines whose variance was accepted, and the button to accept one' }, 'string[] / (key, line, result) => void', '[] / -'],
          ['actions', { id: 'Isi sendiri untuk kolom terakhir', en: 'Your own content for the last column' }, '(line, result) => ReactNode', '-'],
          ['formatter', { id: 'Format harga dan nilai', en: 'Price and amount format' }, '(value) => string', '-'],
          ['title', { id: 'Judul di atas tabel, mis. nomor PO dan vendor', en: 'Title above the table, e.g. PO number and vendor' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks kolom, statuses (per status), summary(counts, n), toleranceNote(t)', en: 'Column texts, statuses (per status), summary(counts, n), toleranceNote(t)' }, 'object', '-'],
          ...custom('three-way-match', ['header', 'title', 'status', 'summary', 'counts', 'container', 'table', 'thead', 'header-cell', 'row', 'item', 'cell', 'footer', 'action']),
        ],
      },
      {
        name: 'ThreeWayMatch.Badge',
        props: [
          ['lines', { id: 'Baris yang sama dengan ThreeWayMatch; hasil keseluruhan dihitung darinya', en: 'The same lines as ThreeWayMatch; the overall result is worked out from them' }, '{ key, item, po, gr?, invoice? }[]', '-'],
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
          ['locale', { id: 'Teks: score, grade, weight, trend, vendor, rank, overall, notScored, best, change(d, teks): d = angka perubahan, teks = angka itu yang sudah diformat', en: 'Texts: score, grade, weight, trend, vendor, rank, overall, notScored, best, change(d, text): d = the change as a number, text = the same number formatted' }, 'object', '-'],
          ...custom('vendor-scorecard', ['header', 'ring', 'name', 'grade', 'description', 'trend', 'criteria', 'criterion', 'criterion-label', 'bar', 'fill', 'value', 'history']),
        ],
      },
      {
        name: 'VendorScorecard.Compare',
        props: [
          ['vendors', { id: 'Vendor yang dibandingkan; diurutkan dari skor tertinggi', en: 'Vendors to compare; sorted from the highest score' }, '{ key, name, scores, history? }[]', '[]'],
          ['criteria / max / grades / locale', { id: 'Sama seperti VendorScorecard', en: 'Same as VendorScorecard' }, '-', '-'],
          ['onSelect', { id: 'Membuat baris bisa diklik / Enter', en: 'Makes rows clickable / Enter' }, '(vendor) => void', '-'],
          ...custom('vendor-scorecard-compare', ['table', 'thead', 'header-cell', 'row', 'cell', 'best', 'grade']),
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
          ['signatures', { id: 'Kotak tanda tangan', en: 'Signature boxes' }, '{ role, name?, title?, date?, signature? }[]', '[]'],
          ['footer / footerNote', { id: 'Catatan di bawah lembar / teks pendek di margin kiri bawah setiap halaman cetak', en: 'Note at the bottom of the sheet / short text in the bottom left margin of every printed page' }, 'ReactNode / string', '-'],
          ['size / orientation / margin', { id: 'Ukuran kertas, arah, dan tepi (di layar dan saat dicetak)', en: 'Paper size, orientation, and margin (on screen and printed)' }, "'A3' | 'A4' | 'A5' | 'Letter' | 'Legal' / 'portrait' | 'landscape' / string", "'A4' / 'portrait' / '14mm'"],
          ['toolbar / toolbarExtra', { id: 'Tombol Cetak di atas lembar, dan isi tambahan di sampingnya', en: 'The Print button above the sheet, and extra content next to it' }, 'boolean / ReactNode', 'true / -'],
          ['onBeforePrint / onAfterPrint', { id: 'Sebelum / sesudah dialog cetak', en: 'Before / after the print dialog' }, '() => void', '-'],
          ['locale', { id: 'Teks: print, pageText(page, pages) → potongan teks, hint, signedBy, date', en: 'Texts: print, pageText(page, pages) → text parts, hint, signedBy, date' }, 'object', '-'],
          ...custom('print-layout', ['toolbar', 'page', 'header', 'company', 'meta', 'body', 'signatures', 'signature', 'footer']),
        ],
      },
      {
        name: 'PrintLayout.Table',
        props: [
          ['columns', { id: 'Kolom; render untuk isi sendiri', en: 'Columns; render for your own content' }, "{ key, title, align?: 'left' | 'right' | 'center', width?, render?(value, row, i) }[]", '[]'],
          ['data / summary', { id: 'Baris, dan baris ringkasan di bawah (label + nilai)', en: 'Rows, and summary rows at the foot (label + value)' }, 'object[] / { label, value, strong? }[]', '[]'],
          ...custom('print-table', ['header-row', 'header-cell', 'row', 'cell', 'summary']),
        ],
      },
      {
        name: 'PrintLayout.print(element, options?)',
        props: [['element', { id: 'Cetak elemen lembar mana pun lewat kode', en: 'Print any sheet element from code' }, '(HTMLElement, { onBeforePrint?, onAfterPrint? }) => void', '-']],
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
          ['height', { id: 'Tinggi gulir badan grid', en: 'Scroll height of the grid body' }, 'number | string', '360'],
          ['showRowNumbers', { id: 'Kolom nomor baris (tombol hapus muncul saat disorot)', en: 'Row number column (a delete button shows on hover)' }, 'boolean', 'true'],
          ['allowAddRow / allowDeleteRow', { id: 'Tombol tambah baris / hapus baris', en: 'Add row / delete row buttons' }, 'boolean', 'true'],
          ['readOnly', { id: 'Hanya berpindah dan menyalin; ikut Form disabled', en: 'Only move and copy; follows a disabled Form' }, 'boolean', 'false'],
          ['size', { id: 'Tinggi baris', en: 'Row height' }, "'middle' | 'small'", "'middle'"],
          [
            'locale',
            { id: 'Teks: addRow, deleteRow, undo, redo, total, errors(n), noErrors, required, number, date, option, min(v), max(v), cellLabel(row, column), edited, newRow, hint. Juga dari ConfigProvider locale.EditableGrid', en: 'Texts: addRow, deleteRow, undo, redo, total, errors(n), noErrors, required, number, date, option, min(v), max(v), cellLabel(row, column), edited, newRow, hint. Also from ConfigProvider locale.EditableGrid' },
            'object',
            '-',
          ],
          ['aria-label / id', { id: 'Nama grid untuk pembaca layar / id elemen grid', en: 'Grid name for screen readers / id of the grid element' }, 'string / string', '-'],
          ['rowClassName', { id: 'Class untuk baris, mis. menandai baris yang perlu dicek', en: 'Classes for a body row, e.g. to mark rows that need a check' }, 'string | ((row, index) => string)', '-'],
          ...custom('editable-grid', ['scroll', 'table', 'thead', 'header-row', 'header-cell', 'row-number', 'tbody', 'row', 'cell', 'summary', 'summary-cell', 'empty', 'footer', 'status']),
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
          ['accept', { id: 'Jenis file yang diterima', en: 'Accepted file types' }, 'string', "'.xlsx,.csv'"],
          ['gridHeight', { id: 'Tinggi grid di langkah Periksa', en: 'Height of the grid in the Review step' }, 'number', '340'],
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
          ['color', { id: 'Satu warna untuk semua tahap, sebagai ganti biru bertingkat', en: 'One color for every stage instead of the blue steps' }, 'string', '-'],
          ['height', { id: 'Tinggi grafik (px)', en: 'Chart height (px)' }, 'number', '300'],
          ['meta', { id: 'Nama tampilan dan format angka per field', en: 'Display name and number format per field' }, '{ [field]: { alias?, formatter? } }', '-'],
          ['locale', { id: 'Teks: conversion, ofFirst, stage', en: 'Texts: conversion, ofFirst, stage' }, 'object', '-'],
          ['loading / aria-label', { id: 'Indikator muat / nama grafik untuk pembaca layar', en: 'Loading indicator / chart name for screen readers' }, 'boolean / string', '-'],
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
          ['label', { id: 'Nilai di atas / bawah batang bila muat', en: 'Value above / below each bar when it fits' }, 'boolean', 'true'],
          ['maxColumnWidth', { id: 'Lebar batang maksimum (px)', en: 'Maximum bar width (px)' }, 'number', '40'],
          ['height', { id: 'Tinggi grafik (px)', en: 'Chart height (px)' }, 'number', '300'],
          ['meta', { id: 'Nama tampilan dan format angka per field', en: 'Display name and number format per field' }, '{ [field]: { alias?, formatter? } }', '-'],
          ['locale', { id: 'Teks: increase, decrease, total, runningTotal', en: 'Texts: increase, decrease, total, runningTotal' }, 'object', '-'],
          ['loading / aria-label', { id: 'Indikator muat / nama grafik untuk pembaca layar', en: 'Loading indicator / chart name for screen readers' }, 'boolean / string', '-'],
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
          ['locale', { id: 'Teks: target', en: 'Texts: target' }, 'object', '-'],
          ['loading / aria-label', { id: 'Indikator muat / nama untuk pembaca layar (role="meter")', en: 'Loading indicator / name for screen readers (role="meter")' }, 'boolean / string', '-'],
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
          ['locale', { id: 'Teks: less, more, noData', en: 'Texts: less, more, noData' }, 'object', '-'],
          ['loading / aria-label', { id: 'Indikator muat / nama untuk pembaca layar; keempat tombol panah berpindah sel', en: 'Loading indicator / name for screen readers; all four arrow keys move between cells' }, 'boolean / string', '-'],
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
          DUAL_AXES_ROW,
          ['height', { id: 'Tinggi grafik (px)', en: 'Chart height (px)' }, 'number', '300'],
          ['meta', { id: 'Nama tampilan dan format angka per field', en: 'Display name and number format per field' }, '{ [field]: { alias?, formatter? } }', '-'],
          ['loading / aria-label', { id: 'Indikator muat / nama grafik untuk pembaca layar', en: 'Loading indicator / chart name for screen readers' }, 'boolean / string', '-'],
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
          [
            'locale',
            { id: 'Teks: task, day, week, month, today, start, end, duration(n), progress, milestone, after, zoom, expand, collapse', en: 'Texts: task, day, week, month, today, start, end, duration(n), progress, milestone, after, zoom, expand, collapse' },
            'object',
            '-',
          ],
          ['aria-label', { id: 'Nama untuk pembaca layar; panah atas/bawah berpindah pekerjaan, kiri/kanan membuka/melipat grup', en: 'Name for screen readers; up / down arrows move between tasks, left / right fold groups' }, 'string', '-'],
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
            '(text, { fields, now, builtIn }) => Promise<{ filters, search?, parts? }>',
            '-',
          ],
          ['parseDelay', { id: 'Jeda mengetik sebelum parse dipanggil (ms)', en: 'Typing pause before parse runs (ms)' }, 'number', '600'],
          ['examples', { id: 'Contoh kalimat yang bisa diklik saat kotak kosong', en: 'Clickable example sentences while the box is empty' }, 'string[]', '-'],
          ['value / defaultValue / onChange', { id: 'Teks yang diketik', en: 'The typed text' }, 'string / string / (text) => void', "'' "],
          ['now', { id: '"Hari ini" untuk tanggal relatif (bulan ini, minggu lalu)', en: '"Today" for relative dates (this month, last week)' }, 'Date', { id: 'saat dibuka', en: 'when opened' }],
          ['lang', { id: 'Bahasa angka: id = "M" berarti miliar, en = million. Bawaan: ditebak dari teks', en: 'Number language: id = "M" means billion (miliar), en = million. Default: guessed from the text' }, "'id' | 'en'", '-'],
          ['stopWords', { id: 'Kata tambahan yang diabaikan, mis. ["po", "pesanan"]', en: 'Extra words to ignore, e.g. ["po", "orders"]' }, 'string[]', '-'],
          ['placeholder / size / variant / disabled', { id: 'Seperti Input; size, variant, dan disabled ikut Form / ConfigProvider', en: 'Like Input; size, variant and disabled follow Form / ConfigProvider' }, '-', '-'],
          ['locale', { id: 'Teks: placeholder, understood, search, apply, examples, nothing, reading, parseError, remove, ariaLabel, ops', en: 'Texts: placeholder, understood, search, apply, examples, nothing, reading, parseError, remove, ariaLabel, ops' }, 'object', '-'],
          ['chipRender', { id: 'Isi chip filter yang dikenali sendiri; tombol × tetap ada', en: 'Own content of a recognized-filter chip; the × button stays' }, '(filter, info: { field, text: string }) => ReactNode', '-'],
          ['aria-label', { id: 'Nama kotak untuk pembaca layar', en: 'Name of the box for screen readers' }, 'string', '-'],
          ...custom('smart-filter', ['field', 'input', 'clear', 'preview', 'sentence', 'mark', 'chips', 'chip', 'examples', 'example']),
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
          ['title', { id: 'Judul panel', en: 'Panel title' }, 'ReactNode', "'Summary'"],
          ['onFeedback', { id: 'Menampilkan tombol jempol; dipanggil dengan penilaian dan teksnya', en: 'Shows the thumbs; called with the rating and the text' }, "(value: 'up' | 'down', text) => void", '-'],
          ['onDone', { id: 'Setelah ringkasan lengkap', en: 'After a complete summary' }, '(text) => void', '-'],
          ['disclaimer', { id: 'Catatan di bawah ringkasan; false menyembunyikannya', en: 'Note under the summary; false hides it' }, 'boolean | ReactNode', 'true'],
          ['sources', { id: 'Dokumen yang menjadi dasar ringkasan, tampil di bawahnya; href membuatnya bisa diklik', en: 'Documents the summary is based on, shown under it; href makes one a link' }, '(string | { key?: string, title: ReactNode, href?: string, description?: string })[]', '-'],
          ['renderSource', { id: 'Gambar satu sumber sendiri', en: 'Draw one source yourself' }, '(source, index: number) => ReactNode', '-'],
          ['actions', { id: 'Tombol tambahan di kepala panel, sebelum tombol bawaan', en: 'Extra buttons in the header, before the built-in ones' }, 'ReactNode', '-'],
          ['locale', { id: 'Teks: title, aiGenerated, intro, generate, regenerate, stop, stopped, copy, copied, good, bad, thanks, error, retry, writing, disclaimer, sources', en: 'Texts: title, aiGenerated, intro, generate, regenerate, stop, stopped, copy, copied, good, bad, thanks, error, retry, writing, disclaimer, sources' }, 'object', '-'],
          ...custom('ai-summary', ['accent', 'header', 'icon', 'title', 'badge', 'actions', 'body', 'intro', 'skeleton', 'error', 'stopped', 'sources', 'source', 'footer', 'disclaimer', 'feedback']),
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
              id: 'Hasil baca layanan OCR/AI aplikasi: nilai, keyakinan 0–1, bbox sumber dalam persen halaman, type untuk mengubah (number/money membaca 1.250.000), render untuk tampilan',
              en: "What the app's OCR / AI service read: value, a 0–1 confidence, the source bbox in percent of the page, type for editing (number / money read 1,250,000), render for display",
            },
            "{ key, label, value, confidence, bbox?: { x, y, w, h }, type?: 'text' | 'number' | 'money' | 'date', render? }[]",
            '[]',
          ],
          ['value / defaultValue / onChange', { id: 'Keputusan per field', en: 'Decision per field' }, "{ [key]: { status: 'accepted' | 'edited' | 'rejected', value? } }", '{}'],
          ['threshold', { id: 'Batas keyakinan untuk "terima semua" dan level tinggi', en: 'Confidence for "accept all" and the high level' }, 'number', '0.85'],
          ['onSubmit', { id: 'Nilai field yang diterima dan diubah', en: 'Values of the accepted and edited fields' }, '(values, decisions) => void', '-'],
          ['previewHeight', { id: 'Tinggi area dokumen', en: 'Height of the document area' }, 'number | string', '520'],
          ['title / locale', { id: 'Judul panel; teks: title, document, reviewed(done, total), acceptAbove(n, pct), accept, edit, reject, undo, save, cancel, submit(n), status, level, was, empty, noSource', en: 'Panel title; texts: title, document, reviewed(done, total), acceptAbove(n, pct), accept, edit, reject, undo, save, cancel, submit(n), status, level, was, empty, noSource' }, 'ReactNode / object', '-'],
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
      id: 'Saran nilai dari layanan aplikasi di bawah field atau untuk baris, dengan Terima, Abaikan, dan alasannya; Tab di field menerima saran. AISuggestion.Group untuk banyak saran sekaligus.',
      en: "A suggested value from the app's service under a field or for a row, with Accept, Dismiss and the reason; Tab in the field accepts it. AISuggestion.Group for many at once.",
    },
    api: [
      {
        name: 'AISuggestion',
        props: [
          ['value / label', { id: 'Nilai yang disarankan (dikirim ke onAccept) dan cara menampilkannya', en: 'The suggested value (passed to onAccept) and how to show it' }, 'any / ReactNode', '-'],
          ['current', { id: 'Nilai sekarang: tampil sebagai koreksi "lama → baru"', en: 'The current value: shown as a correction "old → new"' }, 'any', '-'],
          ['reason / source / confidence', { id: 'Isi popover Kenapa?: alasan, sumber, keyakinan 0–1', en: 'Content of the Why? popover: reason, source, 0–1 confidence' }, 'ReactNode / ReactNode / number', '-'],
          ['onAccept / onDismiss', { id: 'Saat diterima / diabaikan; saran lalu tersembunyi', en: 'When accepted / dismissed; the suggestion then hides' }, '(value) => void / () => void', '-'],
          ['variant / title', { id: 'inline: baris tipis di bawah field; callout: kotak dengan judul', en: 'inline: a slim line under a field; callout: a box with a title' }, "'inline' | 'callout' / ReactNode", "'inline'"],
          ['for', { id: 'id input: Tab menerima saran selama input kosong atau berisi awal saran, Escape mengabaikan', en: 'Input id: Tab accepts while the input is empty or holds its start, Escape dismisses' }, 'string', '-'],
          ['open', { id: 'Kendali tampil dari luar', en: 'Controlled visibility' }, 'boolean', '-'],
          ['locale', { id: 'Teks: suggestion, accept, dismiss, why, whyTitle, confidence, source, tabHint, suggestions(n), acceptAll, dismissAll, allDone', en: 'Texts: suggestion, accept, dismiss, why, whyTitle, confidence, source, tabHint, suggestions(n), acceptAll, dismissAll, allDone' }, 'object', '-'],
          ...custom('ai-suggestion', ['icon', 'label', 'title', 'value', 'confidence', 'reason', 'actions', 'accept', 'why', 'dismiss', 'hint']),
        ],
      },
      {
        name: 'AISuggestion.Group',
        props: [
          ['items', { id: 'Saran per field atau baris', en: 'Suggestions per field or row' }, '{ key, title, value, label?, current?, reason?, source?, confidence? }[]', '[]'],
          ['onAccept / onDismiss', { id: 'Per item', en: 'Per item' }, '(item) => void', '-'],
          ['onAcceptAll', { id: 'Terima semua sekaligus; tanpa ini onAccept dipanggil per item', en: 'Accept all at once; without it onAccept runs per item' }, '(items) => void', '-'],
          ['title', { id: 'Judul kotak', en: 'Box title' }, 'ReactNode', { id: "'n suggestions'", en: "'n suggestions'" }],
          ['locale', { id: 'Teks (kunci sama seperti AISuggestion)', en: 'Texts (same keys as AISuggestion)' }, 'object', '-'],
          [
            'itemRender',
            { id: 'Gambar isi satu baris sendiri; origin adalah isi bawaannya, accept() / dismiss() memutuskan item itu', en: "Draw one row's content yourself; origin is the built-in content, accept() / dismiss() decide that item" },
            '(item, info: { origin: ReactNode, accept: () => void, dismiss: () => void }) => ReactNode',
            '-',
          ],
          ...custom('ai-suggestion-group', ['header', 'icon', 'title', 'toolbar', 'list', 'item', 'item-title', 'value', 'confidence', 'actions', 'accept', 'why', 'dismiss', 'empty']),
        ],
      },
    ],
  },
  {
    id: 'swipeaction',
    group: 'dataDisplay',
    title: 'SwipeAction',
    description: {
      id: 'Baris atau kartu yang digeser ke samping untuk memunculkan aksi, mis. geser kanan untuk menyetujui dan kiri untuk menolak. Geser jauh langsung menjalankan aksi terluar; juga bisa dengan mouse dan keyboard.',
      en: 'A row or card that slides sideways to uncover actions, e.g. swipe right to approve and left to reject. A long swipe runs the outer action straight away; mouse and keyboard work too.',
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
          ['fullSwipe', { id: 'Geser jauh menjalankan aksi terluar tanpa perlu mengetuk; bisa dibatasi ke satu sisi', en: 'A long swipe runs the outer action without a tap; can be limited to one side' }, "boolean | 'left' | 'right'", 'true'],
          ['fullRatio', { id: 'Bagian lebar baris yang dibutuhkan untuk geser jauh', en: 'Share of the row width a long swipe needs' }, 'number', '0.6'],
          ['closeOnAction', { id: 'Baris kembali menutup setelah aksi dijalankan', en: 'The row closes after an action ran' }, 'boolean', 'true'],
          ['onAction', { id: 'Dipanggil saat aksi dijalankan (diketuk atau geser jauh)', en: 'Called when an action runs (tapped or long swipe)' }, '(action, side) => void', '-'],
          ['onOpenChange', { id: 'Sisi yang terbuka berubah', en: 'The uncovered side changed' }, "(side: 'left' | 'right' | null) => void", '-'],
          ['disabled', { id: 'Tidak bisa digeser', en: 'Cannot be swiped' }, 'boolean', 'false'],
          ['ref', { id: 'Kendali dari luar. swipeOut(side) menerbangkan isi ke sisi itu lalu menjalankan aksi terluarnya, sama seperti geser jauh (mis. untuk tombol Setujui / Tolak di luar baris)', en: 'Control from outside. swipeOut(side) flies the content out to that side and runs its outer action, as a long swipe does (e.g. for Approve / Reject buttons outside the row)' }, "{ open(side), close(), swipeOut(side) }", '-'],
          ['locale', { id: 'Teks: actions (nama grup aksi untuk pembaca layar)', en: 'Texts: actions (name of the action group for screen readers)' }, 'object', '-'],
          ...custom('swipe-action', ['actions', 'action', 'action-icon', 'action-text', 'content']),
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
          ['onClose', { id: 'Tarikan ke bawah, klik mask, tombol ×, dan Esc', en: 'Downward drag, mask click, the × button, and Esc' }, '(e?) => void', '-'],
          ['snapPoints', { id: 'Titik henti: bagian tinggi layar (0.4), persen (\'60%\') atau piksel (320)', en: "Snap points: share of the height (0.4), a percentage ('60%') or pixels (320)" }, '(number | string)[]', '[0.5, 0.92]'],
          ['defaultSnap', { id: 'Indeks titik saat dibuka', en: 'Snap index it opens at' }, 'number', '0'],
          ['activeSnap / onSnapChange', { id: 'Titik terkendali', en: 'Controlled snap index' }, 'number / (index) => void', '-'],
          ['title / footer', { id: 'Judul (bisa diseret) dan bagian bawah yang selalu terlihat', en: 'Title (draggable) and a bottom part that always shows' }, 'ReactNode', '-'],
          ['dismissible', { id: 'Bisa ditutup dengan tarikan, mask, dan Esc', en: 'Closes by dragging down, the mask, and Esc' }, 'boolean', 'true'],
          ['handle', { id: 'Pegangan di atas; juga tombol (klik / panah atas-bawah) untuk pindah titik', en: 'Handle on top; also a button (click / up-down arrows) to change point' }, 'boolean', 'true'],
          ['mask / maskClosable / keyboard / closable', { id: 'Latar gelap, tutup saat klik latar, Esc, tombol ×', en: 'Dark backdrop, close on backdrop click, Esc, the × button' }, 'boolean', 'true'],
          ['getContainer', { id: 'Tempat render: bawaan document.body; false = di tempat, mengisi induk yang berposisi (mis. bingkai HP)', en: 'Where it renders: default document.body; false = in place, filling the positioned parent (e.g. a phone frame)' }, 'false | (() => HTMLElement | null)', '-'],
          ['zIndex', { id: 'z-index lapisan', en: 'Layer z-index' }, 'number', '1000'],
          ['locale', { id: 'Teks: close, resize, dialog', en: 'Texts: close, resize, dialog' }, 'object', '-'],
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
      id: 'Area gulir yang memuat ulang saat ditarik ke bawah dari posisi paling atas, mis. daftar approval. Indikatornya menunjukkan tarik, lepas, memuat, dan selesai; pengguna keyboard mendapat tombol Muat ulang.',
      en: 'A scroll area that refreshes when pulled down from the very top, e.g. a list of approvals. The indicator shows pull, release, refreshing, and done; keyboard users get a Refresh button.',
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
          ['indicator', { id: 'Gambar indikator sendiri', en: 'Draw your own indicator' }, "(state: 'pull' | 'release' | 'refreshing' | 'done', { distance, progress }) => ReactNode", '-'],
          ['height', { id: 'Tinggi area gulir (atau atur lewat className)', en: 'Height of the scroll area (or set it with className)' }, 'number | string', '-'],
          ['locale', { id: 'Teks: pull, release, refreshing, done, refresh', en: 'Texts: pull, release, refreshing, done, refresh' }, 'object', '-'],
          ...custom('pull-to-refresh', ['refresh', 'indicator', 'content']),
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
      id: 'Halaman detail: kepala dokumen dengan status, SLA, dan tombol keputusan; Descriptions, LineItems mode baca, CommentThread, ApprovalFlow, dan Timeline.',
      en: 'Detail page: a document header with status, SLA and decision buttons; Descriptions, read-only LineItems, CommentThread, ApprovalFlow, and Timeline.',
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
      id: 'Dashboard purchasing: kotak KPI dengan tren, grafik Column, Pie, dan Line, pemakaian budget per departemen, dan antrean approval terdekat SLA.',
      en: 'Purchasing dashboard: KPI tiles with trends, Column, Pie and Line charts, budget use per department, and the approval queue closest to its SLA.',
    },
    api: [],
  },
  {
    id: 'templates-settings',
    group: 'templates',
    title: { id: 'Pengaturan', en: 'Settings' },
    description: {
      id: 'Halaman pengaturan: Tabs di samping untuk profil, notifikasi, aturan approval, dan keamanan; tiap tab satu Form dengan Simpan yang aktif hanya bila ada perubahan.',
      en: 'Settings page: side Tabs for profile, notifications, approval rules and security; each tab is a Form whose Save turns on only after a change.',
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
      id: 'Penerimaan barang atas PO: jumlah diterima dibanding dipesan per baris, barang ditolak dengan alasan, foto bukti, sisa yang belum datang, dan riwayat penerimaan sebagian.',
      en: 'Receiving goods against a purchase order: received versus ordered quantity per line, rejected goods with a reason, photo proof, what is still to come, and the history of partial receipts.',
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
      id: 'Halaman master data (contoh: barang): pencarian, filter kategori dan status, Table dengan status aktif dan ekspor Excel, form tambah dan ubah di Drawer dengan validasi (kode unik, nama tidak dobel), nonaktifkan dengan konfirmasi, serta impor dari Excel lewat ImportWizard.',
      en: 'A master data page (example: items): search, category and status filters, a Table with an active status and Excel export, add and edit forms in a Drawer with validation (unique code, no repeated names), deactivating with a confirmation, and importing from Excel through ImportWizard.',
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
      id: 'Halaman laporan: filter periode, departemen, dan dimensi pengelompokan, Statistic dengan tren dibanding periode lalu, grafik Column dan Pie, Table dengan groupBy, subtotal, dan total keseluruhan, ekspor Excel lengkap dengan subtotal, dan pratinjau cetak PrintLayout.',
      en: 'A report page: period, department and grouping dimension filters, Statistics with a trend against the previous period, Column and Pie charts, a Table with groupBy, subtotals and a grand total, Excel export with the subtotals, and a PrintLayout print preview.',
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
      id: 'Halaman masuk tanpa bingkai aplikasi, lupa kata sandi dalam tiga langkah (email, kode OTP, kata sandi baru), dan halaman error 403, 404, dan 500 dengan Result di dalam bingkai aplikasi.',
      en: 'A sign-in page without the app frame, forgot password in three steps (email, one-time code, new password), and 403, 404 and 500 error pages with Result inside the app frame.',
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
          ['onFinish', { id: 'Dipanggil dengan nilai bila validasi lolos; nilai field yang tersembunyi tidak ikut', en: 'Called with the values when validation passes; hidden fields are left out' }, '(values) => void', '-'],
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
          ['actions', { id: 'Tombol kirim + atur ulang (true), tanpa tombol (false), atau isi sendiri', en: 'Submit + reset buttons (true), none (false), or your own content' }, 'boolean | ReactNode', 'true'],
          ['layout / columns', { id: 'Ganti layout dan jumlah kolom dari schema', en: "Override the schema's layout and column count" }, "'vertical' | 'horizontal' | 'inline' / 1-4", '-'],
          ['labelCol / wrapperCol / size / disabled / variant / requiredMark / colon / name', { id: 'Diteruskan ke Form', en: 'Passed to Form' }, '-', '-'],
          ['locale', { id: 'Teks: submit, reset, yes, no, empty, upload, signature, mustCheck(label), unknownType(type)', en: 'Texts: submit, reset, yes, no, empty, upload, signature, mustCheck(label), unknownType(type)' }, 'object', '-'],
          [
            'itemClassNames / itemStyles',
            { id: 'Diteruskan ke Form: class / style per bagian untuk setiap Form.Item (label, control, help, ...)', en: 'Passed to Form: class / style per part for every Form.Item (label, control, help, ...)' },
            'object / object',
            '-',
          ],
          ...custom('schema-form', ['section', 'title', 'description', 'grid', 'field', 'label', 'value', 'actions']),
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
          ['onChange', { id: 'Setiap perubahan, dengan seluruh matriks (sudah dinormalisasi, setiap bagian punya key)', en: 'Every edit, with the whole matrix (normalized, every part has a key)' }, '(value) => void', '-'],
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
          ['disabled', { id: 'Semua input dan tombol nonaktif', en: 'All inputs and buttons disabled' }, 'boolean', 'false'],
          ['currency', { id: 'Awalan nilai uang; bawaan dari locale ConfigProvider, selain itu "Rp"', en: 'Money prefix; default from the ConfigProvider locale, else "Rp"' }, 'string', '-'],
          ['precision', { id: 'Jumlah desimal nilai uang', en: 'Decimal places of amounts' }, 'number', '0'],
          ['formatter', { id: 'Format nilai sendiri (menggantikan currency / precision)', en: 'Own amount format (replaces currency / precision)' }, '(amount) => string', '-'],
          ['aria-label', { id: 'Nama grup untuk pembaca layar', en: 'Group name for screen readers' }, 'string', 'locale.matrix'],
          [
            'locale',
            {
              id: 'Teks: label rentang (upTo, over, between), tombol, placeholder, dimensions / anyValue per syarat, dan issues.<kode> per masalah (fungsi menerima { from, to, index })',
              en: 'Texts: band labels (upTo, over, between), buttons, placeholders, dimensions / anyValue per condition, and issues.<code> per problem (functions get { from, to, index })',
            },
            'object',
            '-',
          ],
          ...custom('approval-matrix', ['rule', 'header', 'band', 'range', 'steps', 'step', 'issues', 'add-band', 'add-rule', 'empty']),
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
          ['locale', { id: 'Teks: subtotal, discount, net, dpp, ppn, total, pph, payable, inWords, inclusiveNote', en: 'Texts: subtotal, discount, net, dpp, ppn, total, pph, payable, inWords, inclusiveNote' }, 'object', '-'],
          [
            'rowRender',
            {
              id: 'Gambar isi satu baris sendiri; hitungan pajak tetap sama. info berisi label dan nilai uang yang sudah diformat',
              en: 'Draw the content of one row yourself; the tax math stays the same. info holds the built-in label and formatted amount',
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
          ['rows', { id: 'Baris tampilan: { key, type, value, rate?, label?, negative?, strong? }', en: 'Display rows: { key, type, value, rate?, label?, negative?, strong? }' }, 'object[]', '-'],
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
          ['value', { id: 'Nominal; string menjaga nilai sangat besar tetap tepat', en: 'The amount; strings keep very large values exact' }, 'number | bigint | string', '-'],
          ['lang', { id: 'Bahasa kata; default global.lang ConfigProvider, selain itu en', en: 'Language of the words; default ConfigProvider global.lang, otherwise en' }, "'id' | 'en'", '-'],
          ['currency', { id: "Kata setelah nominal; '' untuk tanpa mata uang", en: "Word after the amount; '' for none" }, 'string', "'rupiah'"],
          ['fraction', { id: 'Desimal sebagai "koma dua lima" atau sen ("dua puluh lima sen")', en: 'Decimals as "point two five" or as cents ("twenty-five sen")' }, "'point' | 'cents'", "'point'"],
          ['centWord', { id: 'Kata untuk sen', en: 'Word for cents' }, 'string', "'sen'"],
          ['precision', { id: 'Desimal yang dipertahankan (dibulatkan setengah ke atas)', en: 'Decimals kept (rounded half up)' }, 'number', '2'],
          ['capitalize', { id: 'Huruf besar', en: 'Capitalization' }, "'sentence' | 'title' | 'upper' | 'lower'", "'sentence'"],
          ['suffix', { id: 'Teks tambahan di akhir, mis. "saja"', en: 'Text appended at the end, e.g. "only"' }, 'string', '-'],
          ['label', { id: 'Teks sebelum kata; false menyembunyikan', en: 'Text before the words; false hides it' }, 'ReactNode | false', 'locale.label'],
          ['locale', { id: 'Teks: label', en: 'Texts: label' }, 'object', '-'],
          ...custom('amount-in-words', ['label', 'text']),
        ],
      },
      {
        name: 'terbilang(amount, options)',
        props: [
          ['amount', { id: 'Nominal; NaN/Infinity/teks bukan angka melempar TypeError, lebih dari 36 digit RangeError', en: 'The amount; NaN/Infinity/non-numeric text throws TypeError, more than 36 digits RangeError' }, 'number | bigint | string', '-'],
          ['options', { id: 'lang (default id), currency, fraction, centWord, precision, capitalize, suffix', en: 'lang (default id), currency, fraction, centWord, precision, capitalize, suffix' }, 'object', '-'],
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
      id: 'Klaim biaya karyawan: baris biaya dengan foto struk per baris dan peringatan batas kebijakan, Baca struk lewat ExtractReview di Drawer, ringkasan TaxSummary dikurangi uang muka dengan terbilang, ApprovalFlow yang mengikuti nilai klaim, dan validasi saat Ajukan.',
      en: 'Employee expense claim: expense lines with a receipt photo per line and a policy limit warning, Read receipt through ExtractReview in a Drawer, a TaxSummary summary minus the cash advance with the amount in words, an ApprovalFlow that follows the claim value, and validation on Submit.',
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
      id: 'Budget vs realisasi: filter lokasi, kotak KPI, Column per departemen, Bar kategori biaya, DualAxes tren bulanan, Waterfall dari budget ke sisa, BudgetMeter per departemen, dan persetujuan yang menunggu menurut nilai.',
      en: 'Budget vs actual: a location filter, KPI tiles, Column per department, Bar per cost category, a DualAxes monthly trend, a Waterfall from budget to what is left, BudgetMeter per department, and waiting approvals by value.',
    },
    api: [],
  },
  {
    id: 'templates-hr-leave-list',
    group: 'templates',
    title: { id: 'Daftar pengajuan cuti', en: 'Leave request list' },
    description: {
      id: 'Halaman approver: tab status dengan jumlah, FilterBar, Table dengan avatar karyawan, jenis cuti, hari kerja, saldo sebelum dan sesudah, sisa SLA, setujui atau tolak dengan alasan per baris dan secara massal.',
      en: 'Approver page: status tabs with counts, FilterBar, Table with the employee avatar, leave type, working days, balance before and after, the SLA left, and approve or reject with a reason per row and in bulk.',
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
      id: 'Halaman penawaran: DocumentHeader dengan aksi, pelanggan dan masa berlaku, LineItems dengan harga daftar otomatis, diskon persen, TaxSummary dengan terbilang, syarat dan ketentuan; diskon di atas batas memakai resolveApprovalMatrix dan ApprovalFlow; pratinjau cetak dengan PrintLayout.',
      en: 'Quotation page: DocumentHeader with actions, customer and validity, LineItems with automatic list prices, a percent discount, TaxSummary with the amount in words, terms and conditions; a discount above the limit uses resolveApprovalMatrix and ApprovalFlow; print preview with PrintLayout.',
    },
    api: [],
  },
  {
    id: 'templates-sales-dashboard',
    group: 'templates',
    title: { id: 'Dashboard penjualan', en: 'Sales dashboard' },
    description: {
      id: 'Dashboard penjualan: kotak KPI dengan tren, pencapaian target (Gauge), omzet dan pesanan per bulan (DualAxes), konversi tahap (Funnel), peringkat tenaga penjualan, dan tabel pelanggan teratas.',
      en: 'Sales dashboard: KPI tiles with trends, target achievement (Gauge), revenue and orders per month (DualAxes), stage conversion (Funnel), a sales leaderboard, and a top customers table.',
    },
    api: [],
  },
  {
    id: 'templates-wh-stock',
    group: 'templates',
    title: { id: 'Stok barang', en: 'Stock list' },
    description: {
      id: 'Halaman stok gudang: kotak ringkasan, filter lokasi gudang → rak (TreeSelect), pencarian dan tingkat stok, Table dengan stok fisik, dipesan, tersedia, dan minimum (stok rendah disorot), ekspor CSV / Excel, serta Drawer berisi label QRCode dan Barcode dan riwayat mutasi.',
      en: 'Warehouse stock page: summary tiles, a warehouse → rack location filter (TreeSelect), search and stock level, a Table with on-hand, reserved, available and minimum stock (low stock highlighted), CSV / Excel export, and a Drawer with a QRCode and Barcode label and movement history.',
    },
    api: [],
  },
  {
    id: 'templates-wh-opname',
    group: 'templates',
    title: { id: 'Stock opname', en: 'Stock count' },
    description: {
      id: 'Halaman stock opname: tahapan (Steps), progres hitung dan nilai selisih, lembar hitung di EditableGrid (tempel dari spreadsheet, isi ke bawah) dengan selisih dihitung otomatis dan alasan wajib, daftar selisih berwarna, dan pengajuan approval lewat ApprovalFlow.',
      en: 'Stock count page: stages (Steps), counting progress and variance value, a count sheet in EditableGrid (paste from a spreadsheet, fill down) with the difference computed and a reason required, a colored variance list, and submission for approval through ApprovalFlow.',
    },
    api: [],
  },
  {
    id: 'templates-wh-transfer',
    group: 'templates',
    title: { id: 'Transfer gudang', en: 'Warehouse transfer' },
    description: {
      id: 'Halaman transfer antar gudang: Steps status (dibuat, disetujui, dalam perjalanan, diterima), Form gudang asal dan tujuan, barang di EditableGrid dengan cek stok tersedia, riwayat di Timeline, dan pratinjau surat jalan PrintLayout yang siap dicetak.',
      en: 'Transfer between warehouses: status Steps (created, approved, in transit, received), a source and destination Form, items in EditableGrid checked against available stock, history in a Timeline, and a PrintLayout delivery note preview ready to print.',
    },
    api: [],
  },
  {
    id: 'templates-itga-tickets',
    group: 'templates',
    title: { id: 'Tiket helpdesk', en: 'Helpdesk tickets' },
    description: {
      id: 'Antrean tiket IT: ringkasan angka, tab status dengan jumlah, filter cepat (CheckableTag) dan FilterBar, Table dengan sisa SLA, teknisi, serta tugaskan / tutup massal; di HP daftar kartu dengan SwipeAction (ambil / tutup).',
      en: 'IT ticket queue: key numbers, status tabs with counts, quick filters (CheckableTag) and FilterBar, a Table with the SLA left, the technician, and bulk assign / close; on phones a card list with SwipeAction (take / close).',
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
    title: { id: 'Booking ruang', en: 'Room booking' },
    description: {
      id: 'Booking ruang rapat dan peralatan: jadwal seminggu per ruang, form di Drawer dengan cek bentrok dan kapasitas serta saran ruang kosong, peserta lewat TagInput, kebutuhan lewat Checkbox.Group, dan daftar booking saya.',
      en: 'Meeting room and equipment booking: a week schedule per room, a form in a Drawer that checks clashes and capacity and suggests free rooms, attendees through TagInput, needs through Checkbox.Group, and a list of my bookings.',
    },
    api: [],
  },
  {
    id: 'timepicker',
    group: 'dataEntry',
    title: 'TimePicker',
    description: {
      id: "Pilih jam: ketik (08:30, 08.30, 0830) atau pilih dari kolom jam dan menit, dengan langkah menit (mis. 15 atau 30), batas min/max, dan jam yang dinonaktifkan. Nilainya teks 24 jam 'HH:mm' ('HH:mm:ss' dengan detik). TimePicker.RangePicker memilih jam mulai dan selesai, dengan jam selesai selalu setelah jam mulai.",
      en: "Pick a time of day: type it (08:30, 08.30, 0830) or pick it from hour and minute columns, with minute steps (e.g. 15 or 30), min/max limits, and disabled times. The value is a 24-hour string 'HH:mm' ('HH:mm:ss' with seconds). TimePicker.RangePicker picks a start and an end time, the end always after the start.",
    },
    api: [
      {
        name: 'TimePicker',
        props: [
          ['value / defaultValue', { id: "Jam 24 jam 'HH:mm' ('HH:mm:ss' dengan showSeconds)", en: "24-hour time 'HH:mm' ('HH:mm:ss' with showSeconds)" }, 'string | null', '-'],
          ['onChange', { id: 'Menerima nilai, atau null bila dihapus; timeString = teks yang tampil di field', en: 'Receives the value, or null when cleared; timeString = the text shown in the field' }, '(value, timeString) => void', '-'],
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
              id: 'Teks: placeholder, startPlaceholder, endPlaceholder, selectTime (nama panel), hour, minute, second, period, am, pm, now, ok, clear',
              en: 'Texts: placeholder, startPlaceholder, endPlaceholder, selectTime (panel name), hour, minute, second, period, am, pm, now, ok, clear',
            },
            'object',
            "{ placeholder: 'Select time', now: 'Now', ... }",
          ],
          ['renderExtraFooter', { id: 'Isi tambahan di panel, di atas tombol Sekarang / OK, mis. jam kerja', en: 'Extra content in the panel above the Now / OK buttons, e.g. working hours' }, '() => ReactNode', '-'],
          ['popupClassName / popupStyle', { id: 'Sama dengan classNames.popup / styles.popup', en: 'Same as classNames.popup / styles.popup' }, 'string / React.CSSProperties', '-'],
          ...custom('time-picker', ['input', 'suffix', 'clear', 'popup', 'columns', 'column', 'column-title', 'cell', 'extra', 'footer', 'now', 'ok']),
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
          ...custom('time-range-picker', ['input', 'separator', 'suffix', 'clear', 'popup', 'columns', 'column', 'column-title', 'cell', 'extra', 'footer', 'now', 'ok']),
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
      id: 'Jadwal per jam untuk sumber daya: ruang rapat, kendaraan, peralatan, atau orang, dalam satu hari atau satu minggu. Klik atau seret slot kosong untuk memesan, klik jadwal untuk membukanya; jadwal yang tumpang tindih ditumpuk dalam lajur, ada garis "sekarang", dan grid bisa dipakai penuh dengan keyboard. Di HP grid bergeser ke samping dengan kolom nama tetap di kiri.',
      en: 'An hour-by-hour schedule of resources: meeting rooms, vehicles, equipment, or people, for a day or a week. Click or drag across free slots to book, click a booking to open it; overlapping bookings stack in lanes, a "now" line shows the time, and the grid works fully with the keyboard. On phones the grid scrolls sideways with the name column fixed on the left.',
    },
    api: [
      {
        name: 'Scheduler',
        props: [
          ['resources', { id: 'Baris jadwal; group mengelompokkan baris dengan judul', en: 'Schedule rows; group groups rows under a heading' }, '{ key, title, description?, group? }[]', '[]'],
          [
            'events',
            {
              id: "Jadwal. start / end: Date atau 'YYYY-MM-DDTHH:mm' (waktu lokal). color: primary, success, warning, danger, info, default, atau warna CSS. status 'tentative' / 'pending' bergaris putus-putus, 'cancelled' dicoret; field lain ikut diteruskan",
              en: "Bookings. start / end: Date or 'YYYY-MM-DDTHH:mm' (local time). color: primary, success, warning, danger, info, default, or a CSS color. Status 'tentative' / 'pending' get a dashed border, 'cancelled' is struck through; other fields are passed along",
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
          ['laneHeight', { id: 'Tinggi satu lajur jadwal di tampilan hari (px)', en: 'Height of one booking lane in the day view (px)' }, 'number', '44'],
          ['resourceWidth', { id: 'Lebar kolom nama (px); di layar sempit paling lebar 34vw', en: 'Width of the name column (px); at most 34vw on narrow screens' }, 'number', '200'],
          ['height', { id: 'Tinggi maksimum; lebih tinggi = gulir dengan judul kolom tetap', en: 'Maximum height; taller = scrolls with sticky column headings' }, 'number | string', '-'],
          [
            'locale',
            {
              id: 'Teks: today, day, week, view, prevDay, nextDay, prevWeek, nextWeek, resource, free, busy, events(n), noResources, status { tentative, pending, confirmed, cancelled }, lang',
              en: 'Texts: today, day, week, view, prevDay, nextDay, prevWeek, nextWeek, resource, free, busy, events(n), noResources, status { tentative, pending, confirmed, cancelled }, lang',
            },
            'object',
            '-',
          ],
          ['aria-label', { id: 'Nama grid untuk pembaca layar (default judul)', en: 'Grid name for screen readers (default the title)' }, 'string', '-'],
          ...custom('scheduler', ['toolbar', 'title', 'body', 'header', 'header-cell', 'group', 'row', 'resource', 'slot', 'event', 'now', 'empty']),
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
      id: 'Halaman yang dipakai hampir semua modul aplikasi bisnis, siap salin dan hanya memakai komponen ESSENTIAL UI: master data, kotak masuk persetujuan, laporan, pengguna dan hak akses, riwayat perubahan, serta login dan halaman error. Menu dan data contoh ada di templates-common-shared; bingkai aplikasi memakai templates-shared yang sama dengan template lain.',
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
      id: 'Halaman lengkap untuk divisi penjualan, siap salin dan hanya memakai komponen ESSENTIAL UI: pipeline deal, form penawaran harga dengan approval diskon, dan dashboard penjualan. Menu, pengguna, dan data contoh penjualan ada di templates-sales-shared; bingkai aplikasi memakai templates-shared yang sama dengan template lain.',
      en: 'Complete pages for the sales team, ready to copy and built only from ESSENTIAL UI components: a deal pipeline, a quotation form with discount approval, and a sales dashboard. The sales menu, user and sample data live in templates-sales-shared; the app frame is the same templates-shared as the other templates.',
    },
    ['templates-sales-pipeline', 'templates-sales-quotation', 'templates-sales-dashboard']
  ),
  page(
    'templates-warehouse',
    'templates',
    { id: 'Gudang', en: 'Warehouse' },
    {
      id: 'Halaman lengkap siap salin untuk divisi gudang dan persediaan: daftar stok dengan label QR / barcode, stock opname dengan lembar hitung dan approval selisih, serta transfer antar gudang dengan surat jalan. Bingkai aplikasi memakai templates-shared/_shell.jsx; menu, pengguna, dan data contoh gudang ada di templates-wh-shared.',
      en: 'Complete pages ready to copy for the warehouse and inventory team: a stock list with QR / barcode labels, a stock count with a count sheet and variance approval, and a transfer between warehouses with a delivery note. The app frame is templates-shared/_shell.jsx; the warehouse menu, user and sample data live in templates-wh-shared.',
    },
    ['templates-wh-stock', 'templates-wh-opname', 'templates-wh-transfer']
  ),
  page(
    'templates-itga',
    'templates',
    { id: 'IT & GA', en: 'IT & GA' },
    {
      id: 'Halaman lengkap siap salin untuk divisi IT dan General Affairs: antrean tiket helpdesk, detail tiket dengan percakapan dan SLA, serta booking ruang rapat dan peralatan. Memakai bingkai aplikasi yang sama (templates-shared) dengan menu, pengguna, dan data contoh sendiri di templates-itga-shared.',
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
