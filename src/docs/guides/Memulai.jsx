import PackageTable from './PackageTable.jsx';
import { A, C, CodeBlock, H2, H3, Note, OL, P, Table, UL } from './ui.jsx';
import pkg from '../../../package.json';

export default function Memulai() {
  return (
    <>
      <H2>Prasyarat</H2>
      <P>Pasang aplikasi berikut di komputer sebelum memulai:</P>
      <Table
        head={['Aplikasi', 'Versi', 'Keterangan']}
        rows={[
          [
            <A href="https://nodejs.org">Node.js</A>,
            <>
              24 LTS (disarankan)
              <br />
              <span className="text-gray-500 dark:text-gray-400">minimal 22.13</span>
            </>,
            <>
              Wajib. Menjalankan Vite dan mengelola paket. Versi minimum mengikuti syarat paket yang dipakai (Vite 8,
              Tailwind CSS v4, dan alat pengujian bersama-sama: 22.13+ atau 24+) dan dicatat di <C>engines</C> pada{' '}
              <C>package.json</C>. Node 20 tidak didukung (sudah tidak mendapat update keamanan sejak April 2026), begitu
              juga Node 23.
            </>,
          ],
          [
            'npm',
            'Bawaan Node.js',
            <>
              Ikut terpasang bersama Node.js. Di komputer baru atau server, pasang paket dengan <C>npm ci</C> agar
              versinya sama persis dengan <C>package-lock.json</C>.
            </>,
          ],
          [<A href="https://git-scm.com">Git</A>, 'Terbaru', 'Disarankan, untuk menyimpan riwayat perubahan kode.'],
          [<A href="https://code.visualstudio.com">VS Code</A>, 'Terbaru', 'Disarankan sebagai editor kode.'],
          ['Browser', 'Chrome / Edge / Firefox terbaru', 'Untuk melihat hasil saat development.'],
        ]}
      />
      <P>Cek versi yang sudah terpasang lewat terminal:</P>
      <CodeBlock>{`node -v   # minimal v22.13, disarankan v24
npm -v
git --version`}</CodeBlock>
      <Note type="info" title="Versi minimum dijaga oleh test">
        <C>npm test</C> memeriksa bahwa <C>engines</C> di <C>package.json</C> diterima semua paket di{' '}
        <C>node_modules</C> dan bahwa halaman ini menyebut versi yang sama. Kalau update paket menaikkan syarat Node,
        test akan gagal sampai <C>engines</C> dan Prasyarat ini diperbarui.
      </Note>

      <H3>Browser pengguna aplikasi</H3>
      <P>
        Aplikasi yang memakai ESSENTIAL UI membutuhkan browser berikut. Batas ini mengikuti Tailwind CSS v4 dan target
        build bawaan Vite 8:
      </P>
      <Table
        head={['Browser', 'Versi minimum']}
        rows={[
          ['Chrome / Edge', '111'],
          ['Firefox', '128'],
          ['Safari (macOS / iPhone)', '16.4'],
        ]}
      />
      <Note type="warning" title="Komputer kantor lama">
        Windows 7 dan 8.1 tidak bisa menjalankan versi browser di atas (Chrome berhenti di 109, Firefox di 115 ESR),
        jadi aplikasi tidak akan tampil dengan benar di sana. Internet Explorer tidak didukung.
      </Note>

      <H2>Paket npm yang dipakai</H2>
      <P>
        Daftar ini dibaca langsung dari <C>package.json</C> paket React (<C>packages/react</C>) dan root proyek, jadi
        selalu sama dengan yang terpasang. Hanya paket <b>Aplikasi</b> yang ikut terpasang di aplikasi yang memakai
        ESSENTIAL UI; paket <b>Development</b> hanya untuk mengembangkan library ini dan situs dokumentasinya.
      </P>
      <PackageTable lang="id" />
      <P>
        Paket-paket ini membawa beberapa paket turunan. Untuk melihat seluruhnya, jalankan <C>npm ls --all</C>.
        Versi persisnya dikunci di <C>package-lock.json</C>.
      </P>

      <H3>Extension VS Code yang disarankan</H3>
      <UL>
        <li>
          <b>Tailwind CSS IntelliSense</b>: saran otomatis dan pratinjau warna untuk class Tailwind.
        </li>
        <li>
          <b>Oxc</b>: menampilkan temuan lint langsung di editor. <b>Prettier</b>: merapikan format kode.
        </li>
      </UL>

      <H2>Menjalankan project</H2>
      <OL>
        <li>Buka folder project di terminal.</li>
        <li>
          Pasang semua paket (cukup sekali, atau setiap kali <C>package.json</C> berubah):
        </li>
      </OL>
      <CodeBlock>npm install</CodeBlock>
      <OL>
        <li value={3}>Jalankan dokumentasi ini. Browser akan terbuka otomatis:</li>
      </OL>
      <CodeBlock>npm run dev</CodeBlock>
      <P>Perintah lain yang tersedia:</P>
      <Table
        head={['Perintah', 'Fungsi']}
        rows={[
          [<C>npm run dev</C>, 'Menjalankan dokumentasi dengan reload otomatis saat kode diubah.'],
          [<C>npm run build</C>, <>Membuat versi statis di folder <C>dist/</C> untuk dipasang di server.</>],
          [<C>npm run preview</C>, <>Melihat hasil <C>build</C> sebelum dipasang.</>],
          [<C>npm run build:lib</C>, <>Membuat versi library di folder <C>lib/</C> untuk dipakai aplikasi lain.</>],
          [<C>npm run pack:lib</C>, <><C>build:lib</C> lalu membungkusnya menjadi file <C>klaveriuzent-essential-ui-x.y.z.tgz</C>.</>],
          [<C>npm test</C>, <>Menjalankan test di folder <C>tests/</C> (pakai test runner bawaan Node, tanpa paket tambahan).</>],
          [<C>npm run lint</C>, 'Memeriksa kode dengan Oxlint (linter berbasis Rust), termasuk aturan hooks React. Aturannya ada di .oxlintrc.json.'],
          [<C>npm run check</C>, <>Lint, test, lalu build sekaligus. Jalankan sebelum commit atau <C>pack:lib</C>.</>],
          [<C>npm run mcp</C>, <>Menjalankan server MCP untuk asisten AI (lihat <A href="#/ai-mcp">Pakai dengan AI</A>).</>],
        ]}
      />

      <H2>Struktur folder</H2>
      <CodeBlock>{`src/
├─ components/        ← satu folder per komponen
│  ├─ AdminLayout/     ← kerangka halaman + useAdminLayout
│  ├─ AppHeader/
│  ├─ AppSidebar/
│  ├─ AppFooter/
│  ├─ Alert/
│  ├─ Avatar/
│  ├─ Badge/
│  ├─ Button/
│  ├─ Card/
│  ├─ ApprovalFlow/  Breadcrumb/  Chart/  Checkbox/  Collapse/  CurrencyInput/  DatePicker/  Descriptions/  Drawer/  Dropdown/  Empty/  FlowDiagram/  Form/  Grid/  Input/  InputNumber/  KanbanBoard/  LineItems/  LoadingBar/  Message/  Modal/  Notification/  Pagination/  Popconfirm/  Popover/  Progress/  Radio/  ReasonModal/  Result/  Select/  Signature/  Skeleton/  Space/  Spin/  Steps/  Switch/  Tabs/  Tag/  Timeline/  Tooltip/  Upload/
│  ├─ Table/           ← tabel data (urut, filter + baris filter)
│  ├─ Statistic/
│  └─ index.js         ← semua export
├─ docs/               ← situs dokumentasi ini
│  ├─ demos/<komponen>/ ← contoh-contoh (1 file = 1 contoh)
│  ├─ guides/          ← halaman panduan (versi Indonesia & Inggris)
│  ├─ i18n.jsx         ← pengaturan bahasa docs (ID / EN)
│  └─ pages.js         ← daftar halaman + tabel API
├─ lib/icons.jsx       ← ikon bawaan (CheckIcon, ..., createIcon)
├─ index.css           ← CSS situs docs (Tailwind + tema dari core)
├─ style.css           ← CSS siap pakai untuk library (lib/style.css)
└─ library.js          ← pintu masuk build library
mcp/                   ← server MCP untuk asisten AI (lihat Pakai dengan AI)
packages/core/src/     ← paket inti tanpa framework: theme.css, tw / cx, bentuk ikon,
                         locale, logika bisnis (@klaveriuzent/essential-ui-core)
scripts/               ← alat bersama: build TypeScript, cek aksesibilitas, smoke test paket, dll.
tests/                 ← core/, react/, wc/, vue/, docs/, tooling/ (tes per bagian) dan types/;
                         dijalankan dengan npm test`}</CodeBlock>

      <H2>Pemakaian dasar</H2>
      <P>
        Import komponen lewat alias <C>@/</C> (menunjuk ke folder <C>src/</C>):
      </P>
      <CodeBlock>{`import { Card, ClipboardListIcon, Statistic } from '@/components';

export default function Dashboard() {
  return (
    <>
      <Card><Statistic title="Purchase Request" value={150} prefix={<ClipboardListIcon />} /></Card>
      <Card title="Summary">Card content</Card>
    </>
  );
}`}</CodeBlock>

      <H3>Mengubah warna tema</H3>
      <P>
        Semua warna ada di <C>packages/core/src/theme.css</C> pada bagian <C>@theme</C>. Misalnya, ganti{' '}
        <C>--color-primary</C> untuk mengubah warna utama di semua komponen.
      </P>
      <P>
        Mode gelap aktif dengan class <C>dark</C> pada <C>{'<html>'}</C>. Warna tema sebagai teks terlalu gelap di latar
        gelap, jadi teks diberi pasangan yang lebih terang: tulis <C>text-primary dark:text-primary-light</C> (juga{' '}
        <C>success</C>, <C>danger</C>, <C>info</C>, <C>secondary</C>). Untuk warna yang diatur lewat <C>style</C>, pakai{' '}
        <C>var(--fg-success)</C> dan sejenisnya yang berganti sendiri. Latar seperti <C>bg-primary</C> tetap memakai warna
        dasar, jadi teks putih di atasnya tetap terbaca.
      </P>
      <P>
        Untuk mengganti mode dengan animasi (tampilan baru menyebar berbentuk lingkaran dari tombol yang diklik), pakai{' '}
        <C>setDarkMode</C>. Tombol gelap/terang di <C>AppHeader</C> sudah memakainya (matikan dengan{' '}
        <C>themeTransition={'{false}'}</C>). Untuk perubahan tema buatan sendiri, bungkus dengan <C>transitionTheme</C>; di React
        pembaruan state-nya dibungkus <C>flushSync</C> supaya halaman sudah berubah saat gambar barunya diambil. Browser yang
        belum mendukung View Transitions, atau pengaturan sistem "kurangi gerakan", langsung berganti tanpa animasi.
      </P>
      <CodeBlock>{`import { setDarkMode, transitionTheme } from '@/components';

// cukup class dark di <html>
<button onClick={(e) => setDarkMode(!dark, { from: e.currentTarget })}>Mode gelap</button>

// atau state sendiri (mis. diteruskan ke AdminLayout theme)
transitionTheme(() => flushSync(() => setTheme(next)), { from: e.currentTarget });`}</CodeBlock>

      <H3>Mengubah tampilan dengan className</H3>
      <P>
        Class Tailwind di <C>className</C> menggantikan bawaan komponen untuk properti yang sama, misalnya{' '}
        <C>{'<Form.Item className="mb-0">'}</C>, <C>{'<Card className="rounded-lg">'}</C>, atau{' '}
        <C>{'<Input className="h-10">'}</C>. Saat membuat komponen baru, pakai helper <C>unless()</C> dari{' '}
        <C>@klaveriuzent/essential-ui-core</C> (<C>packages/core/src/cx.ts</C>) untuk class bawaan yang boleh diganti: Tailwind tidak membuat class yang ditulis
        belakangan otomatis menang.
      </P>

      <H2>Memakai di aplikasi lain</H2>
      <P>
        Paket React ESSENTIAL UI bisa dipasang ke aplikasi React lain (purchasing, approval, monitoring, dan lain-lain) sebagai
        paket. React, React DOM, dan font tidak ikut dibundel, jadi aplikasi tetap memakai satu salinan React saja.
        Ikon yang dibutuhkan komponen sudah ada di dalam paket; aplikasi tetap boleh memasang paket ikon apa pun untuk
        ikonnya sendiri.
      </P>
      <Note title="Aplikasi bukan React?">
        Selain paket React, ada paket Web Components (<C>@klaveriuzent/essential-ui-wc</C>) untuk HTML biasa, ASP.NET
        Razor Pages / MVC, Angular, Vue, Svelte, Laravel, dan Django, paket Blazor (
        <C>Klaveriuzent.EssentialUI.Blazor</C>), dan paket Vue (<C>@klaveriuzent/essential-ui-vue</C>). Cara memasang dan contohnya ada di{' '}
        <A href="#/frameworks">Framework &amp; Paket</A>. Paket React juga bisa dipasang dari GitHub Packages; caranya
        ada di halaman itu.
      </Note>
      <OL>
        <li>Di folder ESSENTIAL UI, buat file paketnya:</li>
      </OL>
      <CodeBlock>{`npm run pack:lib   # menghasilkan klaveriuzent-essential-ui-${pkg.version}.tgz`}</CodeBlock>
      <OL>
        <li value={2}>
          Di folder aplikasi, pasang file tersebut. File <C>.tgz</C> disalin dan versinya tercatat di{' '}
          <C>package.json</C>, jadi tidak bergantung pada registry npm publik:
        </li>
      </OL>
      <CodeBlock>{`npm install ../ESSENTIAL_UI/klaveriuzent-essential-ui-${pkg.version}.tgz`}</CodeBlock>
      <OL>
        <li value={3}>Pilih cara memuat CSS sesuai aplikasinya:</li>
      </OL>
      <Table
        head={['Aplikasi', 'Cara memuat CSS']}
        rows={[
          [
            'Tanpa Tailwind',
            <>
              Di <C>main.jsx</C>: <C>import '@klaveriuzent/essential-ui/style.css';</C> (CSS sudah jadi, berisi reset Tailwind +
              class yang dipakai komponen).
            </>,
          ],
          [
            'Dengan Tailwind v4',
            <>
              Di CSS utama, setelah <C>@import "tailwindcss";</C> tambahkan{' '}
              <C>@import "@klaveriuzent/essential-ui/tailwind.css";</C>. Token warna ikut terbaca dan Tailwind aplikasi juga
              membuat class yang dipakai di dalam komponen.
            </>,
          ],
        ]}
      />
      <P>Setelah itu import komponen langsung dari nama paketnya:</P>
      <CodeBlock>{`import { Button, Card, Table } from '@klaveriuzent/essential-ui';`}</CodeBlock>
      <Note type="info" title="Memperbarui versi">
        Naikkan <C>version</C> di <C>packages/react/package.json</C>, jalankan lagi <C>npm run pack:lib</C>, lalu pasang
        file <C>.tgz</C> yang baru di aplikasi. Hindari <C>npm install ../ESSENTIAL_UI</C> (symlink), karena
        aplikasi bisa memuat dua salinan React dan komponen ber-hook akan error.
      </Note>

      <H2>Menambah ke dokumentasi</H2>
      <UL>
        <li>
          <b>Contoh baru:</b> buat file di <C>src/docs/demos/&lt;komponen&gt;/</C>, misalnya{' '}
          <C>03-new-example.jsx</C>, diawali komentar <C>title</C>, <C>title.en</C>, <C>description</C>, dan{' '}
          <C>description.en</C>. File itu otomatis muncul di halaman komponennya.
        </li>
        <li>
          <b>File pembantu contoh:</b> data atau potongan kode bersama ditaruh di file berawalan garis bawah, mis.{' '}
          <C>_data.js</C>. File ini bukan contoh, tetapi isinya ikut tampil sebagai tab di <b>Lihat kode</b> pada
          setiap contoh yang mengimpornya (<C>./_data.js</C> atau <C>../table/_data.js</C>), jadi kode yang disalin
          tetap lengkap.
        </li>
        <li>
          <b>Pilihan varian di contoh:</b> jangan taruh tombol pengganti varian di dalam contoh. Tulis baris{' '}
          <C>control: status = success | info | error</C> (tombol; <C>*</C> menandai pilihan awal, mis.{' '}
          <C>404*</C>) atau <C>control: loading = boolean on</C> (sakelar) di komentar tadi. Kontrolnya tampil di pita
          aksi bersama tombol Muat ulang, dan nilainya masuk ke demo sebagai prop:{' '}
          <C>{"function Demo({ status = 'success' })"}</C>.
        </li>
        <li>
          <b>Komponen baru:</b> buat komponennya di <C>packages/react/src/components/</C>, tambahkan satu entri di{' '}
          <C>src/docs/pages.js</C> (judul, grup, tabel API), lalu buat folder demonya. Teks yang bisa
          diterjemahkan ditulis sebagai <C>{"{ id: '...', en: '...' }"}</C>.
        </li>
        <li>
          <b>Logika yang perlu dites:</b> taruh di paket inti, file <C>.ts</C> tanpa JSX (contoh:{' '}
          <C>packages/core/src/Form/rules.ts</C>, <C>packages/core/src/Table/tableUtils.ts</C>), lalu buat{' '}
          <C>tests/core/&lt;nama&gt;.test.js</C>. Test runner Node bisa membaca <C>.ts</C>, tetapi tidak <C>.tsx</C>.
        </li>
      </UL>

      <Note type="warning" title="Error EBUSY saat npm install / uninstall di Windows?">
        Biasanya ada program yang masih membuka folder di dalam <C>node_modules</C>, misalnya terminal yang
        sedang berada di folder itu atau server <C>npm run dev</C> yang masih berjalan. Tutup program tersebut,
        lalu ulangi perintahnya.
      </Note>
    </>
  );
}
