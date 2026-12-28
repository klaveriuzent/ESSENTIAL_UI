/**
 * title: Sisa budget saat approval PR
 * title.en: Remaining budget while approving a PR
 * description: Satu bar bertumpuk menunjukkan budget cost center: sudah terpakai (biru tua), komitmen PO yang masih terbuka (biru), PR yang sedang diajukan (ungu bergaris), dan sisanya; antarbagian ada celah tipis sehingga tidak bergantung pada warna. Di atas 90% (warnAt) muncul peringatan; bila PR ini membuat budget terlewati, bagian lebihnya merah dan ada garis di batas budget. Pembaca layar mendengar persen terpakai, budget, sisa, dan nilai PR ini sekaligus. Tanpa budget, tampil "Budget belum diatur" sebagai ganti bar. formatter mengatur format uang.
 * description.en: One stacked bar shows a cost center's budget: spent (dark blue), committed in open POs (blue), the PR being requested (striped violet), and what remains; a thin gap separates the parts, so they do not rely on color. Above 90% (warnAt) a warning shows; when this PR would pass the budget, the part over is red with a line at the budget limit. Screen readers hear the share used, the budget, what remains and this PR at once. Without a budget, "No budget set" shows instead of the bar. formatter sets the money format.
 * control: kondisi = aman | menipis | lewat* | kosong
 */
import { BudgetMeter } from '@/components';

const rupiah = (v) => `Rp ${Math.round(v).toLocaleString('id-ID')}`;

const CASES = {
  aman: { actual: 210_000_000, committed: 95_000_000, request: 18_500_000 },
  menipis: { actual: 310_000_000, committed: 118_000_000, request: 24_000_000 },
  lewat: { actual: 342_000_000, committed: 126_000_000, request: 64_750_000 },
  kosong: { budget: null, actual: 12_000_000, committed: 0, request: 4_500_000 },
};

const LOCALE = {
  budget: 'Budget',
  actual: 'Terpakai',
  committed: 'Komitmen PO',
  request: 'PR ini',
  remaining: 'Sisa',
  over: 'Lewat budget',
  overBy: (a) => `PR ini melewati budget sebesar ${a}`,
  nearLimit: 'Budget hampir habis',
  used: (p) => `${p} terpakai`,
  ofBudget: (a) => `dari ${a}`,
  includesRequest: (a) => `termasuk PR ini ${a}`,
  noBudget: 'Budget belum diatur',
};

export default function Demo({ kondisi = 'lewat' }) {
  return (
    <div className="mx-auto max-w-2xl rounded-lg border border-line bg-surface p-5 dark:border-line-dark dark:bg-surface-dark">
      <BudgetMeter
        title="CC-101-20 · Operasional"
        description="Tahun anggaran 2026 · PR-2026-0418 (material A)"
        budget={500_000_000}
        {...CASES[kondisi]}
        formatter={rupiah}
        locale={LOCALE}
      />
    </div>
  );
}
