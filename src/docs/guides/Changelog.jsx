/*
 * Changelog page: CHANGELOG.md of the repository, drawn with the library's own components. The file is
 * read at build time (Vite ?raw), so the page always shows what the file says.
 */
import { useMemo, useState } from 'react';
import { Button, Card, Col, Empty, ExternalLinkIcon, Input, Radio, Row, Statistic, Tag } from '@/components';
import changelogText from '../../../CHANGELOG.md?raw';
import { useLang } from '../i18n.jsx';
import { parseChangelog, inlineTokens } from './changelogParse.js';
import { A, C, H2, P } from './ui.jsx';

const RELEASES_URL = 'https://github.com/klaveriuzent/ESSENTIAL_UI/releases';
const releases = parseChangelog(changelogText);

const TYPE_COLOR = { Upgrading: 'error', Added: 'success', Security: 'error', Changed: 'processing', Fixed: 'warning', Deprecated: 'default', Removed: 'default' };
const TYPE_LABEL = {
  Upgrading: { id: 'Panduan upgrade', en: 'Upgrading' },
  Added: { id: 'Ditambahkan', en: 'Added' },
  Security: { id: 'Keamanan', en: 'Security' },
  Changed: { id: 'Diubah', en: 'Changed' },
  Fixed: { id: 'Diperbaiki', en: 'Fixed' },
  Deprecated: { id: 'Usang', en: 'Deprecated' },
  Removed: { id: 'Dihapus', en: 'Removed' },
  'Known issues': { id: 'Masalah yang diketahui', en: 'Known issues' },
};

const TEXT = {
  latest: { id: 'Versi terbaru', en: 'Latest version' },
  released: { id: 'Dirilis', en: 'Released' },
  versions: { id: 'Jumlah versi', en: 'Versions' },
  changes: { id: 'Total perubahan', en: 'Changes' },
  all: { id: 'Semua', en: 'All' },
  search: { id: 'Cari perubahan, mis. Table atau keamanan', en: 'Search changes, e.g. Table or security' },
  searchLabel: { id: 'Cari di catatan perubahan', en: 'Search the changelog' },
  filterLabel: { id: 'Jenis perubahan', en: 'Kind of change' },
  release: { id: 'Halaman rilis', en: 'Release page' },
  allReleases: { id: 'Semua rilis di GitHub', en: 'All releases on GitHub' },
  unreleased: { id: 'Belum dirilis', en: 'Unreleased' },
  latestTag: { id: 'Terbaru', en: 'Latest' },
  none: { id: 'Tidak ada perubahan yang cocok.', en: 'No change matches.' },
  count: { id: (n) => `${n} perubahan`, en: (n) => `${n} ${n === 1 ? 'change' : 'changes'}` },
};

/** One changelog item with its inline markdown (code, bold, links) as elements. */
function Item({ text }) {
  return inlineTokens(text).map((t, i) => {
    if (t.kind === 'code') return <C key={i}>{t.text}</C>;
    if (t.kind === 'bold') return <strong key={i}>{t.text}</strong>;
    if (t.kind === 'link') return <A key={i} href={t.href}>{t.text}</A>;
    return <span key={i}>{t.text}</span>;
  });
}

const formatDate = (iso, lang) => (iso ? new Date(`${iso}T00:00:00`).toLocaleDateString(lang === 'id' ? 'id-ID' : 'en-GB', { day: 'numeric', month: 'long', year: 'numeric' }) : '');

export default function Changelog() {
  const { lang, t } = useLang();
  const [type, setType] = useState('all');
  const [query, setQuery] = useState('');

  const types = useMemo(() => [...new Set(releases.flatMap((r) => r.sections.map((s) => s.type)))], []);
  const published = releases.filter((r) => r.date);
  const latest = published[0];
  const total = releases.reduce((n, r) => n + r.sections.reduce((m, s) => m + s.items.length, 0), 0);

  const q = query.trim().toLowerCase();
  const shown = releases
    .map((r) => ({
      ...r,
      sections: r.sections
        .filter((s) => type === 'all' || s.type === type)
        .map((s) => ({ ...s, items: q ? s.items.filter((i) => i.toLowerCase().includes(q)) : s.items }))
        .filter((s) => s.items.length > 0),
    }))
    .filter((r) => r.sections.length > 0);

  return (
    <>
      <Row gutter={[16, 16]} className="mb-6">
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic title={t(TEXT.latest)} value={latest ? `v${latest.version}` : '-'} />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic title={t(TEXT.released)} value={latest ? formatDate(latest.date, lang) : '-'} valueStyle={{ fontSize: '1.125rem' }} />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic title={t(TEXT.versions)} value={published.length} />
          </Card>
        </Col>
        <Col xs={12} md={6}>
          <Card size="small">
            <Statistic title={t(TEXT.changes)} value={total} />
          </Card>
        </Col>
      </Row>

      <div className="mb-6 flex flex-wrap items-center gap-3">
        <Radio.Group
          aria-label={t(TEXT.filterLabel)}
          optionType="button"
          value={type}
          onChange={(e) => setType(e.target.value)}
          options={[{ value: 'all', label: t(TEXT.all) }, ...types.map((ty) => ({ value: ty, label: TYPE_LABEL[ty] ? t(TYPE_LABEL[ty]) : ty }))]}
        />
        <Input.Search className="w-full sm:w-72" allowClear placeholder={t(TEXT.search)} aria-label={t(TEXT.searchLabel)} value={query} onChange={(e) => setQuery(e.target.value)} />
        <Button type="link" href={RELEASES_URL} target="_blank" icon={<ExternalLinkIcon />} className="sm:ml-auto">
          {t(TEXT.allReleases)}
        </Button>
      </div>

      {shown.length === 0 ? (
        <Empty description={t(TEXT.none)} />
      ) : (
        <div className="space-y-5">
          {shown.map((r) => {
            const count = r.sections.reduce((n, s) => n + s.items.length, 0);
            const isLatest = latest && r.version === latest.version;
            return (
              <Card
                key={r.version}
                variant={isLatest ? 'accent' : 'outlined'}
                title={
                  <span id={`v${r.version}`} className="flex flex-wrap items-center gap-2">
                    {/* a numbered version without a date: raised in package.json, not released yet */}
                    <span className="text-lg">{/^\d/.test(r.version) ? `v${r.version}` : t(TEXT.unreleased)}</span>
                    {!r.date && /^\d/.test(r.version) && <Tag color="warning">{t(TEXT.unreleased)}</Tag>}
                    {isLatest && <Tag color="processing">{t(TEXT.latestTag)}</Tag>}
                    {r.date && <span className="text-sm font-normal text-ink/65 dark:text-ink-dark/65">{formatDate(r.date, lang)}</span>}
                    <span className="text-sm font-normal text-ink/65 dark:text-ink-dark/65">· {TEXT.count[lang === 'id' ? 'id' : 'en'](count)}</span>
                  </span>
                }
                extra={
                  r.date && (
                    <Button size="small" href={`${RELEASES_URL}/tag/v${r.version}`} target="_blank" icon={<ExternalLinkIcon />}>
                      {t(TEXT.release)}
                    </Button>
                  )
                }
              >
                {r.sections.map((s) => (
                  <section key={s.type} className="mb-4 last:mb-0">
                    <Tag color={TYPE_COLOR[s.type] ?? 'default'} className="mb-2">
                      {TYPE_LABEL[s.type] ? t(TYPE_LABEL[s.type]) : s.type}
                    </Tag>
                    <ul className="list-disc space-y-1.5 pl-5 text-sm leading-relaxed text-gray-700 dark:text-gray-300">
                      {s.items.map((item, i) => (
                        <li key={i}>
                          <Item text={item} />
                        </li>
                      ))}
                    </ul>
                  </section>
                ))}
              </Card>
            );
          })}
        </div>
      )}

      <H2>{lang === 'id' ? 'Tentang penomoran versi' : 'About version numbers'}</H2>
      <P>
        {lang === 'id' ? (
          <>
            Versi mengikuti <A href="https://semver.org/">Semantic Versioning</A>. Selama masih <C>0.x</C>, versi minor (mis. 0.2 ke 0.3) boleh membawa perubahan yang
            perlu disesuaikan; bagian <b>Panduan upgrade</b>, <b>Diubah</b>, dan <b>Keamanan</b> menjelaskannya. Semua paket (React, core, Web Components, Blazor) selalu memakai nomor versi yang sama.
          </>
        ) : (
          <>
            Versions follow <A href="https://semver.org/">Semantic Versioning</A>. While still <C>0.x</C>, a minor version (e.g. 0.2 to 0.3) may bring changes you need to
            adapt to; the <b>Upgrading</b>, <b>Changed</b> and <b>Security</b> sections explain them. All packages (React, core, Web Components, Blazor) always share one version number.
          </>
        )}
      </P>
    </>
  );
}
