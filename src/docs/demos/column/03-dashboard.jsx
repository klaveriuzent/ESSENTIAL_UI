/**
 * title: Di dashboard
 * title.en: In a dashboard
 * description: Grafik ditaruh di dalam Card, berdampingan dengan Statistic, dan disusun dengan Row/Col. height mengatur tinggi; legend={{ position: 'bottom' }} memindahkan legenda ke bawah.
 * description.en: Charts go inside a Card next to Statistic tiles, arranged with Row/Col. height sets the height; legend={{ position: 'bottom' }} moves the legend below.
 */
import { Card, Col, Column, Pie, Row, Statistic } from '@/components';
import { requestsByDept, requestsByStatus } from './_data.js';

export default function Demo() {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} sm={8}>
        <Card>
          <Statistic title="Permintaan bulan ini" value={72} />
        </Card>
      </Col>
      <Col xs={24} sm={8}>
        <Card>
          <Statistic title="Disetujui" value={52.8} precision={1} suffix="%" />
        </Card>
      </Col>
      <Col xs={24} sm={8}>
        <Card>
          <Statistic title="Rata-rata lama persetujuan" value={2.1} precision={1} suffix="hari" />
        </Card>
      </Col>
      <Col xs={24} lg={16}>
        <Card title="Permintaan per departemen">
          <Column
            data={requestsByDept}
            xField="month"
            yField="requests"
            colorField="dept"
            stack
            height={240}
            legend={{ position: 'bottom' }}
            aria-label="Permintaan per departemen"
          />
        </Card>
      </Col>
      <Col xs={24} lg={8}>
        <Card title="Status bulan ini">
          <Pie
            data={requestsByStatus}
            angleField="count"
            colorField="status"
            innerRadius={0.6}
            height={240}
            legend={{ position: 'bottom' }}
            aria-label="Permintaan per status"
          />
        </Card>
      </Col>
    </Row>
  );
}
