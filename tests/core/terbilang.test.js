import assert from 'node:assert/strict';
import { describe, it } from 'node:test';
import { isImpreciseAmount, terbilang } from '@klaveriuzent/essential-ui-core/AmountInWords/terbilang.js';

const id = (n, o) => terbilang(n, { capitalize: 'lower', currency: '', ...o });
const en = (n, o) => terbilang(n, { lang: 'en', capitalize: 'lower', currency: '', ...o });

describe('terbilang (Indonesian)', () => {
  it('small numbers and special forms', () => {
    assert.equal(id(0), 'nol');
    assert.equal(id(1), 'satu');
    assert.equal(id(10), 'sepuluh');
    assert.equal(id(11), 'sebelas');
    assert.equal(id(12), 'dua belas');
    assert.equal(id(19), 'sembilan belas');
    assert.equal(id(20), 'dua puluh');
    assert.equal(id(21), 'dua puluh satu');
    assert.equal(id(99), 'sembilan puluh sembilan');
    assert.equal(id(100), 'seratus');
    assert.equal(id(101), 'seratus satu');
    assert.equal(id(111), 'seratus sebelas');
    assert.equal(id(200), 'dua ratus');
    assert.equal(id(999), 'sembilan ratus sembilan puluh sembilan');
  });

  it('seribu only for one thousand, satu for larger scales', () => {
    assert.equal(id(1000), 'seribu');
    assert.equal(id(1001), 'seribu satu');
    assert.equal(id(1100), 'seribu seratus');
    assert.equal(id(2000), 'dua ribu');
    assert.equal(id(11000), 'sebelas ribu');
    assert.equal(id(100000), 'seratus ribu');
    assert.equal(id(101000), 'seratus satu ribu');
    assert.equal(id(1_000_000), 'satu juta');
    assert.equal(id(1_001_000), 'satu juta seribu');
    assert.equal(id(1_000_001), 'satu juta satu');
    assert.equal(id(1e9), 'satu miliar');
    assert.equal(id(1e12), 'satu triliun');
    assert.equal(id(1e15), 'satu kuadriliun');
    assert.equal(id(2_500_000_000_000), 'dua triliun lima ratus miliar');
  });

  it('full sentence with currency, default capitalization', () => {
    assert.equal(terbilang(1_250_000), 'Satu juta dua ratus lima puluh ribu rupiah');
    assert.equal(terbilang(0), 'Nol rupiah');
    assert.equal(terbilang(15_750_300), 'Lima belas juta tujuh ratus lima puluh ribu tiga ratus rupiah');
  });

  it('negative numbers', () => {
    assert.equal(terbilang(-1500), 'Minus seribu lima ratus rupiah');
    assert.equal(terbilang(-0), 'Nol rupiah');
    assert.equal(terbilang('-0.001'), 'Nol rupiah');
  });

  it('decimals as koma, digit by digit, rounded to precision', () => {
    assert.equal(id(1.5), 'satu koma lima');
    assert.equal(id(1.25), 'satu koma dua lima');
    assert.equal(id(0.05), 'nol koma nol lima');
    assert.equal(id(1.005), 'satu koma nol satu');
    assert.equal(id(1.999), 'dua');
    assert.equal(id(1.2345, { precision: 3 }), 'satu koma dua tiga lima');
    assert.equal(id(1.75, { precision: 0 }), 'dua');
    assert.equal(id(2.1), 'dua koma satu');
    assert.equal(terbilang(1250.5), 'Seribu dua ratus lima puluh koma lima rupiah');
  });

  it('decimals as sen', () => {
    assert.equal(terbilang(1_000_000.25, { fraction: 'cents' }), 'Satu juta rupiah dua puluh lima sen');
    assert.equal(terbilang(10.5, { fraction: 'cents' }), 'Sepuluh rupiah lima puluh sen');
    assert.equal(terbilang(0.75, { fraction: 'cents' }), 'Tujuh puluh lima sen');
    assert.equal(terbilang(12, { fraction: 'cents' }), 'Dua belas rupiah');
    assert.equal(terbilang(12.999, { fraction: 'cents' }), 'Tiga belas rupiah');
  });

  it('capitalization, currency and suffix', () => {
    assert.equal(terbilang(1100, { capitalize: 'title' }), 'Seribu Seratus Rupiah');
    assert.equal(terbilang(1100, { capitalize: 'upper', suffix: 'saja' }), 'SERIBU SERATUS RUPIAH SAJA');
    assert.equal(terbilang(5, { currency: 'dolar' }), 'Lima dolar');
    assert.equal(terbilang(5, { currency: '' }), 'Lima');
  });

  it('big values as strings and bigint stay exact', () => {
    assert.equal(id('1000000000000000001'), 'satu kuintiliun satu');
    assert.equal(id(10n ** 21n), 'satu sekstiliun');
    assert.equal(id(1e21), 'satu sekstiliun');
    assert.equal(id('1_250_000'), 'satu juta dua ratus lima puluh ribu');
    assert.equal(id('  42 '), 'empat puluh dua');
    assert.equal(id('.5'), 'nol koma lima');
  });

  it('rejects what is not a number', () => {
    assert.throws(() => terbilang(NaN), TypeError);
    assert.throws(() => terbilang(Infinity), TypeError);
    assert.throws(() => terbilang('12a'), TypeError);
    assert.throws(() => terbilang(''), TypeError);
    assert.throws(() => terbilang(null), TypeError);
    assert.throws(() => terbilang('1'.padEnd(40, '0')), RangeError);
  });
});

describe('terbilang string formats', () => {
  it('reads grouping that cannot be a decimal point', () => {
    assert.equal(id('1.000.000'), 'satu juta');
    assert.equal(id('1.250.000,50'), 'satu juta dua ratus lima puluh ribu koma lima');
    assert.equal(id('2.500,75'), 'dua ribu lima ratus koma tujuh lima');
    assert.equal(id('1,000,000.50'), 'satu juta koma lima');
    assert.equal(id('-1.000.000'), 'minus satu juta');
    assert.equal(id('1.000'), 'satu');
    assert.throws(() => id('1,000'), TypeError);
    assert.throws(() => id('1.00.000'), TypeError);
  });

  it("decimalSeparator ',' reads Indonesian-format strings", () => {
    const c = (v) => id(v, { decimalSeparator: ',' });
    assert.equal(c('1.000'), 'seribu');
    assert.equal(c('1,5'), 'satu koma lima');
    assert.equal(c('1.250.000,50'), 'satu juta dua ratus lima puluh ribu koma lima');
    assert.equal(c('1250000.50'), 'satu juta dua ratus lima puluh ribu koma lima');
    assert.equal(c(1.5), 'satu koma lima');
    assert.throws(() => c(','), TypeError);
  });

  it('isImpreciseAmount flags numbers above Number.MAX_SAFE_INTEGER', () => {
    assert.equal(isImpreciseAmount(Number.MAX_SAFE_INTEGER), false);
    assert.equal(isImpreciseAmount(2 ** 60), true);
    assert.equal(isImpreciseAmount(-(2 ** 60)), true);
    assert.equal(isImpreciseAmount('99999999999999999999'), false);
    assert.equal(isImpreciseAmount(10n ** 30n), false);
    assert.equal(isImpreciseAmount(NaN), false);
  });
});

describe('terbilang (English)', () => {
  it('words', () => {
    assert.equal(en(0), 'zero');
    assert.equal(en(11), 'eleven');
    assert.equal(en(21), 'twenty-one');
    assert.equal(en(100), 'one hundred');
    assert.equal(en(1000), 'one thousand');
    assert.equal(en(1_000_000), 'one million');
    assert.equal(en(1e12), 'one trillion');
    assert.equal(en(1_001_015), 'one million one thousand fifteen');
    assert.equal(en(999_999), 'nine hundred ninety-nine thousand nine hundred ninety-nine');
  });

  it('sentence, negatives and decimals', () => {
    assert.equal(terbilang(1_250_000, { lang: 'en' }), 'One million two hundred fifty thousand rupiah');
    assert.equal(terbilang(-7, { lang: 'en' }), 'Minus seven rupiah');
    assert.equal(terbilang(3.14, { lang: 'en' }), 'Three point one four rupiah');
    assert.equal(terbilang(3.05, { lang: 'en' }), 'Three point zero five rupiah');
    assert.equal(terbilang(1.25, { lang: 'en', fraction: 'cents' }), 'One rupiah and twenty-five sen');
    assert.equal(terbilang(21.5, { lang: 'en', fraction: 'cents', currency: 'dollars', centWord: 'cents' }), 'Twenty-one dollars and fifty cents');
    assert.equal(terbilang(21, { lang: 'en', capitalize: 'title', suffix: 'only' }), 'Twenty-One Rupiah Only');
  });
});
