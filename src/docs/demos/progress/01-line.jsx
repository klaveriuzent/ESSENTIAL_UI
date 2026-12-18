/**
 * title: Bar
 * title.en: Bar
 * description: percent mengisi bar; 100% otomatis berstatus success (angkanya hijau, merah bila exception). status="active" memberi efek kilau (proses berjalan), status="exception" untuk gagal. size="small" lebih tipis, steps memecah bar menjadi beberapa blok. variant="classic" memakai bar tipis dengan ikon ✓ / ✕.
 * description.en: percent fills the bar; 100% becomes success automatically (a green number, red for exception). status="active" adds a sweep effect (in progress), status="exception" means failed. size="small" is thinner, steps splits the bar into blocks. variant="classic" uses a thinner bar with ✓ / ✕ icons.
 * control: variant = bold* | classic
 */
import { Progress } from '@/components';

export default function Demo({ variant = 'bold' }) {
  return (
    <div className="max-w-md space-y-3">
      <Progress aria-label="Upload progress" variant={variant} percent={30} />
      <Progress aria-label="Upload progress" variant={variant} percent={50} status="active" />
      <Progress aria-label="Upload progress" variant={variant} percent={70} status="exception" />
      <Progress aria-label="Upload progress" variant={variant} percent={100} />
      <Progress aria-label="Upload progress" variant={variant} percent={50} showInfo={false} />
      <Progress aria-label="Upload progress" variant={variant} percent={45} size="small" />
      <Progress aria-label="Upload progress" variant={variant} percent={60} steps={5} />
      <Progress aria-label="Upload progress" variant={variant} percent={80} steps={10} size="small" strokeColor="var(--color-success)" />
    </div>
  );
}
