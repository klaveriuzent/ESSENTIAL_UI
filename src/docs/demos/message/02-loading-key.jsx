/**
 * title: Loading, key, dan promise
 * title.en: Loading, key, and promise
 * description: message.loading dengan durasi 0 tetap tampil sampai fungsi yang dikembalikan dipanggil. Pesan dengan key yang sama diperbarui di tempat, jadi pembaca layar hanya mengumumkannya sekali. Hasil pemanggilan juga bisa di-await untuk menunggu pesan tertutup.
 * description.en: message.loading with a duration of 0 stays until the returned function is called. A message with the same key is updated in place, so screen readers announce it once. The result can also be awaited to wait until the message closes.
 */
import { Button, message } from '@/components';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function Demo() {
  const submit = async () => {
    message.open({ key: 'submit', type: 'loading', content: 'Mengirim PO ke vendor...', duration: 0 });
    await wait(1500);
    message.open({ key: 'submit', type: 'success', content: 'PO-2026-0012 terkirim.' });
  };

  const chain = async () => {
    const hide = message.loading('Memeriksa stok...', 0);
    await wait(1200);
    hide();
    await message.success('Stok tersedia.', 3);
    message.info('Sekarang PO bisa dibuat.');
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button type="primary" onClick={submit}>
        Kirim PO (perbarui lewat key)
      </Button>
      <Button onClick={chain}>Cek stok (await)</Button>
      <Button onClick={() => message.destroy()}>Tutup semua</Button>
    </div>
  );
}
