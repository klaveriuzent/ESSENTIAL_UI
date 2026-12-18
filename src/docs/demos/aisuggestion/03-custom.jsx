/**
 * title: Atur tampilan saran
 * title.en: Style the suggestions
 * description: classNames dan styles mengatur bagian saran (root, icon, label, value, confidence, actions, accept, why, dismiss, ...) dan AISuggestion.Group (header, title, toolbar, list, item, item-title, value, ...). itemRender di Group menggambar isi satu baris sendiri: origin adalah isi bawaannya, accept() dan dismiss() memutuskan item itu. Setiap bagian bertanda data-slot (ai-suggestion-value, ai-suggestion-group-item, ...).
 * description.en: classNames and styles style the parts of a suggestion (root, icon, label, value, confidence, actions, accept, why, dismiss, ...) and of AISuggestion.Group (header, title, toolbar, list, item, item-title, value, ...). itemRender on Group draws one row's content yourself: origin is the built-in content, accept() and dismiss() decide that item. Every part carries data-slot (ai-suggestion-value, ai-suggestion-group-item, ...).
 */
import { AISuggestion, Button, Input, message } from '@/components';

const items = [
  { key: 'cc', title: 'Cost center', value: 'CC-4100 Operasional', confidence: 0.92 },
  { key: 'gl', title: 'Akun GL', value: '6120 Perlengkapan kantor', confidence: 0.81 },
  { key: 'vendor', title: 'Vendor', value: 'CV Beta Mandiri', current: 'PT Alfa Jaya', confidence: 0.66 },
];

export default function Demo() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <div className="space-y-3">
        <Input placeholder="Nama barang" defaultValue="Helm" />
        <AISuggestion
          value="Helm keselamatan"
          confidence={0.88}
          reason="Sering dipakai di PR gudang"
          onAccept={(v) => message.success(`Diterima: ${v}`)}
          classNames={{ label: 'font-semibold text-primary dark:text-primary-light', value: 'rounded bg-primary/10 px-1.5', accept: 'bg-primary text-white hover:bg-primary-strong dark:text-white' }}
        />
        <AISuggestion
          variant="callout"
          value="Rp 1.150.000"
          current="Rp 1.250.000"
          reason="Harga terakhir untuk kursi kantor dari vendor yang sama."
          className="rounded-none border-y-0 border-r-0 border-l-4"
          styles={{ title: { textTransform: 'uppercase', letterSpacing: '0.04em' } }}
        />
      </div>
      <AISuggestion.Group
        items={items}
        title="Saran pengisian PR"
        classNames={{ header: 'bg-transparent', item: 'py-3', 'item-title': 'font-medium text-ink dark:text-ink-dark' }}
        itemRender={(item, { origin, accept }) =>
          item.confidence < 0.7 ? (
            <>
              {origin}
              <span className="w-full text-xs text-amber-700 dark:text-warning">
                Keyakinan rendah, periksa dulu.{' '}
                <Button type="link" size="small" onClick={accept}>
                  Tetap terima
                </Button>
              </span>
            </>
          ) : (
            origin
          )
        }
      />
    </div>
  );
}
