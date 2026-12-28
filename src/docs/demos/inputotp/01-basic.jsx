/**
 * title: Kode verifikasi
 * title.en: Verification code
 * description: Satu kotak per karakter. Mengetik pindah ke kotak berikutnya, Backspace kembali, panah kiri/kanan berpindah kotak, dan menempel (paste) kode mengisi semua kotak sekaligus. Menempel atau isi otomatis kode utuh (juga dari teks pesan seperti "berlaku 10 menit, kode 482913") mengganti semua kotak mulai kotak 1. onChange menerima kode sebagai string, onComplete dipanggil sekali saat semua kotak terisi: pakai hanya untuk memeriksa kode, bukan untuk langsung pindah halaman atau menyetujui. Kode salah tidak mengosongkan isian dan tidak mengunci; pesannya dihubungkan ke kotak lewat aria-describedby dan diumumkan (role="alert"), lalu ref.focus() membawa fokus ke kotak kosong pertama. type="numeric" (bawaan) hanya menerima angka dan memunculkan keyboard angka di HP. Coba kode 123456.
 * description.en: One box per character. Typing moves to the next box, Backspace goes back, the left / right arrows move between boxes, and pasting a code fills every box at once. Pasting or autofilling a whole code (also out of a message such as "valid 10 minutes, code 482913") replaces every box from box 1. onChange receives the code as a string, onComplete is called once all boxes are filled: use it only to check the code, not to leave the page or approve right away. A wrong code is not cleared and does not lock; its message is linked to the boxes with aria-describedby and announced (role="alert"), and ref.focus() takes the focus to the first empty box. type="numeric" (the default) accepts digits only and brings up the number keyboard on phones. Try the code 123456.
 * control: size = small | middle* | large
 */
import { useId, useRef, useState } from 'react';
import { Button, InputOTP } from '@/components';

export default function Demo({ size = 'middle' }) {
  const [code, setCode] = useState('');
  const [result, setResult] = useState(null);
  const [resent, setResent] = useState(false);
  const [approved, setApproved] = useState(false);
  const otp = useRef(null);
  const id = useId();

  return (
    <div className="mx-auto flex max-w-sm flex-col items-center gap-3 text-center">
      <div>
        <p className="font-medium">Konfirmasi approval PO-2412-018</p>
        <p id={`${id}-hint`} className="text-sm text-ink/65 dark:text-ink-dark/65">
          Masukkan 6 digit kode yang dikirim ke email Anda. Kode berlaku 10 menit.
        </p>
      </div>
      <InputOTP
        ref={otp}
        size={size}
        value={code}
        onChange={(v) => {
          setCode(v);
          setResult(null);
          setApproved(false);
        }}
        // only checks the code; the approval itself stays a separate, visible step
        onComplete={(v) => setResult(v === '123456')}
        status={result === false ? 'error' : undefined}
        aria-label="Kode verifikasi"
        aria-describedby={`${id}-hint ${id}-msg`}
      />
      <p id={`${id}-msg`} role="alert" className={`min-h-5 text-sm ${result === false ? 'text-danger' : 'text-success'}`}>
        {approved ? 'PO-2412-018 disetujui.' : result === null ? '' : result ? 'Kode benar. Tekan Setujui PO untuk melanjutkan.' : 'Kode salah, coba lagi. Periksa angkanya, atau kirim ulang kode.'}
      </p>
      {result && !approved && (
        <Button type="primary" onClick={() => setApproved(true)}>
          Setujui PO
        </Button>
      )}
      <div className="flex flex-wrap items-center justify-center gap-2">
        <Button
          size="small"
          type="link"
          onClick={() => {
            setCode('');
            setResult(null);
            setApproved(false);
            otp.current?.focus();
          }}
        >
          Kosongkan
        </Button>
        <Button
          size="small"
          type="link"
          onClick={() => {
            setResent(true);
            otp.current?.focus();
          }}
        >
          Kirim ulang kode
        </Button>
      </div>
      <p role="status" className="min-h-5 text-sm text-ink/65 dark:text-ink-dark/65">
        {resent ? 'Kode baru sudah dikirim ke email Anda, berlaku 10 menit.' : ''}
      </p>
    </div>
  );
}
