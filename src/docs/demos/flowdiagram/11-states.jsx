/**
 * title: Memuat, kosong, dan gagal
 * title.en: Loading, empty and failed
 * description: loading menutupi kanvas dengan pemutar dan pesan selama langkah dimuat. Tanpa langkah, diagram menampilkan empty (di editor lengkap dengan tombol Tambah langkah); false menyembunyikannya. error menampilkan pesan, misalnya dengan tombol Coba lagi, dan dibacakan sebagai peringatan. Tombol ? di pojok membuka daftar pintasan keyboard.
 * description.en: loading covers the canvas with a spinner and a message while the steps load. With no steps the diagram shows empty (in the editor with an Add step button); false hides it. error shows a message, e.g. with a Try again button, read out as an alert. The ? button in the corner lists the keyboard shortcuts.
 */
import { useState } from 'react';
import { Button, FlowDiagram, Segmented } from '@/components';

const nodes = [
  { key: 'request', title: 'Pengajuan', status: 'done' },
  { key: 'check', title: 'Cek anggaran', status: 'running' },
  { key: 'approve', title: 'Persetujuan', status: 'waiting' },
];
const edges = [
  { from: 'request', to: 'check' },
  { from: 'check', to: 'approve' },
];

export default function Demo() {
  const [state, setState] = useState('loading');
  const [route, setRoute] = useState({ nodes: [], edges: [] });

  return (
    <div className="space-y-3">
      <Segmented
        aria-label="Keadaan diagram"
        value={state}
        onChange={setState}
        options={[
          { value: 'loading', label: 'Memuat' },
          { value: 'empty', label: 'Kosong (editor)' },
          { value: 'error', label: 'Gagal' },
          { value: 'ready', label: 'Siap' },
        ]}
      />
      {state === 'empty' ? (
        <FlowDiagram
          editable
          nodes={route.nodes}
          edges={route.edges}
          height={260}
          empty="Rute ini belum punya langkah. Tambahkan langkah pertama."
          onChange={(next) => setRoute(next)}
        />
      ) : (
        <FlowDiagram
          nodes={state === 'ready' ? nodes : []}
          edges={state === 'ready' ? edges : []}
          height={260}
          loading={state === 'loading'}
          error={
            state === 'error' && (
              <div className="space-y-2">
                <div>Rute gagal dimuat. Periksa koneksi lalu coba lagi.</div>
                <Button size="small" onClick={() => setState('ready')}>
                  Coba lagi
                </Button>
              </div>
            )
          }
        />
      )}
    </div>
  );
}
