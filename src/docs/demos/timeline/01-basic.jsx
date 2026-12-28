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
          { children: 'PR created by Admin Demo · 10 Nov 2026', color: 'gray' },
          { children: 'Approved by head of department · 11 Nov 2026', color: 'green' },
          { children: 'Approved by purchasing manager · 12 Nov 2026', color: 'green' },
          { children: 'PO sent to PT Alfa Jaya · 12 Nov 2026' },
        ]}
        pending="Waiting for delivery..."
      />
      <Timeline
        items={[
          { children: 'Quotation received', dot: <CircleCheckIcon />, color: 'green' },
          {
            children: (
              <>
                <div className="font-medium">Budget check failed</div>
                <div className="text-ink/65 dark:text-ink-dark/65">Amount exceeds the remaining budget by Rp 4.200.000.</div>
              </>
            ),
            dot: <CircleXIcon />,
            color: 'red',
          },
          { children: 'Revised quotation requested', color: 'gray' },
        ]}
      />
    </div>
  );
}
