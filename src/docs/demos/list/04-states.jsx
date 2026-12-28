/**
 * title: Memuat, gagal, kosong, dan tanpa hasil
 * title.en: Loading, failed, empty and no results
 * description: loading tanpa data menampilkan kerangka item, bukan "Tidak ada data". error (true atau alasannya) dengan onRetry memberi pesan dan tombol "Muat ulang". filtered membedakan "tanpa hasil" dari "kosong": berisi kata cari, pesan menyebut kata itu, dan onClearFilters memberi tombol "Hapus filter". Untuk daftar yang memang masih kosong, isi locale.emptyText dengan kalimat dan aksi, mis. "Belum ada pengumuman" dan tombol "Buat pengumuman".
 * description.en: loading without data shows placeholder items, not "No data". error (true or the reason) with onRetry gives a message and a "Reload" button. filtered tells "no results" apart from "empty": with a search term the message names it, and onClearFilters adds a "Clear filters" button. For a list that is truly empty yet, give locale.emptyText a sentence and an action, e.g. "No announcements yet" and a "Create announcement" button.
 * control: state = loading | error | empty | search*
 */
import { useState } from 'react';
import { Button, Empty, Input, List, PlusIcon } from '@/components';

const all = ['Jadwal tutup buku akhir tahun', 'Prosedur baru retur barang', 'Pelatihan aplikasi pengadaan', 'Audit stok triwulan IV'];

export default function Demo({ state = 'search' }) {
  const [query, setQuery] = useState('stok opname');
  const shown = state === 'search' ? all.filter((t) => t.toLowerCase().includes(query.trim().toLowerCase())) : [];
  return (
    <div className="space-y-3">
      {state === 'search' && <Input.Search aria-label="Cari pengumuman" placeholder="Cari pengumuman" value={query} onChange={(e) => setQuery(e.target.value)} allowClear />}
      <List
        bordered
        header="Pengumuman"
        loading={state === 'loading'}
        error={state === 'error' ? 'Server tidak menjawab. Periksa koneksi lalu coba lagi.' : false}
        onRetry={() => {}}
        filtered={state === 'search' ? query : false}
        onClearFilters={() => setQuery('')}
        dataSource={shown}
        rowKey={(t) => t}
        renderItem={(t) => <List.Item>{t}</List.Item>}
        locale={{
          emptyText: (
            <Empty description="Belum ada pengumuman" image="simple">
              <Button type="primary" icon={<PlusIcon aria-hidden="true" />}>
                Buat pengumuman
              </Button>
            </Empty>
          ),
        }}
      />
    </div>
  );
}
