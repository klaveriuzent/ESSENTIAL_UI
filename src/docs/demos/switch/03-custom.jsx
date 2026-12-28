/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian switch: root (tombolnya, sekaligus jalurnya), label (checkedChildren / unCheckedChildren), thumb (kenop), dan option (tiap sisi pada variant segmented). Class Anda menang atas class bawaan, misalnya bg-success menggantikan warna primary.
 * description.en: classNames and styles style the switch parts: root (the button, which is also the track), label (checkedChildren / unCheckedChildren), thumb (the knob), and option (each side in the segmented variant). Your classes win over the built-in ones, e.g. bg-success replaces the primary color.
 */
import { Switch } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center gap-4">
      <Switch defaultChecked aria-label="Aktif" className="aria-checked:bg-success" classNames={{ thumb: 'shadow-md' }} />
      <Switch defaultChecked checkedChildren="ON" unCheckedChildren="OFF" aria-label="Kirim notifikasi" classNames={{ label: 'font-semibold tracking-wide' }} />
      <Switch defaultChecked loading aria-label="Simpan otomatis" />
      <Switch variant="segmented" checkedChildren="EN" unCheckedChildren="ID" aria-label="Bahasa Inggris" classNames={{ option: 'min-w-10' }} />
    </div>
  );
}
