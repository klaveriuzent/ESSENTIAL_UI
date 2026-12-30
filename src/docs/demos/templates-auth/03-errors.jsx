/**
 * title: Halaman error 403, 404, 500, sesi berakhir, dan perbaikan
 * title.en: 403, 404, 500, session expired and maintenance pages
 * description: Halaman error memakai Result (pilih lewat tombol di atas contoh). 403, 404, dan 500 ada di dalam bingkai aplikasi. 403 menjelaskan peran pengguna dan halaman yang dituju, dengan tombol Minta akses yang mengirim permintaan ke administrator. 404 menampilkan alamat yang diminta, dan memberi pencarian halaman dan tautan ke halaman yang sering dibuka. 500 punya tombol Coba lagi yang berputar saat memuat ulang dan kode referensi yang bisa disalin untuk dilaporkan ke tim IT; bila penyalinan gagal, kodenya dipilih agar bisa disalin sendiri. Tanpa bingkai aplikasi: 500 saat bingkai pun tidak bisa dimuat, sesi berakhir dengan tombol Masuk lagi, dan sedang perbaikan dengan perkiraan selesai. Bingkai aplikasi memakai templates-shared/_shell.jsx dengan menu dari templates-common-shared/_menu.jsx.
 * description.en: Error pages with Result (pick one with the buttons above the example). 403, 404 and 500 sit inside the app frame. 403 explains the user's role and the page they tried to open, with a Request access button that sends a request to the administrator. 404 shows the address that was asked for, and offers a page search and links to pages people often open. 500 has a Try again button that spins while reloading and a reference code that can be copied to report to the IT team; when copying fails, the code is selected so it can be copied by hand. Without the app frame: 500 for when even the frame cannot load, session expired with a Sign in again button, and maintenance with the expected end time. The app frame uses templates-shared/_shell.jsx with the menu from templates-common-shared/_menu.jsx.
 * control: status = 403 | 404* | 500 | 500-tanpa-bingkai | sesi-berakhir | perbaikan
 * iframe: 680
 */
import { useRef, useState } from 'react';
import { BoxesIcon, Button, Card, ChartColumnIcon, ConfigProvider, CopyIcon, HouseIcon, InboxIcon, Input, LogInIcon, Result, RotateCwIcon, SearchIcon, SendIcon, WrenchIcon, idID, message } from '@/components';
import { COMMON_APP, CommonShell } from '../templates-common-shared/_menu.jsx';
import { useTabTitle } from '../templates-common-shared/_title.js';
import { HOUR, NOW, formatDateTime, formatTime } from '../templates-common-shared/_data.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const POPULAR = [
  { icon: <BoxesIcon />, label: 'Barang' },
  { icon: <InboxIcon />, label: 'Persetujuan' },
  { icon: <ChartColumnIcon />, label: 'Laporan pembelian' },
];
// the address that was asked for; in your app: window.location.pathname
const ADDRESS = '/pembelian/pesanan/PO-2026-9999';
const REFERENCE = 'ERR-20261204-0912-7F3A';
const home = (
  <Button type="primary" icon={<HouseIcon />} onClick={() => message.info('Kembali ke beranda')}>
    Kembali ke beranda
  </Button>
);

function Forbidden() {
  const [sent, setSent] = useState(false);
  return (
    <Result
      status="403"
      titleLevel={1}
      title="Anda tidak punya akses ke halaman ini"
      subTitle="Halaman Pengguna & hak akses hanya untuk peran Administrator. Peran Anda saat ini: Staf Gudang."
      extra={
        <>
          {home}
          <Button
            icon={<SendIcon />}
            disabled={sent}
            onClick={() => {
              setSent(true);
              message.success('Permintaan akses dikirim ke Hana Puspita (Administrator)');
            }}
          >
            {sent ? 'Permintaan terkirim' : 'Minta akses'}
          </Button>
        </>
      }
    >
      <p className="text-sm">
        {sent ? 'Permintaan sudah dikirim ke administrator lewat email. Anda mendapat notifikasi setelah diputuskan.' : 'Bila Anda minta akses, administrator mendapat email dan Anda mendapat notifikasi setelah diputuskan.'}
      </p>
    </Result>
  );
}

function NotFound() {
  const [q, setQ] = useState('');
  return (
    <Result status="404" title="Halaman tidak ditemukan" titleLevel={1} subTitle="Alamatnya mungkin salah ketik, atau halamannya sudah dipindah." extra={home}>
      <p className="mb-4 text-center text-sm">
        Alamat yang diminta: <span className="font-mono break-all">{ADDRESS}</span>
      </p>
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (q.trim()) message.info(`Mencari "${q.trim()}"`);
        }}
      >
        <Input value={q} onChange={(e) => setQ(e.target.value)} prefix={<SearchIcon />} allowClear placeholder="Cari halaman atau nomor dokumen" aria-label="Cari halaman atau nomor dokumen" />
        <Button htmlType="submit">Cari</Button>
      </form>
      <p className="mt-4 mb-2 text-xs font-semibold tracking-wide text-ink/65 uppercase dark:text-ink-dark/65">Sering dibuka</p>
      <ul className="grid gap-1 sm:grid-cols-3">
        {POPULAR.map((p) => (
          <li key={p.label}>
            <a href="#" className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm font-medium text-primary-strong hover:bg-primary/[0.07] dark:text-primary-light dark:hover:bg-primary/15 [&_svg]:size-4">
              {p.icon}
              {p.label}
            </a>
          </li>
        ))}
      </ul>
    </Result>
  );
}

function ServerError({ titleLevel }) {
  const [loading, setLoading] = useState(false);
  const codeRef = useRef(null);
  const copy = async () => {
    try {
      if (!navigator.clipboard) throw new Error('no clipboard');
      await navigator.clipboard.writeText(REFERENCE);
      message.success('Kode referensi disalin');
    } catch {
      // could not copy: select the code so it can be copied by hand
      const sel = window.getSelection?.();
      if (sel && codeRef.current) {
        const range = document.createRange();
        range.selectNodeContents(codeRef.current);
        sel.removeAllRanges();
        sel.addRange(range);
      }
      message.warning('Tidak bisa menyalin otomatis. Kodenya sudah dipilih; tekan Ctrl+C untuk menyalin.');
    }
  };
  return (
    <Result
      status="500"
      titleLevel={titleLevel}
      title="Terjadi kesalahan di server"
      subTitle="Ini bukan karena Anda. Data yang sudah disimpan aman; coba lagi beberapa saat lagi."
      extra={
        <>
          <Button
            type="primary"
            icon={<RotateCwIcon />}
            loading={loading}
            onClick={async () => {
              setLoading(true);
              await wait(900);
              setLoading(false);
              message.error('Server masih bermasalah. Coba lagi beberapa menit lagi.');
            }}
          >
            Coba lagi
          </Button>
          <Button icon={<HouseIcon />} onClick={() => message.info('Kembali ke beranda')}>
            Kembali ke beranda
          </Button>
        </>
      }
    >
      <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
        <dt className="text-ink/65 dark:text-ink-dark/65">Kode referensi</dt>
        <dd className="flex flex-wrap items-center gap-2 font-mono">
          <span ref={codeRef}>{REFERENCE}</span>
          <Button size="small" type="text" icon={<CopyIcon />} aria-label="Salin kode referensi" onClick={copy} />
        </dd>
        <dt className="text-ink/65 dark:text-ink-dark/65">Waktu</dt>
        <dd>{formatDateTime(NOW)}</dd>
      </dl>
      <p className="mt-2 text-sm">Bila terus terjadi, kirim kode ini ke tim IT di ekst. 1200.</p>
    </Result>
  );
}

function SessionExpired() {
  return (
    <Result
      status="warning"
      titleLevel={1}
      title="Sesi Anda berakhir"
      subTitle="Demi keamanan, Anda dikeluarkan setelah 30 menit tidak aktif. Masuk lagi untuk melanjutkan; Anda kembali ke halaman yang tadi dibuka."
      extra={
        <Button type="primary" icon={<LogInIcon />} onClick={() => message.info('Buka halaman masuk')}>
          Masuk lagi
        </Button>
      }
    >
      <p className="text-sm">Isian yang belum disimpan mungkin hilang. Form yang memakai draf menawarkan isiannya kembali setelah Anda masuk.</p>
    </Result>
  );
}

function Maintenance() {
  return (
    <Result
      status="info"
      icon={<WrenchIcon />}
      titleLevel={1}
      title="Sedang ada perbaikan"
      subTitle={`${COMMON_APP} sedang diperbarui dan tidak bisa dipakai sementara. Perkiraan selesai pukul ${formatTime(NOW + 2 * HOUR)} WIB.`}
      extra={
        <Button icon={<RotateCwIcon />} onClick={() => message.info('Memeriksa lagi…')}>
          Periksa lagi
        </Button>
      }
    >
      <p className="text-sm">Data Anda aman dan tidak berubah. Untuk urusan mendesak, hubungi tim IT di ekst. 1200.</p>
    </Result>
  );
}

const PAGES = {
  403: { active: 'users', title: 'Akses ditolak', page: <Forbidden />, user: { name: 'Teguh Wibowo', description: 'Staf Gudang' } },
  404: { active: '', title: 'Halaman tidak ditemukan', crumb: 'Kesalahan 404', page: <NotFound /> },
  500: { active: 'report', title: 'Kesalahan server', page: <ServerError titleLevel={1} /> },
};
// pages shown without the app frame: the frame itself may be what failed, or the user is no longer signed in
const BARE = {
  // no app frame, so the Result title is the page's only heading: h1
  '500-tanpa-bingkai': <ServerError titleLevel={1} />,
  'sesi-berakhir': <SessionExpired />,
  perbaikan: <Maintenance />,
};

const BARE_TITLES = { '500-tanpa-bingkai': 'Kesalahan server', 'sesi-berakhir': 'Sesi berakhir', perbaikan: 'Sedang ada perbaikan' };

function BarePage({ title, children }) {
  useTabTitle(title);
  return children;
}

export default function Demo({ status = '404' }) {
  if (BARE[status]) {
    return (
      <ConfigProvider locale={idID}>
        <BarePage key={status} title={BARE_TITLES[status]}>
          <main className="flex min-h-[max(680px,100vh)] items-center justify-center bg-page px-4 py-10 text-ink dark:bg-page-dark dark:text-ink-dark">
            <Card className="w-full max-w-xl">{BARE[status]}</Card>
          </main>
        </BarePage>
      </ConfigProvider>
    );
  }
  const p = PAGES[status] ?? PAGES[404];
  return (
    <ConfigProvider locale={idID}>
      {/* the Result holds the page's h1, so the frame shows no title of its own; it still names the browser tab */}
      <CommonShell key={status} active={p.active} documentTitle={p.title} breadcrumb={[{ title: p.crumb ?? p.title }]} {...(p.user ? { user: p.user } : {})}>
        <Card>{p.page}</Card>
      </CommonShell>
    </ConfigProvider>
  );
}
