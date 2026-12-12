# Taman Kecil untuk Deca

https://deca.fnanda.my.id

Aplikasi web kado ulang tahun interaktif bergaya RPG 2.5D piksel dengan Three.js, React, TypeScript, Tailwind CSS, dan Vercel Serverless Functions. Berisi petualangan cerita 7 bab di taman & pondok kayu, kucing virtual di ruang tamu, mode jalan-jalan keluarga bersama Nanda & Naca, Photobooth (Solo, Berdua, Bertiga, maupun Kamera), mini-game mancing & Tetris Arcade, Laptop Kenangan (Surat, Album Foto & Video, Pemutar Kaset dengan lirik tersinkronisasi, dan Kartu Harapan), serta gerbang sandi dengan log aktivitas berbasis Upstash Redis.

<p align="center">
  <img src="docs/screenshots/garden-day.png" alt="Tampilan Taman Kecil 2.5D pada siang hari bersama Deca, Naca, dan Nanda" width="100%" />
</p>

## Cuplikan Tampilan Web

| Malam & Kembang Api 3D | Ruang Tamu & Kucing Mochi |
| :---: | :---: |
| <img src="docs/screenshots/garden-night.png" alt="Suasana malam taman dengan lentera menyala, kunang-kunang, dan kembang api 3D" width="100%" /> | <img src="docs/screenshots/living-room.png" alt="Interior ruang tamu pondok dengan perapian, kucing Mochi, dan formasi keluarga" width="100%" /> |
| **Suasana Malam, Kunang-kunang & Kembang Api 3D** | **Ruang Tamu Hangat & Kucing Virtual Mochi** |

| Photobooth Foto Bertiga | Mancing Santai di Sungai |
| :---: | :---: |
| <img src="docs/screenshots/photobooth-trio.png" alt="Studio Photobooth mode Foto Bertiga menampilkan Deca, Naca, dan Nanda" width="100%" /> | <img src="docs/screenshots/fishing-river.png" alt="Mini-game Mancing Santai di Sungai dari dermaga kayu" width="100%" /> |
| **Studio Photobooth (Solo, Berdua, Bertiga, Kamera)** | **Mini-Game Mancing Santai di Dermaga Sungai** |

## Fitur Utama

- **Petualangan 7 Bab + Dunia 2.5D:** Ikuti petunjuk dari kotak surat, temukan kunci di gerai buah, masuk ke pondok kayu, baca surat ulang tahun, lalu tiup lilin perayaan.
- **Formasi Keluarga & Kucing Virtual:** Setelah cerita selesai, ajak Nanda (setelah membuka Sudut Foto) dan Naca (anak kecil berhijab di ruang tamu) berjalan bersama keluar taman dengan formasi sejajar serta tombol **Hadap Kamera (`C`)**. Kucing **Mochi** juga berjalan santai dan bisa dielus di ruang tamu.
- **Aktivitas Taman:** Photobooth 3 jepretan lengkap dengan pilihan pose & bingkai PNG, Mancing Santai di Sungai, Kembang Api 3D malam, Air Mancur Harapan, elus ayam taman, Emote Cepat (`1`–`4`), dan Arcade Tetris.
- **Laptop Kenangan:** Membaca ulang surat pribadi, melihat Album foto & video adaptif, memutar musik kaset dengan lirik tersinkronisasi per detik, dan mengunduh atau mengirim **Kartu Harapan PNG**.
- **Gerbang Sandi & Log Aktivitas Admin:** Layar masuk 4 digit dengan verifikasi HMAC-SHA256 ([api/gate.ts](api/gate.ts)) dan pencatatan progres/aktivitas otomatis ke Upstash Redis ([api/activity.ts](api/activity.ts)).

## Menjalankan Proyek

```bash
npm install
npm run dev
```

Untuk build produksi dan pratinjau lokal:

```bash
npm run build
npm run preview
```

*(Untuk menjalankan endpoint serverless `api/*.ts` secara lokal bersama environment variables dari Vercel, gunakan `vercel dev`.)*

## Personalisasi Konten (`giftConfig.ts` & `privateConfig.ts`)

Proyek ini memisahkan konfigurasi publik di `src/config/giftConfig.ts` dari konten pribadi di `src/config/privateConfig.ts` (yang diabaikan oleh `.gitignore` agar foto, video, musik, nomor WhatsApp, dan surat asli tidak ikut ke repositori publik).

### 1. Data Pribadi Lokal (Opsional, Tidak Masuk GitHub)
Buat `src/config/privateConfig.ts` dengan ekspor `privateGiftOverrides` untuk menimpa surat ulang tahun, daftar foto/video, lagu berlisensi beserta liriknya, dan nomor WhatsApp:

```ts
import type { Photo, PrivateGiftOverrides, Song } from './giftConfig';

export const privateGiftOverrides: PrivateGiftOverrides = {
  whatsappNumber: '628xxxxxxxxxx',
  birthdayLetter: {
    title: 'Judul Surat',
    opening: 'Halo,',
    paragraphs: ['Paragraf pertama...', 'Paragraf kedua...'],
    closing: 'Salam hangat,',
  },
  photos: [
    { title: 'Momen #1', caption: '...', src: '/photos/foto-1.jpg', type: 'image' },
    { src: '/videos/video-1.mp4', type: 'video', poster: '/videos/video-1-poster.jpg' },
  ] as Photo[],
  songs: [
    {
      title: 'Judul Lagu',
      artist: 'Artis',
      src: '/music/lagu.mp3',
      synth: 'garden',
      lyrics: [{ time: 7.2, text: 'Baris lirik pertama...' }],
    },
  ] as Song[],
};
```

Taruh file media lokal pada folder yang diabaikan Git:
- Foto (`.jpg`, `.png`, `.webp`) -> `public/photos/`
- Video (`.mp4`, `.webm`, `.mov`) -> `public/videos/`
- Audio (`.mp3`, `.m4a`) -> `public/music/`

Jika `privateConfig.ts` atau file media tidak ada, aplikasi tetap berjalan lancar menggunakan ilustrasi contoh serta musik 8-bit synth bawaan (Web Audio API).

### 2. Mengubah Tampilan Karakter / Sprite Kustom
- Warna karakter dan aset bawaan berada di objek `characters` pada `src/config/giftConfig.ts` (mendukung `hairStyle: 'hijab' | 'long' | 'short' | 'bun'`).
- Sprite karakter memakai lembar PNG 4 kolom x 4 baris (baris: bawah, atas, kiri, kanan; kolom: diam, langkah 1, diam, langkah 2) yang dikonfigurasi melalui `characters.playerSpriteSheet`, `partnerSpriteSheet`, dan `childSpriteSheet`.

## Environment Variables (Serverless & Database)

Salin `.env.example` dan atur nilai Secret berikut di Vercel Project Settings untuk mengaktifkan gerbang sandi, log aktivitas Upstash Redis, dan pengiriman Kartu Harapan via bot WhatsApp ([api/send-wish.ts](api/send-wish.ts)):

| Variabel | Fungsi |
| --- | --- |
| `GATE_GUEST_PIN` | Sandi 4 digit untuk membuka taman |
| `GATE_ADMIN_PIN` | Sandi 4 digit khusus untuk membuka Panel Log Aktivitas |
| `GATE_SIGNING_SECRET` | Secret acak untuk menandatangani token sesi HMAC-SHA256 |
| `KV_REST_API_URL` & `KV_REST_API_TOKEN` | Kredensial Upstash Redis (otomatis terisi lewat Vercel Marketplace) |
| `WA_BOT_URL`, `WA_BOT_API_KEY`, `WA_TARGET_NUMBER` | Opsional untuk meneruskan Kartu Harapan PNG ke bot WhatsApp |

## Kontrol

- **Desktop:** `W / A / S / D` atau `Panah` untuk berjalan, klik lantai untuk berjalan otomatis, `E` atau `Spasi` (atau klik objek) untuk interaksi, `1`–`4` untuk emote cepat, `C` untuk hadap kamera saat jalan berdua/bertiga, `ESC` untuk menutup modal.
- **Mobile / Layar Sentuh:** Virtual joystick di kiri bawah dan tombol `INTERAKSI` di kanan bawah muncul otomatis di perangkat layar sentuh.
