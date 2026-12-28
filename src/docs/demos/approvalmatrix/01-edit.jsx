/**
 * title: Mengatur matriks PR
 * title.en: Editing a PR matrix
 * description: Setiap baris adalah rentang nilai (lebih dari … sampai dengan …; batas atas kosong berarti tanpa batas), dan di kanannya langkah approval yang berjalan berurutan. Isi jabatan dan nama approver per langkah; dengan dua approver atau lebih, centang "Cukup salah satu" bila tidak semuanya harus menyetujui. Tambah dan hapus rentang atau langkah dengan tombolnya; langkah bisa dimajukan atau dimundurkan, sedangkan rentang selalu mengikuti nilainya (bila urutannya kacau, ada tombol "Urutkan menurut nilai"). Setelah menghapus, "Urungkan" muncul beberapa detik dan fokus pindah ke rentang atau langkah berikutnya. Celah, tumpang tindih, dan batas yang terbalik tampil di bawah rentangnya dan dibacakan pembaca layar (aktifkan "problems" untuk melihat contohnya); langkah baru tidak langsung ditandai merah, tetapi setelah ditinggalkan. onChange mengirim nilai JSON beserta daftar masalahnya, jadi tombol Simpan bisa ditahan selama masih ada kesalahan.
 * description.en: Each row is an amount band (over … up to …; an empty upper limit means no limit), with the approval steps that run one after another on its right. Fill in the role and the approver names per step; with two or more approvers, tick "Any one of them" when not all of them have to approve. Add and remove bands or steps with their buttons; steps can be moved earlier or later, while bands always follow their amounts (when they get out of order, a "Sort by amount" button shows). After a removal, "Undo" shows for a few seconds and focus moves to the next band or step. Gaps, overlaps and reversed limits show under the band and are read by screen readers (turn on "problems" for an example); a new step is only marked once it is left. onChange sends the JSON value with its problems, so a Save button can be held back while there are errors.
 * control: problems = boolean
 * control: readOnly = boolean
 */
import { useState } from 'react';
import { ApprovalMatrix, Button, validateApprovalMatrix } from '@/components';
import { LOCALE } from './_data.js';

const JT = 1_000_000;

const good = {
  rules: [
    {
      key: 'pr',
      match: { type: 'PR' },
      bands: [
        { key: 'b1', from: 0, to: 50 * JT, steps: [{ key: 's1', title: 'Supervisor' }] },
        {
          key: 'b2',
          from: 50 * JT,
          to: 500 * JT,
          steps: [
            { key: 's1', title: 'Supervisor' },
            { key: 's2', title: 'Manager', approvers: ['Sari Dewi'] },
          ],
        },
        {
          key: 'b3',
          from: 500 * JT,
          to: null,
          steps: [
            { key: 's1', title: 'Supervisor' },
            { key: 's2', title: 'Manager', approvers: ['Sari Dewi'] },
            { key: 's3', title: 'Direktur', approvers: ['Rina Wijaya', 'Yoga Saputra'], mode: 'any' },
          ],
        },
      ],
    },
  ],
};

// a gap after 50 jt, an overlap, and a band without approvers
const bad = {
  rules: [
    {
      key: 'pr',
      match: { type: 'PR' },
      bands: [
        { key: 'b1', from: 0, to: 50 * JT, steps: [{ key: 's1', title: 'Supervisor' }] },
        {
          key: 'b2',
          from: 75 * JT,
          to: 500 * JT,
          steps: [
            { key: 's1', title: 'Supervisor' },
            { key: 's2', title: 'Manager' },
          ],
        },
        { key: 'b3', from: 400 * JT, to: null, steps: [] },
      ],
    },
  ],
};

export default function Demo({ problems = false, readOnly = false }) {
  const [value, setValue] = useState(problems ? bad : good);
  const [errors, setErrors] = useState(() => validateApprovalMatrix(problems ? bad : good).filter((x) => x.level === 'error').length);
  const [shown, setShown] = useState(problems);
  if (shown !== problems) {
    // the control switches between the two samples
    setShown(problems);
    setValue(problems ? bad : good);
    setErrors(validateApprovalMatrix(problems ? bad : good).filter((x) => x.level === 'error').length);
  }
  const change = (next, issues) => {
    setValue(next);
    setErrors(issues.filter((x) => x.level === 'error').length);
  };

  return (
    <>
      <ApprovalMatrix value={value} onChange={change} readOnly={readOnly} locale={LOCALE} />
      {!readOnly && (
        <div className="mt-3 flex flex-wrap items-center gap-3">
          <Button type="primary" disabled={errors > 0} disabledReason={errors > 0 ? `Perbaiki ${errors} kesalahan dulu` : undefined}>
            Simpan
          </Button>
          {errors > 0 && <span className="text-sm text-ink/65 dark:text-ink-dark/65">{errors} kesalahan perlu diperbaiki sebelum menyimpan</span>}
        </div>
      )}
      <details className="mt-3 text-sm">
        <summary className="cursor-pointer text-ink/65 dark:text-ink-dark/65">onChange (JSON)</summary>
        <pre className="mt-2 max-h-64 overflow-auto rounded-md bg-page p-3 text-xs dark:bg-page-dark">{JSON.stringify(value, null, 2)}</pre>
      </details>
    </>
  );
}
