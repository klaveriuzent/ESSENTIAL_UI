/**
 * title: Grid 24 kolom dan gutter
 * title.en: 24-column grid and gutter
 * description: Satu baris dibagi 24 kolom; span menentukan lebar Col. gutter memberi jarak antar kolom dalam px, atau [horizontal, vertikal] bila kolom turun ke baris berikutnya. Baris melebar setengah gutter ke kiri dan kanan, jadi taruh di wadah ber-padding minimal sebesar itu supaya halaman tidak tergeser ke samping. order, push, dan pull hanya mengubah tampilan: Tab dan pembaca layar tetap mengikuti urutan di kode.
 * description.en: A row is split into 24 columns; span sets the width of a Col. gutter adds space between columns in px, or [horizontal, vertical] when columns wrap to the next line. The row reaches out by half the gutter on each side, so put it in a container with at least that much padding, or the page can scroll sideways. order, push and pull change the look only: Tab and screen readers still follow the source order.
 */
import { Col, Row } from '@/components';

const Box = ({ children, dark }) => (
  <div className={`rounded px-3 py-2 text-center text-sm text-white ${dark ? 'bg-blue-800' : 'bg-primary'}`}>{children}</div>
);

export default function Demo() {
  return (
    <div className="space-y-4">
      <Row>
        <Col span={24}><Box dark>col-24</Box></Col>
      </Row>
      <Row gutter={16}>
        <Col span={12}><Box>col-12</Box></Col>
        <Col span={12}><Box dark>col-12</Box></Col>
      </Row>
      <Row gutter={16}>
        <Col span={8}><Box>col-8</Box></Col>
        <Col span={8}><Box dark>col-8</Box></Col>
        <Col span={8}><Box>col-8</Box></Col>
      </Row>
      <Row gutter={[16, 16]}>
        {Array.from({ length: 8 }, (_, i) => (
          <Col key={i} span={6}>
            <Box dark={i % 2 === 1}>col-6</Box>
          </Col>
        ))}
      </Row>
    </div>
  );
}
