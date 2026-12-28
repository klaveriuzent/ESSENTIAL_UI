/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames.item / styles.item mengatur setiap bintang, misalnya jarak antar bintang. character bisa berupa fungsi ({ index, value }) untuk simbol berbeda per posisi, dan tooltips memberi petunjuk per bintang.
 * description.en: classNames.item / styles.item style every star, e.g. the space between them. character can be a function ({ index, value }) for a different symbol per position, and tooltips give a hint per star.
 */
import { Rate } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-col gap-4">
      <Rate aria-label="Pengiriman" defaultValue={3} classNames={{ item: 'px-1' }} color="#16a34a" tooltips={['Buruk', 'Kurang', 'Cukup', 'Baik', 'Sangat baik']} />
      <Rate
        aria-label="Kualitas"
        defaultValue={2}
        count={4}
        character={({ index }) => <span className="block w-[1em] text-center font-bold">{index + 1}</span>}
        classNames={{ item: 'rounded border border-line px-1 dark:border-line-dark' }}
      />
    </div>
  );
}
