/**
 * title: Menyimpan ke server
 * title.en: Saving to the server
 * description: Bila onChange mengembalikan Promise, switch langsung berpindah, menampilkan loading sampai Promise selesai, dan tetap bisa difokus. Bila Promise gagal (reject), switch kembali ke keadaan semula dan pembaca layar mendengar "Gagal menyimpan". Tampilkan juga pesan yang terlihat dan hubungkan dengan aria-describedby. Pada mode terkontrol (checked), ubah nilainya sendiri: setelah berhasil, atau kembalikan saat gagal.
 * description.en: When onChange returns a Promise, the switch moves at once, shows loading until the Promise settles, and keeps focus. When the Promise rejects, the switch goes back to its previous state and screen readers hear that saving failed. Also show a visible message and link it with aria-describedby. In controlled mode (checked), change the value yourself: after it succeeds, or set it back when it fails.
 */
import { useState } from 'react';
import { Switch } from '@/components';

// stands in for a request to the server: every second try fails
let tries = 0;
const save = () =>
  new Promise((resolve, reject) => {
    tries += 1;
    setTimeout(tries % 2 === 0 ? () => reject(new Error('offline')) : resolve, 1200);
  });

export default function Demo() {
  const [error, setError] = useState('');

  const onChange = async () => {
    setError('');
    try {
      await save();
    } catch (e) {
      setError('Gagal menyimpan. Periksa koneksi lalu coba lagi.');
      throw e; // the switch goes back to its previous state
    }
  };

  return (
    <div className="flex items-start gap-3">
      <Switch id="sw-save" defaultChecked onChange={onChange} aria-describedby="sw-save-msg" />
      <div>
        <label htmlFor="sw-save" className="text-sm">
          Terima notifikasi persetujuan
        </label>
        <p id="sw-save-msg" className={error ? 'text-xs text-danger dark:text-danger-light' : 'text-xs text-ink/65 dark:text-ink-dark/65'}>
          {error || 'Perubahan langsung disimpan.'}
        </p>
      </div>
    </div>
  );
}
