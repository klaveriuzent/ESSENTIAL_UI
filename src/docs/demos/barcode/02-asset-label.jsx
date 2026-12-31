/**
 * title: Label aset
 * title.en: Asset label
 * description: QRCode dan Barcode bisa digabung dalam satu label: QR berisi link ke halaman aset untuk dipindai dengan ponsel, barcode berisi nomor aset untuk pemindai gudang. Label berlatar putih di mode gelap juga, karena pemindai butuh kontras terang. QRCode memakai ruang kosong bawaan 4 kotak agar tetap terbaca pemindai.
 * description.en: QRCode and Barcode can share one label: the QR holds a link to the asset page for phones, the barcode holds the asset number for warehouse scanners. The label stays white in dark mode too, as scanners need a light background. The QRCode keeps its default blank margin of 4 modules and the barcode its 10 bar widths, so scanners still read it.
 */
import { Barcode, QRCode } from '@/components';

const asset = {
  code: 'AST-000781',
  name: 'Laptop kerja 14"',
  location: 'Gudang Jakarta · Rak B-03',
  received: '04 Des 2026',
  po: 'PO-2026-000123',
};

export default function Demo() {
  return (
    <div className="flex justify-center">
      <div className="w-[360px] max-w-full overflow-hidden rounded-xl border border-black/15 bg-white text-neutral-900 shadow-sm">
        <div className="flex items-center justify-between bg-neutral-900 px-4 py-2 text-white">
          <span className="text-xs font-semibold tracking-[0.2em]">LABEL ASET</span>
          <span className="text-xs text-white/70">Milik perusahaan</span>
        </div>
        <div className="flex gap-4 p-4">
          <QRCode value={`https://aset.example.com/${asset.code}`} size={96} bordered={false} />
          <dl className="grid min-w-0 flex-1 grid-cols-[auto_1fr] content-start gap-x-3 gap-y-1 text-xs">
            <dt className="text-neutral-500">Nama</dt>
            <dd className="truncate font-medium">{asset.name}</dd>
            <dt className="text-neutral-500">Lokasi</dt>
            <dd className="truncate">{asset.location}</dd>
            <dt className="text-neutral-500">Diterima</dt>
            <dd>{asset.received}</dd>
            <dt className="text-neutral-500">Dari PO</dt>
            <dd>{asset.po}</dd>
          </dl>
        </div>
        <div className="flex justify-center border-t border-dashed border-black/15 px-4 py-3">
          <Barcode value={asset.code} height={40} barWidth={1.6} fontSize={12} />
        </div>
      </div>
    </div>
  );
}
