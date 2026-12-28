/**
 * title: Bisa ditutup dan dipilih
 * title.en: Closable and checkable
 * description: closable menampilkan tombol ×; tombolnya bernama "Hapus <teks tag>" dan setelah tag ditutup fokus pindah ke tag berikutnya; panggil e.preventDefault() di onClose untuk membatalkan. Tag.CheckableTag berganti aktif saat diklik, cocok untuk filter kategori.
 * description.en: closable shows a × button; the button is named "Remove <tag text>" and after a tag closes, focus moves to the next tag; call e.preventDefault() in onClose to cancel it. Tag.CheckableTag toggles when clicked, handy for category filters.
 */
import { useState } from 'react';
import { Tag } from '@/components';

const categories = ['Office Supplies', 'Safety', 'IT Equipment', 'Spare Parts', 'Services'];

export default function Demo() {
  const [selected, setSelected] = useState(['Safety']);
  const toggle = (cat, checked) => setSelected((s) => (checked ? [...s, cat] : s.filter((c) => c !== cat)));

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap gap-2">
        <Tag closable>PT Alfa Jaya</Tag>
        <Tag closable color="blue">
          Plant A
        </Tag>
        <Tag
          closable
          color="gold"
          onClose={(e) => {
            e.preventDefault();
            alert('This tag cannot be removed.');
          }}
        >
          Locked
        </Tag>
      </div>
      <div className="flex flex-wrap items-center gap-1">
        <span className="me-2 text-sm text-ink/65 dark:text-ink-dark/65">Category:</span>
        {categories.map((cat) => (
          <Tag.CheckableTag key={cat} checked={selected.includes(cat)} onChange={(checked) => toggle(cat, checked)}>
            {cat}
          </Tag.CheckableTag>
        ))}
      </div>
    </div>
  );
}
