/**
 * title: Aksi berisiko dan laporan hasil
 * title.en: Risky actions and results
 * description: Aksi danger selalu diletakkan paling akhir sesudah garis pemisah. confirm: true menanyakan dengan jumlah yang sebenarnya ("Hapus 3 item?"). Selama satu aksi berjalan, bilah terkunci. onClick yang mengembalikan { ok, failed } menampilkan "2 berhasil, 1 gagal" dengan tombol "Coba lagi"; Promise yang gagal menampilkan "Aksi gagal". hiddenCount menyebut item terpilih yang tersembunyi oleh filter.
 * description.en: Danger actions always come last after a separator. confirm: true asks with the real count ("Delete 3 items?"). While one action runs the bar is locked. An onClick that returns { ok, failed } shows "2 succeeded, 1 failed" with a "Retry" button; a rejected Promise shows "The action failed". hiddenCount names the selected items that filters hide.
 */
import { useState } from 'react';
import { Checkbox, List, SelectionBar, Switch, idID, message } from '@/components';

const items = [
  { id: 1, name: 'Permintaan barang PB-0311', status: 'Draf' },
  { id: 2, name: 'Permintaan barang PB-0312', status: 'Diajukan' },
  { id: 3, name: 'Permintaan barang PB-0313', status: 'Draf' },
  { id: 4, name: 'Permintaan barang PB-0314', status: 'Diajukan' },
  { id: 5, name: 'Permintaan barang PB-0315', status: 'Draf' },
];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function Demo() {
  const [picked, setPicked] = useState([1, 2, 3]);
  const [draftOnly, setDraftOnly] = useState(false);
  const shown = draftOnly ? items.filter((i) => i.status === 'Draf') : items;
  const shownIds = new Set(shown.map((i) => i.id));
  const hidden = picked.filter((id) => !shownIds.has(id)).length;
  const toggle = (id) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return (
    <div>
      <label className="mb-2 flex items-center gap-2 text-sm">
        <Switch size="small" checked={draftOnly} onChange={setDraftOnly} /> Hanya draf
      </label>
      <SelectionBar
        locale={idID.SelectionBar}
        count={picked.length}
        total={shown.length}
        hiddenCount={hidden}
        onSelectAll={() => setPicked((p) => [...new Set([...p, ...shown.map((i) => i.id)])])}
        onClear={() => setPicked([])}
        actions={[
          { key: 'del', label: 'Hapus', danger: true, confirm: true, onClick: () => wait(600).then(() => {
            message.success(`${picked.length} permintaan dihapus`);
            setPicked([]);
          }) },
          {
            key: 'send',
            label: 'Ajukan',
            type: 'primary',
            onClick: async () => {
              await wait(800);
              // the last one is refused by the server: it stays selected
              const ok = picked.slice(0, -1);
              setPicked(picked.slice(-1));
              return { ok: ok.length, failed: 1 };
            },
          },
          { key: 'export', label: 'Ekspor', onClick: () => wait(500).then(() => Promise.reject(new Error('jaringan putus'))) },
        ]}
      />
      <List
        bordered
        size="small"
        dataSource={shown}
        rowKey={(i) => i.id}
        renderItem={(i) => (
          <List.Item>
            <Checkbox checked={picked.includes(i.id)} onChange={() => toggle(i.id)}>
              {i.name} · {i.status}
            </Checkbox>
          </List.Item>
        )}
      />
    </div>
  );
}
