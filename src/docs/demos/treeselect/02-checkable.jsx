/**
 * title: Banyak pilihan & centang
 * title.en: Multiple & checkboxes
 * description: multiple memilih beberapa node sebagai tag. treeCheckable memberi kotak centang bertingkat; showCheckedStrategy menentukan isi nilainya — child: hanya daun, parent: induk yang tercentang penuh menggantikan anaknya, all: semuanya. maxTagCount membatasi tag yang tampil; sisanya diringkas jadi tombol +n yang menyebut nama tag tersembunyi dan menampilkan semuanya saat ditekan. Tombol × tag dan tombol hapus berukuran 24 px dan bisa dipakai dengan Enter / Spasi; setelah tag dihapus, fokus pindah ke tag berikutnya.
 * description.en: multiple picks several nodes as tags. treeCheckable adds cascading checkboxes; showCheckedStrategy sets what the value holds — child: only leaves, parent: a fully checked parent replaces its children, all: everything. maxTagCount limits the tags shown; the rest fold into a +n button that names the hidden tags and shows them all when pressed. The tag × and clear buttons are 24 px and work with Enter / Space; after a tag is removed, focus moves to the next tag.
 * control: showCheckedStrategy = child* | parent | all
 */
import { useState } from 'react';
import { TreeSelect } from '@/components';
import { MATERIALS, ORGANIZATION } from '../tree/_data.jsx';

export default function Demo({ showCheckedStrategy = 'child' }) {
  const [categories, setCategories] = useState(['it', 'safety-boots']);
  const [units, setUnits] = useState(['ops-proc', 'fin-ap']);

  return (
    <div className="mx-auto grid max-w-md gap-6">
      <div className="grid gap-1.5">
        <span className="text-sm font-medium">Kategori material vendor (treeCheckable)</span>
        <TreeSelect
          treeData={MATERIALS}
          treeCheckable
          showCheckedStrategy={showCheckedStrategy}
          value={categories}
          onChange={setCategories}
          maxTagCount={3}
          allowClear
          placeholder="Pilih kategori"
          aria-label="Kategori material"
        />
        <span className="text-xs break-all text-ink/65 dark:text-ink-dark/65">value: {JSON.stringify(categories)}</span>
      </div>
      <div className="grid gap-1.5">
        <span className="text-sm font-medium">Unit yang boleh melihat PR (multiple)</span>
        <TreeSelect treeData={ORGANIZATION} multiple value={units} onChange={setUnits} treeDefaultExpandAll placeholder="Pilih unit" aria-label="Unit" />
      </div>
    </div>
  );
}
