/**
 * title: Dasar
 * title.en: Basic
 * description: items berisi { children }; color memberi warna titik (blue, green, red, gray, atau warna tema). dot mengganti titik dengan ikon. pending menambah langkah terakhir yang sedang berjalan (pending={true} memakai teks bawaan "Sedang berlangsung"). Titik hijau dan merah diberi tanda ✓/✕ dan dibacakan "Selesai" / "Gagal" oleh pembaca layar, jadi status tidak hanya lewat warna.
 * description.en: items hold { children }; color tints the dot (blue, green, red, gray, or a theme color). dot replaces the circle with an icon. pending adds a last step that is still in progress (pending={true} uses the built-in text "In progress"). Green and red dots get a ✓/✕ mark and screen readers read "Finished" / "Failed", so the status is not only a color.
 */
import { CircleCheckIcon, CircleXIcon, Timeline } from '@/components';

export default function Demo() {
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <Timeline
        items={[
          { children: <>PR dibuat oleh Admin Demo · <time dateTime="2026-11-10">10 Nov 2026</time></>, color: 'gray' },
          { children: <>Disetujui kepala departemen · <time dateTime="2026-11-11">11 Nov 2026</time></>, color: 'green' },
          { children: <>Disetujui manajer pembelian · <time dateTime="2026-11-12">12 Nov 2026</time></>, color: 'green' },
          { children: <>PO dikirim ke PT Alfa Jaya · <time dateTime="2026-11-12">12 Nov 2026</time></> },
        ]}
        pending="Menunggu pengiriman…"
      />
      <Timeline
        items={[
          { children: 'Penawaran diterima', dot: <CircleCheckIcon />, color: 'green' },
          {
            children: (
              <>
                <div className="font-medium">Pemeriksaan anggaran gagal</div>
                <div className="text-ink/65 dark:text-ink-dark/65">Nilainya melebihi sisa anggaran Rp 4.200.000.</div>
              </>
            ),
            dot: <CircleXIcon />,
            color: 'red',
          },
          { children: 'Penawaran revisi diminta', color: 'gray' },
        ]}
      />
    </div>
  );
}
