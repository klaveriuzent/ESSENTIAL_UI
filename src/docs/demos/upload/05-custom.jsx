/**
 * title: Atur tampilan dan baris file sendiri
 * title.en: Custom look and your own file row
 * description: classNames dan styles mengatur bagian upload: root, trigger, list, item, item-icon, item-name, item-actions, item-action, progress, notice (pesan file ditolak / Urungkan). showUploadList={{ showRemoveIcon: false }} menyembunyikan tombol hapus. itemRender(originNode, file, fileList, actions) membuat baris sendiri; originNode adalah baris bawaan dan actions.remove menghapus file (actions.retry mengunggah ulang file yang gagal).
 * description.en: classNames and styles style the upload parts: root, trigger, list, item, item-icon, item-name, item-actions, item-action, progress, notice (refused files / Undo message). showUploadList={{ showRemoveIcon: false }} hides the remove button. itemRender(originNode, file, fileList, actions) makes your own row; originNode is the built-in row and actions.remove removes the file (actions.retry sends a failed file again).
 */
import { Button, Tag, Upload, UploadIcon } from '@/components';
import { fakeRequest } from './_fakeRequest.js';

const files = [
  { uid: 'c1', name: 'quotation-PT-Alfa-Jaya.pdf', status: 'done', url: '#' },
  { uid: 'c2', name: 'delivery-note-CV-Beta-Mandiri.pdf', status: 'done', url: '#' },
];

export default function Demo() {
  return (
    <div className="grid max-w-3xl grid-cols-1 gap-6 md:grid-cols-2">
      <Upload
        customRequest={fakeRequest}
        defaultFileList={files}
        showUploadList={{ showRemoveIcon: false }}
        classNames={{ item: 'rounded-none border-x-0 border-t-0', 'item-icon': 'bg-success/10 text-success-strong', 'item-name': 'font-medium' }}
      >
        <Button icon={<UploadIcon />}>Lampirkan (tidak bisa dihapus)</Button>
      </Upload>
      <Upload
        customRequest={fakeRequest}
        defaultFileList={files}
        itemRender={(originNode, file, fileList, actions) => (
          <div className="flex items-center gap-2">
            <Tag>{fileList.indexOf(file) + 1}</Tag>
            <div className="min-w-0 flex-1">{originNode}</div>
            <Button size="small" type="text" danger onClick={actions.remove}>
              Hapus
            </Button>
          </div>
        )}
      >
        <Button icon={<UploadIcon />}>Lampirkan</Button>
      </Upload>
    </div>
  );
}
