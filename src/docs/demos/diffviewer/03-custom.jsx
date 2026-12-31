/**
 * title: Atur tampilan baris yang berubah
 * title.en: Style the changed lines
 * description: classNames dan styles mengatur bagian perbandingan: header, table, line, line-number, sign, content, added, removed, fold, empty, label, footer. Sel teks baris yang berubah bertanda added / removed dan tetap memakai classNames.content di bawahnya, jadi warna tambah / hapus bisa diganti tanpa menyentuh baris yang sama.
 * description.en: classNames and styles style the comparison's parts: header, table, line, line-number, sign, content, added, removed, fold, empty, label, footer. The text cell of a changed line is added / removed and still takes classNames.content under it, so the add / remove colors change without touching unchanged lines.
 */
import { DiffViewer } from '@/components';

const before = `Barang: Office chairs
Jumlah: 12 unit
Harga satuan: Rp 1.250.000
Pengiriman: 14 hari kerja
Pembayaran: 30 hari setelah invoice`;

const after = `Barang: Office chairs
Jumlah: 15 unit
Harga satuan: Rp 1.200.000
Pengiriman: 14 hari kerja
Pembayaran: 45 hari setelah invoice`;

export default function Demo() {
  return (
    <DiffViewer
      aria-label="Perbandingan revisi"
      oldValue={before}
      newValue={after}
      oldTitle="Revisi 1"
      newTitle="Revisi 2"
      className="rounded-xl"
      classNames={{
        header: 'bg-surface dark:bg-surface-dark',
        content: 'font-sans',
        added: 'bg-info/10',
        removed: 'bg-warning/10',
        'line-number': 'text-[11px]',
      }}
      styles={{ table: { fontSize: 14 } }}
    />
  );
}
