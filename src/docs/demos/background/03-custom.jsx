/**
 * title: Warna sendiri
 * title.en: Your own colors
 * description: colors menerima nama tema, nama preset, atau warna CSS. Di sini aurora diam dengan warna sendiri di panel gelap untuk ringkasan, memudar ke bawah; scrim menambah lapisan gelap tipis agar teks putih tetap terbaca di atas warna yang terang. Pola juga bisa diberi warna, mis. titik primary yang tipis di belakang halaman kosong; opacity mengatur kekuatannya.
 * description.en: colors takes theme names, preset names, or CSS colors. Here a still aurora in your own colors on a dark panel for a summary, fading toward the bottom; scrim adds a thin dark veil so white text stays readable over light colors. Patterns can be colored too, e.g. faint primary dots behind an empty page; opacity sets the strength.
 */
import { Background, Button, Empty } from '@/components';

export default function Demo() {
  return (
    <div className="grid gap-4 md:grid-cols-2">
      <Background variant="aurora" colors={['#22d3ee', 'purple', 'primary']} fade="bottom" opacity={0.7} scrim={0.25} grain={0.25} className="rounded-lg bg-[#0b1220] text-white print:text-ink">
        <div className="flex min-h-56 flex-col justify-end gap-4 p-6">
          <p className="text-sm text-white/85 print:text-ink">Pengeluaran bulan ini</p>
          <p className="text-3xl font-semibold tabular-nums">Rp 1.284.500.000</p>
          <p className="text-sm text-white/85 print:text-ink">72% dari anggaran Desember</p>
        </div>
      </Background>
      <Background variant="dots" colors={['primary']} size={18} opacity={0.5} fade="edges" className="rounded-lg border border-line bg-surface dark:border-line-dark dark:bg-surface-dark">
        <div className="flex min-h-56 items-center justify-center p-6">
          <Empty description="Belum ada permintaan barang">
            <Button type="primary">Buat permintaan</Button>
          </Empty>
        </div>
      </Background>
    </div>
  );
}
