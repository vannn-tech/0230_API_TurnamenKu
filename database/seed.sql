-- Data uji TurnamenKu. Semua akun memakai password: password123
USE turnamenku;

INSERT INTO users (nama, email, password_hash, peran) VALUES
 ('Panitia Uji',  'panitia@turnamenku.test', '$2b$10$GUmWiP5t7RHB7lv4qAdZcuERl0peeOMfExenLi4Awb6XNQ2H6KJsu', 'panitia'),
 ('Peserta Uji',  'peserta@turnamenku.test', '$2b$10$GUmWiP5t7RHB7lv4qAdZcuERl0peeOMfExenLi4Awb6XNQ2H6KJsu', 'peserta');

INSERT INTO turnamen (panitia_id, nama, cabang, lokasi, tanggal_mulai, tanggal_selesai, deskripsi, status) VALUES
 (1, 'Liga Futsal UMY 2026', 'Futsal', 'GOR UMY, Bantul', '2026-12-10', '2026-12-20', 'Liga antarfakultas.', 'akan_datang'),
 (1, 'Mobile Legends Cup', 'Mobile Legends', 'Lab Komputer FT UMY', '2026-11-01', '2026-11-15', 'Turnamen e-sport kampus.', 'selesai');

INSERT INTO tim (turnamen_id, nama, singkatan, asal_instansi, nama_manajer, kontak) VALUES
 (1, 'FT United',  'FTU', 'Fakultas Teknik UMY',  'Rizky Pratama', '081234567890'),
 (1, 'FEB Rangers','FEB', 'Fakultas Ekonomi UMY', 'Dewi Lestari',  '081298765432'),
 (1, 'FK Warriors','FKW', 'Fakultas Kedokteran',  'Bagas Wicaksono', NULL),
 (1, 'FISIP Eagles','FIS','Fakultas Ilmu Sosial', 'Nadia Putri',   NULL);

INSERT INTO pemain (tim_id, nama, nomor_punggung, posisi, aktif) VALUES
 (1, 'Andi Saputra', 10, 'Pivot', 1),
 (1, 'Budi Hartono',  1, 'Kiper', 1),
 (1, 'Candra Wijaya', 7, 'Flank', 1),
 (2, 'Dimas Prakoso', 9, 'Pivot', 1),
 (2, 'Eko Susanto',   1, 'Kiper', 1);

INSERT INTO pertandingan (turnamen_id, tim_a_id, tim_b_id, jadwal, lokasi, putaran, skor_a, skor_b, status) VALUES
 (1, 1, 2, '2026-12-10 08:00:00', 'GOR UMY, Bantul', 1, 3, 1,    'selesai'),
 (1, 3, 4, '2026-12-10 10:00:00', 'GOR UMY, Bantul', 1, 2, 2,    'selesai'),
 (1, 1, 3, '2026-12-14 08:00:00', 'GOR UMY, Bantul', 2, NULL, NULL, 'terjadwal'),
 (1, 2, 4, '2026-12-14 10:00:00', 'GOR UMY, Bantul', 2, NULL, NULL, 'ditunda');
