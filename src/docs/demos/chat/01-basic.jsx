/**
 * title: Percakapan dengan vendor
 * title.en: A conversation with a supplier
 * description: Pesan Anda (author sama dengan currentUser) tampil di kanan, pesan orang lain di kiri dengan avatar. Pesan beruntun dari orang yang sama digabung, dan ada pemisah hari yang menempel di atas saat digulir. Enter mengirim, Shift + Enter membuat baris baru. Tombol Balas di samping setiap pesan mengutip pesan itu; klik kutipan untuk melompat ke pesan aslinya. Tombol klip memilih file yang ikut terkirim. Status pengiriman (jam, satu centang, dua centang) diatur lewat status, dan typing menampilkan "sedang mengetik". Tautan http(s) otomatis bisa diklik.
 * description.en: Your messages (author equals currentUser) show on the right, other people's on the left with an avatar. Back-to-back messages from one person are joined, and a day divider sticks to the top while scrolling. Enter sends, Shift + Enter adds a new line. The Reply button beside every message quotes it; click a quote to jump to the original. The paperclip picks files that go with the message. The delivery state (clock, one tick, two ticks) comes from status, and typing shows "is typing". http(s) links become clickable.
 */
import { useRef, useState } from 'react';
import { Button, Chat, EllipsisVerticalIcon, PhoneIcon } from '@/components';
import { ANSWERS, ME, vendorThread } from './_data.js';

let next = 1;

export default function Demo() {
  const [messages, setMessages] = useState(() => vendorThread());
  const [typing, setTyping] = useState([]);
  const answer = useRef(0);

  const patch = (key, change) => setMessages((list) => list.map((m) => (m.key === key ? { ...m, ...change } : m)));

  const onSend = (text, { replyTo, files }) => {
    const key = `n${next++}`;
    const attachments = files.map((f) => ({ name: f.name, size: `${Math.max(1, Math.round(f.size / 1024))} KB` }));
    setMessages((list) => [...list, { key, author: ME, content: text, time: Date.now(), status: 'sending', replyTo, attachments }]);
    // pretend the server takes the message, the other side reads it and answers
    setTimeout(() => patch(key, { status: 'sent' }), 500);
    setTimeout(() => {
      patch(key, { status: 'read' });
      setTyping(['Rina Wati']);
    }, 1200);
    setTimeout(() => {
      setTyping([]);
      const content = ANSWERS[answer.current++ % ANSWERS.length];
      setMessages((list) => [...list, { key: `n${next++}`, author: 'Rina Wati', content, time: Date.now() }]);
    }, 2800);
  };

  return (
    <Chat
      title="Rina Wati"
      description={typing.length ? 'typing…' : 'PT Alfa Jaya · Online'}
      extra={
        <>
          <Button type="text" icon={<PhoneIcon />} aria-label="Call" />
          <Button type="text" icon={<EllipsisVerticalIcon />} aria-label="More" />
        </>
      }
      messages={messages}
      currentUser={ME}
      typing={typing}
      attachment
      onSend={onSend}
      height={520}
      className="max-w-2xl"
    />
  );
}
