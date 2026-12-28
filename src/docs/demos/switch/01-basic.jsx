/**
 * title: Dasar
 * title.en: Basic
 * description: Beri setiap switch nama yang menyebut efeknya, lewat <label htmlFor> yang terlihat (atau aria-label bila tidak ada tempat). Teks bantu di bawahnya dihubungkan dengan aria-describedby. onChange menerima (checked, event). checkedChildren / unCheckedChildren menampilkan teks di dalam switch; bila switch sudah punya nama, teks itu tidak dibacakan pembaca layar. size="small" untuk versi kecil (area kliknya tetap 24 px), loading untuk menunggu proses (fokus tetap di switch). disabledReason menjelaskan kenapa switch tidak bisa diubah; switch tetap bisa difokus dan alasannya dibacakan.
 * description.en: Give every switch a name that says what it does, through a visible <label htmlFor> (or aria-label when there is no room). Help text below is linked with aria-describedby. onChange receives (checked, event). checkedChildren / unCheckedChildren show text inside the switch; when the switch has a name, screen readers skip that text. size="small" for a smaller one (its click area stays 24 px), loading while waiting for a process (focus stays on the switch). disabledReason says why the switch cannot be changed; it stays focusable and the reason is read out.
 */
import { useState } from 'react';
import { Switch } from '@/components';

const row = 'flex items-start gap-3';
const help = 'text-xs text-ink/65 dark:text-ink-dark/65';

export default function Demo() {
  const [on, setOn] = useState(true);

  return (
    <div className="flex flex-col gap-4">
      <div className={row}>
        <Switch id="sw-email" checked={on} onChange={setOn} aria-describedby="sw-email-help" />
        <div>
          <label htmlFor="sw-email" className="text-sm">
            Kirim email saat pesanan disetujui
          </label>
          <p id="sw-email-help" className={help}>
            {on ? 'Pemohon menerima email begitu pesanannya disetujui.' : 'Pemohon hanya melihat status di aplikasi.'}
          </p>
        </div>
      </div>
      <div className={row}>
        <Switch id="sw-auto" checkedChildren="ON" unCheckedChildren="OFF" defaultChecked />
        <label htmlFor="sw-auto" className="text-sm">
          Setujui otomatis pengajuan di bawah Rp 1.000.000
        </label>
      </div>
      <div className={row}>
        <Switch id="sw-compact" size="small" defaultChecked />
        <label htmlFor="sw-compact" className="text-sm">
          Tampilan ringkas
        </label>
      </div>
      <div className={row}>
        <Switch id="sw-sync" loading defaultChecked />
        <label htmlFor="sw-sync" className="text-sm">
          Sinkronkan stok dengan gudang
        </label>
      </div>
      <div className={row}>
        <Switch id="sw-archive" disabled disabledReason="Hanya admin yang bisa mengubah pengarsipan" />
        <div>
          <label htmlFor="sw-archive" className="text-sm">
            Arsipkan dokumen lama otomatis
          </label>
          <p className={help}>Hanya admin yang bisa mengubah pengarsipan.</p>
        </div>
      </div>
    </div>
  );
}
