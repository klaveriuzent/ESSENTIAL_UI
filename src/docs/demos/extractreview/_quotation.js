// A vendor quotation drawn as an SVG page (600 x 800), plus what an extraction service might return
// for it: each field with its value, confidence and source box in percent of the page.
const W = 600;
const H = 800;

// source boxes in page units: [x, y, width, height]
const BOX = {
  vendor: [40, 40, 300, 34],
  number: [380, 104, 180, 22],
  date: [380, 130, 180, 22],
  item1: [40, 300, 520, 26],
  item2: [40, 330, 520, 26],
  total: [380, 470, 180, 28],
  validity: [40, 560, 360, 22],
  payment: [40, 588, 360, 22],
  npwp: [40, 690, 260, 20],
};

const pct = ([x, y, w, h]) => ({ x: (x / W) * 100, y: (y / H) * 100, w: (w / W) * 100, h: (h / H) * 100 });

const esc = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;');
const t = (x, y, s, size = 13, weight = 400, fill = '#1f2937', anchor = 'start') =>
  `<text x="${x}" y="${y}" font-size="${size}" font-weight="${weight}" fill="${fill}" text-anchor="${anchor}" font-family="Helvetica, Arial, sans-serif">${esc(s)}</text>`;

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">
<rect width="${W}" height="${H}" fill="#ffffff"/>
<rect x="0" y="0" width="${W}" height="8" fill="#0d6efd"/>
${t(40, 66, 'PT ALFA KOMPUTER', 24, 700, '#0b3d91')}
${t(40, 88, 'Jl. Gatot Subroto No. 12, Jakarta Selatan · (021) 555-0123', 11, 400, '#6b7280')}
${t(40, 118, 'SURAT PENAWARAN HARGA', 15, 700)}
${t(300, 120, 'No.', 12, 400, '#6b7280')}${t(384, 120, 'SPH/2026/12/0457', 13, 600)}
${t(300, 146, 'Tanggal', 12, 400, '#6b7280')}${t(384, 146, '3 Desember 2026', 13, 600)}
${t(40, 190, 'Kepada Yth. Bagian Purchasing', 12)}
${t(40, 208, 'PT Contoh Niaga Lestari', 12, 600)}
${t(40, 240, 'Dengan hormat, bersama ini kami sampaikan penawaran harga sebagai berikut:', 12)}
<rect x="40" y="268" width="520" height="26" fill="#f1f5f9"/>
${t(50, 286, 'Barang', 12, 700)}${t(330, 286, 'Qty', 12, 700, '#1f2937', 'end')}${t(450, 286, 'Harga', 12, 700, '#1f2937', 'end')}${t(550, 286, 'Jumlah', 12, 700, '#1f2937', 'end')}
${t(50, 318, 'Perangkat A', 12)}${t(330, 318, '10', 12, 400, '#1f2937', 'end')}${t(450, 318, '12.450.000', 12, 400, '#1f2937', 'end')}${t(550, 318, '124.500.000', 12, 400, '#1f2937', 'end')}
${t(50, 348, 'Perangkat C', 12)}${t(330, 348, '10', 12, 400, '#1f2937', 'end')}${t(450, 348, '2.300.000', 12, 400, '#1f2937', 'end')}${t(550, 348, '23.000.000', 12, 400, '#1f2937', 'end')}
<line x1="40" y1="372" x2="560" y2="372" stroke="#e5e7eb"/>
${t(450, 400, 'Subtotal', 12, 400, '#6b7280', 'end')}${t(550, 400, '147.500.000', 12, 400, '#1f2937', 'end')}
${t(450, 426, 'PPN 11%', 12, 400, '#6b7280', 'end')}${t(550, 426, '16.225.000', 12, 400, '#1f2937', 'end')}
<line x1="380" y1="444" x2="560" y2="444" stroke="#9ca3af"/>
${t(390, 490, 'TOTAL', 13, 700)}${t(550, 490, 'Rp 163.725.000', 15, 700, '#0b3d91', 'end')}
${t(40, 540, 'Ketentuan:', 12, 700)}
${t(48, 576, '• Penawaran berlaku 30 hari sejak tanggal surat', 12)}
${t(48, 604, '• Pembayaran: termin 30 hari setelah invoice', 12)}
${t(48, 632, '• Garansi resmi 1 tahun', 12)}
${t(40, 705, 'NPWP: 01.234.567.8-0?1.000', 11, 400, '#6b7280')}
${t(420, 690, 'Hormat kami,', 12)}
<path d="M430 735 q20 -30 40 0 t40 0" stroke="#1d4ed8" fill="none" stroke-width="2"/>
${t(420, 770, 'Budi Hartono', 12, 600)}
</svg>`;

export const QUOTATION_SRC = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;

const rupiah = (v) => `Rp ${v.toLocaleString('id-ID')}`;

export const EXTRACTED = [
  { key: 'vendor', label: 'Vendor', value: 'PT Alfa Komputer', confidence: 0.98, bbox: pct(BOX.vendor) },
  { key: 'number', label: 'Nomor penawaran', value: 'SPH/2026/12/0457', confidence: 0.95, bbox: pct(BOX.number) },
  { key: 'date', label: 'Tanggal', value: '2026-12-03', type: 'date', confidence: 0.91, bbox: pct(BOX.date), render: (v) => new Date(`${v}T00:00:00`).toLocaleDateString('id-ID', { day: 'numeric', month: 'long', year: 'numeric' }) },
  { key: 'item1', label: 'Baris 1', value: 'Perangkat A · 10 × Rp 12.450.000', confidence: 0.88, bbox: pct(BOX.item1) },
  { key: 'item2', label: 'Baris 2', value: 'Perangkat C · 10 × Rp 2.300.000', confidence: 0.86, bbox: pct(BOX.item2) },
  { key: 'total', label: 'Total', value: 163725000, type: 'money', confidence: 0.79, bbox: pct(BOX.total), render: rupiah },
  { key: 'validity', label: 'Masa berlaku', value: '30 hari', confidence: 0.74, bbox: pct(BOX.validity) },
  { key: 'payment', label: 'Pembayaran', value: 'Termin 30 hari', confidence: 0.83, bbox: pct(BOX.payment) },
  { key: 'npwp', label: 'NPWP', value: '01.234.567.8-071.000', type: 'npwp', confidence: 0.41, bbox: pct(BOX.npwp) },
  { key: 'currency', label: 'Mata uang', value: 'IDR', confidence: 0.62 },
];

export const ID_TEXTS = {
  title: 'Hasil baca penawaran',
  document: 'Surat penawaran',
  reviewed: (done, total) => `${done} dari ${total} diperiksa`,
  acceptAbove: (n, pct) => `Terima ${n} field ≥ ${pct}%`,
  accept: 'Terima',
  edit: 'Ubah',
  reject: 'Tolak',
  undo: 'Batalkan',
  save: 'Simpan',
  cancel: 'Batal',
  submit: (n) => `Pakai ${n} field`,
  status: { accepted: 'Diterima', edited: 'Diubah', rejected: 'Ditolak', pending: 'Belum diperiksa' },
  level: { high: 'keyakinan tinggi', medium: 'keyakinan sedang', low: 'keyakinan rendah' },
  was: 'semula',
  empty: 'kosong',
  noSource: 'tanpa sumber',
  dateHint: 'Format: dd/mm/yyyy',
  invalidDate: (s) => (s ? `Tanggal ini tidak ada. Mungkin maksudnya ${s}?` : 'Tulis tanggal sebagai dd/mm/yyyy, mis. 03/12/2026'),
  invalidNumber: 'Isi dengan angka, mis. 1.250.000,50',
  invalidNpwp: 'NPWP terdiri dari 15 atau 16 digit',
  needsReview: (n) => `${n} field perlu diputuskan dulu:`,
  acceptedAll: (n) => `${n} field diterima`,
  undoAll: 'Batalkan semua',
  close: 'Tutup',
  loading: 'Membaca penawaran…',
  error: 'Penawaran gagal dibaca.',
  retry: 'Coba lagi',
  noFields: 'Tidak ada field terbaca. Isi sendiri.',
  zoomIn: 'Perbesar dokumen',
  zoomOut: 'Perkecil dokumen',
  hideDocument: 'Sembunyikan dokumen',
  showDocument: 'Tampilkan dokumen',
};
