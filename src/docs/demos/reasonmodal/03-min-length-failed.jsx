/**
 * title: Panjang minimum dan gagal simpan
 * title.en: Minimum length and a failed save
 * description: minLength menampilkan petunjuk "Minimal 20 karakter" sejak awal dan memeriksanya saat tombol ditekan. Bila Promise dari onOk ditolak, dialog tetap terbuka, isian tidak hilang, dan pesan galatnya diumumkan di dalam dialog sehingga tombol bisa ditekan lagi. Di contoh ini simpan pertama selalu gagal.
 * description.en: minLength shows an "At least 20 characters" hint from the start and checks it when the button is pressed. When the Promise from onOk rejects, the dialog stays open, the input is kept, and the error message is announced inside the dialog so the button can be pressed again. In this example the first save always fails.
 */
import { useRef, useState } from 'react';
import { Button, ReasonModal, message } from '@/components';

export default function Demo() {
  const [open, setOpen] = useState(false);
  const tries = useRef(0);

  // stands in for an API call: the first try fails, the next one succeeds
  const save = () =>
    new Promise((resolve, reject) => {
      tries.current += 1;
      setTimeout(() => (tries.current === 1 ? reject(new Error('Server tidak menjawab')) : resolve()), 700);
    });

  return (
    <>
      <Button
        danger
        onClick={() => {
          tries.current = 0;
          setOpen(true);
        }}
      >
        Batalkan PO-0031
      </Button>
      <ReasonModal
        open={open}
        danger
        title="Batalkan PO-0031?"
        description="Vendor menerima alasan pembatalan ini."
        minLength={20}
        okText="Batalkan PO"
        onOk={async () => {
          await save();
          message.success('PO dibatalkan');
          setOpen(false);
        }}
        onCancel={() => setOpen(false)}
      />
    </>
  );
}
