/**
 * title: Per jenis dokumen (hanya baca)
 * title.en: Per document type (read-only)
 * description: Satu aturan per jenis dokumen (match.type), ditampilkan dengan readOnly untuk halaman kebijakan atau info di formulir. Langkah dengan beberapa approver ditandai "Semua, paralel" atau "Cukup salah satu" (mode 'any'). dimensions berisi pilihan per syarat (jenis dokumen, cost center, kategori); bila readOnly dimatikan, syarat tiap aturan bisa diubah dan aturan bisa ditambah atau dihapus. Bila beberapa aturan cocok, aturan dengan syarat paling banyak yang dipakai. showPreview menambah kotak "Uji nilai": pilih jenis dokumen dan isi nilainya untuk melihat rentang dan langkah yang berlaku, yang juga ditandai "Berlaku" di matriks.
 * description.en: One rule per document type (match.type), shown with readOnly for a policy page or as info on a form. Steps with several approvers are marked "All, in parallel" or "Any one of them" (mode 'any'). dimensions holds the choices per condition (document type, cost center, category); with readOnly off, each rule's conditions can be changed and rules added or removed. When several rules fit, the one with the most conditions wins. showPreview adds a "Try a document" box: pick a document type and enter an amount to see the band and steps that apply, also marked "Applies" in the matrix.
 * control: readOnly = boolean on
 * control: showPreview = boolean on
 */
import { useState } from 'react';
import { ApprovalMatrix } from '@/components';
import { DOC_TYPES, LOCALE, MATRIX } from './_data.js';

const dimensions = {
  type: DOC_TYPES,
  category: ['Barang', 'Jasa', 'Aset', 'IT'],
};

export default function Demo({ readOnly = true, showPreview = true }) {
  const [value, setValue] = useState(MATRIX);
  return <ApprovalMatrix value={value} onChange={setValue} readOnly={readOnly} showPreview={showPreview} dimensions={dimensions} locale={LOCALE} />;
}
