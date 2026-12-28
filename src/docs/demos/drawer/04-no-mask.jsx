/**
 * title: Tanpa mask
 * title.en: Without a mask
 * description: mask={false} membiarkan halaman tetap bisa dipakai, misalnya mengetik di kolom cari sambil drawer terbuka. Fokus tidak dipindah ke drawer saat dibuka, panel dibacakan sebagai area pelengkap (role="complementary") yang bernama judulnya, dan saat ditutup fokus hanya kembali ke tombol pembuka bila tadinya ada di dalam drawer. Esc tetap menutup.
 * description.en: mask={false} keeps the page usable, e.g. typing in the search field while the drawer is open. Focus is not moved into the drawer when it opens, the panel is announced as a complementary region named by its title, and on closing focus goes back to the opener only when it was inside the drawer. Esc still closes it.
 */
import { useState } from 'react';
import { Button, Drawer, Input } from '@/components';

export default function Demo() {
  const [open, setOpen] = useState(false);

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button onClick={() => setOpen((v) => !v)} aria-expanded={open}>
        {open ? 'Tutup panduan' : 'Buka panduan'}
      </Button>
      <Input.Search placeholder="Cari vendor" aria-label="Cari vendor" className="w-60" />
      <Drawer title="Panduan pencarian" mask={false} open={open} onClose={() => setOpen(false)}>
        <p className="mb-2">Ketik nama vendor atau nomor PO di kolom cari.</p>
        <p>Pakai tanda kutip untuk mencari frasa persis, misalnya "kursi kantor".</p>
      </Drawer>
    </div>
  );
}
