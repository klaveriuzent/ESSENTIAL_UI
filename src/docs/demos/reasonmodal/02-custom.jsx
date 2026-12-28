/**
 * title: Atur tampilan dialog
 * title.en: Style the dialog
 * description: className dan bagian dialog (header, title, body, footer, mask, ...) diteruskan ke Modal di bawahnya. Bagian milik ReasonModal sendiri juga bisa diatur: description, reasons, reasons-label, reason (tombol alasan), label, hint (petunjuk wajib isi), note (kotak catatan), dan error.
 * description.en: className and the dialog parts (header, title, body, footer, mask, ...) are passed to the Modal underneath. ReasonModal's own parts can be styled too: description, reasons, reasons-label, reason (a reason button), label, hint (the required hint), note (the note box) and error.
 */
import { useState } from 'react';
import { Button, ReasonModal } from '@/components';

export default function Demo() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <Button danger onClick={() => setOpen(true)}>
        Tolak PR-0013
      </Button>
      <ReasonModal
        open={open}
        danger
        title="Tolak PR-0013?"
        description="Toner printer 6 pcs dari CV Beta Mandiri."
        reasons={['Harga terlalu tinggi', 'Stok masih ada', 'Minta penawaran kedua']}
        okText="Tolak"
        onOk={() => setOpen(false)}
        onCancel={() => setOpen(false)}
        className="rounded-xl"
        classNames={{
          header: 'border-b-0 bg-danger/5',
          description: 'rounded-md bg-page px-3 py-2 dark:bg-page-dark',
          reason: 'font-medium',
          note: 'mt-1',
        }}
        styles={{ footer: { justifyContent: 'space-between' } }}
      />
    </>
  );
}
