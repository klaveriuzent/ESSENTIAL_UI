/**
 * title: Jumlah per halaman, lompat, dan total
 * title.en: Page size, quick jumper, and total
 * description: showSizeChanger menampilkan pilihan jumlah per halaman (otomatis bila total > 50), showQuickJumper menampilkan kotak "Ke halaman" (pindah dengan Enter; halaman yang tidak ada menampilkan pesan, bukan diam-diam dibatasi), showTotal menampilkan teks jumlah data (true = teks locale "1–10 dari 230", atau fungsi sendiri). current + onChange membuatnya controlled. align mengatur posisi (start, center, end). Halaman baru dibacakan pembaca layar ("Halaman 4 dari 25").
 * description.en: showSizeChanger shows the page size select (automatic when total > 50), showQuickJumper shows a "Go to" box (Enter jumps; a page that does not exist shows a message instead of being quietly clamped), showTotal shows an item count text (true = the locale's "1–10 of 230", or your own function). current + onChange make it controlled. align sets the position (start, center, end). Screen readers hear the new page ("Page 4 of 25").
 */
import { useState } from 'react';
import { Pagination } from '@/components';

export default function Demo() {
  const [page, setPage] = useState(1);
  const [size, setSize] = useState(20);

  return (
    <div className="space-y-4">
      <Pagination
        current={page}
        pageSize={size}
        total={485}
        onChange={(p, s) => {
          setPage(p);
          setSize(s);
        }}
        showSizeChanger
        showQuickJumper
        showTotal
        align="start"
      />
      <p className="text-sm text-ink/65 dark:text-ink-dark/65">
        page: {page}, pageSize: {size}
      </p>
      <Pagination total={85} align="center" showTotal={(total, [from, to]) => `${from}–${to} dari ${total} vendor`} />
    </div>
  );
}
