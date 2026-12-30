/**
 * title: Cari dokumen di server
 * title.en: Search documents on the server
 * description: search dipanggil 200 ms setelah pengguna berhenti mengetik dan menambah hasilnya di bawah perintah, mis. nomor PO dari server. Jawaban dari ketikan lama diabaikan bila sudah ada ketikan baru. Selama menunggu, ikon berputar tampil di kotak pencarian dan pembaca layar mendengar "Mencari...". Bila server gagal (ketik "gagal" untuk mencoba), perintah tetap tampil bersama pesan error dan tombol "Coba lagi". onSelect di CommandPalette dipanggil untuk setiap pilihan, cocok untuk berpindah halaman lewat router.
 * description.en: search is called 200 ms after typing stops and adds its results under the commands, e.g. PO numbers from the server. An answer for an older query is dropped once there is a newer one. While waiting, a spinner shows in the search box and screen readers hear "Searching...". When the server fails (type "gagal" to try), the commands stay listed with an error message and a "Try again" button. onSelect on the CommandPalette runs for every choice, handy for moving to a page through a router.
 */
import { useState } from 'react';
import { Button, CommandPalette, FileTextIcon, LayoutDashboardIcon, Typography } from '@/components';

const orders = Array.from({ length: 40 }, (_, i) => ({
  no: `PO-2026-${String(i + 101).padStart(5, '0')}`,
  vendor: ['CV Sinar Abadi', 'PT Teknik Nusantara', 'CV Mitra Sejahtera', 'PT Karya Utama'][i % 4],
}));

// stands in for a request to the server
const findOrders = (q) =>
  new Promise((resolve, reject) =>
    setTimeout(() => {
      if (q.toLowerCase().includes('gagal')) {
        reject(new Error('Server tidak menjawab'));
        return;
      }
      const t = q.toLowerCase();
      resolve(
        orders
          .filter((o) => o.no.toLowerCase().includes(t) || o.vendor.toLowerCase().includes(t))
          .slice(0, 6)
          .map((o) => ({ key: o.no, group: 'Purchase Order', label: o.no, description: o.vendor, icon: <FileTextIcon /> }))
      );
    }, 500)
  );

const items = [
  { key: 'dash', group: 'Halaman', label: 'Dashboard', icon: <LayoutDashboardIcon /> },
  { key: 'status', group: 'Halaman', label: 'Status koneksi server', keywords: ['gagal', 'error'], icon: <LayoutDashboardIcon /> },
];

export default function Demo() {
  const [open, setOpen] = useState(false);
  const [last, setLast] = useState(null);
  return (
    <div className="space-y-3">
      <Button onClick={() => setOpen(true)}>Cari PO</Button>
      <Typography.Text type="secondary" className="block text-sm">
        Coba ketik "00105", "Sinar", atau "gagal".
      </Typography.Text>
      <Typography.Text type="secondary" className="block text-sm">
        Terakhir dipilih: {last ?? '-'}
      </Typography.Text>
      <CommandPalette items={items} search={findOrders} open={open} onOpenChange={setOpen} hotkey={false} onSelect={(item) => setLast(item.key)} />
    </div>
  );
}
