/**
 * title: Hasil yang menggantikan form
 * title.en: A result that replaces a form
 * description: judul Result adalah heading (h2 bawaan; titleLevel mengubah levelnya). Judul dan penjelasan ada di live region - role="alert" untuk error dan 500, role="status" untuk yang lain - sehingga pembaca layar membacakannya tanpa pengguna menekan apa pun. Pakai autoFocus saat Result menggantikan form atau isi halaman setelah sebuah aksi: fokus pindah ke judul, jadi pengguna keyboard tidak tertinggal di tombol yang sudah hilang.
 * description.en: the Result title is a heading (h2 by default; titleLevel changes the level). The title and explanation sit in a live region - role="alert" for error and 500, role="status" for the rest - so screen readers read them without the user pressing anything. Use autoFocus when Result replaces a form or the page content after an action: focus moves to the title, so keyboard users are not left on a button that is gone.
 */
import { useState } from 'react';
import { Button, Input, Result, Space } from '@/components';

export default function Demo() {
  const [sent, setSent] = useState(false);
  if (sent)
    return (
      <Result
        status="success"
        autoFocus
        titleLevel={3}
        title="Permintaan terkirim"
        subTitle="PR-2026-0154 menunggu persetujuan manajer pembelian."
        extra={<Button onClick={() => setSent(false)}>Buat permintaan lain</Button>}
      />
    );
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
      }}
    >
      <Space direction="vertical" className="w-full max-w-sm">
        <label htmlFor="result-demo-item">Nama barang</label>
        <Input id="result-demo-item" defaultValue="Kursi kantor" />
        <Button type="primary" htmlType="submit">
          Kirim permintaan
        </Button>
      </Space>
    </form>
  );
}
