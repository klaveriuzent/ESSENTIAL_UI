<div align="center">

# ESSENTIAL UI

**Library UI untuk aplikasi bisnis internal: dashboard, master data, form transaksi, approval, dan laporan.**
React, Web Components, Vue, dan Blazor, dengan tampilan dan nama komponen yang sama.

**Bahasa Indonesia** · [English](README.en.md)

### [📘 Buka dokumentasi online →](https://klaveriuzent.github.io/ESSENTIAL_UI/)

[![Dokumentasi](https://img.shields.io/badge/Dokumentasi-buka%20situs-0d6efd?style=for-the-badge&logo=readthedocs&logoColor=white)](https://klaveriuzent.github.io/ESSENTIAL_UI/)
[![Framework & Paket](https://img.shields.io/badge/Framework%20%26%20Paket-pilih%20paket-198754?style=for-the-badge)](https://klaveriuzent.github.io/ESSENTIAL_UI/#/frameworks)
[![Catatan perubahan](https://img.shields.io/badge/Catatan%20perubahan-lihat-6f42c1?style=for-the-badge)](https://klaveriuzent.github.io/ESSENTIAL_UI/#/changelog)

[![CI](https://github.com/klaveriuzent/ESSENTIAL_UI/actions/workflows/ci.yml/badge.svg)](https://github.com/klaveriuzent/ESSENTIAL_UI/actions/workflows/ci.yml)
[![Docs site](https://github.com/klaveriuzent/ESSENTIAL_UI/actions/workflows/pages.yml/badge.svg)](https://github.com/klaveriuzent/ESSENTIAL_UI/actions/workflows/pages.yml)
[![Rilis](https://img.shields.io/github/v/release/klaveriuzent/ESSENTIAL_UI?label=rilis&color=0d6efd)](https://github.com/klaveriuzent/ESSENTIAL_UI/releases)
[![Lisensi](https://img.shields.io/github/license/klaveriuzent/ESSENTIAL_UI?label=lisensi)](LICENSE)

[![Commit terakhir](https://img.shields.io/github/last-commit/klaveriuzent/ESSENTIAL_UI?label=commit%20terakhir)](https://github.com/klaveriuzent/ESSENTIAL_UI/commits/main)
[![Aktivitas commit](https://img.shields.io/github/commit-activity/m/klaveriuzent/ESSENTIAL_UI?label=commit%2Fbulan)](https://github.com/klaveriuzent/ESSENTIAL_UI/pulse)
[![Issue terbuka](https://img.shields.io/github/issues/klaveriuzent/ESSENTIAL_UI?label=issue)](https://github.com/klaveriuzent/ESSENTIAL_UI/issues)
[![PR terbuka](https://img.shields.io/github/issues-pr/klaveriuzent/ESSENTIAL_UI?label=PR)](https://github.com/klaveriuzent/ESSENTIAL_UI/pulls)
[![Ukuran kode](https://img.shields.io/github/languages/code-size/klaveriuzent/ESSENTIAL_UI?label=ukuran%20kode)](https://github.com/klaveriuzent/ESSENTIAL_UI)

![Node](https://img.shields.io/badge/Node-22.13%2B-339933?logo=nodedotjs&logoColor=white)
![React](https://img.shields.io/badge/React-19-61dafb?logo=react&logoColor=black)
![Tailwind CSS](https://img.shields.io/badge/Tailwind%20CSS-v4-38bdf8?logo=tailwindcss&logoColor=white)
![.NET](https://img.shields.io/badge/.NET-8%20%7C%2010-512bd4?logo=dotnet&logoColor=white)
![Dependensi runtime](https://img.shields.io/badge/dependensi%20runtime-minimal-success)
![Dependabot](https://img.shields.io/badge/Dependabot-aktif-025e8c?logo=dependabot&logoColor=white)

</div>

---

## Tautan cepat

| | |
|---|---|
| 📘 **Dokumentasi** | https://klaveriuzent.github.io/ESSENTIAL_UI/ |
| 🧭 **Paket mana untuk framework saya?** | [Framework & Paket](https://klaveriuzent.github.io/ESSENTIAL_UI/#/frameworks) |
| 🚀 **Mulai memakai** | [Memulai](https://klaveriuzent.github.io/ESSENTIAL_UI/#/getting-started) |
| 📝 **Catatan perubahan** | [Di dokumentasi](https://klaveriuzent.github.io/ESSENTIAL_UI/#/changelog) · [CHANGELOG.md](CHANGELOG.md) · [Rilis di GitHub](https://github.com/klaveriuzent/ESSENTIAL_UI/releases) |
| 🤖 **Pakai dengan asisten AI** | [Server MCP](https://klaveriuzent.github.io/ESSENTIAL_UI/#/ai-mcp) |
| 📦 **Paket yang sudah terbit** | [GitHub Packages](https://github.com/klaveriuzent?tab=packages&repo_name=ESSENTIAL_UI) |
| ✅ **Status build dan rilis** | [GitHub Actions](https://github.com/klaveriuzent/ESSENTIAL_UI/actions) |

## Kenapa ESSENTIAL UI

- **Lebih dari 90 komponen**: layout admin, navigasi, input data, tabel, grafik, dan komponen alur kerja
  bisnis seperti ApprovalFlow, ApprovalInbox, LineItems, TaxSummary, KanbanBoard, dan FlowDiagram. Paket React
  sudah memuat semuanya; paket lain menyusul bertahap (lihat matriks dukungan).
- **Satu library, beberapa platform.** Selain paket React: Web Components (`<eui-*>`) untuk HTML biasa, ASP.NET Razor Pages / MVC, Angular, Vue,
  Svelte, Laravel, dan Django, paket Blazor bertipe untuk .NET, dan paket Vue 3 dengan `v-model`.
- **Bisa diatur penuh.** `classNames` / `styles` per bagian, penanda `data-slot` untuk CSS sendiri, preset per
  komponen lewat `ConfigProvider`, serta token tema untuk warna, lengkung sudut, dan kerapatan.
- **Ketat dan aman.** Dependensi runtime minimal, tipe TypeScript yang lolos mode `strict`, aman untuk CSP yang
  ketat, URL `javascript:` diblokir, dan ekspor CSV menetralkan formula.
- **Dokumentasi dua bahasa** (Indonesia / Inggris) dengan contoh yang bisa dicoba dan disalin, plus mode gelap.

## Paket

Semua paket memakai nomor versi yang sama. Detail, contoh per framework, dan dukungan tiap komponen ada di
halaman [Framework & Paket](https://klaveriuzent.github.io/ESSENTIAL_UI/#/frameworks).

| Paket | Untuk | Registry | Versi | Status |
|---|---|---|---|---|
| [`@klaveriuzent/essential-ui`](packages/react/README.md) | React (dan Preact lewat `preact/compat`): semua komponen | npm (GitHub Packages) | 0.7.0 | Stabil |
| `@klaveriuzent/essential-ui-core` | Inti tanpa framework: tema, ikon, teks bahasa, logika bisnis | npm (GitHub Packages) | 0.7.0 | Stabil |
| [`@klaveriuzent/essential-ui-wc`](packages/wc/README.md) | Web Components `<eui-*>`: HTML biasa, ASP.NET Razor Pages / MVC, Angular, Vue, Svelte, Laravel, Django, HTMX | npm (GitHub Packages) | 0.7.0 | Baru |
| [`Klaveriuzent.EssentialUI.Blazor`](packages/blazor/README.md) | Blazor: komponen Razor bertipe (`EuiButton`, `EuiTable`, ...) | NuGet (GitHub Packages) | 0.7.0 | Baru |
| [`@klaveriuzent/essential-ui-vue`](packages/vue/README.md) | Vue 3 / Nuxt: komponen Vue (`EuiButton`, `EuiTable`, ...) dengan `v-model`, slot, event, dan tipe | npm (GitHub Packages) | 0.7.0 | Baru |
| Angular, Svelte | Paket khusus, dengan urutan itu | npm | - | Direncanakan |

Sampai paket khusus rilis, Angular dan Svelte memakai
Web Components. Versi di tabel ini diperiksa test
terhadap file paketnya (`tests/docs/frameworks.test.js`).

```mermaid
flowchart LR
  core["essential-ui-core<br/><small>tema, resep class, ikon,<br/>teks bahasa, logika bisnis</small>"]
  react["essential-ui<br/><small>komponen React</small>"]
  wc["essential-ui-wc<br/><small>Web Components &lt;eui-*&gt;</small>"]
  blazor["EssentialUI.Blazor<br/><small>komponen Razor bertipe</small>"]
  vue["essential-ui-vue<br/><small>komponen Vue 3</small>"]
  core --> react
  core --> wc
  wc --> blazor
  wc --> vue
  wc -.-> others["Angular · Svelte<br/>Razor Pages · Laravel · Django · HTML"]
```

## Mulai cepat

Paket diterbitkan di GitHub Packages. Untuk npm, buat `.npmrc` di folder aplikasi (token GitHub dengan izin
`read:packages`, wajib walaupun repo publik):

```
@klaveriuzent:registry=https://npm.pkg.github.com
//npm.pkg.github.com/:_authToken=${GITHUB_TOKEN}
```

<details open>
<summary><b>React</b></summary>

```bash
npm install @klaveriuzent/essential-ui
```

```jsx
import '@klaveriuzent/essential-ui/style.css'; // aplikasi tanpa Tailwind
import { Button, Card } from '@klaveriuzent/essential-ui';

<Card title="Purchase request PR-0012">
  <Button type="primary">Setujui</Button>
</Card>;
```

Aplikasi dengan Tailwind v4: di CSS utama, setelah `@import "tailwindcss";` tambahkan
`@import "@klaveriuzent/essential-ui/tailwind.css";`.

</details>

<details>
<summary><b>HTML biasa, ASP.NET Razor Pages / MVC, Laravel, Django</b> (Web Components)</summary>

```html
<link rel="stylesheet" href="/lib/essential-ui-wc/dist/style.css" />
<script type="module" src="/lib/essential-ui-wc/dist/essential-ui-wc.js"></script>

<form method="post">
  <eui-input name="vendor" placeholder="Nama vendor" required></eui-input>
  <eui-select name="unit" options='[{"value":"pcs","label":"Pcs"},{"value":"box","label":"Box"}]'></eui-select>
  <eui-button type="primary" html-type="submit">Simpan</eui-button>
</form>
```

Field ikut terkirim saat form di-post secara biasa. Dengan bundler: `npm install @klaveriuzent/essential-ui-wc`
lalu `import '@klaveriuzent/essential-ui-wc';`.

</details>

<details>
<summary><b>Blazor</b> (.NET 8 / 10)</summary>

```bash
dotnet add package Klaveriuzent.EssentialUI.Blazor
```

```razor
@using EssentialUI.Blazor

<EuiInput @bind-Value="vendor" Placeholder="Nama vendor" />
<EuiButton Type="ButtonType.Primary" OnClick="Save">Simpan</EuiButton>
```

Pasang sumber NuGet GitHub Packages dan file CSS / script-nya seperti di [README Blazor](packages/blazor/README.md).

</details>

<details>
<summary><b>Vue 3 / Nuxt</b> (paket Vue)</summary>

```bash
npm install @klaveriuzent/essential-ui-vue
```

```js
// main.js
import { createApp } from 'vue';
import EssentialUI from '@klaveriuzent/essential-ui-vue';
import '@klaveriuzent/essential-ui-wc/style.css';
import App from './App.vue';

createApp(App).use(EssentialUI, { theme: { primary: '#7c3aed' } }).mount('#app');
```

```vue
<script setup>
import { ref } from 'vue';
const vendor = ref('');
const open = ref(false);
</script>

<template>
  <EuiInput v-model="vendor" placeholder="Nama vendor" allow-clear />
  <EuiButton type="primary" @click="open = true">Simpan</EuiButton>
  <EuiModal v-model:open="open" title="Simpan permintaan?">Simpan permintaan untuk {{ vendor }}?</EuiModal>
</template>
```

Tidak perlu `compilerOptions.isCustomElement`. Di Nuxt, daftarkan plugin-nya di file plugin Nuxt; komponen
ditulis di server sebagai tag dengan atribut biasanya, lalu hidup di browser. Sampai paketnya rilis, pakai Web
Components langsung seperti di bawah. Detail ada di [README Vue](packages/vue/README.md).

</details>

<details>
<summary><b>Angular, Svelte</b> (lewat Web Components; juga Vue tanpa paket Vue)</summary>

Pasang `@klaveriuzent/essential-ui-wc`, izinkan custom element (Angular: `CUSTOM_ELEMENTS_SCHEMA`, Vue:
`compilerOptions.isCustomElement`), lalu pakai `<eui-*>` seperti elemen biasa. Data lewat properti, event lewat
`CustomEvent` dengan `detail`. Contoh lengkap per framework ada di
[Framework & Paket](https://klaveriuzent.github.io/ESSENTIAL_UI/#/frameworks).

</details>

## Arah pengembangan

- **Paket khusus Vue 3, Angular, dan Svelte**, dengan urutan itu. Paket Vue sudah dirilis (0.4.0);
  Angular dan Svelte menyusul (sampai rilis: pakai Web Components).
- **Perilaku komponen di core** (keyboard, popup, state field), supaya setiap framework memakai logika yang sama.
- **Pemanggilan API**: fungsi bawaan untuk memanggil endpoint, termasuk token login, error, timeout, dan
  pembatalan permintaan, tanpa paket HTTP tersendiri.
- **Komponen baru ke paket lain.** Divider, Typography, Flex, Segmented, List, Affix, SelectionBar,
  CommandPalette, draft Form, DocumentViewer, grafik Scatter / Treemap / Sankey, SCurve, SCurveSchedule, dan
  `subHeader` AppHeader baru ada di React; Web Components, Vue, dan Blazor menyusul, dimulai dari komponen
  tata letak yang ringan (Divider, Typography, Flex, Segmented, List).
- **Jadwal proyek (SCurveSchedule) yang memungkinkan berikutnya:**
  - gambar kurva S ikut di file Excel (grafik bawaan spreadsheet), bukan hanya angkanya;
  - menambah, menghapus, dan memindah urutan pekerjaan langsung di tabel, dengan urungkan / ulangi (undo / redo);
  - mengisi realisasi dengan menyeret sel oranye, dan menyeimbangkan bobot ke 100% otomatis;
  - membaca kembali jadwal dari file Excel yang sudah diisi (impor);
  - keterkaitan antarpekerjaan (selesai → mulai) yang sama dengan Gantt, sehingga menggeser satu pekerjaan ikut
    menggeser pekerjaan sesudahnya.

## Mengembangkan proyek ini

Butuh [Node.js](https://nodejs.org) 22.13 atau lebih baru (disarankan 24 LTS); untuk paket Blazor juga .NET SDK 8
atau 10.

```bash
npm install
npm run dev      # membuka dokumentasi di browser
```

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Dokumentasi dengan reload otomatis |
| `npm run build` | Build dokumentasi statis ke `dist/` |
| `npm run build:core` | Build paket core ke `packages/core/lib/` |
| `npm run build:lib` | Build paket React ke `packages/react/lib/` dan tipenya ke `packages/react/types/` (dibuat tsc dari kode; tipe core ikut dibuat) |
| `npm run build:wc` | Build Web Components (tipe, bundel, dan CSS) ke `packages/wc/` |
| `npm run build:vue` | Build Web Components, lalu buat paket Vue beserta tipenya (`packages/vue/lib/`) |
| `npm run test:blazor` | Build Web Components, lalu build dan tes paket Blazor |
| `npm test` | Tes logika (`tests/<folder>/*.test.js`, dengan `node --test`) dan tes render (`render/` di `tests/react`, `tests/wc`, `tests/vue`, dengan Vitest) |
| `npm run lint` | Cek kode dengan Oxlint |
| `npm run check` | Lint, test, dan build sekaligus; jalankan sebelum commit |
| `npm run a11y` | Cek aksesibilitas semua demo di Chrome headless |
| `npm run mcp` | Menjalankan server MCP untuk asisten AI |

Setiap paket npm punya skrip `build` sendiri di `package.json`-nya (`npm run build -w packages/wc`); perintah `build:*`
di root memanggilnya sesuai urutan (core lebih dulu). Paket Blazor adalah proyek .NET, jadi `build:blazor` tetap
dijalankan dari root.

Cara merilis versi baru ada di [RELEASING.md](RELEASING.md).

## Pakai dengan asisten AI (MCP)

Folder [`mcp/`](mcp/) berisi server MCP lokal yang memberi asisten AI akses ke daftar komponen, tabel props, contoh
kode, panduan, dan cara pakai per framework. Asisten diarahkan untuk mendeteksi framework aplikasi lebih dulu, lalu
memakai paket yang sesuai.

`.mcp.json` dan `.vscode/mcp.json` di repo ini sengaja kosong, jadi tambahkan servernya sendiri:

- **Claude Code:** di folder ini jalankan `claude mcp add essential-ui -- node mcp/server.js`, lalu cek dengan `/mcp`.
- **VS Code:** isi `.vscode/mcp.json` dengan server `essential-ui` (`"command": "node"`, `"args": ["mcp/server.js"]`) atau pakai perintah **MCP: Add Server**.
- **ChatGPT (Codex):** `codex mcp add essential-ui -- node <path-repo>/mcp/server.js`

Cara memasang untuk editor lain ada di halaman [Pakai dengan AI (MCP)](https://klaveriuzent.github.io/ESSENTIAL_UI/#/ai-mcp).

## Struktur folder

```
src/
└─ docs/          situs dokumentasi (demos/, guides/, pages.js, frameworks.js)
packages/         tiap paket punya build sendiri (npm run build di foldernya); scripts/ di paket = alat build
│                 paket itu saja, tidak ikut dipublikasikan
├─ core/          inti tanpa framework (@klaveriuzent/essential-ui-core)
├─ react/         komponen React (@klaveriuzent/essential-ui)
│  ├─ src/        components/ (satu folder per komponen; index.ts berisi semua export),
│  │              lib/ (helper React bersama), library.js (entry build)
│  ├─ scripts/    build-types.mjs (tipe .d.ts), type-exports.mjs (blok export tipe di index.ts)
│  └─ vite.config.js
├─ wc/            Web Components <eui-*> (@klaveriuzent/essential-ui-wc)
│  ├─ scripts/    element-types.mjs (cek props / event, tulis elements.d.ts)
│  └─ vite.config.js, build-entry.js   bundel dist/
├─ vue/           komponen Vue 3 di atas Web Components (@klaveriuzent/essential-ui-vue)
│  └─ scripts/    component-types.mjs (tipe komponen Vue)
└─ blazor/        komponen Blazor (Klaveriuzent.EssentialUI.Blazor)
   └─ scripts/    copy-assets.mjs (salin bundel Web Components ke wwwroot)
mcp/              server MCP untuk asisten AI
scripts/          alat bersama beberapa paket atau seluruh repo: build-ts.mjs (build TypeScript core / wc / vue),
                  node-flags.mjs + run-source.mjs (flag Node untuk membaca sumber TypeScript), a11y / visual /
                  browser / png (cek di Chrome), size, pack-smoke, release-notes, gen-locale-en (membaca
                  komponen React untuk menulis locale core)
tests/            run-render.mjs + setup-render.js: menjalankan dan menyiapkan tes render (Vitest)
├─ core/          tes logika paket core (node --test)
├─ react/         tes helper dan tipe React; render/ = tes render komponen dan semua demo (Vitest)
├─ wc/            tes paket Web Components; render/ = tes elemen di DOM (Vitest)
├─ vue/           tes paket Vue; render/ = tes komponen Vue (Vitest)
├─ docs/          tes situs dokumentasi (tabel API, panduan, changelog, demo)
├─ tooling/       tes server MCP, catatan rilis, versi Node, PNG
└─ types/         proyek TypeScript strict per paket (core, react, wc, vue)
```

## Menambah komponen atau contoh

- **Contoh baru:** buat file di `src/docs/demos/<komponen>/`, misalnya `03-contoh-baru.jsx`, diawali komentar
  `title`, `title.en`, `description`, dan `description.en`. Contoh langsung muncul di halaman komponennya.
- **Komponen baru:** buat di `packages/react/src/components/`, ekspor dari `packages/react/src/components/index.ts`, tambahkan entri (judul,
  grup, tabel props) di `src/docs/pages.js`, lalu buat folder demonya.
- **Logika yang perlu dites:** taruh di `packages/core/src` (TypeScript tanpa JSX), lalu tambahkan
  `tests/core/<nama>.test.js`.

Panduan lengkapnya ada di halaman [Memulai](https://klaveriuzent.github.io/ESSENTIAL_UI/#/getting-started).

## Keamanan

Menemukan celah keamanan? Mohon jangan buka issue publik; laporkan lewat
[Security advisories](https://github.com/klaveriuzent/ESSENTIAL_UI/security/advisories/new) di repo ini.

## Riwayat bintang

[![Riwayat bintang](https://api.star-history.com/svg?repos=klaveriuzent/ESSENTIAL_UI&type=Date)](https://star-history.com/#klaveriuzent/ESSENTIAL_UI&Date)

## Kredit

Project ini dibangun dengan bantuan **Claude Opus 5.5** dari Anthropic, yang membantu menulis kode, tes, dan
dokumentasinya: komponen React, paket inti, Web Components, Blazor, dan Vue, sampai pemeriksaan keamanan dan alur
rilis. Keputusan desain, pengecekan, dan arah project tetap ditentukan pemiliknya.

## Lisensi

[MIT](LICENSE). Bentuk ikon dari Lucide (ISC), lihat [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).
