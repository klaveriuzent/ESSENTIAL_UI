/**
 * title: Nonaktif, loading, dan lebar penuh
 * title.en: Disabled, loading, and full width
 * description: disabled membuat tombol tidak bisa diklik. Tambahkan disabledReason agar tombol tetap bisa difokus dan alasannya dibacakan pembaca layar serta tampil saat disorot. loading menampilkan putaran dan menahan klik (cocok saat menyimpan); bila tombol sedang difokus, pembaca layar mengumumkan "Memuat". block membuat tombol selebar wadahnya, dan teks yang panjang turun baris di layar sempit. htmlType="submit" untuk tombol kirim form.
 * description.en: disabled makes the button unclickable. Add disabledReason so the button stays focusable, screen readers read the reason and it shows on hover. loading shows a spinner and blocks clicks (useful while saving); when the button has focus, screen readers announce "Loading". block makes the button as wide as its container, and a long label wraps on narrow screens. htmlType="submit" for form submit buttons.
 */
import { useState } from 'react';
import { Button, SaveIcon } from '@/components';

export default function Demo() {
  const [saving, setSaving] = useState(false);

  const save = () => {
    setSaving(true);
    setTimeout(() => setSaving(false), 1500);
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <Button type="primary" disabled>
          Nonaktif
        </Button>
        <Button disabled disabledReason="Lengkapi data vendor sebelum mengirim">
          Kirim ke vendor
        </Button>
        <Button type="primary" icon={<SaveIcon />} loading={saving} onClick={save}>
          {saving ? 'Menyimpan...' : 'Klik untuk simpan'}
        </Button>
      </div>
      <Button type="primary" block>
        Simpan dan kirim purchase request ke atasan untuk disetujui
      </Button>
    </div>
  );
}
