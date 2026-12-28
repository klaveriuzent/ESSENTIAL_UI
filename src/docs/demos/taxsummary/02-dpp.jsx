/**
 * title: DPP nilai lain
 * title.en: DPP other value
 * description: Untuk transaksi yang memakai tarif 12% dengan DPP nilai lain, set ppnRate={0.12} dan dpp={{ ratio: 11/12 }}: PPN = 12% x (11/12 x harga), baris DPP ikut tampil. showMethod menulis aturan pembulatan dan rumus PPN di bawah ringkasan. Tanpa dpp, rasio 1 (DPP = harga). Komponen tidak menentukan barang mana yang memakai aturan ini; pilih opsi sesuai ketentuan yang berlaku.
 * description.en: For transactions that use a 12% rate with a DPP other value (tax base), set ppnRate={0.12} and dpp={{ ratio: 11/12 }}: PPN = 12% x (11/12 x price), and the DPP row appears. showMethod writes the rounding rule and the PPN formula under the summary. Without dpp the ratio is 1 (DPP = price). The component does not decide which goods follow this rule; pick the options that match the applicable regulation.
 * control: rate = 12% DPP 11/12 | 12% | 11%
 */
import { TaxSummary } from '@/components';

const LOCALE = { dpp: 'DPP nilai lain', ppn: 'PPN', total: 'Total' };

const OPTIONS = {
  '12% DPP 11/12': { ppnRate: 0.12, dpp: { ratio: 11 / 12 } },
  '12%': { ppnRate: 0.12 },
  '11%': { ppnRate: 0.11 },
};

export default function Demo({ rate = '12% DPP 11/12' }) {
  return <TaxSummary subtotal={48_000_000} {...OPTIONS[rate]} showDpp showMethod locale={LOCALE} />;
}
