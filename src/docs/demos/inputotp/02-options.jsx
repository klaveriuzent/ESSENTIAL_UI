/**
 * title: Huruf, sembunyi & pemisah
 * title.en: Letters, masked & separator
 * description: type="alphanumeric" menerima huruf dan angka, formatter mengubah tiap karakter (di sini jadi huruf besar), separator menaruh pemisah setelah kotak tertentu, dan mask menyembunyikan isinya: mask={true} memakai kotak password dengan titik bawaan browser, mask berupa karakter (mis. "*") memakai kotak teks yang menampilkan karakter itu. Karakter aslinya tidak pernah ada di halaman. variant, size, status, dan disabled sama seperti field lain, termasuk mengikuti Form.
 * description.en: type="alphanumeric" accepts letters and digits, formatter changes each character (here to upper case), separator puts a divider after given boxes, and mask hides the characters: mask={true} uses password boxes with the browser's own dot, a mask character (e.g. "*") uses text boxes showing that character. The real character is never in the page. variant, size, status, and disabled work like other fields, including inheriting them from a Form.
 * control: variant = outlined | filled | underlined
 */
import { InputOTP } from '@/components';

const row = 'grid grid-cols-1 gap-1.5';
const label = 'text-sm font-medium';

export default function Demo({ variant = 'outlined' }) {
  return (
    <div className="mx-auto grid max-w-md grid-cols-1 gap-5">
      <div className={row}>
        <span className={label}>Kode voucher vendor (huruf besar, 4-4)</span>
        <InputOTP length={8} type="alphanumeric" formatter={(c) => c.toUpperCase()} separator={(i) => (i === 3 ? '–' : null)} variant={variant} aria-label="Kode voucher" />
      </div>
      <div className={row}>
        <span className={label}>PIN approval (disembunyikan)</span>
        <InputOTP length={4} mask variant={variant} aria-label="PIN approval" />
      </div>
      <div className={row}>
        <span className={label}>Nonaktif</span>
        <InputOTP length={6} defaultValue="482913" disabled variant={variant} aria-label="Kode nonaktif" />
      </div>
    </div>
  );
}
