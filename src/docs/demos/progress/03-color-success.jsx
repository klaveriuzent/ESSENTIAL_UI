/**
 * title: Warna, gradasi, dan dua bagian
 * title.en: Colors, gradients, and two segments
 * description: strokeColor menerima warna atau gradasi { from, to }; trailColor mengganti warna latar bar. success menambah bagian hijau di depan, mis. barang yang sudah diterima dari total yang sudah dipesan. Progress juga bisa diperbarui dari state.
 * description.en: strokeColor takes a color or a gradient { from, to }; trailColor changes the bar background. success adds a green segment in front, e.g. goods received out of goods ordered. Progress can also be driven by state.
 */
import { useState } from 'react';
import { Button, MinusIcon, PlusIcon, Progress } from '@/components';

export default function Demo() {
  const [percent, setPercent] = useState(40);
  const change = (d) => setPercent((p) => Math.max(0, Math.min(100, p + d)));

  return (
    <div className="space-y-5">
      <div className="max-w-md space-y-3">
        <Progress aria-label="Pesanan diproses" percent={percent} strokeColor={{ from: '#0d6efd', to: '#198754' }} />
        <Progress aria-label="Pesanan dikemas" percent={percent} strokeColor="#7c3aed" trailColor="#ede9fe" />
        <Progress aria-label="Barang diterima dari dipesan" percent={80} success={{ percent: 45 }} format={(p, s) => `${s}% / ${p}%`} />
      </div>
      <div className="flex items-center gap-4">
        <Progress aria-label="Pesanan diproses (lingkaran)" type="circle" size="small" percent={percent} strokeColor={{ from: '#0d6efd', to: '#198754' }} />
        <div className="flex gap-1">
          <Button icon={<MinusIcon />} onClick={() => change(-10)} aria-label="Kurangi" />
          <Button icon={<PlusIcon />} onClick={() => change(10)} aria-label="Tambah" />
        </div>
      </div>
    </div>
  );
}
