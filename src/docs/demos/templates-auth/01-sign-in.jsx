/**
 * title: Halaman masuk
 * title.en: Sign-in page
 * description: Halaman masuk siap salin tanpa bingkai aplikasi: panel merek di kiri (disembunyikan di layar sempit) dan Form di kanan dengan email kantor, kata sandi (Input.Password) dengan petunjuk "Caps Lock aktif", Ingat saya, tautan lupa kata sandi, tombol Masuk yang berputar saat memeriksa, dan Masuk dengan akun perusahaan (SSO). Kata sandi yang salah memunculkan Alert dengan sisa percobaan; setelah tiga kali salah, tombol Masuk dikunci sampai jam yang disebut, lalu terbuka sendiri. Bila server tidak terjangkau, Alert "Tidak bisa terhubung" muncul dan isian tetap utuh. Judul tab browser ikut diatur. Berhasil masuk menampilkan Result dan fokus pindah ke judulnya. Untuk mencoba, pakai kata sandi contoh123; email yang diawali gagal@ meniru server yang tidak terjangkau. Warna memakai token tema sehingga ikut mode gelap.
 * description.en: A ready-to-copy sign-in page without the app frame: a brand panel on the left (hidden on narrow screens) and a Form on the right with the work email, the password (Input.Password) with a "Caps Lock is on" hint, Remember me, a forgot password link, a Sign in button that spins while checking, and Sign in with company SSO. A wrong password shows an Alert with the attempts left; after three wrong tries the Sign in button locks until the stated time, then unlocks by itself. When the server cannot be reached, a "Cannot connect" Alert shows and the fields keep their values. The browser tab title is set too. A successful sign-in shows a Result and moves focus to its title. To try it, use the password contoh123; an email starting with gagal@ acts like an unreachable server. Colors use the theme tokens, so it follows dark mode.
 * iframe: 720
 */
import { useEffect, useRef, useState } from 'react';
import { Alert, Button, CheckCheckIcon, Checkbox, ConfigProvider, Form, Input, KeyRoundIcon, LockIcon, MailIcon, Result, ShieldCheckIcon, TimerIcon, idID, message } from '@/components';
import { COMMON_APP } from '../templates-common-shared/_menu.jsx';
import { COMPANY } from '../templates-common-shared/_data.js';
import { useTabTitle } from '../templates-common-shared/_title.js';

const MAX_TRIES = 3;
// how long sign-in stays locked after too many wrong tries (short here so the demo unlocks while you watch)
const LOCK_MS = 60_000;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const clock = (t) => new Date(t).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit' });

// stands in for POST /api/login: rejects when the server cannot be reached, resolves with whether the password was right
async function login(email, password) {
  await wait(700);
  if (email.startsWith('gagal@') || (typeof navigator !== 'undefined' && navigator.onLine === false)) throw new Error('network');
  // Preview only: ask your server here and remove the sample password
  return password === 'contoh123';
}
const FEATURES = [
  { icon: <CheckCheckIcon />, text: 'Setujui PR, PO, cuti, dan penggantian biaya dari satu kotak masuk' },
  { icon: <TimerIcon />, text: 'Pantau batas waktu persetujuan sebelum terlambat' },
  { icon: <ShieldCheckIcon />, text: 'Hak akses per peran dan riwayat setiap perubahan' },
];

/** Square logo mark drawn with plain shapes (replace with your own). */
function Logo({ className = '' }) {
  return (
    <span className={`flex size-10 items-center justify-center rounded-xl bg-primary text-lg font-bold text-white ${className}`} aria-hidden="true">
      PK
    </span>
  );
}

export default function Demo() {
  useTabTitle('Masuk');
  const [form] = Form.useForm();
  const [loading, setLoading] = useState(false);
  const [tries, setTries] = useState(0);
  const [user, setUser] = useState(null);
  const [lockedUntil, setLockedUntil] = useState(0);
  const [offline, setOffline] = useState(false);
  const [capsLock, setCapsLock] = useState(false);
  const mounted = useRef(true);
  const locked = lockedUntil > 0;

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // unlock by itself when the lock time is over
  useEffect(() => {
    if (!lockedUntil) return;
    const t = setTimeout(() => {
      setLockedUntil(0);
      setTries(0);
    }, Math.max(0, lockedUntil - Date.now()));
    return () => clearTimeout(t);
  }, [lockedUntil]);

  const signIn = async ({ email, password }) => {
    if (locked) return;
    setLoading(true);
    setOffline(false);
    let ok;
    try {
      ok = await login(email, password);
    } catch {
      // keep both fields as typed, so trying again is one click
      if (mounted.current) {
        setLoading(false);
        setOffline(true);
      }
      return;
    }
    if (!mounted.current) return;
    setLoading(false);
    if (!ok) {
      const next = tries + 1;
      setTries(next);
      if (next >= MAX_TRIES) setLockedUntil(Date.now() + LOCK_MS);
      form.setFieldValue('password', '');
      return;
    }
    setUser(email);
  };
  // Caps Lock state comes with every key event on the password field
  const readCapsLock = (e) => {
    if (typeof e.getModifierState === 'function') setCapsLock(e.getModifierState('CapsLock'));
  };

  return (
    <ConfigProvider locale={idID}>
      <div className="grid min-h-[max(720px,100vh)] bg-page text-ink lg:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] dark:bg-page-dark dark:text-ink-dark">
        <aside className="relative hidden flex-col justify-between overflow-hidden bg-primary-strong p-10 text-white lg:flex">
          <div className="pointer-events-none absolute -top-24 -right-24 size-80 rounded-full bg-white/10" aria-hidden="true" />
          <div className="pointer-events-none absolute -bottom-32 -left-16 size-96 rounded-full bg-white/[0.06]" aria-hidden="true" />
          <div className="relative flex items-center gap-3">
            <span className="flex size-10 items-center justify-center rounded-xl bg-white text-lg font-bold text-primary-strong" aria-hidden="true">
              PK
            </span>
            <span className="text-lg font-semibold">{COMMON_APP}</span>
          </div>
          <div className="relative">
            {/* a slogan, not a heading: the page starts at the h1 next to it */}
            <p className="text-3xl leading-tight font-semibold">Semua urusan kantor, satu tempat.</p>
            <ul className="mt-8 grid gap-4">
              {FEATURES.map((f) => (
                <li key={f.text} className="flex items-start gap-3">
                  <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-white/15 [&_svg]:size-4" aria-hidden="true">
                    {f.icon}
                  </span>
                  <span className="pt-1 text-sm text-white">{f.text}</span>
                </li>
              ))}
            </ul>
          </div>
          <p className="relative text-xs text-white">© 2026 {COMPANY.name}</p>
        </aside>

        <main className="flex items-center justify-center px-5 py-10 sm:px-10">
          <div className="w-full max-w-sm">
            {user ? (
              <Result
                autoFocus
                status="success"
                title="Berhasil masuk"
                subTitle={`Selamat datang kembali, ${user}.`}
                extra={
                  <Button type="primary" onClick={() => message.info('Buka beranda')}>
                    Buka beranda
                  </Button>
                }
              />
            ) : (
              <>
                <Logo className="mb-6 lg:hidden" />
                {/* Preview only: remove this note before going live, together with the sample password in login() */}
                <p className="mb-6 rounded-md border border-dashed border-black/15 px-3 py-2 text-sm text-ink/70 dark:border-white/20 dark:text-ink-dark/70">
                  Pratinjau: untuk mencoba, pakai kata sandi <strong className="font-semibold">contoh123</strong>
                </p>
                <h1 className="text-2xl font-semibold">Masuk ke {COMMON_APP}</h1>
                <p className="mt-1 mb-6 text-sm text-ink/70 dark:text-ink-dark/70">Gunakan email kantor dan kata sandi Anda.</p>

                {offline && <Alert className="mb-4" type="error" showIcon message="Tidak bisa terhubung" description="Periksa koneksi internet, lalu tekan Masuk lagi. Isian Anda tidak hilang." />}
                {!offline && tries > 0 && (
                  <Alert
                    className="mb-4"
                    type={locked ? 'error' : 'warning'}
                    showIcon
                    message={locked ? 'Terlalu banyak percobaan' : 'Email atau kata sandi salah'}
                    description={
                      locked ? (
                        <>
                          Masuk dikunci sementara. Coba lagi pukul {clock(lockedUntil)}, atau{' '}
                          <a href="#" className="font-medium underline">
                            atur ulang kata sandi
                          </a>
                          .
                        </>
                      ) : (
                        `Sisa ${MAX_TRIES - tries} kali percobaan sebelum dikunci sementara.`
                      )
                    }
                  />
                )}

                <Form form={form} layout="vertical" requiredMark={false} initialValues={{ email: 'hana.puspita@contoh.example', remember: true }} onFinish={signIn} disabled={loading}>
                  <Form.Item name="email" label="Email kantor" rules={[{ required: true, message: 'Isi email kantor' }, { type: 'email', message: 'Format email salah' }]}>
                    <Input prefix={<MailIcon />} autoComplete="username" placeholder="nama@contoh.example" size="large" />
                  </Form.Item>
                  <Form.Item
                    name="password"
                    label="Kata sandi"
                    rules={[{ required: true, message: 'Isi kata sandi' }]}
                    extra={
                      <span role="status" className="block font-medium text-[var(--fg-warning)]">
                        {capsLock ? 'Caps Lock aktif' : ''}
                      </span>
                    }
                  >
                    <Input.Password prefix={<LockIcon />} autoComplete="current-password" size="large" onKeyDown={readCapsLock} onKeyUp={readCapsLock} onBlur={() => setCapsLock(false)} />
                  </Form.Item>
                  <div className="mb-5 flex flex-wrap items-center justify-between gap-2">
                    <Form.Item name="remember" valuePropName="checked" noStyle>
                      <Checkbox>Ingat saya di perangkat ini</Checkbox>
                    </Form.Item>
                    <a href="#" className="text-sm font-medium text-primary-strong hover:underline dark:text-primary-light">
                      Lupa kata sandi?
                    </a>
                  </div>
                  <Button type="primary" htmlType="submit" size="large" block loading={loading} disabled={locked}>
                    Masuk
                  </Button>
                </Form>

                <div className="my-5 flex items-center gap-3 text-xs text-ink/65 dark:text-ink-dark/65">
                  <span className="h-px flex-1 bg-line dark:bg-line-dark" />
                  atau
                  <span className="h-px flex-1 bg-line dark:bg-line-dark" />
                </div>
                <Button size="large" block icon={<KeyRoundIcon />} onClick={() => message.info('Membuka halaman masuk perusahaan…')}>
                  Masuk dengan akun perusahaan (SSO)
                </Button>

                <p className="mt-8 text-center text-xs text-ink/65 dark:text-ink-dark/65">
                  Butuh bantuan? Hubungi tim IT di ekst. 1200 ·{' '}
                  <a href="#" className="text-primary-strong hover:underline dark:text-primary-light">
                    Kebijakan privasi
                  </a>
                </p>
              </>
            )}
          </div>
        </main>
      </div>
    </ConfigProvider>
  );
}
