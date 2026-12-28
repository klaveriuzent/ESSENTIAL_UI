/**
 * title: Gagal kirim, pesan lama, dan chat ditutup
 * title.en: Failed messages, older messages, and a closed chat
 * description: Pesan berstatus 'failed' menampilkan "Gagal terkirim · Coba lagi" yang memanggil onRetry; di contoh ini pengiriman pertama selalu gagal. onSend yang mengembalikan Promise gagal mempertahankan teks di kotak tulis dan menampilkan "Pesan belum terkirim" di atasnya. Bila onLoadMore gagal, tampil "Pesan lama gagal dimuat" dengan Coba lagi. hasMore dan onLoadMore menampilkan tombol untuk memuat pesan lama; posisi gulir tetap di tempatnya. Pesan baru yang datang saat Anda sedang membaca di atas memunculkan tombol "pesan baru". disabled mematikan kotak tulis, mis. untuk tiket yang sudah ditutup.
 * description.en: A message with status 'failed' shows "Not sent · Retry", which calls onRetry; in this example the first send always fails. An onSend Promise that rejects keeps the text in the composer and shows "Message not sent" above it. When onLoadMore fails, "Earlier messages could not be loaded" shows with Retry. hasMore and onLoadMore show a button that loads older messages; the scroll position stays where it was. New messages that arrive while you read further up show a "new messages" button. disabled turns the composer off, e.g. for a closed ticket.
 * control: disabled = boolean
 */
import { useState } from 'react';
import { Button, Chat, Space } from '@/components';
import { ME } from './_data.js';

const m = 6e4;
const h = 36e5;
const t = Date.now();

// older pages of the ticket, loaded one at a time
const OLDER = [
  [
    { key: 'o1', author: 'IT Helpdesk', content: 'Hello, how can we help?', time: t - 74 * h },
    { key: 'o2', author: ME, content: 'The label printer in the warehouse prints blank pages.', time: t - 74 * h + 2 * m, status: 'read' },
  ],
  [
    { key: 'o3', type: 'system', content: 'Ticket #4471 opened', time: t - 75 * h },
    { key: 'o4', author: ME, content: 'Opening a ticket for the label printer.', time: t - 75 * h + m, status: 'read' },
  ],
];

const START = [
  { key: 's1', author: 'IT Helpdesk', content: 'Please try a new ribbon cartridge first.', time: t - 50 * h },
  { key: 's2', author: ME, content: 'Changed the ribbon, it works now. Thanks!', time: t - 49 * h, status: 'read' },
  { key: 's3', author: 'IT Helpdesk', content: 'Great. Anything else on this ticket?', time: t - 20 * m },
];

let next = 1;
let failNext = true;

export default function Demo({ disabled = false }) {
  const [messages, setMessages] = useState(START);
  const [page, setPage] = useState(0);

  const deliver = (key) =>
    new Promise((resolve) => setTimeout(resolve, 600)).then(() => {
      const ok = !failNext;
      failNext = false;
      setMessages((list) => list.map((x) => (x.key === key ? { ...x, status: ok ? 'delivered' : 'failed' } : x)));
    });

  const onSend = (text) => {
    const key = `n${next++}`;
    setMessages((list) => [...list, { key, author: ME, content: text, time: Date.now(), status: 'sending' }]);
    deliver(key);
  };

  const onRetry = (msg) => {
    setMessages((list) => list.map((x) => (x.key === msg.key ? { ...x, status: 'sending' } : x)));
    deliver(msg.key);
  };

  const onLoadMore = () =>
    new Promise((resolve) => setTimeout(resolve, 700)).then(() => {
      setMessages((list) => [...OLDER[page], ...list]);
      setPage((p) => p + 1);
    });

  const incoming = () => setMessages((list) => [...list, { key: `n${next++}`, author: 'IT Helpdesk', content: 'We will close this ticket tomorrow if there is nothing else.', time: Date.now() }]);

  return (
    <Space direction="vertical" size="middle" className="w-full max-w-2xl">
      <Button onClick={incoming}>Receive a message</Button>
      <Chat
        title="Ticket #4471 · Label printer"
        description={disabled ? 'Closed' : 'Open'}
        avatar={false}
        messages={messages}
        currentUser={ME}
        onSend={onSend}
        onRetry={onRetry}
        hasMore={page < OLDER.length}
        onLoadMore={onLoadMore}
        disabled={disabled}
        placeholder={disabled ? 'This ticket is closed' : undefined}
        height={420}
      />
    </Space>
  );
}
