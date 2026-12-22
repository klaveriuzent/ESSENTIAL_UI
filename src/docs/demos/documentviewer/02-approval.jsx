/**
 * title: Di samping form persetujuan
 * title.en: Next to an approval form
 * description: Dengan Splitter, lampiran tampil di samping form sehingga approver bisa memeriksa dokumen tanpa pindah halaman. onChange memberi tahu berkas mana yang sedang dibuka.
 * description.en: With a Splitter the attachments show next to the form, so the approver can check the documents without leaving the page. onChange tells which file is open.
 */
import { useEffect, useState } from 'react';
import { Button, Descriptions, DocumentViewer, Input, Space, Splitter, Tag, message } from '@/components';
import { sampleFiles } from './_files.js';

export default function Demo() {
  const [files, setFiles] = useState([]);
  const [active, setActive] = useState('po');
  useEffect(() => {
    sampleFiles().then(setFiles);
  }, []);
  return (
    <Splitter className="h-[460px] rounded-lg border border-line dark:border-line-dark">
      <Splitter.Panel defaultSize="32%" min="26%" max="45%">
        <div className="flex h-full flex-col gap-4 overflow-auto p-4">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-semibold">PO-2026-0418</span>
            <Tag color="warning">Menunggu persetujuan</Tag>
          </div>
          <Descriptions
            column={1}
            size="small"
            items={[
              { key: 'v', label: 'Vendor', children: 'CV Sinar Abadi' },
              { key: 't', label: 'Total', children: 'Rp 1.890.000' },
              { key: 'r', label: 'Peminta', children: 'Bagian Umum' },
            ]}
          />
          <Input.TextArea rows={3} placeholder="Catatan untuk peminta (opsional)" aria-label="Catatan" />
          <Space wrap>
            <Button type="primary" onClick={() => message.success('PO disetujui')}>
              Setujui
            </Button>
            <Button danger onClick={() => message.info('PO dikembalikan')}>
              Kembalikan
            </Button>
          </Space>
        </div>
      </Splitter.Panel>
      <Splitter.Panel min="55%">
        <DocumentViewer
          files={files}
          activeKey={active}
          onChange={setActive}
          height="100%"
          bordered={false}
          toolbar={{ fullscreen: false }}
        />
      </Splitter.Panel>
    </Splitter>
  );
}
