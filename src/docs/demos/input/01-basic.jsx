/**
 * title: Dasar, ukuran, dan status
 * title.en: Basic, sizes, and status
 * description: Setiap isian punya label yang terlihat; placeholder hanya contoh isi. size tersedia large, middle (default), dan small. status="error" atau "warning" memberi warna garis dan ikon; warna saja tidak cukup, jadi tulis pesannya di dekat isian dan hubungkan dengan aria-describedby (ikon lalu disembunyikan karena pesannya sudah menjelaskan). Di dalam Form.Item status dan pesan diatur otomatis oleh validasi. allowClear menambah tombol hapus (tidak muncul saat readOnly atau disabled).
 * description.en: Every field has a visible label; the placeholder is only an example. size can be large, middle (default), or small. status="error" or "warning" colors the border and shows an icon; color alone is not enough, so write the message near the field and link it with aria-describedby (the icon then hides, since the message tells it). Inside a Form.Item validation sets the status and message automatically. allowClear adds a clear button (not shown while readOnly or disabled).
 */
import { Input } from '@/components';

const label = 'mb-1 block text-sm font-medium';
const hint = 'mt-1 text-sm';

export default function Demo() {
  return (
    <div className="grid max-w-md gap-4">
      <div>
        <label htmlFor="in-besar" className={label}>Nama proyek (large)</label>
        <Input id="in-besar" size="large" placeholder="mis. Renovasi gudang" />
      </div>
      <div>
        <label htmlFor="in-sedang" className={label}>Nama pemohon (middle)</label>
        <Input id="in-sedang" allowClear defaultValue="Budi Santoso" autoComplete="name" />
      </div>
      <div>
        <label htmlFor="in-kecil" className={label}>Kode cabang (small)</label>
        <Input id="in-kecil" size="small" placeholder="mis. JKT-01" />
      </div>
      <div>
        <label htmlFor="in-email" className={label}>Email</label>
        <Input id="in-email" type="email" status="error" defaultValue="budi@" autoComplete="email" aria-describedby="in-email-pesan" />
        <p id="in-email-pesan" className={`${hint} text-danger dark:text-danger-light`}>Email belum lengkap, contoh: budi@contoh.co.id</p>
      </div>
      <div>
        <label htmlFor="in-telp" className={label}>Nomor telepon</label>
        <Input id="in-telp" type="tel" status="warning" defaultValue="0812" autoComplete="tel" aria-describedby="in-telp-pesan" />
        <p id="in-telp-pesan" className={`${hint} text-amber-700 dark:text-warning`}>Nomor ini terlihat terlalu pendek. Periksa lagi.</p>
      </div>
      <div>
        <label htmlFor="in-status" className={label}>Status tanpa pesan (ikon + teks untuk pembaca layar)</label>
        <Input id="in-status" status="error" defaultValue="Isi salah" />
      </div>
      <div>
        <label htmlFor="in-nonaktif" className={label}>Nomor dokumen (disabled)</label>
        <Input id="in-nonaktif" disabled defaultValue="PR-2026-0012" />
      </div>
      <div>
        <label htmlFor="in-baca" className={label}>Dibuat oleh (readOnly)</label>
        <Input id="in-baca" readOnly allowClear defaultValue="Admin Gudang" />
      </div>
    </div>
  );
}
