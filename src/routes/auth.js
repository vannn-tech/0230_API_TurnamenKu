const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const crypto = require('crypto');
const db = require('../config/db');
const { ok, HttpError, wrap } = require('../utils/response');
const v = require('../utils/validate');
const { requireLogin } = require('../middleware/auth');

const router = express.Router();
const ACCESS_TTL = '15m'; // REQ-AUTH-5
const REFRESH_DAYS = 7;

const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const publicUser = (u) => ({ id: u.id, nama: u.nama, email: u.email, peran: u.peran });

async function issueTokens(user) {
  const accessToken = jwt.sign({ peran: user.peran }, process.env.JWT_SECRET, {
    subject: String(user.id),
    expiresIn: ACCESS_TTL,
  });
  const refreshToken = crypto.randomBytes(48).toString('hex');
  await db.query(
    `INSERT INTO refresh_tokens (user_id, token_hash, kedaluwarsa_pada)
     VALUES (?, ?, DATE_ADD(UTC_TIMESTAMP(), INTERVAL ? DAY))`,
    [user.id, sha256(refreshToken), REFRESH_DAYS]
  );
  return { access_token: accessToken, refresh_token: refreshToken, user: publicUser(user) };
}

// POST /api/auth/register
router.post('/register', wrap(async (req, res) => {
  const b = req.body || {};
  const nama = v.text(b.nama, 'Nama', { max: 100 });
  const email = v.text(b.email, 'Email', { max: 150 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) throw new HttpError(400, 'Format email tidak valid');
  const password = v.text(b.password, 'Password', { min: 8, max: 72 });
  const peran = v.oneOf(b.peran, 'Peran', ['panitia', 'peserta']);

  // REQ-AUTH-3: peran Panitia mensyaratkan kode verifikasi di server
  if (peran === 'panitia' && b.kode_panitia !== process.env.KODE_PANITIA) {
    throw new HttpError(403, 'Kode panitia tidak valid');
  }
  const hash = await bcrypt.hash(password, 10); // REQ-AUTH-4
  try {
    const [r] = await db.query(
      'INSERT INTO users (nama, email, password_hash, peran) VALUES (?, ?, ?, ?)',
      [nama, email, hash, peran]
    );
    ok(res, { id: r.insertId, nama, email, peran }, 'Registrasi berhasil', 201);
  } catch (e) {
    if (e.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'Email sudah terdaftar');
    throw e;
  }
}));

// POST /api/auth/login
router.post('/login', wrap(async (req, res) => {
  const b = req.body || {};
  const email = String(b.email || '').trim().toLowerCase();
  const password = String(b.password || '');
  const [rows] = await db.query('SELECT * FROM users WHERE email = ?', [email]);
  const user = rows[0];
  // REQ-AUTH-6: pesan umum tanpa menyebut mana yang keliru
  const valid = user && (await bcrypt.compare(password, user.password_hash));
  if (!valid) throw new HttpError(401, 'Email atau password salah');
  ok(res, await issueTokens(user), 'Login berhasil');
}));

// POST /api/auth/refresh : rotasi refresh token (REQ-AUTH-8)
router.post('/refresh', wrap(async (req, res) => {
  const token = String((req.body || {}).refresh_token || '');
  const [rows] = await db.query(
    `SELECT rt.id AS rt_id, u.* FROM refresh_tokens rt JOIN users u ON u.id = rt.user_id
      WHERE rt.token_hash = ? AND rt.dicabut_pada IS NULL
        AND rt.kedaluwarsa_pada > UTC_TIMESTAMP()`,
    [sha256(token)]
  );
  if (!rows.length) throw new HttpError(401, 'Sesi berakhir, silakan masuk kembali');
  await db.query('UPDATE refresh_tokens SET dicabut_pada = UTC_TIMESTAMP() WHERE id = ?', [rows[0].rt_id]);
  ok(res, await issueTokens(rows[0]), 'Token diperbarui');
}));

// POST /api/auth/logout : mencabut refresh token (REQ-AUTH-11)
router.post('/logout', requireLogin, wrap(async (req, res) => {
  const token = String((req.body || {}).refresh_token || '');
  await db.query(
    `UPDATE refresh_tokens SET dicabut_pada = UTC_TIMESTAMP()
      WHERE user_id = ? AND token_hash = ? AND dicabut_pada IS NULL`,
    [req.user.id, sha256(token)]
  );
  ok(res, null, 'Logout berhasil');
}));

module.exports = router;
