/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian field (root, box, prefix, tag, remove, input, error). tagRender menggambar chip sendiri; panggil onClose untuk menghapus chip itu, dan highlighted bernilai true saat chip disorot (Backspace pertama atau isian duplikat). Setiap bagian bertanda data-slot (tag-input, tag-input-tag, ...) untuk CSS sendiri.
 * description.en: classNames and styles style the parts of the field (root, box, prefix, tag, remove, input, error). tagRender draws a chip yourself; call onClose to remove that chip, and highlighted is true while the chip is marked (first Backspace or a duplicate entry). Every part carries data-slot (tag-input, tag-input-tag, ...) for your own CSS.
 */
import { Tag, TagInput } from '@/components';

export default function Demo() {
  return (
    <div className="grid max-w-md gap-4">
      <TagInput
        aria-label="Kata kunci"
        defaultValue={['kursi kantor', 'meja kerja']}
        placeholder="Ketik lalu Enter"
        classNames={{ box: 'rounded-xl', tag: 'rounded-full bg-primary/10 text-primary-strong dark:text-primary-light', remove: 'rounded-full' }}
      />
      <TagInput
        aria-label="Barang"
        defaultValue={['Toner printer', 'Helm safety']}
        placeholder="Tambah barang"
        tagRender={({ value, closable, onClose, highlighted }) => (
          <Tag color="info" closable={closable} onClose={onClose} className={highlighted ? 'm-0 ring-2 ring-danger' : 'm-0'}>
            {value}
          </Tag>
        )}
      />
    </div>
  );
}
