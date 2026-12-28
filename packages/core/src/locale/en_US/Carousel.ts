// English texts of Carousel: enUS.Carousel (../en_US.ts). Import this file alone to bundle only these texts.
import type { LocalePack } from '../id_ID.ts';

export default {
  label: 'Carousel',
  prev: 'Previous slide',
  next: 'Next slide',
  slide: (n) => `Slide ${n}`,
  slideOf: (n, m) => `Slide ${n} of ${m}`,
  pause: 'Pause',
  play: 'Play',
} satisfies NonNullable<LocalePack['Carousel']>;
