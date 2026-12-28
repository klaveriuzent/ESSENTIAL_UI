/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: color menerima nama warna tema atau warna CSS apa saja; di warna terang (info, warning, hex terang) ikonnya otomatis gelap agar tetap terbaca. classNames / styles mengatur bagian tombol (root, icon, description, badge); pada tombol tunggal style mengatur letak, jadi gaya tombolnya lewat styles.root. FloatButton.Group punya bagian root, trigger (tombol utama), dan menu (tombol yang terbuka).
 * description.en: color takes a theme color name or any CSS color; on light colors (info, warning, light hex) the icon turns dark so it stays readable. classNames / styles style the parts of the button (root, icon, description, badge); on a standalone button style places it, so style the button through styles.root. FloatButton.Group has the parts root, trigger (the main button) and menu (the buttons it opens).
 */
import { FloatButton, InfoIcon, MessageSquareIcon, PlusIcon } from '@/components';
import { FakePage } from './_page.jsx';

export default function Demo() {
  return (
    <FakePage>
      <FloatButton position="absolute" style={{ right: 24, bottom: 24 }} color="#7c3aed" icon={<PlusIcon />} tooltip="Buat PR baru" />
      <FloatButton
        position="absolute"
        style={{ right: 80, bottom: 24 }}
        shape="square"
        color="success"
        icon={<MessageSquareIcon />}
        description="Chat"
        classNames={{ description: 'font-semibold' }}
        styles={{ root: { width: 52 } }}
      />
      <FloatButton position="absolute" style={{ right: 148, bottom: 24 }} color="warning" icon={<InfoIcon />} tooltip="Perlu perhatian" />
      <FloatButton.Group trigger="click" position="absolute" style={{ right: 204, bottom: 24 }} classNames={{ trigger: 'ring-2 ring-primary', menu: 'gap-2' }}>
        <FloatButton icon={<InfoIcon />} tooltip="Bantuan" />
        <FloatButton icon={<MessageSquareIcon />} tooltip="Chat" />
      </FloatButton.Group>
    </FakePage>
  );
}
