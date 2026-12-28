/**
 * title: Tolak dan minta revisi
 * title.en: Reject and request revision
 * description: reasons tampil sebagai pilihan cepat (bisa lebih dari satu), ditambah catatan bebas. Teks "Wajib" di atas menjelaskan apa yang harus diisi; tanpa alasan atau catatan, tombol OK menampilkan pesan yang ditautkan ke kolom catatan. onOk menerima gabungan alasan dan catatan; bila mengembalikan Promise (mis. menyimpan ke server), tombol OK loading sampai selesai. Setelah ada isian, klik di luar dialog tidak menutupnya, dan Esc / Batal bertanya dulu sebelum isian dibuang. Beri okText yang menyebut aksinya; danger membuat tombol OK merah untuk penolakan.
 * description.en: reasons show as quick picks (several allowed), plus a free note. The "Required" text at the top says what must be filled in; without a reason or a note, the OK button shows a message linked to the note field. onOk receives the reasons and note joined; when it returns a Promise (e.g. saving to the server), the OK button keeps loading until it is done. Once something is filled in, a click outside does not close the dialog, and Esc / Cancel ask before the input is thrown away. Give an okText that names the action; danger makes the OK button red for a rejection.
 */
import { useState } from 'react';
import { Button, ReasonModal, message } from '@/components';

const save = () => new Promise((resolve) => setTimeout(resolve, 900)); // stands in for an API call

export default function Demo() {
  const [mode, setMode] = useState(null); // 'reject' | 'revise' | null
  const [last, setLast] = useState('-');

  const done = async (reason) => {
    await save();
    setLast(`${mode === 'reject' ? 'Ditolak' : 'Revisi'}: ${reason}`);
    message.success(mode === 'reject' ? 'Permintaan ditolak' : 'Dikembalikan untuk revisi');
    setMode(null);
  };

  return (
    <>
      <div className="flex flex-wrap gap-2">
        <Button variant="filled" color="warning" onClick={() => setMode('revise')}>
          Minta revisi
        </Button>
        <Button danger onClick={() => setMode('reject')}>
          Tolak
        </Button>
      </div>
      <p className="mt-3 text-sm text-ink/65 dark:text-ink-dark/65">Terakhir: {last}</p>

      <ReasonModal
        open={mode === 'reject'}
        title="Tolak PR-2026-0042?"
        description="Pemohon menerima alasan Anda lewat email. Permintaan yang ditolak tidak bisa dibuka lagi."
        reasons={['Harga terlalu tinggi', 'Tidak ada di anggaran tahun ini', 'Barang masih ada di stok', 'Vendor salah']}
        okText="Tolak permintaan"
        danger
        onOk={done}
        onCancel={() => setMode(null)}
      />
      <ReasonModal
        open={mode === 'revise'}
        title="Kembalikan PR-2026-0042 untuk revisi"
        reasons={['Minta penawaran kedua', 'Spesifikasi belum lengkap', 'Jumlah tampak salah', 'Lampirkan penawaran vendor']}
        okText="Kembalikan untuk revisi"
        onOk={done}
        onCancel={() => setMode(null)}
      />
    </>
  );
}
