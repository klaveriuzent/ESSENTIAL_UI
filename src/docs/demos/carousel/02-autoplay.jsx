/**
 * title: Autoplay & fade
 * title.en: Autoplay & fade
 * description: autoplay membuatnya berpindah sendiri tiap autoplaySpeed ms; { dotDuration: true } mengisi titik aktif seiring waktu. Tombol Jeda / Putar di pojok kiri atas menghentikan atau melanjutkannya. Autoplay berhenti sementara saat kursor di atasnya, saat difokus, dan bila pengguna memilih kurangi gerakan di sistemnya; setelah pengguna pindah slide sendiri (panah, titik, swipe) autoplay berhenti sampai Putar ditekan. effect="fade" memudarkan slide alih-alih menggeser.
 * description.en: autoplay moves on by itself every autoplaySpeed ms; { dotDuration: true } fills the active dot as the time runs. The Pause / Play button at the top left stops or resumes it. It pauses while hovered, focused, and when the user's system asks for reduced motion; after the user moves the slides (arrow, dot, swipe) it stays stopped until Play is pressed. effect="fade" fades slides instead of sliding them.
 * control: effect = scrollx | fade
 */
import { Carousel } from '@/components';
import { SLIDES, Slide } from './_slides.jsx';

export default function Demo({ effect = 'scrollx' }) {
  return (
    <Carousel key={effect} autoplay={{ dotDuration: true }} autoplaySpeed={4000} effect={effect} arrows className="mx-auto max-w-2xl rounded-xl shadow-sm" aria-label="Pengumuman">
      {SLIDES.map((s) => (
        <Slide key={s.title} {...s} />
      ))}
    </Carousel>
  );
}
