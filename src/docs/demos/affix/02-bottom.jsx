/**
 * title: Tombol form di bawah
 * title.en: Form buttons at the bottom
 * description: offsetBottom menahan isi di bawah area gulir: tombol Simpan dan Ajukan pada form panjang tetap terjangkau tanpa menggulir ke akhir form. Tempat aslinya tetap setinggi isi, jadi halaman tidak melompat saat mulai atau berhenti menempel. Selama menempel, area gulir diberi scroll-padding setinggi bilah, jadi field yang dicapai dengan Tab tidak tertutup bilah tombol.
 * description.en: offsetBottom holds the content at the bottom of the scroll area: the Save and Submit buttons of a long form stay in reach without scrolling to its end. Its place keeps the content's height, so the page does not jump when it starts or stops sticking. While stuck, the scroll area gets a scroll-padding of the bar's height, so a field reached with Tab is not hidden behind the button bar.
 */
import { useRef } from 'react';
import { Affix, Button, Flex, Form, Input } from '@/components';

const fields = ['Nama barang', 'Spesifikasi', 'Jumlah', 'Satuan', 'Perkiraan harga', 'Cost center', 'Lokasi pengiriman', 'Tanggal dibutuhkan'];

export default function Demo() {
  const box = useRef(null);
  return (
    <div ref={box} className="h-72 overflow-auto rounded-md border border-line px-4 pt-4 dark:border-line-dark" tabIndex={0} aria-label="Contoh form panjang">
      <Form layout="vertical">
        {fields.map((f) => (
          <Form.Item key={f} label={f} name={f}>
            <Input />
          </Form.Item>
        ))}
      </Form>
      <Affix offsetBottom={0} target={() => box.current}>
        <Flex justify="flex-end" gap="small" className="-mx-4 border-t border-line bg-surface px-4 py-3 dark:border-line-dark dark:bg-surface-dark">
          <Button>Simpan draft</Button>
          <Button type="primary">Ajukan</Button>
        </Flex>
      </Affix>
    </div>
  );
}
