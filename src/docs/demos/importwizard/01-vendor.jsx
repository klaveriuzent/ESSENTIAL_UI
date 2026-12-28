/**
 * title: Impor master vendor
 * title.en: Importing vendor master data
 * description: Unggah file .xlsx atau .csv (seret ke kotak atau klik), atau unduh contoh file di bawah lalu unggah. Langkah Cocokkan kolom mencocokkan kolom file dengan kolom tujuan secara otomatis lewat nama header dan synonyms (mis. "Vendor Code" → Kode vendor), baris judul di atas tabel dilewati, dan kolom tujuan wajib yang belum dicocokkan disebut namanya serta menahan tombol Berikutnya. Langkah Periksa menampilkan setiap baris dengan sel bermasalah bertanda merah (format, wajib, opsi, duplikat untuk field unique, dan validate sendiri) yang bisa diperbaiki langsung; daftar masalah di bawah grid membawa Anda ke selnya, dan perbaikan tetap ada saat Kembali lalu Berikutnya. Langkah Impor merangkum pencocokan kolom dan jumlah baris (dengan tombol Ubah), lalu mengirim hanya baris tanpa masalah ke onImport; baris bermasalah bisa diunduh sebagai .xlsx beserta alasannya. resultExtra menambah langkah berikutnya, di sini tombol Lihat vendor. Setiap ganti langkah, fokus pindah ke judul langkah baru.
 * description.en: Upload an .xlsx or .csv file (drop it on the box or click), or download a sample file below and upload that. The Map columns step matches the file's columns to the fields automatically by header name and synonyms (e.g. "Vendor Code" → Vendor code), skips a title row above the table, and names the required fields that are still unmapped while it holds Next. The Review step shows every row with problem cells marked red (format, required, options, duplicates of unique fields, and your own validate) that can be fixed in place; the problem list under the grid takes you to each cell, and fixes stay after Back and Next. The Import step sums up the column mapping and the row counts (with Change buttons), then sends only the rows without problems to onImport; the rows with problems can be downloaded as .xlsx with their reasons. resultExtra adds next steps, here a View vendors button. On every step change the focus moves to the new step's heading.
 */
import { useState } from 'react';
import { Button, ConfigProvider, ImportWizard, Table, idID } from '@/components';
import { downloadBytes, writeXlsx } from '@klaveriuzent/essential-ui-core/xlsx/xlsx.js';
import { TEMPLATE_ROWS, VENDOR_FIELDS, sampleCsv, sampleSheetRows } from './_sample.js';

const rupiah = (v) => (typeof v === 'number' ? `Rp ${v.toLocaleString('id-ID')}` : '');

export default function Demo() {
  const [imported, setImported] = useState([]);

  const downloadSample = async () => downloadBytes(await writeXlsx([{ name: 'Vendor', rows: sampleSheetRows() }]), 'contoh-vendor.xlsx');
  const downloadCsv = () => downloadBytes(new TextEncoder().encode('﻿' + sampleCsv()), 'contoh-vendor.csv', 'text/csv;charset=utf-8');

  return (
    <div className="mx-auto grid max-w-5xl gap-4">
      <ConfigProvider locale={idID}>
        <ImportWizard
          fields={VENDOR_FIELDS}
          templateRows={TEMPLATE_ROWS}
          templateName="template-vendor"
          onImport={async (rows) => {
            // e.g. POST to the server; here a short wait stands in for it
            await new Promise((r) => setTimeout(r, 800));
            setImported((list) => [...list, ...rows]);
          }}
          resultExtra={(result) => (
            <Button type="primary" onClick={() => document.getElementById('vendor-imported')?.scrollIntoView({ block: 'nearest' })}>
              Lihat {result.imported} vendor
            </Button>
          )}
        />
      </ConfigProvider>
      <div className="flex flex-wrap items-center gap-2 border-t border-line pt-3 text-xs text-ink/65 dark:border-line-dark dark:text-ink-dark/65">
        Contoh file untuk dicoba:
        <Button size="small" onClick={downloadSample}>
          contoh-vendor.xlsx
        </Button>
        <Button size="small" onClick={downloadCsv}>
          contoh-vendor.csv
        </Button>
      </div>
      {imported.length > 0 && (
        <Table
          id="vendor-imported"
          size="small"
          pagination={false}
          rowKey="code"
          dataSource={imported}
          title={() => <span className="font-semibold">Vendor yang sudah diimpor ({imported.length})</span>}
          columns={[
            { title: 'Kode', dataIndex: 'code', width: 90 },
            { title: 'Nama', dataIndex: 'name' },
            { title: 'Kategori', dataIndex: 'category', width: 100 },
            { title: 'Limit kredit', dataIndex: 'limit', align: 'right', render: rupiah },
          ]}
        />
      )}
    </div>
  );
}
