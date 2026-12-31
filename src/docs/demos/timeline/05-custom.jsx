/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames / styles mengatur bagian Timeline: item, dot, tail (garis penghubung), label, content. Setiap item juga bisa diberi className / style sendiri, dot berupa ikon apa saja, dan color berupa warna CSS apa saja.
 * description.en: classNames / styles style the Timeline parts: item, dot, tail (the connecting line), label, content. Each item can also take its own className / style, any icon as dot, and any CSS color as color.
 */
import { CircleCheckIcon, ClockIcon, Timeline } from '@/components';

export default function Demo() {
  return (
    <Timeline
      variant="classic"
      classNames={{ content: 'font-medium', label: 'text-xs', tail: 'bg-primary/30 dark:bg-primary/40' }}
      styles={{ item: { paddingBottom: 28 } }}
      items={[
        { label: <time dateTime="08:10">08.10</time>, content: 'PR-0012 kursi kantor dibuat', color: 'green' },
        { label: <time dateTime="09:45">09.45</time>, content: 'Disetujui kepala departemen', color: '#0d9488', dot: <CircleCheckIcon /> },
        {
          label: <time dateTime="11:20">11.20</time>,
          content: 'Menunggu persetujuan keuangan',
          color: 'orange',
          dot: <ClockIcon />,
          className: 'rounded-md bg-warning/10 px-2 py-1',
        },
      ]}
    />
  );
}
