/**
 * title: Proyek pengadaan
 * title.en: Procurement project
 * description: Task dengan group dikelompokkan di bawah baris ringkasan yang bisa dilipat (klik namanya). progress mengisi batang, dependencies menggambar panah selesai-ke-mulai, milestone tampil sebagai belah ketupat, dan garis biru menandai hari ini. Tombol Hari / Minggu / Bulan mengatur zoom; timeline bisa digeser ke samping. Persetujuan budget yang lewat tanggal tetapi belum 100% ditandai Terlambat (teks merah dan bingkai putus-putus), dan jumlahnya tampil di samping tanggal hari ini. Fokus grafik lalu pakai panah atas/bawah untuk berpindah task; pembaca layar membacakan tanggal, durasi, progres, dan task sebelumnya.
 * description.en: Tasks with a group sit under a summary row that folds (click its name). progress fills the bar, dependencies draw finish-to-start arrows, a milestone is a diamond, and the blue line marks today. The Day / Week / Month buttons zoom; the timeline scrolls sideways. The budget approval is past its end but not at 100%, so it is marked Late (red text and a dashed frame), and the count shows next to today's date. Focus the chart and use the up / down arrows to move between tasks; a screen reader reads the dates, length, progress and the task before it.
 * control: scale = day | week* | month
 */
import { ConfigProvider, Gantt } from '@/components';

const tasks = [
  { id: 'spec', name: 'Susun spesifikasi perangkat', start: '2026-11-16', end: '2026-11-24', progress: 1, group: 'Perencanaan' },
  { id: 'budget', name: 'Persetujuan budget', start: '2026-11-25', end: '2026-11-30', progress: 0.9, group: 'Perencanaan', dependencies: ['spec'] },
  { id: 'rfq', name: 'RFQ ke 4 vendor', start: '2026-12-01', end: '2026-12-08', progress: 0.8, group: 'Tender', dependencies: ['budget'] },
  { id: 'eval', name: 'Evaluasi penawaran', start: '2026-12-09', end: '2026-12-15', progress: 0.2, group: 'Tender', dependencies: ['rfq'] },
  { id: 'nego', name: 'Negosiasi harga', start: '2026-12-16', end: '2026-12-19', progress: 0, group: 'Tender', dependencies: ['eval'] },
  { id: 'win', name: 'Penetapan pemenang', start: '2026-12-21', milestone: true, group: 'Tender', dependencies: ['nego'] },
  { id: 'po', name: 'PO terbit', start: '2026-12-22', milestone: true, group: 'Pengiriman', dependencies: ['win'] },
  { id: 'prod', name: 'Produksi di pabrik', start: '2026-12-23', end: '2027-01-22', progress: 0, group: 'Pengiriman', dependencies: ['po'] },
  { id: 'ship', name: 'Pengiriman ke Cabang Surabaya', start: '2027-01-25', end: '2027-02-05', progress: 0, group: 'Pengiriman', dependencies: ['prod'] },
  { id: 'install', name: 'Instalasi & uji coba', start: '2027-02-08', end: '2027-02-12', progress: 0, group: 'Pengiriman', dependencies: ['ship'] },
  { id: 'bast', name: 'Serah terima (BAST)', start: '2027-02-15', milestone: true, group: 'Pengiriman', dependencies: ['install'] },
];

const idLocale = {
  task: 'Pekerjaan',
  day: 'Hari',
  week: 'Minggu',
  month: 'Bulan',
  today: 'Hari ini',
  start: 'Mulai',
  end: 'Selesai',
  duration: (n) => `${n} hari`,
  progress: 'Progres',
  milestone: 'Milestone',
  after: 'Setelah',
  zoom: 'Zoom',
  expand: 'Buka',
  collapse: 'Lipat',
};

export default function Demo({ scale = 'week' }) {
  return (
    <ConfigProvider locale={{ global: { lang: 'id-ID', numberLocale: 'id-ID' }, Gantt: idLocale }}>
      <Gantt key={scale} tasks={tasks} defaultScale={scale} today="2026-12-04" listWidth={230} aria-label="Jadwal pengadaan perangkat" />
    </ConfigProvider>
  );
}
