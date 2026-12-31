/**
 * title: Daftar percakapan dan jendela chat
 * title.en: Conversation list and chat window
 * description: Conversations di kiri dan Chat di kanan. Percakapan yang disematkan (pinned) naik ke atas, angka menunjukkan pesan belum dibaca (abu-abu bila dibisukan), dan titik hijau berarti online. Membuka percakapan menghapus angkanya; unreadFrom menaruh garis "Pesan belum dibaca" dan membuka chat di sana. Di HP daftar dan chat tampil bergantian, dengan tombol kembali ke daftar. Kotak cari menyaring judul dan pesan terakhir. Chat dengan lebih dari satu orang lain menampilkan nama pengirim.
 * description.en: Conversations on the left and Chat on the right. Pinned conversations go to the top, the counter shows unread messages (grey when muted), and a green dot means online. Opening a conversation clears its counter; unreadFrom puts an "Unread messages" line and opens the chat there. On a phone the list and the chat take turns, with a button back to the list. The search box filters by title and last message. A chat with more than one other person shows sender names.
 */
import { useState } from 'react';
import { Button, Chat, ChevronLeftIcon, Conversations, SquarePenIcon } from '@/components';
import { ME, vendorThread } from './_data.js';

const m = 6e4;
const h = 36e5;
const t = Date.now();

const THREADS = {
  rina: vendorThread(t),
  wh: [
    { key: 'w1', author: 'Andi Pratama', content: 'Stock count for rack A is done.', time: t - 50 * m },
    { key: 'w2', author: 'Sari Dewi', content: 'Rack B has 3 cartons of printer paper short.', time: t - 40 * m },
    { key: 'w3', author: 'Andi Pratama', content: 'I will recount rack B after lunch.', time: t - 35 * m },
    { key: 'w4', author: 'Sari Dewi', content: 'Please also check the safety helmets, the label says 40 but I see 36.', time: t - 12 * m },
  ],
  pr: [
    { key: 'p1', type: 'system', content: 'PR-2026-0012 was submitted for approval', time: t - 30 * h },
    { key: 'p2', author: 'Budi Santoso', content: 'Is the budget code for the laptops correct?', time: t - 29 * h },
    { key: 'p3', author: ME, content: 'Yes, it is under IT equipment.', time: t - 29 * h + 5 * m, status: 'read' },
  ],
  it: [{ key: 'i1', author: 'IT Helpdesk', content: 'Your ticket #4471 has been resolved.', time: t - 4 * 24 * h }],
};

const START = [
  { key: 'rina', title: 'Rina Wati', online: true, pinned: true },
  { key: 'wh', title: 'Warehouse team', unread: 2, unreadFrom: 'w3' },
  { key: 'pr', title: 'PR-2026-0012', muted: true, unread: 0 },
  { key: 'it', title: 'IT Helpdesk', muted: true, unread: 1, unreadFrom: 'i1' },
];

const lastOf = (list) => list[list.length - 1];
const preview = (msg) => (msg.author === ME ? `You: ${msg.content}` : msg.content);

export default function Demo() {
  const [threads, setThreads] = useState(THREADS);
  const [chats, setChats] = useState(START);
  const [active, setActive] = useState('wh');
  const [reading, setReading] = useState(false); // on a phone: the list or the chat, not both
  const chat = chats.find((c) => c.key === active);
  const others = new Set(threads[active].filter((x) => x.author && x.author !== ME).map((x) => x.author));

  const items = chats.map((c) => {
    const last = lastOf(threads[c.key]);
    return { ...c, description: preview(last), time: last.time };
  });

  const open = (key) => {
    setActive(key);
    setReading(true);
    // the counter goes away; the unread line stays until another chat is opened
    setChats((list) => list.map((c) => (c.key === key ? { ...c, unread: 0 } : { ...c, unreadFrom: undefined })));
  };

  const onSend = (text) => {
    const msg = { key: `n${Date.now()}`, author: ME, content: text, time: Date.now(), status: 'sent' };
    setThreads((all) => ({ ...all, [active]: [...all[active], msg] }));
  };

  return (
    <div className="flex h-[520px] overflow-hidden rounded-lg border border-line dark:border-line-dark">
      <Conversations
        title="Chats"
        extra={<Button type="text" icon={<SquarePenIcon />} aria-label="New chat" />}
        showSearch
        items={items}
        activeKey={active}
        onActiveChange={open}
        className={`w-full shrink-0 border-line py-2 sm:w-72 sm:border-r dark:border-line-dark ${reading ? 'max-sm:hidden' : ''}`}
      />
      <Chat
        key={active}
        title={chat.title}
        description={chat.online ? 'Online' : others.size > 1 ? `${others.size + 1} members` : undefined}
        messages={threads[active]}
        currentUser={ME}
        unreadFrom={chat.unreadFrom}
        onSend={onSend}
        height="100%"
        extra={
          <Button className="sm:hidden" type="text" icon={<ChevronLeftIcon />} onClick={() => setReading(false)}>
            Chats
          </Button>
        }
        className={`min-w-0 flex-1 rounded-none border-0 ${reading ? '' : 'max-sm:hidden'}`}
      />
    </div>
  );
}
