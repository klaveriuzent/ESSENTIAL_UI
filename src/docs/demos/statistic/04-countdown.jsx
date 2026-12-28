/**
 * title: Hitung mundur
 * title.en: Countdown
 * description: Statistic.Countdown menghitung mundur ke value (deadline). format memakai D (hari), HH, mm, ss, SSS (milidetik), dan [teks]; satuan yang tidak ada di format ikut ke satuan di bawahnya. Di nol tampil finishedText (bawaan dari locale: "Waktu habis") dan diumumkan sekali ke pembaca layar. onFinish dipanggil sekali saat mencapai nol, juga saat tampil bila tenggat sudah lewat (contoh ketiga: 15 detik setelah Reload). paused menghentikan tampilan; format SSS berdetak tiap detik bila pengguna meminta gerak dikurangi. Prop Statistic lain (title, prefix, variant tile, ...) tetap berlaku.
 * description.en: Statistic.Countdown counts down to value (a deadline). format uses D (days), HH, mm, ss, SSS (milliseconds), and [text]; a unit missing from the format folds into the next smaller one. At zero it shows finishedText (default from the locale: "Time is up") and announces it once to screen readers. onFinish runs once at zero, also at mount when the deadline has already passed (third example: 15 seconds after Reload). paused stops the display; the SSS format ticks once a second when the user asks for less motion. Other Statistic props (title, prefix, variant tile, ...) still apply.
 */
import { useState } from 'react';
import { Button, Card, ClockIcon, Col, Row, Statistic, message } from '@/components';

const now = Date.now();

export default function Demo() {
  const [paused, setPaused] = useState(false);
  return (
    <Row gutter={[16, 16]}>
      <Col xs={24} md={8}>
        <Card>
          <Statistic.Countdown title="Tender closes in" value={now + 2 * 864e5 + 5 * 36e5} format="D [days] HH:mm:ss" />
        </Card>
      </Col>
      <Col xs={24} md={8}>
        <Card>
          <Statistic.Countdown variant="tile" icon={<ClockIcon />} color="warning" title="Approval window" value={now + 3 * 36e5 + 12 * 6e4} />
        </Card>
      </Col>
      <Col xs={24} md={8}>
        <Card>
          <Statistic.Countdown title="Bid submission closes in" value={now + 15e3} format="mm:ss.SSS" paused={paused} onFinish={() => message.info('Bid submission is closed')} />
          <Button size="small" className="mt-2" onClick={() => setPaused((p) => !p)}>
            {paused ? 'Resume display' : 'Pause display'}
          </Button>
        </Card>
      </Col>
    </Row>
  );
}
