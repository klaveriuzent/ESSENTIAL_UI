import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { dayNumber, ganttTaskText, isLate, normalizeTasks } from '@klaveriuzent/essential-ui-core/Chart/ganttUtils.js';

const id = {
  start: 'Mulai',
  end: 'Selesai',
  duration: (n) => `${n} hari`,
  progress: 'Progres',
  milestone: 'Milestone',
  after: 'Setelah',
  late: 'Terlambat',
  hiddenIn: (g) => `tersembunyi di grup ${g}`,
};
const fmt = new Intl.DateTimeFormat('id-ID', { timeZone: 'UTC', day: 'numeric', month: 'short', year: 'numeric' });
const date = (d) => fmt.format(new Date(d * 86400000));

describe('gantt late tasks', () => {
  const [bar, ms, done, none] = normalizeTasks([
    { id: 'a', start: '2026-12-01', end: '2026-12-03', progress: 0.5 },
    { id: 'm', start: '2026-12-02', milestone: true, progress: 0 },
    { id: 'd', start: '2026-12-01', end: '2026-12-03', progress: 1 },
    { id: 'n', start: '2026-12-01', end: '2026-12-03' },
  ]);
  it('is late only after the last day while unfinished', () => {
    assert.equal(isLate(bar, dayNumber('2026-12-03')), false); // still the last day
    assert.equal(isLate(bar, dayNumber('2026-12-04')), true);
    assert.equal(isLate(ms, dayNumber('2026-12-02')), false);
    assert.equal(isLate(ms, dayNumber('2026-12-03')), true);
    assert.equal(isLate(done, dayNumber('2027-01-01')), false);
    assert.equal(isLate(none, dayNumber('2027-01-01')), false); // no progress: unknown
    assert.equal(isLate(bar, null), false);
  });
});

describe('gantt task text', () => {
  it('reads a task with dates, length, progress and what it follows', () => {
    const [rfq, ev] = normalizeTasks([
      { id: 'rfq', name: 'RFQ ke 4 vendor', start: '2026-12-01', end: '2026-12-08', progress: 0.8 },
      { id: 'eval', name: 'Evaluasi penawaran', start: '2026-12-09', end: '2026-12-15', progress: 0.2, dependencies: ['rfq'] },
    ]);
    const text = ganttTaskText(ev, { locale: id, date, lang: 'id', today: dayNumber('2026-12-04'), dependency: (k) => (k === 'rfq' ? { name: rfq.name } : null) });
    assert.equal(text, 'Evaluasi penawaran, mulai 9 Des 2026, selesai 15 Des 2026, 7 hari, progres 20%, setelah RFQ ke 4 vendor');
  });
  it('reads milestones, late tasks, hidden and unknown dependencies', () => {
    const [ms] = normalizeTasks([{ id: 'po', name: 'PO terbit', start: '2026-12-02', milestone: true, progress: 0, dependencies: ['win', 'gone'] }]);
    const text = ganttTaskText(ms, { locale: id, date, lang: 'id', today: dayNumber('2026-12-10'), dependency: (k) => (k === 'win' ? { name: 'Penetapan pemenang', hiddenIn: 'Tender' } : null) });
    assert.equal(text, 'PO terbit, milestone 2 Des 2026, progres 0%, terlambat, setelah Penetapan pemenang (tersembunyi di grup Tender), gone');
  });
});
