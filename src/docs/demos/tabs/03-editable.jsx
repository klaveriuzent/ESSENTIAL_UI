/**
 * title: Tab bisa ditambah dan ditutup
 * title.en: Add and close tabs
 * description: type="editable-card" menampilkan tombol × di tiap tab dan tombol + di ujung; tombol Delete juga menutup tab yang sedang difokus. onEdit(key, 'add' | 'remove') memberi tahu aksi mana yang dipakai; isi items diatur sendiri. Menutup tab aktif memindahkan ke tab berikutnya, dan fokus pindah ke tab yang kini aktif. closable={false} membuat tab tidak bisa ditutup; onEdit yang mengembalikan false membatalkan penutupan. Contoh ini memberi tombol Urungkan setelah tab ditutup.
 * description.en: type="editable-card" shows a × on each tab and a + at the end; the Delete key closes the focused tab too. onEdit(key, 'add' | 'remove') reports which action was used; you update items yourself. Closing the active tab moves to the next one, and focus moves to the tab now active. closable={false} makes a tab permanent; onEdit returning false cancels the close. This example offers Undo after a tab is closed.
 */
import { useRef, useState } from 'react';
import { Button, Tabs } from '@/components';

export default function Demo() {
  const counter = useRef(2);
  const [items, setItems] = useState([
    { key: 'home', label: 'Dasbor', children: 'Tab ini tidak bisa ditutup.', closable: false },
    { key: 'po-1', label: 'PO-2026-0001', children: 'Isi PO-2026-0001' },
    { key: 'po-2', label: 'PO-2026-0002', children: 'Isi PO-2026-0002' },
  ]);
  const [active, setActive] = useState('po-1');
  // the last closed tab and where it was, for Undo
  const [closed, setClosed] = useState(null);

  const onEdit = (key, action) => {
    if (action === 'add') {
      const n = ++counter.current;
      const label = `PO-2026-${String(n).padStart(4, '0')}`;
      setItems((list) => [...list, { key: label, label, children: `Isi ${label}` }]);
      setActive(label);
      return;
    }
    // Tabs moves to the next tab by itself (onChange); only take the item out here
    const index = items.findIndex((i) => i.key === key);
    if (index < 0) return;
    setClosed({ item: items[index], index });
    setItems((list) => list.filter((i) => i.key !== key));
  };

  const undo = () => {
    if (!closed) return;
    setItems((list) => [...list.slice(0, closed.index), closed.item, ...list.slice(closed.index)]);
    setActive(closed.item.key);
    setClosed(null);
  };

  return (
    <>
      <Tabs type="editable-card" items={items} activeKey={active} onChange={setActive} onEdit={onEdit} />
      {closed && (
        <div role="status" className="mt-4 flex items-center gap-3 text-sm text-ink/80 dark:text-ink-dark/80">
          <span>Tab {closed.item.label} ditutup.</span>
          <Button size="small" onClick={undo}>
            Urungkan
          </Button>
        </div>
      )}
    </>
  );
}
