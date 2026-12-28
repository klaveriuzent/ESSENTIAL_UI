/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: className / style mengenai panel, dan classNames / styles mengatur bagian di dalamnya (mask, arrow, cover, close, header, title, description, footer, indicators, indicator, skip, prev, next). Tiap langkah juga bisa memberi className / style sendiri yang ditambahkan ke panel. indicatorsRender(current, total) mengganti penanda langkah.
 * description.en: className / style reach the panel, and classNames / styles style the parts inside it (mask, arrow, cover, close, header, title, description, footer, indicators, indicator, skip, prev, next). Each step can also give its own className / style, added to the panel. indicatorsRender(current, total) replaces the step indicator.
 */
import { useRef, useState } from 'react';
import { Button, Space, Tour } from '@/components';

export default function Demo() {
  const [open, setOpen] = useState(false);
  const save = useRef(null);
  const send = useRef(null);

  const steps = [
    { title: 'Simpan draf', description: 'Draf PR tersimpan dan bisa dilanjutkan nanti.', target: () => save.current },
    { title: 'Kirim untuk approval', description: 'PR dikirim ke atasan Anda.', target: () => send.current, className: 'w-72' },
  ];

  return (
    <div className="flex flex-col items-center gap-4">
      <Button type="primary" onClick={() => setOpen(true)}>
        Mulai tur
      </Button>
      <Space>
        <span ref={save} className="inline-flex">
          <Button>Simpan draf</Button>
        </span>
        <span ref={send} className="inline-flex">
          <Button type="primary">Kirim</Button>
        </span>
      </Space>
      <Tour
        open={open}
        onClose={() => setOpen(false)}
        steps={steps}
        className="rounded-2xl"
        classNames={{ title: 'text-primary', footer: 'border-t border-line pt-3 dark:border-line-dark', next: 'rounded-full px-4' }}
        indicatorsRender={(current, total) => (
          <span className="text-xs text-ink/65 dark:text-ink-dark/65">
            Langkah {current + 1} dari {total}
          </span>
        )}
      />
    </div>
  );
}
