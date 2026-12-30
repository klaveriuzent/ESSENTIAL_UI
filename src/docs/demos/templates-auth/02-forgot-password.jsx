/**
 * title: Lupa kata sandi
 * title.en: Forgot password
 * description: Atur ulang kata sandi dalam tiga langkah (Steps kecil): isi email kantor, masukkan kode 6 angka dari email lewat InputOTP (otomatis diperiksa saat kotak terakhir terisi), lalu kata sandi baru dengan daftar syarat yang tercentang saat diketik dan konfirmasi yang harus sama. Setiap pindah langkah, fokus pindah ke judul langkah ("Langkah 2 dari 3: Kode") sehingga pembaca layar langsung membacanya. Kirim ulang kode baru bisa setelah 60 detik (tombol menghitung mundur); setelah 5 kali salah, kode dibatalkan dan kotak kode dikunci sampai kode baru dikirim. Bila server tidak terjangkau, muncul "Tidak bisa terhubung" dan isian tetap utuh. Selesai menampilkan Result dengan tombol kembali ke halaman masuk. Kode untuk mencoba: 123456; email yang diawali gagal@ meniru server yang tidak terjangkau.
 * description.en: Resetting a password in three steps (small Steps): enter the work email, type the 6-digit code from the email in InputOTP (checked as soon as the last box is filled), then the new password with a list of rules that tick as you type and a confirmation that must match. On every step change the focus moves to the step heading ("Step 2 of 3: Code"), so screen readers read it at once. A new code can be sent after 60 seconds (the button counts down); after 5 wrong tries the code is cancelled and the code boxes stay locked until a new code is sent. When the server cannot be reached, "Cannot connect" shows and the fields keep their values. When done a Result shows a button back to the sign-in page. Code to try: 123456; an email starting with gagal@ acts like an unreachable server.
 * iframe: 680
 */
import { useEffect, useId, useRef, useState } from 'react';
import { Alert, ArrowLeftIcon, Button, Card, CheckIcon, CircleIcon, ConfigProvider, Form, Input, InputOTP, MailIcon, Result, Steps, idID, message } from '@/components';
import { COMMON_APP } from '../templates-common-shared/_menu.jsx';
import { useTabTitle } from '../templates-common-shared/_title.js';

const STEPS = ['Email', 'Kode', 'Kata sandi baru'];
const MAX_CODE_TRIES = 5;
const RESEND_SECONDS = 60;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const offline = () => typeof navigator !== 'undefined' && navigator.onLine === false;
// length matters most; there is no rule about capitals or digits, which only leads to patterns like "Rahasia1"
const COMMON_PASSWORDS = ['password', 'katasandi', 'rahasia', 'qwerty', '123456', 'admin'];
const RULES = [
  { text: 'Minimal 12 karakter. Beberapa kata yang mudah diingat sudah cukup kuat', test: (v) => [...v].length >= 12 },
  { text: 'Bukan kata sandi yang umum, seperti “password123456”', test: (v) => v.length > 0 && !COMMON_PASSWORDS.some((w) => v.toLowerCase().replaceAll(' ', '').startsWith(w)) },
  { text: 'Tidak memuat nama di email Anda', test: (v, email) => v.length > 0 && !email.split('@')[0].split(/[^a-z]+/i).some((w) => w.length > 2 && v.toLowerCase().includes(w.toLowerCase())) },
];
const countdown = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

// stand-ins for the server calls; each rejects when the server cannot be reached
async function requestCode(email) {
  await wait(600);
  if (email.startsWith('gagal@') || offline()) throw new Error('network');
}
async function verifyCode(code) {
  await wait(500);
  if (offline()) throw new Error('network');
  return code === '123456';
}
async function storePassword() {
  await wait(600);
  if (offline()) throw new Error('network');
}

export default function Demo() {
  useTabTitle('Atur ulang kata sandi');
  const [step, setStep] = useState(0);
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [wrong, setWrong] = useState(0);
  const [busy, setBusy] = useState(false);
  const [resending, setResending] = useState(false);
  const [resendLeft, setResendLeft] = useState(0);
  const [netError, setNetError] = useState(false);
  const [password, setPassword] = useState('');
  const headingRef = useRef(null);
  const otpRef = useRef(null);
  const cancelRef = useRef(null);
  const uid = useId();
  const helpId = `${uid}-otp-help`;
  const errorId = `${uid}-otp-error`;
  const rulesId = `${uid}-rules`;
  const mounted = useRef(true);
  const moved = useRef(false);
  const cancelled = wrong >= MAX_CODE_TRIES;
  const rulesMet = RULES.every((r) => r.test(password, email));

  useEffect(() => {
    mounted.current = true;
    return () => {
      mounted.current = false;
    };
  }, []);

  // after a step change (not on first load) the old form is gone: move focus to the new step's heading
  useEffect(() => {
    if (!moved.current) return;
    headingRef.current?.focus();
  }, [step]);

  // after a wrong code: back to the first box; after the last allowed try: to the message, as the boxes lock
  useEffect(() => {
    if (wrong === 0) return;
    if (wrong >= MAX_CODE_TRIES) cancelRef.current?.focus();
    else otpRef.current?.focus();
  }, [wrong]);

  // resend countdown, one tick per second
  useEffect(() => {
    if (resendLeft <= 0) return;
    const t = setTimeout(() => setResendLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendLeft]);

  const go = (next) => {
    moved.current = true;
    setNetError(false);
    setStep(next);
  };
  // a new code replaces the old one: clear the boxes and the wrong tries
  const freshCode = () => {
    setCode('');
    setWrong(0);
    setResendLeft(RESEND_SECONDS);
  };

  const sendCode = async (v) => {
    setBusy(true);
    setNetError(false);
    try {
      await requestCode(v.email);
    } catch {
      if (mounted.current) {
        setBusy(false);
        setNetError(true);
      }
      return;
    }
    if (!mounted.current) return;
    setBusy(false);
    setEmail(v.email);
    freshCode();
    go(1);
  };
  const resendCode = async () => {
    setResending(true);
    setNetError(false);
    try {
      await requestCode(email);
    } catch {
      if (mounted.current) {
        setResending(false);
        setNetError(true);
      }
      return;
    }
    if (!mounted.current) return;
    setResending(false);
    freshCode();
    message.success('Kode baru dikirim. Kode lama tidak berlaku lagi.');
    otpRef.current?.focus();
  };
  const checkCode = async (value) => {
    if (cancelled || busy) return;
    setBusy(true);
    setNetError(false);
    let ok;
    try {
      ok = await verifyCode(value);
    } catch {
      if (mounted.current) {
        setBusy(false);
        setNetError(true);
      }
      return;
    }
    if (!mounted.current) return;
    setBusy(false);
    if (ok) {
      go(2);
      return;
    }
    setWrong((n) => n + 1);
    setCode('');
  };
  const savePassword = async () => {
    setBusy(true);
    setNetError(false);
    try {
      await storePassword();
    } catch {
      if (mounted.current) {
        setBusy(false);
        setNetError(true);
      }
      return;
    }
    if (!mounted.current) return;
    setBusy(false);
    go(3);
  };

  const back = (
    <a href="#" className="inline-flex items-center gap-1 text-sm font-medium text-primary-strong hover:underline dark:text-primary-light">
      <ArrowLeftIcon className="size-4" aria-hidden="true" />
      Kembali ke halaman masuk
    </a>
  );
  const netAlert = netError && <Alert className="mb-4" type="error" showIcon message="Tidak bisa terhubung" description="Periksa koneksi internet, lalu coba lagi. Isian Anda tidak hilang." />;

  return (
    <ConfigProvider locale={idID}>
      <div className="flex min-h-[max(680px,100vh)] items-center justify-center bg-page px-4 py-10 text-ink dark:bg-page-dark dark:text-ink-dark">
        <Card className="w-full max-w-md">
          {step === 3 ? (
            <Result
              autoFocus
              status="success"
              title="Kata sandi sudah diganti"
              subTitle="Masuk lagi dengan kata sandi baru. Sesi di perangkat lain sudah dikeluarkan."
              extra={
                <Button type="primary" onClick={() => message.info('Buka halaman masuk')}>
                  Ke halaman masuk
                </Button>
              }
            />
          ) : (
            <>
              <p className="text-xs font-semibold tracking-wide text-primary-strong uppercase dark:text-primary-light">{COMMON_APP}</p>
              <h1 className="mt-1 text-xl font-semibold">Atur ulang kata sandi</h1>
              <Steps className="my-6" size="small" current={step} items={STEPS.map((title) => ({ title }))} />
              <h2 ref={headingRef} tabIndex={-1} className="mb-3 rounded-sm text-base font-semibold outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                Langkah {step + 1} dari {STEPS.length}: {STEPS[step]}
              </h2>
              {netAlert}

              {step === 0 && (
                <Form layout="vertical" requiredMark={false} initialValues={{ email }} onFinish={sendCode} disabled={busy}>
                  <p className="mb-4 text-sm text-ink/70 dark:text-ink-dark/70">Kami kirim kode 6 angka ke email kantor Anda.</p>
                  <Form.Item name="email" label="Email kantor" rules={[{ required: true, message: 'Isi email kantor' }, { type: 'email', message: 'Format email salah' }]}>
                    <Input prefix={<MailIcon />} autoComplete="username" placeholder="nama@contoh.example" />
                  </Form.Item>
                  <Button type="primary" htmlType="submit" block loading={busy}>
                    Kirim kode
                  </Button>
                </Form>
              )}

              {step === 1 && (
                <div className="grid gap-4">
                  <p id={helpId} className="text-sm text-ink/70 dark:text-ink-dark/70">
                    Bila email ini terdaftar, kode dikirim ke <strong className="text-ink dark:text-ink-dark">{email}</strong>. Berlaku 10 menit. Tidak ada di kotak masuk? Periksa folder spam. Untuk mencoba: 123456.
                  </p>
                  {cancelled ? (
                    <div ref={cancelRef} tabIndex={-1} className="rounded-md outline-none focus-visible:ring-2 focus-visible:ring-primary/40">
                      <Alert id={errorId} type="error" showIcon message="Kode dibatalkan. Kirim kode baru." description={`Kode salah ${MAX_CODE_TRIES} kali, jadi kode ini tidak bisa dipakai lagi.`} />
                    </div>
                  ) : (
                    wrong > 0 && <Alert id={errorId} type="error" showIcon message="Kode salah atau sudah kedaluwarsa." description={`Periksa lagi email Anda. Sisa ${MAX_CODE_TRIES - wrong} kali percobaan.`} />
                  )}
                  <InputOTP
                    ref={otpRef}
                    length={6}
                    type="numeric"
                    value={code}
                    disabled={cancelled}
                    status={wrong > 0 ? 'error' : undefined}
                    aria-label="Kode verifikasi 6 angka"
                    aria-describedby={wrong > 0 ? `${errorId} ${helpId}` : helpId}
                    onChange={(v) => !busy && setCode(v)}
                    onComplete={checkCode}
                  />
                  <p role="status" className="min-h-5 text-sm text-ink/70 dark:text-ink-dark/70">
                    {busy ? 'Memeriksa kode…' : ''}
                  </p>
                  <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                    <Button type="link" className="px-0" loading={resending} disabled={resendLeft > 0 || busy} onClick={resendCode}>
                      {resendLeft > 0 ? `Kirim ulang kode (${countdown(resendLeft)})` : 'Kirim ulang kode'}
                    </Button>
                    <Button type="link" className="px-0" disabled={busy || resending} onClick={() => go(0)}>
                      Ganti email
                    </Button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <Form layout="vertical" requiredMark={false} onFinish={savePassword} disabled={busy}>
                  <Form.Item
                    name="password"
                    label="Kata sandi baru"
                    rules={[{ required: true, message: 'Isi kata sandi baru' }, { validator: (_, v) => (!v || RULES.every((r) => r.test(v, email)) ? Promise.resolve() : Promise.reject(new Error('Kata sandi belum memenuhi syarat'))) }]}
                  >
                    <Input.Password autoComplete="new-password" aria-describedby={rulesId} onChange={(e) => setPassword(e.target.value)} />
                  </Form.Item>
                  <ul id={rulesId} className="-mt-2 mb-1 grid gap-1 text-sm" aria-label="Syarat kata sandi">
                    {RULES.map((r) => {
                      const ok = r.test(password, email);
                      return (
                        <li key={r.text} className={`flex items-start gap-2 ${ok ? 'text-success-strong dark:text-success-light' : 'text-ink/70 dark:text-ink-dark/70'}`}>
                          {ok ? <CheckIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" /> : <CircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />}
                          {r.text}
                          <span className="sr-only"> {ok ? '(terpenuhi)' : '(belum)'}</span>
                        </li>
                      );
                    })}
                  </ul>
                  {/* announced once when every rule is met, not on every key */}
                  <p aria-live="polite" className="mb-4 min-h-5 text-sm text-success-strong dark:text-success-light">
                    {rulesMet ? 'Semua syarat terpenuhi.' : ''}
                  </p>
                  <Form.Item
                    name="confirm"
                    label="Ulangi kata sandi baru"
                    rules={[{ required: true, message: 'Ulangi kata sandi' }, ({ getFieldValue }) => ({ validator: (_, v) => (!v || v === getFieldValue('password') ? Promise.resolve() : Promise.reject(new Error('Kata sandi tidak sama'))) })]}
                  >
                    <Input.Password autoComplete="new-password" />
                  </Form.Item>
                  <Button type="primary" htmlType="submit" block loading={busy}>
                    Simpan kata sandi
                  </Button>
                </Form>
              )}

              <div className="mt-6 border-t border-line pt-4 text-center dark:border-line-dark">{back}</div>
            </>
          )}
        </Card>
      </div>
    </ConfigProvider>
  );
}
