/**
 * title: Judul, teks, dan dekorasi
 * title.en: Titles, text and decorations
 * description: Typography.Title membuat judul h1 sampai h5 (level). Typography.Text untuk teks sebaris dengan type (secondary, success, warning, danger), disabled, dan dekorasi strong, italic, underline, delete, mark, code, keyboard yang digambar dengan elemen HTML-nya sendiri; delete dan mark juga dibacakan artinya ke pembaca layar ("dihapus:", "disorot:"). Warna saja tidak cukup untuk menyampaikan arti: tulis artinya di teks, atau pakai typeLabel agar pembaca layar mendengar "Peringatan:" / "Penting:" sebelum teks. Typography.Link untuk tautan; Link dengan onClick tanpa href menjadi tombol yang bisa dipakai dengan keyboard.
 * description.en: Typography.Title makes h1 to h5 headings (level). Typography.Text is inline text with a type (secondary, success, warning, danger), disabled, and the decorations strong, italic, underline, delete, mark, code and keyboard, each drawn with its own HTML element; delete and mark also tell screen readers what they mean ("deleted:", "highlighted:"). Color alone does not carry a meaning: say it in the text, or use typeLabel so screen readers hear "Warning:" / "Important:" before the text. Typography.Link is for links; a Link with onClick and no href acts as a button that works from the keyboard.
 */
import { useState } from 'react';
import { Divider, Flex, Typography } from '@/components';

const { Title, Text, Link } = Typography;

export default function Demo() {
  const [refreshed, setRefreshed] = useState(0);
  return (
    <Typography>
      <Title>Judul h1</Title>
      <Title level={2}>Judul h2</Title>
      <Title level={3}>Judul h3</Title>
      <Title level={4}>Judul h4</Title>
      <Title level={5}>Judul h5</Title>
      <Divider />
      <Flex vertical gap={6} className="text-sm">
        <Text>Teks biasa</Text>
        <Text type="secondary">Teks sekunder (secondary)</Text>
        <Text type="success">Disetujui (success)</Text>
        <Text type="warning" typeLabel>
          Menunggu konfirmasi vendor (warning)
        </Text>
        <Text type="danger" typeLabel>
          Melebihi anggaran (danger)
        </Text>
        <Text disabled>Nonaktif (disabled)</Text>
        <Text strong>Tebal (strong)</Text>
        <Text italic>Miring (italic)</Text>
        <Text underline>Garis bawah (underline)</Text>
        <Text delete>Dicoret (delete)</Text>
        <Text mark>Stabilo (mark)</Text>
        <Text code>PO-2026-00123</Text>
        <Text>
          Tekan <Text keyboard>Ctrl</Text> + <Text keyboard>K</Text> untuk mencari
        </Text>
        <Link href="#po">Buka dokumen PO</Link>
        <Link href="#po" disabled>
          Tautan nonaktif
        </Link>
        <Text>
          <Link onClick={() => setRefreshed((n) => n + 1)}>Muat ulang data</Link>
          {refreshed > 0 && <Text type="secondary"> (dimuat ulang {refreshed} kali)</Text>}
        </Text>
      </Flex>
    </Typography>
  );
}
