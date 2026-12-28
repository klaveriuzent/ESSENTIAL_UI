/**
 * title: Dasar
 * title.en: Basic
 * description: Bungkus elemen dengan Badge untuk memberi angka di pojok kanan atas. count di atas overflowCount tampil sebagai "99+"; count 0 disembunyikan kecuali showZero. dot menampilkan titik saja. Pembaca layar mendengar kata, bukan angka saja ("5 baru", "Ada yang baru"); label menggantinya, mis. "5 pesan belum dibaca", dan teks itu ikut dibacakan saat tombol yang dibungkus difokus.
 * description.en: Wrap an element in Badge to put a number on its top-right corner. A count above overflowCount shows as "99+"; a count of 0 is hidden unless showZero. dot shows only a dot. Screen readers hear words, not a bare number ("5 new", "New items"); label replaces them, e.g. "5 unread messages", and that text is read along with the wrapped button when it gets focus.
 */
import { Avatar, Badge, BellIcon, Button, MailIcon } from '@/components';

export default function Demo() {
  return (
    <div className="flex flex-wrap items-center gap-8">
      <Badge count={5}>
        <Avatar shape="square" size="large" icon={<MailIcon />} />
      </Badge>
      <Badge count={120}>
        <Avatar shape="square" size="large" icon={<BellIcon />} />
      </Badge>
      <Badge count={0} showZero>
        <Avatar shape="square" size="large">AD</Avatar>
      </Badge>
      <Badge dot>
        <BellIcon className="size-5" />
      </Badge>
      <Badge count={3} label="3 pesan belum dibaca">
        <Button icon={<MailIcon />} aria-label="Kotak masuk" />
      </Badge>
    </div>
  );
}
