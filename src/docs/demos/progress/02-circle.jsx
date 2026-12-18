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
      <Progress aria-label="Upload progress" variant={variant} type="circle" percent={75} />
      <Progress aria-label="Upload progress" variant={variant} type="circle" percent={70} status="exception" />
      <Progress aria-label="Upload progress" variant={variant} type="circle" percent={100} />
      <Progress aria-label="Upload progress" variant={variant} type="dashboard" percent={68} />
      <Progress aria-label="Upload progress" variant={variant} type="circle" percent={42} size="small" />
      <Progress aria-label="Upload progress" variant={variant} type="circle" percent={92} size={100} format={(p) => <span className="text-sm leading-tight">{p}%<br />budget</span>} />
    </div>
  );
}
