// Sample attachments made in the browser (a PDF, a picture, a CSV and a spreadsheet), so the demos need
// no files on a server. In an app the url is simply the address of the uploaded file.

/** A one-page PDF with a few lines of text. */
function pdf(lines) {
  const text = lines.map((l, i) => `BT /F1 ${i === 0 ? 18 : 11} Tf 56 ${780 - i * 22} Td (${l.replace(/[()\\]/g, '\\$&')}) Tj ET`).join('\n');
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R >>',
    '<< /Type /Pages /Kids [3 0 R] /Count 1 >>',
    '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R >> >> >>',
    `<< /Length ${text.length} >>\nstream\n${text}\nendstream`,
    '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>',
  ];
  let out = '%PDF-1.4\n';
  const offsets = objects.map((o, i) => {
    const at = out.length;
    out += `${i + 1} 0 obj\n${o}\nendobj\n`;
    return at;
  });
  const xref = out.length;
  out += `xref\n0 ${objects.length + 1}\n0000000000 65535 f \n${offsets.map((o) => `${String(o).padStart(10, '0')} 00000 n \n`).join('')}`;
  out += `trailer\n<< /Size ${objects.length + 1} /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  return new Blob([out], { type: 'application/pdf' });
}

/** A picture of a signed delivery note (an SVG file, so it needs no canvas). */
function picture() {
  const rows = [
    ['Kertas A4 80 gr', '20 rim'],
    ['Map plastik', '50 pcs'],
    ['Tinta printer hitam', '6 botol'],
    ['Ordner', '12 pcs'],
  ];
  const lines = rows
    .map(([a, b], i) => `<text x="80" y="${200 + i * 44}">${a}</text><text x="620" y="${200 + i * 44}">${b}</text><line x1="80" x2="760" y1="${212 + i * 44}" y2="${212 + i * 44}" stroke="#d1d5db"/>`)
    .join('');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="900" height="640" viewBox="0 0 900 640">
<rect width="900" height="640" fill="#e7e2d6"/>
<g transform="rotate(-1.7 450 320)" font-family="Helvetica, Arial, sans-serif" font-size="20" fill="#1f2937">
<rect x="70" y="50" width="760" height="540" fill="#fffdf7" style="filter:drop-shadow(0 6px 12px rgba(0,0,0,.25))"/>
<text x="110" y="120" font-size="30" font-weight="bold">SURAT JALAN  SJ-2026-0418</text>
<g transform="translate(30 0)">${lines}</g>
<text x="570" y="460">Diterima oleh:</text>
<path d="M580 530 C620 480 650 560 690 500 S740 550 780 510" fill="none" stroke="#1d4ed8" stroke-width="3"/>
</g></svg>`;
  return Promise.resolve(new Blob([svg], { type: 'image/svg+xml' }));
}

let made;
/** The sample files, made once. */
export function sampleFiles() {
  made ??= picture().then((scan) => {
    const po = pdf(['Purchase Order PO-2026-0418', 'Vendor: CV Sinar Abadi', 'Kertas A4 80 gr        20 rim     Rp 1.100.000', 'Map plastik            50 pcs     Rp   250.000', 'Tinta printer hitam     6 botol   Rp   540.000', 'Total                             Rp 1.890.000']);
    const csv = new Blob(['barang,qty,harga\nKertas A4 80 gr,20,55000\nMap plastik,50,5000\nTinta printer hitam,6,90000\n'], { type: 'text/csv' });
    const xlsx = new Blob([new Uint8Array(2048)], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
    return [
      { key: 'po', name: 'PO-2026-0418.pdf', url: URL.createObjectURL(po), type: 'pdf', size: po.size },
      { key: 'sj', name: 'Surat jalan (scan).svg', url: URL.createObjectURL(scan), type: 'image', size: scan.size, alt: 'Surat jalan SJ-2026-0418 berisi daftar barang, sudah ditandatangani penerima' },
      { key: 'csv', name: 'Rincian barang.csv', url: URL.createObjectURL(csv), type: 'text', size: csv.size },
      { key: 'xlsx', name: 'Perbandingan harga.xlsx', url: URL.createObjectURL(xlsx), size: 48_300 },
    ];
  });
  return made;
}
