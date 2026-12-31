/**
 * title: Status dan bagian sendiri
 * title.en: Statuses and own parts
 * description: statusMap memberi label dan warna per kunci status, jadi cukup isi status dan tag yang cocok tampil sendiri (statusTag tetap menang bila diisi). classNames dan styles mengatur bagian header (type, number, status, title, actions, meta, meta-label, meta-value, body, ...).
 * description.en: statusMap gives a label and color per status key, so setting status is enough and the matching tag shows by itself (statusTag still wins when given). classNames and styles style the header parts (type, number, status, title, actions, meta, meta-label, meta-value, body, ...).
 */
import { useState } from 'react';
import { DocumentHeader, Radio } from '@/components';

const statusMap = {
  draft: { label: 'Draf', color: 'default' },
  submitted: { label: 'Menunggu approval', color: 'processing' },
  approved: { label: 'Disetujui', color: 'success' },
};

export default function Demo() {
  const [status, setStatus] = useState('submitted');
  return (
    <div className="grid gap-3">
      <Radio.Group aria-label="Status" optionType="button" value={status} onChange={(e) => setStatus(e.target.value)} options={Object.entries(statusMap).map(([value, s]) => ({ value, label: s.label }))} />
      <DocumentHeader
        type="Purchase Order"
        number="PO-2026-000451"
        title="Helm keselamatan 40 unit"
        status={status}
        statusMap={statusMap}
        meta={[
          { label: 'Vendor', value: 'PT Alfa Jaya' },
          { label: 'Nilai', value: 'Rp 7.200.000' },
          { label: 'Dibuat', value: '2 Des 2026' },
        ]}
        actions={[
          { key: 'submit', label: 'Ajukan', type: 'primary', statuses: ['draft'] },
          { key: 'approve', label: 'Setujui', type: 'primary', statuses: ['submitted'] },
          { key: 'print', label: 'Cetak' },
        ]}
        className="rounded-lg border"
        classNames={{ type: 'text-primary', number: 'text-2xl', meta: 'gap-x-10', 'meta-value': 'text-base' }}
        styles={{ 'meta-label': { letterSpacing: '0.04em' } }}
      />
    </div>
  );
}
