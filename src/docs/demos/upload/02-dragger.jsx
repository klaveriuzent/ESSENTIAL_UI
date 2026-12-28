/**
 * title: Seret dan lepas
 * title.en: Drag and drop
 * description: Upload.Dragger membuat area besar untuk menyeret file ke dalamnya (atau klik untuk memilih). accept membatasi jenis file, misalnya hanya PDF dan Excel, dan maxSize membatasi ukurannya. File yang ditolak tidak hilang diam-diam: pesan di bawah area menyebut nama file, batasnya, dan cara memperbaikinya, dan ikut dibacakan pembaca layar.
 * description.en: Upload.Dragger makes a large area to drop files into (or click to pick). accept limits the file types, e.g. only PDF and Excel, and maxSize limits their size. Refused files do not vanish silently: a message under the area names the file, the limit and how to fix it, and screen readers read it out.
 */
import { CloudUploadIcon, Upload } from '@/components';
import { fakeRequest } from './_fakeRequest.js';

export default function Demo() {
  return (
    <Upload.Dragger customRequest={fakeRequest} multiple accept=".pdf,.xlsx,.xls" maxSize={5 * 1024 * 1024} className="max-w-xl">
      <span className="mb-3 flex size-12 items-center justify-center rounded-xl bg-primary/10 text-primary-strong dark:text-primary-light">
        <CloudUploadIcon className="size-6" />
      </span>
      <p className="font-medium">
        Seret file ke sini atau <span className="text-primary-strong dark:text-primary-light">pilih file</span>
      </p>
      <p className="mt-1 text-sm text-ink/65 dark:text-ink-dark/65">Hanya PDF atau Excel, maksimal 5 MB per file. Bisa beberapa file sekaligus.</p>
    </Upload.Dragger>
  );
}
