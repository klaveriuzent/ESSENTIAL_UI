/** Announcement banners shared by the Carousel demos. */
import { CalendarIcon, CircleCheckIcon, ClockIcon, InfoIcon } from '@/components';

export const SLIDES = [
  {
    tag: 'Keuangan',
    title: 'Periode tutup buku Desember',
    text: 'PR untuk bulan ini diterima paling lambat tanggal 25. PR setelahnya masuk periode Januari.',
    action: 'Lihat jadwal',
    icon: CalendarIcon,
    tone: 'from-blue-900 via-blue-800 to-sky-700',
  },
  {
    tag: 'Vendor',
    title: '12 vendor baru lolos verifikasi',
    text: 'Vendor peralatan kantor dan jasa kebersihan sudah bisa dipilih di RFQ mulai hari ini.',
    action: 'Lihat vendor',
    icon: CircleCheckIcon,
    tone: 'from-emerald-900 via-emerald-800 to-teal-700',
  },
  {
    tag: 'Approval',
    title: '8 PO menunggu lebih dari 3 hari',
    text: 'Mohon approver meninjau PO yang tertunda agar pengiriman tidak mundur.',
    action: 'Buka antrean',
    icon: ClockIcon,
    tone: 'from-orange-900 via-orange-800 to-amber-700',
  },
  {
    tag: 'Sistem',
    title: 'Pemeliharaan Sabtu malam',
    text: 'Aplikasi tidak bisa diakses Sabtu pukul 22.00–24.00 WIB. Simpan draf sebelum jam tersebut.',
    action: 'Detail',
    icon: InfoIcon,
    tone: 'from-rose-900 via-rose-800 to-pink-700',
  },
];

/** One banner: label, title, text and an action on the left, a large icon on the right. */
export function Slide({ tag, title, text, action, icon: Icon, tone }) {
  return (
    <div className={`relative flex h-full min-h-52 items-center gap-6 overflow-hidden bg-linear-to-br px-14 pt-5 pb-10 text-white sm:pt-0 sm:pb-4 ${tone}`}>
      {/* soft circles for depth */}
      <span className="pointer-events-none absolute -top-16 -right-10 size-56 rounded-full bg-white/10" />
      <span className="pointer-events-none absolute -bottom-24 right-32 size-44 rounded-full bg-white/[0.07]" />

      <div className="relative min-w-0 flex-1">
        <span className="inline-block rounded-full bg-black/20 px-2.5 py-0.5 text-xs font-medium tracking-wide">{tag}</span>
        <h3 className="mt-2 text-lg leading-snug font-semibold sm:text-xl">{title}</h3>
        <p className="mt-1 max-w-md text-sm text-white/95">{text}</p>
        <button type="button" className="mt-3 cursor-pointer rounded-md bg-white px-3 py-1.5 text-sm font-medium text-ink shadow-sm transition-colors hover:bg-white/90">
          {action} →
        </button>
      </div>
      <div className="relative hidden size-24 shrink-0 items-center justify-center rounded-2xl bg-white/15 ring-1 ring-white/25 sm:flex">
        <Icon size={44} strokeWidth={1.5} />
      </div>
    </div>
  );
}
