/**
 * title: Dengan daftar sendiri
 * title.en: With a list of your own
 * description: SelectionBar bisa dipakai dengan daftar apa pun: berikan count, total, onSelectAll, onClear, dan actions. Bilah hanya tampil selama count lebih dari 0. Dengan onRestore, "Batalkan pilihan" (atau Esc) bisa diurungkan beberapa detik. Saat bilah menutup, fokus kembali ke kotak centang terakhir; Alt+A melompat ke bilah. Dengan placement="bottom" bilah melayang di bawah layar, cocok untuk daftar panjang yang digulir.
 * description.en: SelectionBar works with any list: give it count, total, onSelectAll, onClear and actions. The bar only shows while count is above 0. With onRestore, "Clear selection" (or Esc) can be undone for a few seconds. When the bar closes, focus goes back to the last ticked checkbox; Alt+A jumps to the bar. With placement="bottom" it floats at the bottom of the screen, good for long lists that scroll.
 * control: placement = top* | bottom
 */
import { useState } from 'react';
import { Checkbox, List, SelectionBar, idID, message } from '@/components';

const docs = ['Invoice INV-0912 · CV Sinar Abadi', 'Invoice INV-0913 · PT Teknik Nusantara', 'Invoice INV-0914 · CV Mitra Sejahtera', 'Invoice INV-0915 · PT Karya Utama', 'Invoice INV-0916 · CV Lestari Jaya'];

export default function Demo({ placement = 'top' }) {
  const [picked, setPicked] = useState(['Invoice INV-0913 · PT Teknik Nusantara']);
  const [cleared, setCleared] = useState([]);
  const toggle = (d) => setPicked((p) => (p.includes(d) ? p.filter((x) => x !== d) : [...p, d]));
  return (
    <div>
      <SelectionBar
        placement={placement}
        count={picked.length}
        total={docs.length}
        onSelectAll={() => setPicked(docs)}
        onClear={() => {
          setCleared(picked);
          setPicked([]);
        }}
        onRestore={() => setPicked(cleared)}
        actions={[
          { key: 'pay', label: 'Jadwalkan bayar', type: placement === 'top' ? 'primary' : undefined, onClick: () => message.success(`${picked.length} invoice dijadwalkan`) },
          { key: 'hold', label: 'Tahan', onClick: () => message.info('Ditahan') },
        ]}
        locale={{ ...idID.SelectionBar, selected: (n) => `${n} invoice dipilih`, selectedOf: (n, t) => `${n} dari ${t} invoice dipilih` }}
      />
      <List
        bordered
        size="small"
        dataSource={docs}
        rowKey={(d) => d}
        renderItem={(d) => (
          <List.Item>
            <Checkbox checked={picked.includes(d)} onChange={() => toggle(d)}>
              {d}
            </Checkbox>
          </List.Item>
        )}
      />
    </div>
  );
}
