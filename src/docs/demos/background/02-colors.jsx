/**
 * title: Gradasi, mesh, dan aurora
 * title.en: Gradient, mesh, and aurora
 * description: gradient memadukan warna dari satu sisi ke sisi lain, spotlight memancarkan cahaya lembut dari atas (bernapas pelan saat animated), mesh menaruh beberapa bercak warna lembut, aurora membuat bercak buram yang bergoyang pelan saat animated. grain menambah tekstur bintik halus agar warna tidak terlihat datar. Gerakan otomatis berhenti bila sistem operasi meminta gerakan dikurangi, tetapi itu saja tidak cukup: gerakan yang berjalan lebih dari 5 detik di samping isi wajib punya tombol jeda yang terlihat. Ikat tombol itu ke paused; gerakan berhenti di tempat dan berlanjut dari sana saat tombol ditekan lagi.
 * description.en: gradient blends colors from one side to the other, spotlight casts a soft glow from the top (breathing slowly when animated), mesh places a few soft color spots, aurora makes blurred spots that sway slowly when animated. grain adds a fine texture so the colors do not look flat. Movement stops automatically when the operating system asks for reduced motion, but that alone is not enough: movement that runs longer than 5 seconds next to content needs a visible pause button. Bind that button to paused; the movement holds where it is and goes on from there when the button is pressed again.
 * control: variant = gradient | spotlight | mesh | aurora*
 * control: animated = boolean on
 * control: grain = boolean
 */
import { useState } from 'react';
import { Background, Button, CirclePauseIcon, Input } from '@/components';

export default function Demo({ variant = 'aurora', animated = true, grain = false }) {
  const [paused, setPaused] = useState(false);
  return (
    <Background variant={variant} animated={animated} paused={paused} grain={grain} className="rounded-lg bg-page dark:bg-page-dark">
      {animated && (
        <div className="absolute top-3 right-3 print:hidden">
          <Button size="small" icon={<CirclePauseIcon />} aria-pressed={paused} onClick={() => setPaused((v) => !v)}>
            Jeda gerakan
          </Button>
        </div>
      )}
      <div className="flex min-h-80 items-center justify-center p-8">
        <div className="w-full max-w-sm rounded-lg border border-line bg-surface/90 p-6 shadow-sm backdrop-blur dark:border-line-dark dark:bg-surface-dark/90">
          <h3 className="text-lg font-semibold">Masuk</h3>
          <p className="mb-4 text-sm text-ink/70 dark:text-ink-dark/75">Gunakan akun kantor Anda.</p>
          <div className="flex flex-col gap-3">
            <Input placeholder="Email kantor" aria-label="Email kantor" />
            <Input.Password placeholder="Kata sandi" aria-label="Kata sandi" />
            <Button type="primary" block>
              Masuk
            </Button>
          </div>
        </div>
      </div>
    </Background>
  );
}
