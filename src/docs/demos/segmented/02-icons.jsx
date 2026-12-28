/**
 * title: Ikon dan ganti tampilan
 * title.en: Icons and switching views
 * description: Pilihan boleh berisi ikon saja; isi title supaya pembaca layar dan tooltip bawaan punya nama (tanpa title, nilainya yang dipakai). Label teks di samping ikon lebih baik, karena tooltip tidak muncul saat fokus atau sentuh. Pakai Segmented untuk memilih nilai atau tampilan dari data yang sama (daftar, papan, kalender); untuk panel isi yang berbeda, pakai Tabs. vertical menyusun pilihan dari atas ke bawah.
 * description.en: An option can hold only an icon; set title so screen readers and the native tooltip have a name (without a title, the value is used). A text label next to the icon is better, as a tooltip does not show on focus or touch. Use Segmented to choose a value or a view of the same data (list, board, calendar); for panels with different content, use Tabs. vertical stacks the options from top to bottom.
 */
import { useState } from 'react';
import { CalendarIcon, Flex, LayoutGridIcon, ListIcon, Segmented, SquareKanbanIcon } from '@/components';

const views = [
  { value: 'list', icon: <ListIcon />, title: 'Daftar' },
  { value: 'board', icon: <SquareKanbanIcon />, title: 'Papan' },
  { value: 'calendar', icon: <CalendarIcon />, title: 'Kalender' },
];

export default function Demo() {
  const [view, setView] = useState('list');
  return (
    <Flex gap="large" wrap align="flex-start">
      <Flex vertical gap="small">
        <Segmented options={views} value={view} onChange={setView} aria-label="Tampilan" />
        <span className="text-sm text-ink/65 dark:text-ink-dark/65" aria-live="polite">Tampilan: {views.find((v) => v.value === view)?.title}</span>
      </Flex>
      <Segmented
        options={[
          { value: 'list', icon: <ListIcon />, label: 'Daftar' },
          { value: 'grid', icon: <LayoutGridIcon />, label: 'Kartu' },
        ]}
        aria-label="Susunan"
      />
      <Segmented vertical options={['Ringkasan', 'Rincian', 'Lampiran']} aria-label="Bagian" />
    </Flex>
  );
}
