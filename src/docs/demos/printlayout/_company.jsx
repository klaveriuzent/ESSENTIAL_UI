// Letterhead, texts and money format shared by the PrintLayout demos.
export const COMPANY = {
  name: 'PT Quebec Niaga Lestari',
  address: 'Jl. Gatot Subroto No. 88, Medan 20122\nSumatera Utara, Indonesia',
  contact: 'Telp. (061) 455 1200 · purchasing@quebec-niaga.example',
  logo: (
    <svg viewBox="0 0 48 48" className="size-12 shrink-0" aria-hidden="true">
      <rect width="48" height="48" rx="10" fill="#14532d" />
      <path d="M24 10c-7 6-10 12-10 18a10 10 0 0 0 20 0c0-6-3-12-10-18Z" fill="#4ade80" />
      <path d="M24 18v20" stroke="#14532d" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  ),
};

export const LOCALE = {
  print: 'Cetak',
  pageText: (p, n) => ['Halaman ', p, ' dari ', n],
  hint: 'Yang dicetak hanya dokumen ini.',
  signedBy: 'Nama',
  date: 'Tanggal',
  preview: 'Pratinjau dokumen',
};

export const rupiah = (v) => `Rp ${Math.round(v).toLocaleString('id-ID')}`;
export const qty = (v) => v.toLocaleString('id-ID');
