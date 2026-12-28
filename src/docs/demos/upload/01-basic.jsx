/**
 * title: Dasar
 * title.en: Basic
 * description: Isi children dengan tombol, lalu pilih file. action berisi URL server (upload multipart dengan progres); di docs ini dipakai customRequest tiruan. onChange menerima { file, fileList } setiap ada perubahan. Nama file yang mengandung "fail" akan gagal: baris itu menampilkan "Gagal", alasannya, dan tombol "Coba lagi" yang mengunggah ulang file yang sama. Setelah file dihapus, tombol "Urungkan" mengembalikannya.
 * description.en: Put a button in children, then pick a file. action holds the server URL (multipart upload with progress); these docs use a fake customRequest. onChange receives { file, fileList } on every change. File names containing "fail" will fail: the row shows "Failed", the reason, and a "Try again" button that sends the same file again. After a remove, "Undo" puts the file back.
 */
import { useState } from 'react';
import { Button, Upload, UploadIcon } from '@/components';
import { fakeRequest } from './_fakeRequest.js';

export default function Demo() {
  const [last, setLast] = useState('-');

  return (
    <div className="max-w-md">
      <Upload
        customRequest={fakeRequest}
        multiple
        defaultFileList={[{ uid: 'q1', name: 'quotation-PT-Alfa-Jaya.pdf', status: 'done', url: '#' }]}
        onChange={({ file }) => setLast(`${file.name}: ${file.status}${file.status === 'uploading' ? ` ${Math.round(file.percent)}%` : ''}`)}
      >
        <Button icon={<UploadIcon />}>Unggah file</Button>
      </Upload>
      <p className="mt-3 text-sm text-ink/65 dark:text-ink-dark/65">perubahan terakhir: {last}</p>
    </div>
  );
}
