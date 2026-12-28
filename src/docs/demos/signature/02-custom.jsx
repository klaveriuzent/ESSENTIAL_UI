/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian tanda tangan: root, canvas, line (garis tanda tangan), placeholder, toolbar, undo, clear, undo-clear, switch (pilihan Gambar / Ketik), input (isian nama). penColor dan strokeWidth mengatur warna dan tebal tinta; pilih warna dengan kontras minimal 4,5:1 terhadap putih.
 * description.en: classNames and styles style the signature parts: root, canvas, line (the signing line), placeholder, toolbar, undo, clear, undo-clear, switch (the Draw / Type choice), input (the name field). penColor and strokeWidth set the ink color and width; pick a color with at least 4.5:1 contrast against white.
 */
import { Signature } from '@/components';

export default function Demo() {
  return (
    <div className="max-w-md">
      <Signature
        height={180}
        penColor="#1d4ed8"
        strokeWidth={3}
        className="rounded-xl border-2"
        classNames={{ line: 'border-solid border-blue-200', placeholder: 'text-blue-700', toolbar: 'top-3 right-3' }}
        placeholder="Signature of the receiving officer"
      />
    </div>
  );
}
