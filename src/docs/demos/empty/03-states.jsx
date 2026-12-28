/**
 * title: Empat jenis keadaan kosong
 * title.en: Four kinds of empty state
 * description: bedakan kenapa sebuah bagian kosong, dan beri aksi yang sesuai. Belum ada data sama sekali - "Belum ada ..." dengan tombol untuk membuat yang pertama. Pencarian atau filter tidak menemukan apa pun - "Tidak ada yang cocok" dengan "Hapus filter". Data gagal dimuat - sebut masalahnya dengan "Muat ulang"; ini bukan "belum ada data". Pengguna tidak punya izin - sebut siapa yang bisa memberi akses. Gambar Empty disembunyikan dari pembaca layar, jadi teksnya yang harus menjelaskan.
 * description.en: tell why a section is empty, and offer the matching action. Nothing has been made yet - "No ... yet" with a button to create the first one. A search or filter found nothing - "Nothing matches" with "Clear filters". The data failed to load - name the problem with "Reload"; this is not "no data yet". The user has no permission - say who can give access. The Empty picture is hidden from screen readers, so the text has to explain.
 */
import { Button, Card, Empty, LockIcon, PlusIcon, RefreshCwIcon, SearchXIcon } from '@/components';

function Tile({ icon, tone = 'bg-black/5 text-ink/65 dark:bg-white/10 dark:text-ink-dark/65' }) {
  return <span aria-hidden="true" className={`flex size-14 items-center justify-center rounded-2xl [&_svg]:size-7 ${tone}`}>{icon}</span>;
}

export default function Demo() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Card title="Belum ada data">
        <Empty description="Belum ada permintaan pembelian">
          <Button type="primary" icon={<PlusIcon />}>Buat permintaan</Button>
        </Empty>
      </Card>
      <Card title="Tidak ada hasil">
        <Empty image={<Tile icon={<SearchXIcon />} />} description='Tidak ada yang cocok dengan "kursi lipat"'>
          <Button>Hapus filter</Button>
        </Empty>
      </Card>
      <Card title="Gagal dimuat">
        <Empty
          image={<Tile icon={<RefreshCwIcon />} tone="bg-danger/10 text-danger-strong dark:text-danger-light" />}
          description="Daftar vendor gagal dimuat. Periksa koneksi Anda."
        >
          <Button icon={<RefreshCwIcon />}>Muat ulang</Button>
        </Empty>
      </Card>
      <Card title="Tidak punya akses">
        <Empty image={<Tile icon={<LockIcon />} />} description="Anda belum punya akses ke laporan anggaran. Minta akses ke manajer keuangan." />
      </Card>
    </div>
  );
}
