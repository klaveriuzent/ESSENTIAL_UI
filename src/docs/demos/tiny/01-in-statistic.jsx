/**
 * title: Di kotak Statistic
 * title.en: In Statistic tiles
 * description: Tiny.Area, Tiny.Line, dan Tiny.Column menampilkan arah perubahan di bawah angka. data cukup berupa array angka; arahkan kursor untuk melihat satu nilai, tooltip.formatter mengatur formatnya. Fokuskan lalu tekan tombol panah: pembaca layar mengumumkan nilai titik itu; period mengisi nama bawaan ("Tren naik 21% dalam 12 minggu, terakhir 52"). Garis memakai rentang min..maks (yang dilihat bentuknya), batang mulai dari 0.
 * description.en: Tiny.Area, Tiny.Line, and Tiny.Column show the direction of change below the number. data is just an array of numbers; hover to read one value, tooltip.formatter sets its format. Focus it and press the arrow keys: screen readers announce that point; period fills the default name ("Trend up 21% over 12 weeks, last 52"). Lines use the min..max range (it's the shape that matters), columns start at 0.
 */
import { Card, Col, Row, Statistic, Tiny } from '@/components';
import { weeklyLate, weeklyRequests, weeklySpend } from '../column/_data.js';

export default function Demo() {
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} md={8}>
        <Card>
          <Statistic title="Permintaan minggu ini" value={52} />
          <Tiny.Area data={weeklyRequests} className="mt-3" period="12 minggu" />
        </Card>
      </Col>
      <Col xs={24} md={8}>
        <Card>
          <Statistic title="Belanja minggu ini" value={290} prefix="Rp" suffix="jt" />
          <Tiny.Line data={weeklySpend} smooth tooltip={{ formatter: (v) => `Rp ${v} jt` }} className="mt-3" color="var(--color-chart-3)" period="12 minggu" />
        </Card>
      </Col>
      <Col xs={24} md={8}>
        <Card>
          <Statistic title="Pengiriman terlambat" value={3} />
          <Tiny.Column data={weeklyLate} className="mt-3" color="var(--color-chart-2)" period="12 minggu" />
        </Card>
      </Col>
    </Row>
  );
}
