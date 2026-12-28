/**
 * title: Password, TextArea, dan Search
 * title.en: Password, TextArea, and Search
 * description: Input.Password punya tombol lihat/sembunyikan; pasang autoComplete="current-password" saat masuk dan "new-password" saat membuat sandi baru, agar pengelola sandi bisa membantu. Input.TextArea untuk teks panjang; autoSize membuatnya tumbuh mengikuti isi. Input.Search memakai type="search" (papan ketik ponsel menampilkan tombol Cari) dan memanggil onSearch saat Enter atau tombol diklik; enterButton menampilkan tombol biru. Selama loading, tombolnya bernama "Mencari…" dan Enter atau klik berikutnya diabaikan.
 * description.en: Input.Password has a show/hide toggle; set autoComplete="current-password" when signing in and "new-password" when creating one, so password managers can help. Input.TextArea is for long text; autoSize makes it grow with the content. Input.Search uses type="search" (phone keyboards show a Search key) and calls onSearch on Enter or button click; enterButton shows a blue button. While loading, its button is named "Searching…" and further Enter presses or clicks are ignored.
 */
import { useEffect, useRef, useState } from 'react';
import { Input } from '@/components';

const label = 'mb-1 block text-sm font-medium';

export default function Demo() {
  const [searched, setSearched] = useState('');
  const [loading, setLoading] = useState(false);
  const timer = useRef(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);

  const searchVendor = (value) => {
    setLoading(true);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setLoading(false);
      setSearched(value);
    }, 1500);
  };

  return (
    <div className="grid max-w-md gap-4">
      <div>
        <label htmlFor="pw-masuk" className={label}>Kata sandi</label>
        <Input.Password id="pw-masuk" autoComplete="current-password" />
      </div>
      <div>
        <label htmlFor="pw-baru" className={label}>Kata sandi baru</label>
        <Input.Password id="pw-baru" autoComplete="new-password" aria-describedby="pw-baru-info" />
        <p id="pw-baru-info" className="mt-1 text-sm text-ink/65 dark:text-ink-dark/65">Minimal 12 karakter.</p>
      </div>
      <div>
        <label htmlFor="ta-catatan" className={label}>Catatan</label>
        <Input.TextArea id="ta-catatan" placeholder="Ketik beberapa baris, tingginya ikut bertambah" autoSize rows={2} />
      </div>
      <div>
        <label htmlFor="cari-po" className={label}>Cari PO</label>
        <Input.Search id="cari-po" placeholder="mis. PO-1042" onSearch={setSearched} />
      </div>
      <div>
        <label htmlFor="cari-vendor" className={label}>Cari vendor (loading 1,5 detik)</label>
        <Input.Search id="cari-vendor" placeholder="mis. Alfa" enterButton="Cari" loading={loading} onSearch={searchVendor} />
      </div>
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">onSearch: {searched || '-'}</p>
    </div>
  );
}
