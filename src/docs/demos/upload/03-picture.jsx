/**
 * title: Gambar
 * title.en: Pictures
 * description: listType="picture-card" menampilkan kotak foto dengan tombol pratinjau dan hapus yang selalu terlihat di bawahnya, dan alasan bila unggahan gagal; maxCount membatasi jumlah file (saat penuh, kotak tambah diganti keterangan "Maksimal 4 file", dan file berlebih ditolak dengan pesan). listType="picture" menampilkan daftar dengan thumbnail.
 * description.en: listType="picture-card" shows photo tiles with preview and remove buttons always visible under them, and the reason when an upload failed; maxCount limits the number of files (when full, the add tile becomes a "Max 4 files" note, and extra files are refused with a message). listType="picture" shows a list with thumbnails.
 */
import { useState } from 'react';
import { Button, Image, PlusIcon, Upload, UploadIcon } from '@/components';
import { fakeRequest } from './_fakeRequest.js';

const sample =
  'data:image/svg+xml;utf8,' +
  encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 80 80"><rect width="80" height="80" fill="#cfe2ff"/><path d="M10 62l18-22 14 16 10-12 18 18z" fill="#0d6efd"/><circle cx="56" cy="24" r="8" fill="#ffc107"/></svg>');

export default function Demo() {
  // preview inside the page (an <img>), not in a new tab: an uploaded SVG opened as a page could run scripts
  const [preview, setPreview] = useState(null);
  return (
    <div className="space-y-6">
      <Upload
        listType="picture-card"
        accept="image/*"
        maxCount={4}
        customRequest={fakeRequest}
        defaultFileList={[
          { uid: 'p1', name: 'gudang.png', status: 'done', url: sample, type: 'image/png' },
          { uid: 'p2', name: 'rak-besi.png', status: 'error', error: new Error('Ukuran lebih dari 5 MB'), type: 'image/png' },
        ]}
        onPreview={(file) => setPreview({ src: file.url ?? file.thumbUrl, alt: file.name })}
      >
        <PlusIcon className="size-5 text-ink/65 dark:text-ink-dark/65" />
        <span className="text-ink/70 dark:text-ink-dark/70">Unggah</span>
      </Upload>
      <Upload listType="picture" accept="image/*" customRequest={fakeRequest} className="max-w-md">
        <Button icon={<UploadIcon />}>Unggah foto</Button>
      </Upload>
      {preview && <Image src={preview.src} alt={preview.alt} rootClassName="hidden" preview={{ open: true, onOpenChange: (open) => !open && setPreview(null) }} />}
    </div>
  );
}
