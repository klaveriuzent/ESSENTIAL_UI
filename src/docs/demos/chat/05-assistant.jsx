/**
 * title: Asisten dengan jawaban bertahap
 * title.en: An assistant with streamed answers
 * description: loading menampilkan gelembung bayangan selama pesan pertama dimuat. Pesan dengan streaming: true sedang ditulis; pembaca layar menunggu dan membacanya sekali setelah selesai. Dengan onStop, tombol Kirim berganti jadi Hentikan selama jawaban mengalir. attachment.maxSize menolak file yang terlalu besar dengan alasan di chip-nya (di sini 2 MB).
 * description.en: loading shows placeholder bubbles while the first messages load. A message with streaming: true is still being written; screen readers wait and read it once when it is done. With onStop, the Send button becomes Stop while an answer streams. attachment.maxSize turns away files that are too large, with the reason on the chip (here 2 MB).
 */
import { useEffect, useRef, useState } from 'react';
import { Chat } from '@/components';
import { ME } from './_data.js';

const BOT = 'Asisten Gudang';
const ANSWER = 'Stok kursi kantor di Gudang A tinggal 12 unit. Batas minimum 20 unit, jadi sebaiknya buat permintaan pembelian minggu ini.';

let next = 1;

export default function Demo() {
  const [loading, setLoading] = useState(true);
  const [messages, setMessages] = useState([]);
  const timer = useRef(undefined);

  useEffect(() => {
    const id = setTimeout(() => {
      setMessages([{ key: 'b0', author: BOT, content: 'Halo, ada yang bisa saya bantu soal stok barang?', time: Date.now() }]);
      setLoading(false);
    }, 1200);
    return () => {
      clearTimeout(id);
      clearInterval(timer.current);
    };
  }, []);

  const finish = (key) => {
    clearInterval(timer.current);
    setMessages((list) => list.map((m) => (m.key === key ? { ...m, streaming: false } : m)));
  };

  const onSend = (text) => {
    const key = `a${next++}`;
    setMessages((list) => [
      ...list,
      { key: `q${next}`, author: ME, content: text, time: Date.now(), status: 'read' },
      { key, author: BOT, content: '', time: Date.now(), streaming: true },
    ]);
    // the answer comes in a few words at a time
    const words = ANSWER.split(' ');
    let shown = 0;
    clearInterval(timer.current);
    timer.current = setInterval(() => {
      shown += 2;
      setMessages((list) => list.map((m) => (m.key === key ? { ...m, content: words.slice(0, shown).join(' ') } : m)));
      if (shown >= words.length) finish(key);
    }, 250);
  };

  const onStop = () => {
    const streaming = messages.find((m) => m.streaming);
    if (streaming) finish(streaming.key);
  };

  return (
    <Chat
      className="max-w-2xl"
      title={BOT}
      description="Daring"
      messages={messages}
      currentUser={ME}
      loading={loading}
      onSend={onSend}
      onStop={onStop}
      allowReply={false}
      attachment={{ maxSize: 2 * 1024 * 1024 }}
      height={420}
    />
  );
}
