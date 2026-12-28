/**
 * title: Konfirmasi cepat (Modal.confirm)
 * title.en: Quick confirmation (Modal.confirm)
 * description: Modal.confirm, info, success, warning, dan error membuka dialog tanpa perlu state open. Bila onOk mengembalikan Promise, tombol OK berputar sampai selesai; Promise yang gagal membiarkan dialog tetap terbuka dan menampilkan pesan error-nya di dalam dialog. Coba "Confirm (fails)".
 * description.en: Modal.confirm, info, success, warning, and error open a dialog without any open state. When onOk returns a Promise, the OK button spins until it settles; a rejected Promise keeps the dialog open and shows its error message inside. Try "Confirm (fails)".
 */
import { Button, Modal } from '@/components';

export default function Demo() {
  const confirmDelete = () =>
    Modal.confirm({
      title: 'Delete PO-2026-0012?',
      content: 'This cannot be undone.',
      okText: 'Delete',
      okButtonDanger: true,
      onOk: () => new Promise((resolve) => setTimeout(resolve, 1200)),
    });

  const confirmSend = () =>
    Modal.confirm({
      title: 'Send PO-2026-0012 to the vendor?',
      content: 'The vendor receives the order by email.',
      okText: 'Send order',
      onOk: () => new Promise((_, reject) => setTimeout(() => reject(new Error('The mail server did not answer. Try again in a moment.')), 1200)),
    });

  return (
    <div className="flex flex-wrap gap-2">
      <Button danger onClick={confirmDelete}>
        Confirm (async)
      </Button>
      <Button onClick={confirmSend}>Confirm (fails)</Button>
      <Button onClick={() => Modal.info({ title: 'Info', content: 'Approval runs every hour.' })}>Info</Button>
      <Button onClick={() => Modal.success({ title: 'Saved', content: 'The purchase request has been submitted.' })}>Success</Button>
      <Button onClick={() => Modal.warning({ title: 'Budget almost used', content: '92% of the budget for this month is used.' })}>
        Warning
      </Button>
      <Button onClick={() => Modal.error({ title: 'Failed', content: 'The vendor email could not be sent.' })}>Error</Button>
    </div>
  );
}
