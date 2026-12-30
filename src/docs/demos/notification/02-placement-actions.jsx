/**
 * title: Posisi dan tombol aksi
 * title.en: Placement and actions
 * description: placement memilih pojok layar (topLeft, top, topRight, bottomLeft, bottom, bottomRight). btn menaruh tombol di bawah isi, dan kartu bertombol tetap tampil sampai ditutup; pakai key untuk menutup notifikasi itu dari tombolnya. Dengan keyboard: F8 pindah ke kartu terbaru (F8 lagi kembali), Tab ke tombolnya, Escape menutup kartu; setelah kartu tertutup fokus pindah ke kartu berikutnya atau kembali ke tombol semula. Lebih dari 2 kartu di satu pojok memunculkan tombol "Tutup semua".
 * description.en: placement picks the screen corner (topLeft, top, topRight, bottomLeft, bottom, bottomRight). btn puts buttons below the content, and a card with buttons stays until closed; use a key to close that notification from its button. With the keyboard: F8 moves to the newest card (F8 again goes back), Tab to its buttons, Escape closes the card; after a card closes focus moves to the next card or back to the button you started from. More than 2 cards in a corner show a "Close all" button.
 */
import { BellIcon, Button, notification } from '@/components';

const placements = ['topLeft', 'top', 'topRight', 'bottomLeft', 'bottom', 'bottomRight'];

export default function Demo() {
  const openApproval = () => {
    const key = `approval-${Date.now()}`;
    notification.open({
      key,
      icon: <BellIcon className="text-primary dark:text-primary-light" />,
      message: 'Perlu persetujuan',
      description: 'PR-2026-0153 (kursi kantor, 40 buah) menunggu persetujuan Anda.',
      btn: (
        <>
          <Button size="small" onClick={() => notification.destroy(key)}>
            Nanti
          </Button>
          <Button
            size="small"
            type="primary"
            onClick={() => {
              notification.destroy(key);
              notification.success({ message: 'PR-2026-0153 disetujui' });
            }}
          >
            Setujui
          </Button>
        </>
      ),
    });
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-2">
        {placements.map((placement) => (
          <Button key={placement} onClick={() => notification.info({ placement, message: placement, description: 'Posisi kartu ini.' })}>
            {placement}
          </Button>
        ))}
      </div>
      <Button type="primary" onClick={openApproval}>
        Dengan tombol aksi
      </Button>
    </div>
  );
}
