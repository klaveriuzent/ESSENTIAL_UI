// Sample warehouse data shared by the warehouse page templates (always the same).
export const NOW = Date.UTC(2026, 11, 4, 2, 0, 0);
const DAY = 864e5;

/** Warehouses and their racks, as TreeSelect nodes: warehouse > rack. */
export const WAREHOUSES = [
  { key: 'GP', title: 'Gudang Pusat', racks: ['A', 'B', 'C', 'D'], address: 'Jl. Industri Raya No. 12, Bekasi' },
  { key: 'JKT', title: 'Gudang Cabang Jakarta', racks: ['A', 'B'], address: 'Jl. Pergudangan Timur Blok C-7, Jakarta Utara' },
  { key: 'SBY', title: 'Gudang Cabang Surabaya', racks: ['A', 'B', 'C'], address: 'Jl. Margomulyo Indah No. 40, Surabaya' },
];
export const warehouseName = (key) => WAREHOUSES.find((w) => w.key === key)?.title ?? key;
export const LOCATION_TREE = WAREHOUSES.map((w) => ({
  key: w.key,
  title: w.title,
  children: w.racks.map((r) => ({ key: `${w.key}-${r}`, title: `${w.title} · Rak ${r}` })),
}));

export const CATEGORIES = ['Bahan baku', 'Kemasan', 'Barang jadi', 'Perlengkapan', 'ATK'];
const NAMES = [
  ['Barang', 'Barang jadi', 'Pcs'],
  ['Material', 'Bahan baku', 'Kg'],
  ['Kemasan', 'Kemasan', 'Box'],
  ['Perlengkapan', 'Perlengkapan', 'Set'],
  ['Kertas', 'ATK', 'Rim'],
  ['Label', 'Kemasan', 'Rol'],
];
const LETTERS = 'ABCDEFGH';

/**
 * Stock items: 60 items, each at its main warehouse and bin. available = onHand - reserved (allocated to requests),
 * onOrder = ordered from a supplier on a purchase order that has not arrived yet.
 */
export const ITEMS = Array.from({ length: 60 }, (_, i) => {
  const [base, category, unit] = NAMES[i % NAMES.length];
  const wh = WAREHOUSES[i % 7 < 4 ? 0 : i % 7 < 6 ? 1 : 2];
  const rack = wh.racks[(i * 3) % wh.racks.length];
  const min = [20, 50, 10, 100, 40, 25][i % 6];
  // most lines are comfortable, every few is low, a couple are out
  const onHand = i % 13 === 4 ? 0 : i % 7 === 2 ? Math.round(min * 0.6) + (i % 4) : min + ((i * 37) % 260);
  const reserved = Math.min(Math.floor(onHand / 2), (i * 13) % 30);
  // some short items already wait for a delivery: part of the gap, or all of it
  const short = onHand - reserved < min;
  const onOrder = short && i % 3 === 0 ? min - (onHand - reserved) + (i % 2 ? 0 : 10) : short && i % 3 === 1 ? Math.round(min / 2) : 0;
  return {
    key: `BRG-${String(1001 + i)}`,
    code: `BRG-${String(1001 + i)}`,
    // one long name, as real item lists have: it must stay readable everywhere
    name: `${base} ${LETTERS[i % LETTERS.length]}-${String((i % 40) + 1).padStart(2, '0')}${i === 9 ? ' set lengkap untuk perawatan jalur perakitan' : ''}`,
    category,
    unit,
    warehouse: wh.key,
    rack: `${wh.key}-${rack}`,
    bin: `${rack}-${String((i % 6) + 1).padStart(2, '0')}-${String((i % 4) + 1).padStart(2, '0')}`,
    onHand,
    reserved,
    available: onHand - reserved,
    onOrder,
    po: onOrder ? `PO-2026-${String(400 + i).padStart(4, '0')}` : null,
    min,
    cost: [18500, 42000, 7500, 125000, 56000, 23000, 9800][i % 7],
    lastMove: NOW - ((i * 5) % 30) * DAY,
  };
});

/**
 * Every stock line: an item at one warehouse and bin. The main lines are ITEMS; some items are also kept in another
 * warehouse or in a second bin of the same warehouse, so one code can have several lines.
 */
export const STOCK_LINES = ITEMS.flatMap((item, i) => {
  const extra = [];
  if (i % 5 === 1) {
    const wh = WAREHOUSES[(WAREHOUSES.findIndex((w) => w.key === item.warehouse) + 1) % WAREHOUSES.length];
    const rack = wh.racks[i % wh.racks.length];
    const onHand = i % 20 === 11 ? 0 : 8 + ((i * 11) % 60);
    const reserved = Math.min(Math.floor(onHand / 3), i % 9);
    const min = Math.max(5, Math.round(item.min / 2));
    extra.push({ warehouse: wh.key, rack: `${wh.key}-${rack}`, bin: `${rack}-${String((i % 7) + 1).padStart(2, '0')}-01`, onHand, reserved, min });
  }
  if (i % 9 === 3) {
    const rackKey = item.rack.split('-')[1];
    extra.push({ warehouse: item.warehouse, rack: item.rack, bin: `${rackKey}-09-${String((i % 3) + 1).padStart(2, '0')}`, onHand: 12 + (i % 20), reserved: 0, min: 0 });
  }
  return [
    item,
    ...extra.map((x) => ({
      ...item,
      ...x,
      key: `${item.code}@${x.warehouse}/${x.bin}`,
      available: x.onHand - x.reserved,
      onOrder: 0,
      po: null,
      lastMove: item.lastMove - ((i % 4) + 1) * DAY,
    })),
  ];
});
export const linesOf = (code) => STOCK_LINES.filter((l) => l.code === code);

/** 'out' | 'low' | 'ok' from the available quantity against the minimum. */
export const stockLevel = (item) => (item.available <= 0 ? 'out' : item.available < item.min ? 'low' : 'ok');
export const LEVELS = {
  ok: { label: 'Aman', color: 'success' },
  low: { label: 'Stok rendah', color: 'warning' },
  out: { label: 'Habis', color: 'error' },
};

/**
 * Quantity to order again for a line below its minimum: minimum - available, less what is already on a purchase
 * order that has not arrived, less what was already requested (requested: { [line key]: qty }). 0 = nothing to order.
 */
export const reorderQty = (line, requested = 0) => (stockLevel(line) === 'ok' ? 0 : Math.max(0, line.min - line.available - (line.onOrder || 0) - requested));
/** Stock lines below the minimum (low or out), for the menu badge and the notification. */
export const BELOW_MIN_COUNT = STOCK_LINES.filter((l) => stockLevel(l) !== 'ok').length;

export const PEOPLE = ['Dimas Wicaksono', 'Lina Marlina', 'Yusuf Hidayat', 'Fitri Handayani', 'Bayu Saputra', 'Wulan Sari'];
export const qty = (v) => (v == null || v === '' ? '-' : Number(v).toLocaleString('id-ID'));
export const signed = (v) => (v > 0 ? `+${qty(v)}` : qty(v));
export const rupiah = (v) => `${v < 0 ? '-' : ''}Rp ${Math.abs(Math.round(v)).toLocaleString('id-ID')}`;
/** "+Rp 37.000", "-Rp 90.000", "Rp 0": the sign is written out, so a surplus does not rely on color. */
export const signedRupiah = (v) => (v > 0 ? `+${rupiah(v)}` : rupiah(v));
export const formatDate = (v) => new Date(v).toLocaleDateString('id-ID', { day: '2-digit', month: 'short', year: 'numeric' });
export const DAY_MS = DAY;
/** "4 Des 2026, 09.00 WIB": date and time in Jakarta time. */
export const formatDateTime = (v) =>
  `${new Date(v).toLocaleString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit', timeZone: 'Asia/Jakarta' })} WIB`;
/** "2026-12-04": the day of a time in Jakarta time, to compare with DatePicker values. */
export const isoDay = (v) => new Date(v + 7 * 36e5).toISOString().slice(0, 10);

const MOVE_KINDS = [
  { type: 'out', doc: 'MR', note: 'Permintaan barang produksi' },
  { type: 'in', doc: 'GR', note: 'Penerimaan dari pemasok' },
  { type: 'out', doc: 'MR', note: 'Permintaan barang kantor' },
  { type: 'out', doc: 'TRF', note: 'Transfer ke gudang lain' },
  { type: 'in', doc: 'TRF', note: 'Transfer dari gudang lain' },
  { type: 'out', doc: 'SO', note: 'Selisih stok opname' },
];

/**
 * Stock card of one line: every movement in and out, newest first, each with its document number and the running
 * balance after it. The newest balance equals the line's on-hand stock; opening = the balance before the oldest one.
 */
export const stockCard = (line) => {
  const seed = Number(line.code.slice(-4)) + line.bin.charCodeAt(0) + line.warehouse.length * 3;
  const rows = [];
  let balance = line.onHand;
  let time = line.lastMove;
  for (let k = 0; k < 16; k++) {
    let kind = MOVE_KINDS[(seed + k * 5) % MOVE_KINDS.length];
    let amount = 4 + ((seed * 7 + k * 13) % Math.max(10, line.min + 20));
    // going back in time an "in" lowers the earlier balance: it cannot take more than there was after it
    if (kind.type === 'in' && balance < 1) kind = MOVE_KINDS[0];
    if (kind.type === 'in') amount = Math.min(amount, balance);
    const number = `${kind.doc}-2026-${String(((seed * 3 + k * 17) % 900) + 100).padStart(4, '0')}`;
    rows.push({ key: `${number}-${k}`, time, doc: number, note: kind.note, in: kind.type === 'in' ? amount : 0, out: kind.type === 'out' ? amount : 0, balance });
    balance = kind.type === 'in' ? balance - amount : balance + amount;
    time -= (((seed + k * 7) % 5) + 2) * DAY;
  }
  return { rows, opening: balance };
};
