/**
 * title: Ubah jadwal di tabel
 * title.en: Edit the schedule in the table
 * description: editable membuat jadwal bisa diubah langsung: klik sel suatu pekerjaan (atau angka di kolom Progres, juga dengan Tab dan Enter) untuk mengubah bobot, periode mulai dan selesai, serta progres di akhir suatu minggu; geser sel biru untuk memindah pekerjaan, atau tarik ujung kiri / kanannya untuk mengubah tanggal. Kurva, total, deviasi, dan perkiraan selesai langsung ikut berubah. onItemsChange menerima items yang baru untuk disimpan. Setiap perubahan bisa dibatalkan lewat tombol Urungkan atau Ctrl+Z; dialog menolak periode selesai sebelum periode mulai dan progres yang turun.
 * description.en: editable lets the schedule be changed in place: click an item's cell (or the number in the Progress column, also with Tab and Enter) to change its weight, start and end period, and its progress at the end of a week; drag the blue cells to move the work, or their left / right ends to change the dates. The curve, totals, deviation and expected finish follow at once. onItemsChange receives the new items to save. Every change can be taken back with Undo or Ctrl+Z; the dialog refuses an end period before the start and a progress that goes down.
 */
import { useState } from 'react';
import { ConfigProvider, SCurveSchedule, idID } from '@/components';
import { items as start, options, today } from './_project.js';

export default function Demo() {
  const [items, setItems] = useState(start);
  return (
    <ConfigProvider locale={idID}>
      <SCurveSchedule title="Pembangunan gudang Kebun Utara" items={items} {...options} today={today} maxHeight={480} editable onItemsChange={setItems} />
    </ConfigProvider>
  );
}
