// Indonesian texts and sample rules shared by the ApprovalMatrix demos.
export const LOCALE = {
  matrix: 'Matriks approval',
  bands: 'Rentang nilai',
  amount: 'Nilai',
  approvers: 'Approver',
  from: 'Lebih dari',
  to: 'Sampai dengan',
  noLimit: 'Tanpa batas',
  anyAmount: 'Semua nilai',
  upTo: (a) => `s.d. ${a}`,
  over: (a) => `> ${a}`,
  between: (a, b) => `> ${a} s.d. ${b}`,
  addBand: 'Tambah rentang nilai',
  removeBand: (r) => `Hapus rentang ${r}`,
  moveUp: (r) => `Naikkan rentang ${r}`,
  moveDown: (r) => `Turunkan rentang ${r}`,
  addStep: 'Langkah',
  addStepFor: (r) => `Tambah langkah pada rentang ${r}`,
  step: (n) => `Langkah ${n}`,
  stepTitle: (n) => `Langkah ${n}: jabatan`,
  stepApprovers: (n) => `Langkah ${n}: approver`,
  removeStep: (n) => `Hapus langkah ${n}`,
  stepEarlier: (n) => `Majukan langkah ${n}`,
  stepLater: (n) => `Mundurkan langkah ${n}`,
  titlePlaceholder: 'Jabatan, mis. Manager',
  approverPlaceholder: 'Nama, lalu Enter',
  anyOne: 'Cukup salah satu',
  parallel: 'Semua, paralel',
  noSteps: 'Tanpa approval',
  applies: 'Berlaku',
  allDocuments: 'Semua dokumen',
  addRule: 'Tambah aturan',
  removeRule: 'Hapus aturan',
  empty: 'Belum ada aturan',
  undo: 'Urungkan',
  bandRemoved: (r) => `Rentang ${r} dihapus`,
  stepRemoved: (n) => `Langkah ${n} dihapus`,
  ruleRemoved: 'Aturan dihapus',
  unsorted: 'Rentang tidak urut menurut nilai',
  sortBands: 'Urutkan menurut nilai',
  preview: 'Uji nilai',
  previewHint: 'Isi nilai untuk melihat siapa yang menyetujui',
  previewNone: 'Tidak ada aturan atau rentang untuk dokumen ini',
  dimensions: { type: 'Jenis dokumen', costCenter: 'Cost center', category: 'Kategori' },
  anyValue: { type: 'Semua jenis', costCenter: 'Semua cost center', category: 'Semua kategori' },
  issues: {
    'from-missing': 'Isi batas bawah',
    range: 'Batas atas harus lebih besar dari batas bawah',
    'open-middle': 'Hanya rentang terakhir yang boleh tanpa batas atas',
    gap: ({ from, to }) => `Celah: nilai > ${from} s.d. ${to} tidak masuk rentang mana pun`,
    overlap: ({ from, to }) => `Tumpang tindih dengan rentang sebelumnya (${from} – ${to})`,
    start: ({ to }) => `Nilai di bawah ${to} tidak masuk rentang mana pun`,
    end: ({ to }) => `Nilai di atas ${to} tidak masuk rentang mana pun`,
    'no-steps': 'Tanpa approver: dokumen di rentang ini langsung disetujui',
    'step-empty': ({ index }) => `Langkah ${index} perlu jabatan atau approver`,
    'no-bands': 'Tambahkan minimal satu rentang nilai',
    duplicate: 'Ada aturan di atas dengan syarat yang sama, jadi aturan ini tidak pernah dipakai',
  },
};

const JT = 1_000_000;

export const DOC_TYPES = [
  { label: 'Purchase Request (PR)', value: 'PR' },
  { label: 'Purchase Order (PO)', value: 'PO' },
  { label: 'Invoice', value: 'INV' },
];

/** One matrix split by document type. */
export const MATRIX = {
  rules: [
    {
      key: 'pr',
      match: { type: 'PR' },
      bands: [
        { key: 'pr-1', from: 0, to: 50 * JT, steps: [{ key: 'spv', title: 'Supervisor', approvers: ['Budi Santoso'] }] },
        {
          key: 'pr-2',
          from: 50 * JT,
          to: 500 * JT,
          steps: [
            { key: 'spv', title: 'Supervisor', approvers: ['Budi Santoso'] },
            { key: 'mgr', title: 'Manager', approvers: ['Sari Dewi'] },
          ],
        },
        {
          key: 'pr-3',
          from: 500 * JT,
          to: null,
          steps: [
            { key: 'spv', title: 'Supervisor', approvers: ['Budi Santoso'] },
            { key: 'mgr', title: 'Manager', approvers: ['Sari Dewi'] },
            { key: 'dir', title: 'Direktur', approvers: ['Rina Wijaya'] },
          ],
        },
      ],
    },
    {
      key: 'po',
      match: { type: 'PO' },
      bands: [
        { key: 'po-1', from: 0, to: 100 * JT, steps: [{ key: 'buyer', title: 'Kepala Purchasing', approvers: ['Andi Pratama'] }] },
        {
          key: 'po-2',
          from: 100 * JT,
          to: null,
          steps: [
            { key: 'buyer', title: 'Kepala Purchasing', approvers: ['Andi Pratama'] },
            { key: 'fin', title: 'Finance', approvers: ['Dewi Lestari', 'Hendra Gunawan'], mode: 'all' },
            { key: 'dir', title: 'Direktur', approvers: ['Rina Wijaya', 'Yoga Saputra'], mode: 'any' },
          ],
        },
      ],
    },
    {
      key: 'inv',
      match: { type: 'INV' },
      bands: [
        { key: 'inv-1', from: 0, to: 25 * JT, steps: [{ key: 'ap', title: 'Staf AP', approvers: ['Siti Rahma'] }] },
        {
          key: 'inv-2',
          from: 25 * JT,
          to: null,
          steps: [
            { key: 'ap', title: 'Staf AP', approvers: ['Siti Rahma'] },
            { key: 'fin', title: 'Finance Manager', approvers: ['Hendra Gunawan'] },
          ],
        },
      ],
    },
  ],
};
