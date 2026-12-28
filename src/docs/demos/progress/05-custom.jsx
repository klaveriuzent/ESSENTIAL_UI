/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian progres (root, rail = latar bar, track = bagian terisi, success, step, text). strokeWidth mengatur tebal: tinggi bar dalam px, atau tebal cincin pada lingkaran.
 * description.en: classNames and styles style the parts of the progress (root, rail = the bar background, track = the filled part, success, step, text). strokeWidth sets the thickness: the bar height in px, or the ring thickness on a circle.
 */
import { Progress, Space } from '@/components';

export default function Demo() {
  return (
    <Space direction="vertical" className="w-full">
      <Progress percent={64} strokeWidth={14} classNames={{ rail: 'rounded-sm', track: 'rounded-sm', text: 'text-primary' }} aria-label="Anggaran terpakai" />
      <Progress percent={50} steps={6} strokeWidth={12} classNames={{ step: 'rounded-full' }} aria-label="Tahap persetujuan" />
      <Space>
        <Progress type="circle" percent={75} strokeWidth={4} size={96} styles={{ text: { fontWeight: 700 } }} aria-label="Barang diterima" />
        <Progress type="dashboard" percent={40} strokeWidth={14} size={96} strokeColor={{ from: '#0ea5e9', to: '#6366f1' }} aria-label="Faktur dibayar" />
      </Space>
    </Space>
  );
}
