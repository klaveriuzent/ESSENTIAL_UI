/**
 * title: Atur tampilan baris
 * title.en: Custom rows
 * description: classNames mengatur bagian daftar (toolbar, item, item-title, item-meta, amount, actions, action, ...). itemRender menggambar isi satu baris sendiri, misalnya sebagai kartu; pilih baris, tombol panah, dan Enter tetap jalan, dan actions memberi fungsi setujui / tolak serta checkbox dan tombol bawaan untuk dipakai ulang.
 * description.en: classNames style the list parts (toolbar, item, item-title, item-meta, amount, actions, action, ...). itemRender draws the content of one row yourself, e.g. as a card; selection, arrow keys and Enter keep working, and actions gives approve / reject plus the built-in checkbox and buttons to reuse.
 */
import { useState } from 'react';
import { ApprovalInbox, Tag } from '@/components';

const START = [
  { key: '1', number: 'PR-0012', type: 'PR', title: 'Kursi kantor 12 unit', requester: 'Andi', amount: 18600000 },
  { key: '2', number: 'PR-0013', type: 'PR', title: 'Toner printer', requester: 'Budi', amount: 2450000, urgent: true },
  { key: '3', number: 'PO-0451', type: 'PO', title: 'Helm keselamatan 40 unit', requester: 'Citra', amount: 7200000 },
];

export default function Demo() {
  const [items, setItems] = useState(START);
  const drop = (keys) => setItems((list) => list.filter((i) => !keys.includes(i.key)));
  return (
    <div className="grid gap-6">
      <ApprovalInbox
        items={items}
        onApprove={drop}
        onReject={drop}
        searchable={false}
        classNames={{ toolbar: 'bg-primary/5', 'item-title': 'text-primary dark:text-primary-light', amount: 'text-lg', action: 'size-9' }}
      />
      <ApprovalInbox
        items={items}
        onApprove={drop}
        onReject={drop}
        searchable={false}
        classNames={{ item: 'border-b-0 px-2 py-1.5' }}
        itemRender={(item, a) => (
          <div className="flex w-full items-center rounded-lg border border-line dark:border-line-dark">
            {a.checkbox}
            <div className="min-w-0 flex-1 py-2">
              <div className="flex items-center gap-2 font-medium">
                {item.number}
                {a.urgent && <Tag color="error">Mendesak</Tag>}
              </div>
              <div className="truncate text-sm text-ink/65 dark:text-ink-dark/65">
                {item.title} · {a.amount}
              </div>
              {a.error && <div className="text-sm text-danger dark:text-danger-light">{a.error}</div>}
            </div>
            {a.buttons}
          </div>
        )}
      />
    </div>
  );
}
