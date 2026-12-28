/**
 * title: Jenis notifikasi
 * title.en: Notification types
 * description: Kartu notifikasi di pojok kanan atas dengan judul (message) dan penjelasan (description). Info dan sukses hilang sendiri setelah 10 detik dan berhenti menghitung saat kursor atau fokus keyboard ada di atasnya. Galat dan peringatan tetap tampil sampai ditutup, karena isinya perlu dibaca dan ditindaklanjuti; duration mengubahnya.
 * description.en: A notification card in the top right corner with a title (message) and an explanation (description). Info and success close by themselves after 10 seconds and pause while the pointer or keyboard focus is on them. Errors and warnings stay until closed, as they need to be read and acted on; duration changes that.
 */
import { Button, notification } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap gap-2">
      <Button
        onClick={() =>
          notification.success({ message: 'PO approved', description: 'PO-2026-0012 was approved by the purchasing manager.' })
        }
      >
        Success
      </Button>
      <Button onClick={() => notification.info({ message: 'New quotation', description: 'PT Alfa Jaya replied to RFQ-2026-0040.' })}>
        Info
      </Button>
      <Button
        onClick={() => notification.warning({ message: 'Delivery late', description: 'PO-2026-0007 is 3 days past the delivery date.' })}
      >
        Warning
      </Button>
      <Button
        onClick={() =>
          notification.error({
            message: 'Sync failed',
            description: 'The PO list could not be synced. Try again in a few minutes.',
          })
        }
      >
        Error (stays open)
      </Button>
    </div>
  );
}
