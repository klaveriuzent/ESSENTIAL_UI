/**
 * title: Atur tampilan kartu
 * title.en: Style the card
 * description: Objek config menerima className, style, classNames, dan styles per bagian (root, strip, icon, content, title, description, actions, close, progress). notification.config() juga menerima nilai yang sama plus closeIcon sebagai tampilan bawaan semua kartu. Setiap bagian bertanda data-slot, mis. notification-title.
 * description.en: The config object takes className, style, classNames and styles per part (root, strip, icon, content, title, description, actions, close, progress). notification.config() also takes the same keys plus closeIcon as the default look of every card. Every part carries data-slot, e.g. notification-title.
 */
import { Button, Space, notification } from '@/components';

export default function Demo() {
  return (
    <Space wrap>
      <Button
        onClick={() =>
          notification.success({
            message: 'PO-2026-0451 disetujui',
            description: 'Pesanan kursi kantor untuk PT Alfa Jaya siap dikirim.',
            btn: (
              <Button size="small" type="primary">
                Lihat PO
              </Button>
            ),
            classNames: { strip: 'hidden', icon: 'rounded-full', actions: 'justify-end' },
            styles: { root: { width: 340 } },
          })
        }
      >
        Ikon bulat, tanpa garis atas
      </Button>
      <Button
        onClick={() =>
          notification.open({
            message: 'Pengingat',
            description: 'Tiga PR menunggu persetujuan Anda.',
            className: 'bg-primary text-white',
            classNames: { description: 'text-white/80', close: 'text-white/80 hover:bg-white/15 hover:text-white' },
            closeIcon: <span className="px-1 text-xs">Tutup</span>,
          })
        }
      >
        Latar berwarna
      </Button>
    </Space>
  );
}
