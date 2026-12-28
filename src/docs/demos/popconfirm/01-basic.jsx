/**
 * title: Dasar
 * title.en: Basic
 * description: Konfirmasi singkat langsung di samping tombol, lebih ringan daripada Modal.confirm. Fokus awal ada di Batal, jadi Enter tidak langsung menjalankan aksi. okText menyebut aksinya ("Hapus PO-…"), bukan sekadar "OK". Bila onConfirm mengembalikan Promise, tombol OK berputar sampai selesai; bila Promise ditolak, popup tetap terbuka dengan pesan galat dan OK bisa ditekan lagi. Esc dan klik di luar sama dengan Batal (onCancel).
 * description.en: A quick confirmation right next to the button, lighter than Modal.confirm. Focus starts on Cancel, so Enter does not run the action at once. okText names the action ("Delete PO-…"), not just "OK". If onConfirm returns a Promise, the OK button spins until it settles; if the Promise rejects, the bubble stays open with an error message and OK can be pressed again. Esc and a click outside work like Cancel (onCancel).
 */
import { useRef, useState } from 'react';
import { Button, Popconfirm } from '@/components';

export default function Demo() {
  const [log, setLog] = useState('-');
  const tries = useRef(0);

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Popconfirm
        title="Hapus PO-2026-0012?"
        description="PO ini akan dihapus permanen."
        okText="Hapus PO"
        okButtonProps={{ danger: true }}
        onConfirm={() => setLog('dihapus')}
        onCancel={() => setLog('dibatalkan')}
      >
        <Button danger>Hapus</Button>
      </Popconfirm>

      <Popconfirm
        title="Kirim RFQ ke semua vendor?"
        okText="Kirim RFQ"
        onConfirm={() => new Promise((resolve) => setTimeout(resolve, 1500)).then(() => setLog('terkirim'))}
      >
        <Button type="primary">Kirim (async)</Button>
      </Popconfirm>

      <Popconfirm
        title="Ajukan PR-2026-0045 untuk disetujui?"
        okText="Ajukan PR"
        onConfirm={() =>
          new Promise((resolve, reject) =>
            setTimeout(() => {
              // the first try fails, the second one succeeds
              tries.current += 1;
              if (tries.current % 2) reject(new Error('Server tidak menjawab. Coba lagi.'));
              else resolve();
            }, 1000)
          ).then(() => setLog('diajukan'))
        }
      >
        <Button>Ajukan (gagal sekali)</Button>
      </Popconfirm>

      <span className="text-sm text-ink/65 dark:text-ink-dark/65">hasil: {log}</span>
    </div>
  );
}
