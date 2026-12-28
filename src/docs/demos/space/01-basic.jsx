/**
 * title: Jarak antar elemen
 * title.en: Spacing between elements
 * description: Space memberi jarak yang sama antar elemen tanpa menulis margin sendiri. size bisa small, middle, large, atau angka px; direction="vertical" menyusun ke bawah; deretan horizontal turun baris sendiri bila penuh (wrap bawaan, jadi tidak meluap di layar sempit; wrap={false} untuk tetap satu baris); split menaruh pemisah di antara elemen.
 * description.en: Space puts the same gap between elements without writing margins yourself. size can be small, middle, large, or a number in px; direction="vertical" stacks them; a horizontal row wraps to the next line by itself when full (wrap is on by default, so it never runs past a narrow screen; wrap={false} keeps one line); split puts a separator between them.
 * control: size = small | middle | large
 */
import { Button, Card, Divider, PlusIcon, Space } from '@/components';

export default function Demo({ size = 'small' }) {
  return (
    <Space direction="vertical" size="large" className="w-full">
      <Space size={size}>
        <Button type="primary" icon={<PlusIcon />}>New PR</Button>
        <Button>Export</Button>
        <Button type="dashed">Import</Button>
        <Button type="link">Help</Button>
      </Space>

      <Space direction="vertical" className="w-full">
        <Card size="small" title="Vendor">PT Alfa Jaya</Card>
        <Card size="small" title="Delivery">Plant A, 12 Feb 2026</Card>
      </Space>

      <Space size={[8, 12]} wrap>
        {Array.from({ length: 14 }, (_, i) => (
          <Button key={i}>Item {i + 1}</Button>
        ))}
      </Space>

      <Space split={<Divider type="vertical" />}>
        <Button type="link">Edit</Button>
        <Button type="link">Duplicate</Button>
        <Button type="link" danger>Delete</Button>
      </Space>
    </Space>
  );
}
