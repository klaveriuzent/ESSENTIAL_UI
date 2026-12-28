/**
 * title: Simpan ke lonceng notifikasi
 * title.en: Keep it in the notification bell
 * description: Kartu yang hilang sendiri jangan sampai membuat isinya hilang. Catat setiap notifikasi juga ke daftar NotificationCenter, sehingga isinya bisa dibaca lagi dari lonceng setelah kartunya tertutup.
 * description.en: A card that closes by itself should not take its content with it. Also add every notification to the NotificationCenter list, so it can be read again from the bell after the card has closed.
 */
import { useState } from 'react';
import { Button, NotificationCenter, Space, notification } from '@/components';

let seq = 0;

export default function Demo() {
  const [items, setItems] = useState([]);

  // shows the card and keeps a copy in the bell's list
  const notify = (type, title, description) => {
    notification[type]({ message: title, description });
    setItems((list) => [{ key: ++seq, type, title, description, time: Date.now() }, ...list]);
  };

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-md border border-line bg-surface px-4 py-2 dark:border-line-dark dark:bg-surface-dark">
      <Space wrap>
        <Button onClick={() => notify('success', 'PO-2026-0061 disetujui', 'Pesanan kertas A4 disetujui manajer pembelian.')}>Kirim sukses</Button>
        <Button onClick={() => notify('info', 'Penawaran baru', 'CV Sinar Abadi mengirim penawaran untuk RFQ-2026-0042.')}>Kirim info</Button>
      </Space>
      <NotificationCenter items={items} />
    </div>
  );
}
