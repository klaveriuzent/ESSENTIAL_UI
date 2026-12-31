/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames / styles mengatur bagian Tree: node (satu baris), switcher (panah), checkbox, icon, title, empty. switcherIcon mengganti panah buka / tutup; sebagai fungsi ia menerima { expanded, node } dan menggambar kedua keadaan sendiri. titleRender mengganti isi judul.
 * description.en: classNames / styles style the Tree parts: node (one row), switcher (the arrow), checkbox, icon, title, empty. switcherIcon replaces the open / close arrow; as a function it gets { expanded, node } and draws both states itself. titleRender replaces the title content.
 */
import { MinusIcon, PlusIcon, Tree } from '@/components';
import { ORGANIZATION } from './_data.jsx';

export default function Demo() {
  return (
    <Tree
      aria-label="Struktur organisasi"
      treeData={ORGANIZATION}
      defaultExpandedKeys={['hq', 'ops']}
      checkable
      switcherIcon={({ expanded }) => (expanded ? <MinusIcon className="size-3.5" /> : <PlusIcon className="size-3.5" />)}
      titleRender={(node) => (node.children ? `${node.title} (${node.children.length})` : node.title)}
      classNames={{ node: 'min-h-9', checkbox: 'rounded-full', icon: 'text-primary dark:text-primary-light' }}
      styles={{ title: { letterSpacing: '0.01em' } }}
    />
  );
}
