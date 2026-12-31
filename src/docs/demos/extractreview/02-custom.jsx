/**
 * title: Atur tampilan baris field
 * title.en: Style the field rows
 * description: classNames dan styles mengatur bagian layar periksa (preview, box, panel, header, field, value, actions, footer, ...). fieldRender menggambar ulang isi baris field, di sini label di atas dan nilai besar dengan lencana keyakinan; tombol Terima / Ubah / Tolak dan kotak ubah tetap ada dan tetap jalan.
 * description.en: classNames and styles style the review screen's parts (preview, box, panel, header, field, value, actions, footer, ...). fieldRender redraws a field row's content, here the label on top and a large value with a confidence badge; the Accept / Edit / Reject buttons and the edit box stay and keep working.
 */
import { ExtractReview, Tag } from '@/components';
import { EXTRACTED, ID_TEXTS, QUOTATION_SRC } from './_quotation.js';

const TONE = { high: 'success', medium: 'warning', low: 'error' };

export default function Demo() {
  return (
    <ExtractReview
      document={{ src: QUOTATION_SRC, alt: 'Surat penawaran' }}
      fields={EXTRACTED}
      previewHeight={460}
      locale={ID_TEXTS}
      onSubmit={() => {}}
      classNames={{
        preview: 'rounded-xl',
        panel: 'rounded-xl',
        field: 'py-3',
        box: 'rounded-md',
      }}
      styles={{ header: { background: 'color-mix(in srgb, var(--color-primary) 6%, transparent)' } }}
      fieldRender={(f, { decision, level, value }) => (
        <div className="grid gap-1">
          <div className="flex items-center gap-2 text-xs text-ink/65 dark:text-ink-dark/65">
            {f.label}
            <Tag color={TONE[level]}>
              {Math.round((f.confidence ?? 0) * 100)}%
              {/* the color alone says nothing to a screen reader */}
              <span className="sr-only"> {ID_TEXTS.level[level]}</span>
            </Tag>
          </div>
          <div className={decision.status === 'rejected' ? 'text-base font-semibold line-through opacity-60' : 'text-base font-semibold'}>{value == null || value === '' ? '—' : String(f.render ? f.render(value) : value)}</div>
        </div>
      )}
    />
  );
}
