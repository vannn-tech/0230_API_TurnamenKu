-- Skema basis data TurnamenKu (MySQL 8.0, InnoDB, utf8mb4)
-- Sesuai Lampiran B.2 (Kamus Data) pada SRS.
-- Jalankan: mysql -u root -p < database/schema.sql

CREATE DATABASE IF NOT EXISTS turnamenku CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE turnamenku;

DROP TABLE IF EXISTS pengumuman;
DROP TABLE IF EXISTS pertandingan;
DROP TABLE IF EXISTS pemain;
DROP TABLE IF EXISTS tim;
DROP TABLE IF EXISTS turnamen;
DROP TABLE IF EXISTS refresh_tokens;
DROP TABLE IF EXISTS users;

CREATE TABLE users (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  nama          VARCHAR(100) NOT NULL,
  email         VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(60)  NOT NULL,
  peran         ENUM('panitia','peserta') NOT NULL,
  dibuat_pada   DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB;

CREATE TABLE refresh_tokens (
  id               INT AUTO_INCREMENT PRIMARY KEY,
  user_id          INT NOT NULL,
  token_hash       CHAR(64) NOT NULL UNIQUE,
  kedaluwarsa_pada DATETIME NOT NULL,
  dicabut_pada     DATETIME NULL,
  CONSTRAINT fk_rt_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB;

CREATE TABLE turnamen (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  panitia_id      INT NOT NULL,
  nama            VARCHAR(100) NOT NULL,
  cabang          VARCHAR(50)  NOT NULL,
  lokasi          VARCHAR(150) NOT NULL,
  tanggal_mulai   DATE NOT NULL,
  tanggal_selesai DATE NOT NULL,
  deskripsi       TEXT NULL,
  status          ENUM('akan_datang','berlangsung','selesai') NOT NULL DEFAULT 'akan_datang',
  CONSTRAINT fk_turnamen_panitia FOREIGN KEY (panitia_id) REFERENCES users(id) ON DELETE RESTRICT,
  CONSTRAINT ck_turnamen_tanggal CHECK (tanggal_selesai >= tanggal_mulai),
  INDEX idx_turnamen_nama (nama),
  INDEX idx_turnamen_cabang (cabang)
) ENGINE=InnoDB;

CREATE TABLE tim (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  turnamen_id   INT NOT NULL,
  nama          VARCHAR(60)  NOT NULL,
  singkatan     VARCHAR(5)   NOT NULL,
  asal_instansi VARCHAR(100) NOT NULL,
  nama_manajer  VARCHAR(100) NOT NULL,
  kontak        VARCHAR(20)  NULL,
  CONSTRAINT fk_tim_turnamen FOREIGN KEY (turnamen_id) REFERENCES turnamen(id) ON DELETE CASCADE,
  CONSTRAINT ck_tim_singkatan CHECK (CHAR_LENGTH(singkatan) BETWEEN 2 AND 5),
  CONSTRAINT uq_tim_nama UNIQUE (turnamen_id, nama)
) ENGINE=InnoDB;

CREATE TABLE pemain (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  tim_id         INT NOT NULL,
  nama           VARCHAR(80) NOT NULL,
  nomor_punggung SMALLINT UNSIGNED NOT NULL,
  posisi         VARCHAR(50) NULL,
  aktif          TINYINT(1) NOT NULL DEFAULT 1,
  CONSTRAINT fk_pemain_tim FOREIGN KEY (tim_id) REFERENCES tim(id) ON DELETE CASCADE,
  CONSTRAINT ck_pemain_nomor CHECK (nomor_punggung <= 999),
  CONSTRAINT uq_pemain_nomor UNIQUE (tim_id, nomor_punggung)
) ENGINE=InnoDB;

CREATE TABLE pertandingan (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  turnamen_id INT NOT NULL,
  tim_a_id    INT NOT NULL,
  tim_b_id    INT NOT NULL,
  jadwal      DATETIME NOT NULL,
  lokasi      VARCHAR(150) NULL,
  putaran     TINYINT UNSIGNED NOT NULL DEFAULT 1,
  skor_a      SMALLINT UNSIGNED NULL,
  skor_b      SMALLINT UNSIGNED NULL,
  status      ENUM('terjadwal','selesai','ditunda') NOT NULL DEFAULT 'terjadwal',
  -- tim_a_id dan tim_b_id CASCADE agar hapus turnamen tetap bisa menghapus pertandingan;
  -- penolakan hapus tim yang sudah punya pertandingan (409) dilakukan oleh API.
  CONSTRAINT fk_ptd_turnamen FOREIGN KEY (turnamen_id) REFERENCES turnamen(id) ON DELETE CASCADE,
  CONSTRAINT fk_ptd_tim_a FOREIGN KEY (tim_a_id) REFERENCES tim(id) ON DELETE CASCADE,
  CONSTRAINT fk_ptd_tim_b FOREIGN KEY (tim_b_id) REFERENCES tim(id) ON DELETE CASCADE,
  CONSTRAINT ck_ptd_beda CHECK (tim_a_id <> tim_b_id),
  CONSTRAINT ck_ptd_putaran CHECK (putaran >= 1)
) ENGINE=InnoDB;

CREATE TABLE pengumuman (
  id          INT AUTO_INCREMENT PRIMARY KEY,
  turnamen_id INT NOT NULL,
  penulis_id  INT NOT NULL,
  judul       VARCHAR(100)  NOT NULL,
  isi         VARCHAR(1000) NOT NULL,
  dibuat_pada DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_pgm_turnamen FOREIGN KEY (turnamen_id) REFERENCES turnamen(id) ON DELETE CASCADE,
  CONSTRAINT fk_pgm_penulis FOREIGN KEY (penulis_id) REFERENCES users(id) ON DELETE RESTRICT
) ENGINE=InnoDB;
