/**
 * title: Dasar
 * title.en: Basic
 * description: options boleh berupa teks biasa atau objek { value, label, icon, disabled, disabledReason }. Beri nama grup dengan aria-label. onChange memberi nilai yang dipilih; setiap tekan tombol panah langsung memilih, jadi tunda (debounce) pemuatan data yang berat. Penanda putih bergaris tepi bergeser halus ke pilihan baru (diam saja bila pengguna meminta gerakan dikurangi). Home / End memilih pilihan pertama / terakhir. disabledReason menjelaskan kenapa pilihan nonaktif. block membuatnya selebar wadah; teks panjang turun baris.
 * description.en: options can be plain text or objects { value, label, icon, disabled, disabledReason }. Name the group with aria-label. onChange gives the chosen value; every arrow key press chooses at once, so delay (debounce) heavy data loading. The outlined white thumb slides to the new choice (it does not move when the user asks for reduced motion). Home / End choose the first / last option. disabledReason tells why an option is disabled. block makes it as wide as its parent; long text wraps.
 * control: size = small | middle* | large
 * control: shape = default* | round
 */
import { useState } from 'react';
import { Segmented, Typography } from '@/components';

export default function Demo({ size = 'middle', shape = 'default' }) {
  const [period, setPeriod] = useState('Mingguan');
  return (
    <div className="space-y-4">
      <Segmented options={['Harian', 'Mingguan', 'Bulanan', 'Tahunan']} value={period} onChange={setPeriod} size={size} shape={shape} aria-label="Periode" />
      <Typography.Text type="secondary" className="block text-sm" aria-live="polite">
        Menampilkan pengeluaran {period.toLowerCase()}.
      </Typography.Text>
      <Segmented
        options={[
          { value: 'all', label: 'Semua' },
          { value: 'mine', label: 'Milik saya' },
          { value: 'archived', label: 'Arsip', disabled: true, disabledReason: 'Arsip hanya bisa dibuka oleh admin' },
        ]}
        defaultValue="all"
        size={size}
        shape={shape}
        aria-label="Filter dokumen"
      />
      <Segmented block options={['Draft', 'Menunggu persetujuan', 'Disetujui', 'Ditolak']} size={size} shape={shape} aria-label="Status" />
    </div>
  );
}
