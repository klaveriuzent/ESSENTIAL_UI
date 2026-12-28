/**
 * title: Memuat anak saat dibuka
 * title.en: Load children on open
 * description: Node dengan isLeaf: false dan tanpa children memanggil loadData saat dibuka. Selama memuat, baris "Memuat…" tampil di bawahnya; bila gagal, baris "Gagal memuat." dengan Coba lagi (klik, Enter atau Spasi). Contoh ini sengaja gagal pada percobaan pertama untuk Gudang.
 * description.en: A node with isLeaf: false and no children calls loadData when it opens. While loading, a "Loading…" row shows below it; if loading fails, a "Could not load." row with Retry (click, Enter or Space). This example fails on purpose the first time for Warehouse.
 */
import { useRef, useState } from 'react';
import { Tree } from '@/components';

const ROOTS = [
  { key: 'office', title: 'Kantor Pusat', isLeaf: false },
  { key: 'warehouse', title: 'Gudang', isLeaf: false },
];

const CHILDREN = {
  office: ['Keuangan', 'Purchasing', 'SDM'],
  warehouse: ['Gudang Bahan Baku', 'Gudang Barang Jadi'],
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function Demo() {
  const [data, setData] = useState(ROOTS);
  const tries = useRef({});

  const loadData = async (node) => {
    await wait(900);
    tries.current[node.key] = (tries.current[node.key] ?? 0) + 1;
    if (node.key === 'warehouse' && tries.current[node.key] === 1) throw new Error('offline');
    const kids = CHILDREN[node.key].map((title, i) => ({ key: `${node.key}-${i}`, title }));
    setData((list) => list.map((n) => (n.key === node.key ? { ...n, children: kids } : n)));
  };

  return (
    <Tree
      treeData={data}
      loadData={loadData}
      aria-label="Unit kerja"
      className="mx-auto max-w-sm rounded-lg border border-line p-1.5 dark:border-line-dark"
    />
  );
}
