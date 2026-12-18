/**
 * title: Tombol sendiri dan gaya per bagian
 * title.en: Own buttons and per-part styles
 * description: itemRender(page, type, originalElement) mengganti tombol; type berisi page, prev, next, jump-prev, atau jump-next. Kembalikan originalElement untuk tombol bawaan. classNames mengatur bagian seperti item, item-active (halaman aktif), prev, next, dan total.
 * description.en: itemRender(page, type, originalElement) replaces a button; type is page, prev, next, jump-prev or jump-next. Return originalElement for the built-in button. classNames styles parts such as item, item-active (the current page), prev, next and total.
 */
import { Pagination } from '@/components';

export default function Demo() {
  return (
    <div className="space-y-4">
      <Pagination
        total={240}
        defaultCurrent={5}
        showTotal={(total) => `${total} items`}
        classNames={{ item: 'rounded-full', 'item-active': 'bg-primary text-white border-primary dark:text-white', total: 'font-medium' }}
      />
      <Pagination
        total={240}
        itemRender={(page, type, el) => {
          if (type === 'prev') return <a className="px-2 text-sm text-primary dark:text-primary-light" href="#prev" onClick={(e) => e.preventDefault()}>‹ Back</a>;
          if (type === 'next') return <a className="px-2 text-sm text-primary dark:text-primary-light" href="#next" onClick={(e) => e.preventDefault()}>Next ›</a>;
          return el;
        }}
      />
    </div>
  );
}
