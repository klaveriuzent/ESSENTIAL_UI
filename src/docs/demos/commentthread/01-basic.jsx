/**
 * title: Diskusi dan riwayat aktivitas
 * title.en: Discussion and activity log
 * description: Komentar dan aktivitas sistem dalam satu alur: aktivitas (type 'activity') tampil sebagai satu baris ringkas dengan ikon, komentar dengan avatar, lampiran, dan balasan. Ketik @ untuk menyebut seseorang (panah + Enter untuk memilih); sebutan disorot dan dikirim di mentions. Ctrl + Enter mengirim. onSubmit boleh mengembalikan Promise: tombol menunggu; bila gagal, teks tetap ada dan muncul pesan dengan Coba lagi. Filter All / Comments / Activity muncul bila keduanya ada.
 * description.en: Comments and system activity in one stream: activity (type 'activity') shows as one compact line with an icon, comments with an avatar, attachments, and replies. Type @ to mention someone (arrows + Enter to pick); mentions are highlighted and passed in mentions. Ctrl + Enter sends. onSubmit may return a Promise: the button waits; if it fails, the text stays and a message with Try again shows. The All / Comments / Activity filter shows when both kinds are present.
 * control: order = oldest* | newest
 */
import { useState } from 'react';
import { CheckIcon, CommentThread, FilePlusIcon, SendIcon, Undo2Icon, message } from '@/components';

const users = ['Rina Wati', 'Budi Santoso', 'Andi Pratama', 'Sari Dewi', 'Admin Demo'];
const h = 36e5;
const now = Date.now();

const start = [
  { key: 'a1', type: 'activity', author: 'Andi Pratama', content: 'created this request', time: now - 50 * h, icon: <FilePlusIcon />, color: 'primary' },
  { key: 'a2', type: 'activity', author: 'Andi Pratama', content: 'submitted it for approval', time: now - 49 * h, icon: <SendIcon />, color: 'info' },
  {
    key: 'c1',
    author: 'Rina Wati',
    content: '@Andi Pratama the quotation from PT Alfa Jaya is 12% higher than last month. Can we ask for a second quote?',
    time: now - 26 * h,
    replies: [{ key: 'c1r1', author: 'Andi Pratama', content: 'Sure, I asked PT Delta Supply as well. Attached both.', time: now - 25 * h, attachments: [{ name: 'quotation-global-supply.pdf', size: '182 KB' }] }],
  },
  { key: 'a3', type: 'activity', author: 'Rina Wati', content: 'sent it back for revision', time: now - 24 * h, icon: <Undo2Icon />, color: 'warning' },
  { key: 'a4', type: 'activity', author: 'Budi Santoso', content: 'approved step 1 (Department head)', time: now - 3 * h, icon: <CheckIcon />, color: 'success' },
  { key: 'c2', author: 'Budi Santoso', content: 'Looks fine now. @Sari Dewi please check the budget code before the final approval.', time: now - 2.9 * h },
];

let next = 1;

export default function Demo({ order = 'oldest' }) {
  const [items, setItems] = useState(start);

  const submit = (text, { mentions, replyTo }) =>
    // pretend to save on a server
    new Promise((resolve) => setTimeout(resolve, 500)).then(() => {
      const item = { key: `n${next++}`, author: 'Admin Demo', content: text, time: Date.now() };
      setItems((list) => (replyTo ? list.map((it) => (it.key === replyTo ? { ...it, replies: [...(it.replies ?? []), item] } : it)) : [...list, item]));
      if (mentions.length) message.info(`Notified ${mentions.join(', ')}`);
    });

  return <CommentThread items={items} users={users} currentUser="Admin Demo" onSubmit={submit} order={order} className="max-w-2xl" />;
}
