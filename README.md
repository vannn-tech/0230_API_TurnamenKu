# 0230_API_TurnamenKu

REST API untuk aplikasi **TurnamenKu**, yaitu aplikasi manajemen turnamen dan klasemen skala kampus.
Dibuat untuk mata kuliah Pengembangan Aplikasi Mobile (tema Hiburan), mengikuti dokumen SRS TurnamenKu.

## 1. Informasi Proyek

| | |
|---|---|
| Mahasiswa | Jovan Razan Praditya |
| NIM | 20240140230 |
| Kampus | Universitas Muhammadiyah Yogyakarta |
| Dosen | Haris Setyawan, S.T., M.Eng. |
| Repository aplikasi Android | `0230_TurnamenKu` |

## 2. Teknologi dan Struktur Folder

Node.js, Express 4, MySQL (mysql2), bcrypt untuk hash password, dan JSON Web Token untuk autentikasi.

```
database/   schema.sql, seed.sql
src/        server.js, app.js
  config/     koneksi database
  middleware/ autentikasi JWT, penanganan error
  routes/     auth, turnamen, tim, pemain, pertandingan
  utils/      response, validasi, pengecekan kepemilikan
tests/      api.test.js
```

## 3. Cara Menjalankan

Prasyarat: Node.js (LTS) dan MySQL (XAMPP juga bisa).

1. **Buat database.** Import `database/schema.sql`, lalu `database/seed.sql` (lewat phpMyAdmin tab Import, atau
   `mysql -u root < database/schema.sql`). Database yang dibuat bernama `turnamenku`.
2. **Buat file `.env`.** Salin `.env.example` menjadi `.env`, lalu isi:
   ```
   PORT=3000
   DB_HOST=localhost
   DB_PORT=3306
   DB_USER=root
   DB_PASSWORD=
   DB_NAME=turnamenku
   JWT_SECRET=<teks acak yang panjang>
   KODE_PANITIA=<kode untuk mendaftar sebagai panitia>
   ```
3. **Pasang dependensi dan jalankan.**
   ```
   npm install
   npm start
   ```
   Server berjalan di `http://localhost:3000`.
4. **Uji otomatis** (server harus sedang berjalan; `KODE_PANITIA` harus sama dengan di `.env`):
   ```
   npm test
   ```

Akun contoh dari `seed.sql` (password `password123`): `panitia@turnamenku.test` dan `peserta@turnamenku.test`.

## 4. Progress Mingguan (Weekly Progress)

Berikut adalah linimasa pengembangan API TurnamenKu yang direkonstruksi berdasarkan riwayat git commit:

### 📅 Minggu 1 - Pertemuan 9 (03 Desember 2026 - 10 Desember 2026)

- **Inisialisasi dan Setup Lingkungan** (`6b0da84`): Setup project Express, konfigurasi `.gitignore` dan `.env.example`.
- **Skema Basis Data** (`8de9d35`): Tabel pengguna, turnamen, tim, pemain, pertandingan, pengumuman, dan refresh token.
- **Pondasi Kode** (`e15c1b8`, `ed61a80`): Koneksi MySQL, format respons `{ success, message, data }`, penanganan error, dan helper validasi input.

### 📅 Minggu 2 - Pertemuan 10 (03 Desember 2026 - 10 Desember 2026)

- **Autentikasi dan Hak Akses** (`3d90115`, `955dcd5`): Register, login, refresh token yang diganti setiap dipakai, logout, serta pembatasan akses berdasarkan peran panitia dan peserta.

### 📅 Minggu 3 - Pertemuan 11 (03 Desember 2026 - 10 Desember 2026)

- **CRUDS Turnamen** (`bb7031d`, `161be83`): Daftar dengan pencarian, filter status, dan paginasi, detail, tambah, ubah, hapus, dengan pemeriksaan bahwa hanya panitia pemilik yang boleh mengubah.

### 📅 Minggu 4 - Pertemuan 12 (03 Desember 2026 - 10 Desember 2026)

- **CRUDS Tim dan Pemain** (`8dbfc9e`, `264a12f`): Daftar, cari, tambah, ubah, hapus. Nama tim dan nomor punggung yang duplikat ditolak (409).
- **Data Uji dan Uji Integrasi** (`7d323c2`, `1505422`): Dua akun contoh, satu turnamen berisi tim dan pemain, serta uji otomatis `npm test`.
- **Dokumentasi** (`658e6e7`, `5464ab5`, `74b2620`): README API dan penamaan ulang agar tampil di GitHub.

### 📅 Minggu 5 - Pertemuan 13 (10 Desember 2026 - 17 Desember 2026)

- **Pertandingan dan Input Skor** (`7906480`, `786f6e3`, `08235fd`): Daftar dengan pencarian nama tim dan filter status, tambah, detail, ubah, hapus. Tim A dan B harus berbeda dan dari turnamen yang sama, skor wajib berdua saat status `selesai` dan harus kosong saat `terjadwal` atau `ditunda`.
- **Pengujian dan Data Uji** (`d62cc58`, `5068939`): Tes otomatis untuk validasi, hak akses, urutan jadwal, dan koreksi skor, serta empat pertandingan contoh.
- **Dokumentasi** (`abc18b3`): Pembaruan README.

### 🗓️ Rencana

Pertemuan 14: klasemen otomatis dan pengumuman. Pertemuan 15: perapian dan data uji. Pertemuan 16: finalisasi dan dokumentasi.

## 5. Dokumentasi Endpoint

Format respons:

```json
{ "success": true, "message": "OK", "data": {} }
```

Daftar turnamen mengembalikan `data: { items, page, limit, total }` (default 20 per halaman, maksimal 50).
Daftar tim, pemain, dan pertandingan mengembalikan array langsung di `data`.
Kode status yang dipakai: 200, 201, 400, 401, 403, 404, 409, 500.
Endpoint yang dilindungi memakai header `Authorization: Bearer <access_token>`.

| Metode | Endpoint | Akses |
|---|---|---|
| POST | `/api/auth/register` | Publik |
| POST | `/api/auth/login` | Publik |
| POST | `/api/auth/refresh` | Refresh token |
| POST | `/api/auth/logout` | Login |
| GET | `/api/turnamen?q=&status=&page=&limit=` | Login |
| GET | `/api/turnamen/{id}` | Login |
| POST | `/api/turnamen` | Panitia |
| PUT, DELETE | `/api/turnamen/{id}` | Panitia pemilik |
| GET | `/api/turnamen/{id}/tim?q=` | Login |
| POST | `/api/turnamen/{id}/tim` | Panitia pemilik |
| GET | `/api/tim/{id}` | Login |
| PUT, DELETE | `/api/tim/{id}` | Panitia pemilik |
| GET | `/api/tim/{id}/pemain?q=` | Login |
| POST | `/api/tim/{id}/pemain` | Panitia pemilik |
| GET | `/api/pemain/{id}` | Login |
| PUT, DELETE | `/api/pemain/{id}` | Panitia pemilik |
| GET | `/api/turnamen/{id}/pertandingan?q=&status=` | Login |
| POST | `/api/turnamen/{id}/pertandingan` | Panitia pemilik |
| GET | `/api/pertandingan/{id}` | Login |
| PUT, DELETE | `/api/pertandingan/{id}` | Panitia pemilik |

Catatan perilaku: access token berlaku 15 menit; refresh token berlaku 7 hari, disimpan sebagai hash SHA-256,
dan diganti setiap dipakai. Nama tim dan nomor punggung yang duplikat menghasilkan 409. Menghapus tim yang
sudah punya pertandingan juga menghasilkan 409. Jadwal pertandingan berformat `yyyy-MM-dd HH:mm`
(disimpan dan ditampilkan apa adanya, tanpa konversi zona waktu).
