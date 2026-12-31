/**
 * title: Kapan dipakai
 * title.en: When to use it
 * description: Pilih wadah menurut tugasnya. Drawer untuk melihat atau mengubah detail sambil halaman di belakangnya tetap terlihat. Modal untuk keputusan atau isian singkat. Halaman sendiri untuk form yang sangat panjang atau yang perlu tautan sendiri. BottomSheet untuk panel di HP. Drawer tanpa title wajib diberi aria-label.
 * description.en: Pick the container by the task. A Drawer to view or edit details while the page behind it stays in view. A Modal for a short decision or a short form. A page of its own for a very long form or one that needs its own link. A BottomSheet for panels on phones. A Drawer without a title needs an aria-label.
 */
import { Table } from '@/components';

const rows = [
  { key: 'drawer', use: 'Drawer', when: 'Detail atau edit data, konteks halaman tetap terlihat', example: 'Detail vendor dari baris tabel' },
  { key: 'modal', use: 'Modal', href: '#/modal', when: 'Keputusan singkat atau form beberapa field', example: 'Konfirmasi hapus, ubah status' },
  { key: 'page', use: 'Halaman sendiri', when: 'Form sangat panjang, banyak langkah, atau perlu tautan', example: 'Buat PO baru dengan banyak baris' },
  { key: 'sheet', use: 'BottomSheet', href: '#/bottomsheet', when: 'Panel di layar HP, dari bawah', example: 'Filter daftar di HP' },
];

const columns = [
  { title: 'Pakai', dataIndex: 'use', render: (text, row) => (row.href ? <a href={row.href} className="text-primary hover:underline dark:text-primary-light">{text}</a> : text) },
  { title: 'Kapan', dataIndex: 'when' },
  { title: 'Contoh', dataIndex: 'example' },
];

export default function Demo() {
  return <Table aria-label="Pilihan panel menurut keperluan" size="small" pagination={false} columns={columns} dataSource={rows} />;
}
