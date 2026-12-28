/**
 * title: Halaman 403, 404, dan 500
 * title.en: 403, 404, and 500 pages
 * description: status 403, 404, dan 500 menampilkan gambar kode error. Tanpa title dan subTitle, Result memakai kalimat biasa dari locale ("Halaman tidak ditemukan"), bukan angka saja. Pesan error sebaiknya menjawab tiga hal - apa yang terjadi, kenapa, dan apa yang bisa dilakukan - lalu memberi jalan keluar ("Coba lagi", "Kembali") dan kode referensi yang bisa disalin untuk tim dukungan.
 * description.en: status 403, 404, and 500 show an error-code picture. Without title and subTitle, Result uses plain sentences from the locale ("Page not found"), not just the number. An error message should answer three things - what happened, why, and what to do - then offer a way out ("Try again", "Go back") and a reference code people can copy for the support team.
 * control: status = 403 | 404* | 500
 */
import { Button, Result, Typography } from '@/components';

const { Text } = Typography;

export default function Demo({ status = '404' }) {
  if (status === '403')
    return (
      <Result
        status="403"
        subTitle="Halaman ini hanya untuk peran Purchasing. Minta peran tersebut ke admin Anda."
        extra={<Button type="primary">Kembali ke beranda</Button>}
      />
    );
  if (status === '500')
    return (
      <Result
        status="500"
        extra={
          <>
            <Button type="primary">Coba lagi</Button>
            <Button>Kembali</Button>
          </>
        }
      >
        <p>
          Jika masalah berlanjut, hubungi tim dukungan dan sebutkan kode referensi <Text copyable>REF-7F3A-2C91</Text>
        </p>
      </Result>
    );
  return <Result status="404" extra={<Button type="primary">Kembali ke beranda</Button>} />;
}
