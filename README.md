# 0230_API_TurnamenKu

REST API untuk aplikasi **TurnamenKu**, yaitu aplikasi manajemen turnamen dan klasemen skala kampus.
Dibuat untuk mata kuliah Pengembangan Aplikasi Mobile (tema Hiburan), mengikuti dokumen SRS TurnamenKu.

| | |
|---|---|
| Mahasiswa | Jovan Razan Praditya |
| NIM | 20240140230 |
| Kampus | Universitas Muhammadiyah Yogyakarta |
| Dosen | Haris Setyawan, S.T., M.Eng. |
| Repository aplikasi Android | `0230_TurnamenKu` |

## Teknologi

Node.js, Express 4, MySQL (mysql2), bcrypt untuk hash password, JSON Web Token untuk autentikasi.

## Cara menjalankan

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

## Format respons

```json
{ "success": true, "message": "OK", "data": {} }
```

Daftar mengembalikan `data: { items, page, limit, total }` (default 20 per halaman, maksimal 50).
Kode status yang dipakai: 200, 201, 400, 401, 403, 404, 409, 500.
Endpoint yang dilindungi memakai header `Authorization: Bearer <access_token>`.

## Endpoint yang sudah tersedia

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

Catatan perilaku: access token berlaku 15 menit; refresh token berlaku 7 hari, disimpan sebagai hash SHA-256,
dan diganti setiap dipakai. Nama tim dan nomor punggung yang duplikat menghasilkan 409. Menghapus tim yang
sudah punya pertandingan juga menghasilkan 409.

## Struktur folder

```
database/   schema.sql, seed.sql
src/        server.js, app.js
  config/     koneksi database
  middleware/ autentikasi JWT, penanganan error
  routes/     auth, turnamen, tim, pemain
  utils/      response, validasi, pengecekan kepemilikan
tests/      api.test.js
```

## Progres mingguan

| Pertemuan | Pekerjaan | Commit |
|---|---|---|
| 9 | Setup project, skema database, koneksi MySQL | 6b0da84, 8de9d35, e15c1b8 |
| 10 | Autentikasi: register, login, JWT, refresh token, logout | ed61a80, 3d90115, 955dcd5 |
| 11 | CRUDS turnamen dengan hak akses pemilik | bb7031d, 161be83 |
| 12 | CRUDS tim dan pemain, uji integrasi otomatis | 8dbfc9e, 264a12f, 7d323c2, 1505422 |
| 13 | Pertandingan dan input skor | belum |
| 14 | Klasemen otomatis dan pengumuman | belum |
| 15 | Perapian dan data uji | belum |
| 16 | Finalisasi dan dokumentasi | belum |
