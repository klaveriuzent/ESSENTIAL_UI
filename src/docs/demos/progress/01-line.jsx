/**
 * title: Bar
 * title.en: Bar
 * description: percent mengisi bar; 100% otomatis berstatus success (angka hijau dengan ✓, merah dengan ✕ bila exception, jadi status tidak hanya lewat warna). Angka di bawah 100 dibulatkan ke bawah, jadi 99,6 tampil 99,6% dan bukan 100%. status="active" memberi efek kilau (proses berjalan), status="exception" untuk gagal. size="small" lebih tipis, steps memecah bar menjadi beberapa blok. variant="classic" memakai bar tipis dengan ikon ✓ / ✕.
 * description.en: percent fills the bar; 100% becomes success automatically (a green number with ✓, red with ✕ for exception, so the status does not rely on color alone). Numbers below 100 are rounded down, so 99.6 shows 99.6% and not 100%. status="active" adds a sweep effect (in progress), status="exception" means failed. size="small" is thinner, steps splits the bar into blocks. variant="classic" uses a thinner bar with ✓ / ✕ icons.
 * control: variant = bold* | classic
 */
import { Progress } from '@/components';

export default function Demo({ variant = 'bold' }) {
  return (
    <div className="max-w-md space-y-3">
      <Progress aria-label="Unggah foto" variant={variant} percent={30} />
      <Progress aria-label="Sinkronisasi data" variant={variant} percent={50} status="active" />
      <Progress aria-label="Unggah faktur" variant={variant} percent={70} status="exception" />
      <Progress aria-label="Unggah kontrak" variant={variant} percent={100} />
      <Progress aria-label="Impor pelanggan" variant={variant} percent={50} showInfo={false} />
      <Progress aria-label="Ekspor laporan" variant={variant} percent={45} size="small" />
      <Progress aria-label="Tahap persetujuan" variant={variant} percent={60} steps={5} />
      <Progress aria-label="Barang diterima" variant={variant} percent={80} steps={10} size="small" strokeColor="var(--color-success)" />
    </div>
  );
}
