/**
 * title: Memuat, galat, dan kosong
 * title.en: Loading, error, and empty
 * description: loading menampilkan baris kerangka selama data dimuat. error menampilkan pesan galat di tempat baris, dan onRetry menambah tombol Muat ulang. Tanpa baris, tabel menampilkan kalimat keadaan kosong dengan status netral, bukan "Cocok"; ThreeWayMatch.Badge tanpa baris juga netral.
 * description.en: loading shows placeholder rows while the data loads. error shows an error message in place of the lines, and onRetry adds a Reload button. With no lines the table shows an empty message with a neutral status, not "Match"; ThreeWayMatch.Badge with no lines is neutral too.
 * control: state = loading* | error | empty
 */
import { message, ThreeWayMatch } from '@/components';

const LINES = [{ key: '10', item: 'Material A', uom: 'pcs', po: { qty: 10, price: 185_000 }, gr: { qty: 10 }, invoice: { qty: 10, price: 185_000 } }];

export default function Demo({ state = 'loading' }) {
  return (
    <div className="grid gap-4">
      <ThreeWayMatch
        title="PO-2026-000815"
        lines={state === 'empty' ? [] : LINES}
        loading={state === 'loading'}
        error={state === 'error' ? 'Data PO gagal dimuat. Periksa koneksi lalu coba lagi.' : undefined}
        onRetry={() => message.info('Memuat ulang data PO')}
        view="compact"
      />
      {state === 'empty' && (
        <div>
          <ThreeWayMatch.Badge lines={[]} />
        </div>
      )}
    </div>
  );
}
