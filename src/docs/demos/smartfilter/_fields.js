// Field definitions and Indonesian texts shared by the SmartFilter demos (data: ../table/_data.js).
import { orders } from '../table/_data.js';

const option = (v) => ({ label: v, value: v });

export const FIELDS = [
  { key: 'poNumber', label: 'Nomor PO', type: 'text', synonyms: ['no po', 'nomor'] },
  { key: 'vendor', label: 'Vendor', type: 'select', options: [...new Set(orders.map((o) => o.vendor))].sort().map(option) },
  { key: 'item', label: 'Barang', type: 'text', synonyms: ['item'] },
  {
    key: 'status',
    label: 'Status',
    type: 'select',
    options: ['Draft', 'Pending', 'Approved', 'Rejected'].map(option),
  },
  { key: 'amount', label: 'Nilai', type: 'number' },
  { key: 'date', label: 'Tanggal', type: 'date' },
];

export const ID_TEXTS = {
  placeholder: 'Tulis yang dicari, mis. "PO di atas 100 juta bulan ini status menunggu"',
  understood: 'Dibaca sebagai',
  search: 'Cari',
  apply: 'Terapkan',
  examples: 'Coba',
  nothing: 'Belum ada filter yang dikenali; teks akan dicari apa adanya.',
  reading: 'Membaca…',
  parseError: 'Pembacaan pintar gagal; memakai pembacaan bawaan.',
  remove: 'Hapus',
  ariaLabel: 'Filter pintar',
  sourceCustom: 'Dibaca AI',
  sourceBuiltIn: 'Dibaca otomatis',
  recognized: (n) => `${n} filter dikenali`,
  removed: (text) => `Dihapus: ${text}`,
  restored: (text) => `Dikembalikan: ${text}`,
  undo: 'Urungkan',
  retry: 'Coba lagi',
  timeout: 'Pembacaan pintar terlalu lama; memakai pembacaan bawaan.',
  offline: 'Tidak ada koneksi internet; memakai pembacaan bawaan.',
  ops: { between: 'antara', in: '=', notIn: '≠', on: 'pada', before: 'sebelum', after: 'setelah', contains: 'memuat' },
};

// "today" for the demos, inside the sample data's year
export const DEMO_NOW = new Date(2026, 10, 20);
