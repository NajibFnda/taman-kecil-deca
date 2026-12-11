# Taman Kecil untuk Deca

Aplikasi web kado ulang tahun interaktif bergaya RPG 2.5D piksel dengan Three.js, React, TypeScript, dan Tailwind CSS. Semua aset bawaan dibuat secara prosedural (kanvas dan SVG) sehingga aplikasi langsung berjalan rapi tanpa tautan gambar eksternal yang rusak.

## Menjalankan Proyek

```bash
npm install
npm run dev
```

Untuk build produksi:

```bash
npm run build
npm run preview
```

## Cara Personalisasi (`src/config/giftConfig.ts`)

Seluruh teks, dialog, surat, foto, lagu, catatan tempel, dan warna karakter berada di satu file: `src/config/giftConfig.ts`.

### 1. Mengubah Nama, Surat, dan Dialog
Buka `src/config/giftConfig.ts`, lalu ubah:
- `RECIPIENT` (nama penerima) dan `SENDER` (nama pengirim)
- `intro`, `clueLetter`, `meetDialogue`, `birthdayLetter`, `stickyNotes`, dan `quests`

### 2. Mengganti Foto di Album
1. Buat folder `public/photos/` di akar proyek lalu taruh file foto (`.jpg`, `.png`, atau `.webp`).
2. Di `giftConfig.ts`, isi kolom `src` pada array `photos`:
   ```ts
   photos: [
     { title: 'Hari Pertama', caption: '...', src: '/photos/hari-pertama.jpg' },
   ]
   ```
3. Jika `src` dikosongkan atau file belum ada, album otomatis menampilkan ilustrasi contoh berlabel `FOTO CONTOH`.

### 3. Menambahkan Musik Latar / Lagu Kaset (`bgm.mp3`)
1. Taruh file audio (misalnya `bgm.mp3`) ke folder `public/music/`.
2. Isi kolom `src` pada array `songs` di `giftConfig.ts`:
   ```ts
   songs: [
     { title: 'Lagu Kita', artist: 'Artis', synth: 'birthday', src: '/music/bgm.mp3' },
   ]
   ```
3. Jika `src` kosong atau gagal diputar, pemutar otomatis beralih ke lagu 8-bit synth bawaan (Web Audio API).

### 4. Mengubah Tampilan Karakter / Sprite Kustom
- Ubah warna rambut, baju, atau gaya rambut (`'long' | 'short' | 'bun'`) di objek `characters` dalam `giftConfig.ts`.
- Untuk memakai sprite sheet sendiri (PNG 4 kolom x 4 baris, tiap sel 16x24 piksel; baris: bawah, atas, kiri, kanan; kolom: diam, jalan1, diam, jalan2), taruh di `public/sprites/karakter.png` dan isi `characters.playerSpriteSheet: '/sprites/karakter.png'`.

## Kontrol

- **Desktop:** `W / A / S / D` atau `Panah` untuk berjalan, klik tanah untuk berjalan otomatis, `E` atau `Spasi` (atau klik objek) untuk interaksi, `ESC` untuk menutup modal.
- **Mobile / Layar Sentuh:** Virtual joystick di kiri bawah dan tombol `INTERAKSI` di kanan bawah muncul otomatis di perangkat layar sentuh.
