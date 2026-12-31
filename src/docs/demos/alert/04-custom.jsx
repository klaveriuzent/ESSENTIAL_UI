/**
 * title: Atur tampilan per bagian
 * title.en: Style each part
 * description: classNames dan styles mengatur bagian di dalam pesan (root, box, icon, content, message, description, action, close). Class Anda menang atas class bawaan untuk properti yang sama, misalnya rounded-none menggantikan sudut bulat bawaan. closeIcon={false} menyembunyikan tombol tutup walau closable diisi, misalnya saat closable datang dari pengaturan bersama.
 * description.en: classNames and styles style the parts inside the message (root, box, icon, content, message, description, action, close). Your classes win over the built-in ones for the same property, e.g. rounded-none replaces the built-in rounded corners. closeIcon={false} hides the close button even when closable is set, e.g. when closable comes from shared settings.
 */
import { Alert, Button, Space } from '@/components';

export default function Demo() {
  return (
    <Space direction="vertical" className="w-full">
      <Alert
        type="warning"
        showIcon
        message="Anggaran hampir habis"
        description="Anggaran departemen untuk toner printer sudah terpakai 92%. Permintaan baru perlu persetujuan keuangan."
        action={<Button size="small">Lihat anggaran</Button>}
        closable
        classNames={{ box: 'rounded-none border-l-8', message: 'text-lg', action: 'self-center' }}
        styles={{ description: { maxWidth: 480 } }}
      />
      <Alert
        type="success"
        variant="soft"
        showIcon
        message="PO-0451 helm keselamatan sudah dikirim ke CV Beta Mandiri"
        closable
        closeIcon={false}
        classNames={{ box: 'rounded-full px-6', icon: 'text-success-strong' }}
      />
    </Space>
  );
}
