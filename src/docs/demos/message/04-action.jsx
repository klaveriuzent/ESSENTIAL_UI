/**
 * title: Pesan dengan aksi
 * title.en: Message with an action
 * description: Opsi action menambah satu tombol, mis. Urungkan. Pesan dengan aksi tidak hilang sendiri dan diumumkan dengan sopan (tidak memotong pembaca layar). Pengguna keyboard menekan F8 untuk pindah ke tombolnya; setelah tombol dipakai atau Escape ditekan, fokus kembali ke tempat semula. Untuk lebih dari satu tombol atau penjelasan panjang, pakai Notification.
 * description.en: The action option adds one button, e.g. Undo. A message with an action does not close by itself and is announced politely (it does not cut off the screen reader). Keyboard users press F8 to move to its button; after the button is used or Escape is pressed, focus goes back where it was. For more than one button or a long explanation, use Notification.
 */
import { useState } from 'react';
import { Button, Space, message } from '@/components';

const START = ['Helm safety', 'Sarung tangan kerja', 'Rompi reflektif'];

export default function Demo() {
  const [items, setItems] = useState(START);

  const remove = (name) => {
    setItems((list) => list.filter((n) => n !== name));
    message.info({
      key: `hapus-${name}`,
      content: `${name} dihapus dari daftar.`,
      action: { label: 'Urungkan', onClick: () => setItems((list) => (list.includes(name) ? list : [...list, name])) },
    });
  };

  return (
    <Space direction="vertical">
      <Space wrap>
        {items.map((name) => (
          <Button key={name} onClick={() => remove(name)}>
            Hapus {name}
          </Button>
        ))}
      </Space>
      <Button type="link" disabled={items.length === START.length} onClick={() => setItems(START)}>
        Kembalikan semua
      </Button>
    </Space>
  );
}
