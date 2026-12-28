/**
 * title: Lonceng notifikasi
 * title.en: Notification bell
 * description: Klik lonceng: notifikasi dikelompokkan per hari (Hari ini, Kemarin, 7 hari terakhir, Lebih lama), dengan tab All / Unread. Yang belum dibaca bertitik biru dan berlatar lembut; membukanya menandainya sudah dibaca, "Mark all as read" menandai semuanya dan bisa diurungkan. type memberi ikon berwarna (info, success, warning, error), atau pakai avatar untuk notifikasi dari orang. Tanpa onRead komponen menyimpan status bacanya sendiri; dengan onRead, simpan di data Anda (field read). Dengan keyboard: Enter membuka panel dan fokus pindah ke judulnya, Tab berputar di dalam panel, Escape menutup dan fokus kembali ke lonceng. Di AppHeader, taruh sebagai children.
 * description.en: Click the bell: notifications are grouped by day (Today, Yesterday, Last 7 days, Older), with All / Unread tabs. Unread ones have a blue dot and a soft background; opening one marks it read, "Mark all as read" marks them all and can be undone. type gives a colored icon (info, success, warning, error), or use avatar for notifications from people. Without onRead the component keeps read state itself; with onRead, keep it in your data (read field). With the keyboard: Enter opens the panel and focus moves to its title, Tab stays inside the panel, Escape closes it and focus goes back to the bell. In AppHeader, put it in children.
 */
import { NotificationCenter, message } from '@/components';

const m = 6e4;
const h = 36e5;
const now = Date.now();

const items = [
  { key: 1, type: 'warning', title: 'PR-0138 is close to its SLA', description: 'Approval for hydraulic oil is due in 2 hours.', time: now - 12 * m },
  { key: 2, avatar: { name: 'Rina Wati' }, title: 'Rina Wati mentioned you', description: '"@Admin Demo please check the budget code before the final approval."', time: now - 40 * m },
  { key: 3, type: 'success', title: 'PO-2026-0057 approved', description: 'Purchase order for steel pipe was approved by Budi Santoso.', time: now - 3 * h },
  { key: 4, type: 'error', title: 'PR-0129 rejected', description: 'Office chairs: over the quarterly budget.', time: now - 26 * h, read: true },
  { key: 5, type: 'info', title: 'New vendor quotation', description: 'PT Delta Supply sent a quotation for RFQ-25.', time: now - 30 * h },
  { key: 6, avatar: { name: 'Andi Pratama' }, title: 'Andi Pratama replied to your comment', time: now - 3 * 864e5, read: true },
  { key: 7, title: 'Monthly purchasing report is ready', description: 'November 2026, 142 orders.', time: now - 9 * 864e5, read: true },
];

export default function Demo() {
  return (
    <div className="flex h-14 items-center justify-between rounded-md border border-line bg-surface px-4 dark:border-line-dark dark:bg-surface-dark">
      <span className="text-sm font-semibold">Purchasing</span>
      <NotificationCenter items={items} onItemClick={(it) => message.info(`Open: ${it.title}`)} onViewAll={() => message.info('Go to the notifications page')} />
    </div>
  );
}
