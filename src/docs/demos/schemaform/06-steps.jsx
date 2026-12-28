/**
 * title: Form panjang per langkah, dan kirim yang ditunggu
 * title.en: A long form in steps, and a submit that is waited for
 * description: steps membuat tiap bagian menjadi satu langkah ("Langkah 2 dari 4"). Lanjut hanya memeriksa isian langkah itu; isian yang salah tampil di ringkasan di atas form dengan tautan ke field-nya. Langkah terakhir menampilkan semua isian untuk diperiksa sebelum dikirim, dengan tombol Ubah per bagian. onFinish mengembalikan Promise, jadi tombol kirim menampilkan proses dan klik kedua diabaikan. Kiriman pertama di demo ini sengaja gagal: isian tetap ada, alasannya tampil, dan tombol menjadi "Coba lagi". disabledReason menjelaskan kenapa field nomor dokumen tidak bisa diubah.
 * description.en: steps turns each section into one step ("Step 2 of 4"). Next checks only that step's fields; wrong ones show in the summary above the form, with links to the fields. The last step shows every entry to check before sending, with an Edit button per section. onFinish returns a Promise, so the submit button shows progress and a second click is ignored. The first submit in this demo fails on purpose: the values stay, the reason shows, and the button reads "Try again". disabledReason explains why the document number field cannot be changed.
 */
import { useRef } from 'react';
import { message, SchemaForm } from '@/components';

const schema = {
  columns: 2,
  sections: [
    {
      title: 'Data pemohon',
      fields: [
        { name: 'docNo', label: 'Nomor dokumen', defaultValue: 'REQ-0001', disabled: true, disabledReason: 'Nomor dibuat otomatis oleh sistem.' },
        { name: 'name', label: 'Nama pemohon', required: true },
        { name: 'unit', label: 'Unit kerja', type: 'select', required: true, options: ['Gudang', 'Produksi', 'Keuangan'] },
      ],
    },
    {
      title: 'Barang',
      fields: [
        { name: 'item', label: 'Barang', type: 'select', required: true, options: ['Kursi kantor', 'Toner printer', 'Helm keselamatan'] },
        { name: 'qty', label: 'Jumlah', type: 'number', required: true, props: { min: 1 } },
      ],
    },
    {
      title: 'Alasan',
      fields: [
        { name: 'urgent', label: 'Mendesak', type: 'switch' },
        { name: 'reason', label: 'Alasan mendesak', type: 'textarea', span: 'full', visibleWhen: { field: 'urgent', truthy: true }, required: true, help: 'Muncul bila Mendesak dinyalakan.' },
      ],
    },
  ],
};

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

export default function Demo() {
  const tries = useRef(0);
  const send = async (values) => {
    await wait(1200);
    tries.current += 1;
    if (tries.current === 1) throw new Error('Server sedang sibuk. Coba beberapa saat lagi.');
    message.success(`Permintaan ${values.item} (${values.qty}) diajukan`);
  };
  return <SchemaForm className="max-w-2xl" schema={schema} steps locale={{ submit: 'Ajukan permintaan' }} onFinish={send} />;
}
