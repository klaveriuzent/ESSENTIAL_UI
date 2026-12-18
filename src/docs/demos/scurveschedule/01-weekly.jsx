/**
 * title: Time schedule mingguan
 * title.en: Weekly time schedule
 * description: Format kurva S laporan proyek: uraian pekerjaan bertingkat (children; nomornya I, A, 1 otomatis) dengan bobot dan durasi, bobot per minggu di sel biru, kurva S rencana dan realisasi digambar di atas tabel (skala 0–100 di kanan), dan baris bobot, kumulatif, serta deviasi di bawah. Minggu di holidays dikosongkan sehingga kurvanya datar. progress tiap pekerjaan (% selesai per minggu dari laporan mingguan) mengisi kolom Progres, sel oranye di bawah sel rencana, dan realisasi proyek; today menandai tanggal laporan. Deviasi diberi warna Waspada / Kritis, dan garis putus-putus meneruskan laju sekarang sampai perkiraan tanggal selesai. baseline menggambar rencana kontrak sebelum addendum sebagai garis samar; milestones menandai termin pembayaran di skala kurva (✓ bila realisasinya sudah sampai) dan hari penting. Kolom kiri tetap di tempat saat minggu-minggunya digeser ke samping. Klik nama kategori (atau tombol ikon ⇳ di atas tabel) untuk meringkasnya: baris kategori lalu menampilkan jumlah bobot pekerjaannya per minggu. Tombol perbesaran (− 100% +) melebarkan atau menyempitkan kolom minggu (50% sampai 200%; klik angka % untuk kembali ke 100%), tombol ⇔ menyesuaikannya dengan lebar wadah, dan Ctrl/⌘ + + / - / 0 atau Ctrl/⌘ + roda tetikus di atas tabel melakukan hal yang sama; kurva dan sel tetap sejajar.
 * description.en: The S-curve format of project reports: nested work items (children; numbered I, A, 1 automatically) with weight and duration, the weight per week in blue cells, the planned and actual S-curves drawn over the table (0–100 scale on the right), and the weight, cumulative and deviation rows below. Weeks in holidays stay empty so the curve stays flat. Each item's progress (% done per week from the weekly reports) fills the Progress column, the orange cells under the planned ones, and the project actual; today marks the report date. The deviation is colored Watch / Critical, and a dashed line carries the current pace on to the expected finish date. baseline draws the contract plan before the addendum as a faint line; milestones mark payment stages on the curve scale (✓ once the actual gets there) and key days. The left columns stay in place while the weeks scroll sideways. Click a group name (or the ⇳ icon button above the table) to fold it: the group row then shows the sum of its items per week. The zoom buttons (− 100% +) widen or narrow the week columns (50% to 200%; click the % to go back to 100%), the ⇔ button fits them to the container, and Ctrl/⌘ + + / - / 0 or Ctrl/⌘ + mouse wheel over the table do the same; the curve and the cells stay aligned.
 * control: curve = boolean on
 */
import { ConfigProvider, SCurveSchedule, idID } from '@/components';
import { baseline, items, milestones, options, today } from './_project.js';


export default function Demo({ curve = true }) {
  return (
    <ConfigProvider locale={idID}>
      <SCurveSchedule
        title="Pembangunan gudang Kebun Utara"
        items={items}
        {...options}
        today={today}
        baseline={baseline}
        milestones={milestones}
        curve={curve}
        maxHeight={560}
        exportable={{ fileName: 'kurva-s-gudang' }}
      />
    </ConfigProvider>
  );
}
