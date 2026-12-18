import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { scheduleLayout, scheduleXlsxSheet } from '@klaveriuzent/essential-ui-core/Chart/sCurveSchedule.js';
import { writeXlsx, readXlsx } from '@klaveriuzent/essential-ui-core/xlsx/xlsx.js';
import { xlsxChart } from '@klaveriuzent/essential-ui-core/xlsx/xlsxChart.js';
import { unzip, utf8 } from '@klaveriuzent/essential-ui-core/xlsx/zip.js';

/** Throws unless xml is well-formed: one root, every start tag closed in order, attributes quoted, entities known. */
function assertWellFormed(xml, name = 'xml') {
  const body = xml.replace(/^<\?xml[^?]*\?>\s*/, '');
  // eslint-disable-next-line no-control-regex
  assert.ok(!/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/.test(body), `${name}: control character`);
  assert.ok(!/&(?!(amp|lt|gt|quot|apos|#\d+|#x[0-9a-f]+);)/i.test(body), `${name}: bare &`);
  const stack = [];
  let roots = 0;
  const tag = /<(\/?)([\w:.-]+)((?:\s+[\w:.-]+="[^"<]*")*)\s*(\/?)>|([^<]+)|(<)/g;
  for (let m; (m = tag.exec(body)); ) {
    if (m[6]) assert.fail(`${name}: broken tag at ${m.index}: ${body.slice(m.index, m.index + 60)}`);
    if (m[5]) {
      assert.ok(stack.length || !m[5].trim(), `${name}: text outside the root`);
      continue;
    }
    if (m[1]) assert.equal(stack.pop(), m[2], `${name}: </${m[2]}> closes the wrong element`);
    else {
      if (!stack.length) roots++;
      if (!m[4]) stack.push(m[2]);
    }
  }
  assert.deepEqual(stack, [], `${name}: unclosed elements`);
  assert.equal(roots, 1, `${name}: one root`);
}

const files = async (bytes) => new Map([...(await unzip(bytes))].map(([n, b]) => [n, utf8(b)]));
const child = (xml, tag) => [...xml.matchAll(new RegExp(`<${tag}[ >/]`, 'g'))].length;

describe('xlsxChart', () => {
  const chart = xlsxChart({
    title: 'Plan & actual',
    categories: { ref: '$B$1:$D$1', values: [1, 2, 3] },
    series: [
      { name: 'Per week', nameRef: '$A$2', ref: '$B$2:$D$2', values: [10, 20, 30], color: '#93c5fd' },
      { name: 'Done', ref: '$B$3:$D$3', values: [5, null, undefined], type: 'line', axis: 'secondary', color: '#EA580C' },
      { name: 'Before', ref: "'Other'!$B$4:$D$4", values: [1, 2, 3], type: 'line', axis: 'secondary', dash: true },
    ],
    secondaryMax: 100,
    percent: true,
  });

  it('is well-formed with columns on the left axis and lines on a 0–100 % right axis', () => {
    assertWellFormed(chart.replaceAll('\u0001', "'S'"), 'chart');
    assert.ok(chart.indexOf('<c:barChart>') < chart.indexOf('<c:lineChart>'));
    assert.ok(chart.indexOf('</c:lineChart>') < chart.indexOf('<c:catAx>'));
    assert.equal(child(chart, 'c:catAx'), 2);
    assert.equal(child(chart, 'c:valAx'), 2);
    assert.ok(chart.includes('<c:axId val="1003"/><c:axId val="1004"/></c:lineChart>'));
    assert.ok(chart.includes('<c:max val="100"/><c:min val="0"/>'));
    assert.ok(chart.includes('<c:axPos val="r"/>'));
    assert.ok(chart.includes('formatCode="0&quot;%&quot;"'));
    assert.ok(chart.includes('<c:dispBlanksAs val="gap"/>'));
    assert.ok(chart.includes('<a:t>Plan &amp; actual</a:t>'));
    assert.ok(chart.includes('<a:srgbClr val="93C5FD"/>'));
    assert.ok(chart.includes('<a:prstDash val="dash"/>'));
  });

  it('points at this sheet unless a reference names one, and caches the values with gaps', () => {
    assert.ok(chart.includes('<c:f>\u0001!$B$2:$D$2</c:f>'));
    assert.ok(chart.includes("<c:f>'Other'!$B$4:$D$4</c:f>"));
    assert.ok(chart.includes('<c:tx><c:v>Done</c:v></c:tx>'));
    // the line of 'Done' has one point of three
    const done = chart.slice(chart.indexOf('<c:v>Done</c:v>'), chart.indexOf('<c:v>Before</c:v>'));
    assert.ok(done.includes('<c:ptCount val="3"/><c:pt idx="0"><c:v>5</c:v></c:pt></c:numCache>'));
  });

  it('one axis pair without secondary series, text categories as strings', () => {
    const one = xlsxChart({ categories: { ref: '$A$2:$A$3', values: ['Jan', 'Feb'] }, series: [{ name: 'A', ref: '$B$2:$B$3', values: [1, 2], axis: 'secondary' }] });
    assertWellFormed(one.replaceAll('\u0001', "'S'"), 'chart');
    assert.equal(child(one, 'c:valAx'), 1);
    assert.ok(one.includes('<c:axId val="1001"/><c:axId val="1002"/></c:barChart>'));
    assert.ok(one.includes('<c:strRef><c:f>\u0001!$A$2:$A$3</c:f><c:strCache><c:ptCount val="2"/><c:pt idx="0"><c:v>Jan</c:v>'));
    assert.ok(one.includes('<c:autoTitleDeleted val="1"/>'));
  });
});

describe('writeXlsx charts', () => {
  const xml = xlsxChart({ categories: { ref: '$A$1:$C$1', values: [1, 2, 3] }, series: [{ name: 'S', ref: '$A$2:$C$2', values: [4, 5, 6] }] });

  it('adds drawing and chart parts, numbered across the workbook, with relationships and content types', async () => {
    const rows = [[1, 2, 3], [4, 5, 6]];
    const f = await files(
      await writeXlsx([
        { name: 'Data', rows, page: { paper: 'A4' }, charts: [{ from: [0, 3], to: [6, 18], xml }] },
        { name: 'Plain', rows },
        { name: "data's", rows, charts: [{ from: [1, 4], to: [7, 20], xml }, { from: [1, 22], to: [7, 40], xml }] },
      ])
    );
    for (const [name, text] of f) if (/\.(xml|rels)$/.test(name)) assertWellFormed(text, name);
    for (const p of ['xl/drawings/drawing1.xml', 'xl/drawings/drawing2.xml', 'xl/charts/chart1.xml', 'xl/charts/chart2.xml', 'xl/charts/chart3.xml']) assert.ok(f.has(p), p);
    assert.ok(!f.has('xl/worksheets/_rels/sheet2.xml.rels'));
    assert.ok(!f.get('xl/worksheets/sheet2.xml').includes('<drawing'));

    // sheet -> drawing -> charts
    const sheet1 = f.get('xl/worksheets/sheet1.xml');
    assert.ok(sheet1.endsWith('<pageSetup paperSize="9"/><drawing r:id="rId1"/></worksheet>'));
    assert.ok(f.get('xl/worksheets/_rels/sheet1.xml.rels').includes('Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/drawing" Target="../drawings/drawing1.xml"'));
    assert.ok(f.get('xl/worksheets/_rels/sheet3.xml.rels').includes('Target="../drawings/drawing2.xml"'));
    const rels2 = f.get('xl/drawings/_rels/drawing2.xml.rels');
    assert.ok(rels2.includes('Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart2.xml"'));
    assert.ok(rels2.includes('Id="rId2" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/chart" Target="../charts/chart3.xml"'));
    const drawing2 = f.get('xl/drawings/drawing2.xml');
    assert.equal(child(drawing2, 'xdr:twoCellAnchor'), 2);
    assert.ok(drawing2.includes('<xdr:from><xdr:col>1</xdr:col><xdr:colOff>0</xdr:colOff><xdr:row>22</xdr:row>'));
    assert.ok(drawing2.includes('r:id="rId2"/>'));

    const types = f.get('[Content_Types].xml');
    assert.ok(types.includes('<Override PartName="/xl/drawings/drawing2.xml" ContentType="application/vnd.openxmlformats-officedocument.drawing+xml"/>'));
    assert.ok(types.includes('<Override PartName="/xl/charts/chart3.xml" ContentType="application/vnd.openxmlformats-officedocument.drawingml.chart+xml"/>'));

    // references to "this sheet" carry its final, quoted name
    assert.ok(f.get('xl/charts/chart1.xml').includes("<c:f>'Data'!$A$2:$C$2</c:f>"));
    assert.ok(f.get('xl/charts/chart3.xml').includes("<c:f>'data''s'!$A$2:$C$2</c:f>"));
  });

  it('a renamed sheet keeps its chart references right', async () => {
    const f = await files(await writeXlsx([{ name: 'A&B', rows: [[1]] }, { name: 'a&b', rows: [[1]], charts: [{ from: [0, 2], to: [4, 10], xml }] }]));
    assert.ok(f.get('xl/charts/chart1.xml').includes("<c:f>'a&amp;b (2)'!$A$2:$C$2</c:f>"));
  });

  it('a workbook without charts has no drawing parts', async () => {
    const f = await files(await writeXlsx([{ name: 'Data', rows: [[1]], page: { paper: 'A4' } }]));
    assert.deepEqual([...f.keys()].filter((n) => /drawing|chart|_rels\/sheet/.test(n)), []);
    assert.ok(!f.get('[Content_Types].xml').includes('drawing'));
    assert.ok(!f.get('xl/worksheets/sheet1.xml').includes('<drawing'));
  });
});

describe('scheduleXlsxSheet chart', () => {
  const texts = {
    no: 'No', name: 'Item', weight: 'Weight', value: 'Value', duration: 'Dur', period: (n) => `W${n}`,
    planPerPeriod: 'Plan', planCumulative: 'Plan cum', actualPerPeriod: 'Actual', actualCumulative: 'Actual cum', deviation: 'Dev',
  };
  const items = [
    { name: 'G', children: [{ name: 'A', weight: 40, start: '2027-01-04', end: '2027-01-17', progress: [25, 100] }] },
    { name: 'B', weight: 60, start: '2027-01-11', end: '2027-01-31', progress: [0, 10] },
  ];
  const layout = scheduleLayout(items);

  it('puts a chart under the table whose series point at the summary rows', async () => {
    const sheet = scheduleXlsxSheet(layout, { ...texts, sheetName: 'Kurva S', baseline: [30, 60, 90, 100], baselineCumulative: 'Before', notes: ['Behind'], chart: { title: 'Kurva S' } });
    const rowOf = (label) => sheet.rows.findIndex((r) => r[0]?.value === label) + 1;
    // G 7, A 8 + 9, B 10 + 11; Plan 12, Plan cum 13, Before 14, Actual 15, Actual cum 16, Dev 17, notes 19
    assert.deepEqual(['Plan', 'Plan cum', 'Before', 'Actual', 'Actual cum'].map(rowOf), [12, 13, 14, 15, 16]);
    const [ch] = sheet.charts;
    assert.deepEqual(ch.from, [5, 20]); // the first period column (F), under the notes
    assert.equal(ch.to[1], 40);

    const f = await files(await writeXlsx([sheet]));
    const xml = f.get('xl/charts/chart1.xml');
    assertWellFormed(xml, 'chart1.xml');
    const refs = [...xml.matchAll(/<c:f>([^<]*)<\/c:f>/g)].map((m) => m[1]);
    const S = "'Kurva S'";
    // per series: its name cell, the categories (period numbers, row 6), its values
    assert.deepEqual([...new Set(refs)].sort(), [
      `${S}!$A$12`, `${S}!$A$13`, `${S}!$A$14`, `${S}!$A$15`, `${S}!$A$16`,
      `${S}!$F$12:$I$12`, `${S}!$F$13:$I$13`, `${S}!$F$14:$I$14`, `${S}!$F$15:$I$15`, `${S}!$F$16:$I$16`, `${S}!$F$6:$I$6`,
    ].sort());
    assert.ok(xml.indexOf(`${S}!$F$12:$I$12`) < xml.indexOf('<c:lineChart>')); // plan per period is a column
    assert.ok(xml.indexOf(`${S}!$F$15:$I$15`) < xml.indexOf('<c:lineChart>'));
    assert.ok(xml.includes('<a:prstDash val="dash"/>')); // the earlier plan
    assert.ok(xml.includes('<a:t>Kurva S</a:t>'));
    // the actual stops at the last report: 2 cached points of 4
    const actualCum = xml.slice(xml.indexOf(`${S}!$F$16:$I$16`));
    assert.match(actualCum, /^[^<]*<\/c:f><c:numCache><c:formatCode>General<\/c:formatCode><c:ptCount val="4"\/><c:pt idx="0">.*?<c:pt idx="1">[^]*?<\/c:numCache>/);
    assert.ok(!actualCum.slice(0, actualCum.indexOf('</c:numCache>')).includes('idx="2"'));
    // the cells still read back
    const back = await readXlsx(await writeXlsx([sheet]));
    assert.equal(back.rows[12][6], layout.planCumulative[1]);
  });

  it('no chart unless asked, nor without periods', () => {
    assert.equal(scheduleXlsxSheet(layout, texts).charts, undefined);
    assert.equal(scheduleXlsxSheet(scheduleLayout([]), { ...texts, chart: true }).charts, undefined);
  });
});
