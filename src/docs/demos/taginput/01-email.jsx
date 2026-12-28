/**
 * title: Penerima email
 * title.en: Email recipients
 * description: Ketik lalu tekan Enter atau koma untuk menjadikannya chip. Backspace di field kosong menyorot chip terakhir, Backspace kedua baru menghapusnya; Ctrl+Z atau tombol Urungkan mengembalikan chip yang terhapus. Menempel "a@x.id, b@x.id; c@x.id" langsung menambah semuanya. validate menolak isian yang salah (teksnya tetap di field untuk diperbaiki, dengan pesan di bawah), duplikat diabaikan dan chip yang sama disorot sebentar, dan maxCount membatasi jumlahnya; showCount menampilkan 2/6. Tambah dan hapus diumumkan ke pembaca layar. onChange menerima array string.
 * description.en: Type and press Enter or a comma to make a chip. Backspace in an empty field marks the last chip and a second Backspace removes it; Ctrl+Z or the Undo button brings a removed chip back. Pasting "a@x.id, b@x.id; c@x.id" adds them all at once. validate rejects wrong entries (the text stays in the field to fix, with a message below), duplicates are ignored and the matching chip is marked for a moment, and maxCount limits how many; showCount shows 2/6. Adding and removing are announced to screen readers. onChange receives an array of strings.
 */
import { useState } from 'react';
import { TagInput } from '@/components';

const isEmail = (v) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v);

export default function Demo() {
  const [cc, setCc] = useState(['purchasing@alfainti.example', 'budi.santoso@alfainti.example']);

  return (
    <div className="mx-auto grid max-w-lg gap-2">
      <span className="text-sm font-medium">CC email PO ke vendor</span>
      <TagInput
        value={cc}
        onChange={setCc}
        tokenSeparators={[',', ';', ' ']}
        validate={(v) => isEmail(v) || 'Alamat email tidak valid'}
        maxCount={6}
        showCount
        placeholder="nama@perusahaan.co.id"
        tagProps={(tag) => (tag.endsWith('@alfainti.example') ? {} : { className: 'bg-warning/15 dark:bg-warning/20', title: 'Alamat di luar perusahaan' })}
        locale={{ duplicate: (t) => `${t} sudah ada`, max: (n) => `Maksimal ${n} penerima, hapus satu dulu`, full: (n) => `Maksimal ${n} penerima. Hapus satu untuk menambah.`, remove: (t) => `Hapus penerima ${t}` }}
        aria-label="CC email"
      />
      <p className="text-xs text-ink/65 dark:text-ink-dark/65">Alamat di luar domain perusahaan diberi warna kuning.</p>
    </div>
  );
}
