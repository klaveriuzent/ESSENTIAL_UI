/**
 * title: Atur tampilan dan footer
 * title.en: Custom look and footer
 * description: classNames dan styles mengatur bagian transfer: root, list, list-header, list-title, search, list-body, item, pagination, list-footer, operation, notice. footer({ direction }) menaruh isi di bawah tiap daftar; kembalikan null bila satu sisi tidak perlu footer.
 * description.en: classNames and styles style the transfer parts: root, list, list-header, list-title, search, list-body, item, pagination, list-footer, operation, notice. footer({ direction }) puts content under each list; return null when one side needs no footer.
 */
import { useState } from 'react';
import { Button, Transfer } from '@/components';

const items = ['Office chairs', 'Printer toner', 'Safety helmets', 'Desk lamps', 'Whiteboard markers', 'Filing cabinets'].map((title, i) => ({ key: String(i + 1), title }));

export default function Demo() {
  const [target, setTarget] = useState(['2']);
  return (
    <Transfer
      dataSource={items}
      targetKeys={target}
      onChange={setTarget}
      titles={['Catalog', 'In contract']}
      listHeight={180}
      classNames={{ 'list-header': 'bg-page dark:bg-page-dark', 'list-title': 'text-primary-strong dark:text-primary-light', item: 'min-h-10' }}
      footer={({ direction }) =>
        direction === 'right' ? (
          <Button size="small" type="link" className="px-0" disabled={!target.length} onClick={() => setTarget([])}>
            Clear all
          </Button>
        ) : null
      }
    />
  );
}
