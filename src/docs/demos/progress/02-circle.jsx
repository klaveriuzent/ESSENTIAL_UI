/**
 * title: Lingkaran dan dashboard
 * title.en: Circle and dashboard
 * description: type="circle" untuk lingkaran, type="dashboard" untuk lingkaran dengan celah di bawah (seperti speedometer). size mengatur diameter (angka atau "small"). format mengganti teks di tengah. variant="classic" memakai garis tipis dengan ikon ✓ / ✕ di tengah.
 * description.en: type="circle" for a ring, type="dashboard" for a ring with a gap at the bottom (like a speedometer). size sets the diameter (a number or "small"). format replaces the text in the middle. variant="classic" uses a thinner ring with a ✓ / ✕ in the middle.
 * control: variant = bold* | classic
 */
import { Progress } from '@/components';

export default function Demo({ variant = 'bold' }) {
  return (
    <div className="flex flex-wrap items-center gap-6">
      <Progress aria-label="Pesanan dikirim" variant={variant} type="circle" percent={75} />
      <Progress aria-label="Unggah faktur" variant={variant} type="circle" percent={70} status="exception" />
      <Progress aria-label="Unggah kontrak" variant={variant} type="circle" percent={100} />
      <Progress aria-label="Kapasitas gudang" variant={variant} type="dashboard" percent={68} />
      <Progress aria-label="Tugas selesai" variant={variant} type="circle" percent={42} size="small" />
      <Progress aria-label="Anggaran terpakai" variant={variant} type="circle" percent={92} size={100} format={(p) => <span className="text-sm leading-tight">{p}%<br />anggaran</span>} />
    </div>
  );
}
