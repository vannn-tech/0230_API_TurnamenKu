const express = require('express');
const db = require('../config/db');
const { ok, HttpError, wrap } = require('../utils/response');
const v = require('../utils/validate');
const { requireLogin, requirePanitia } = require('../middleware/auth');
const { assertOwnsTurnamen, missing } = require('../utils/owner');

const router = express.Router();
router.use(requireLogin);

const STATUS = ['akan_datang', 'berlangsung', 'selesai'];

function parseBody(b = {}) {
  const tanggal_mulai = v.dateOnly(b.tanggal_mulai, 'Tanggal mulai');
  const tanggal_selesai = v.dateOnly(b.tanggal_selesai, 'Tanggal selesai');
  if (tanggal_selesai < tanggal_mulai) {
    throw new HttpError(400, 'Tanggal selesai tidak boleh sebelum tanggal mulai'); // REQ-TRN-2
  }
  return {
    nama: v.text(b.nama, 'Nama', { max: 100 }),
    cabang: v.text(b.cabang, 'Cabang', { max: 50 }),
    lokasi: v.text(b.lokasi, 'Lokasi', { max: 150 }),
    tanggal_mulai,
    tanggal_selesai,
    deskripsi: v.text(b.deskripsi, 'Deskripsi', { max: 5000, required: false }),
    status: b.status === undefined ? 'akan_datang' : v.oneOf(b.status, 'Status', STATUS),
  };
}

// GET /api/turnamen?q=&status=&page=&limit=   (REQ-TRN-3, REQ-TRN-7)
router.get('/', wrap(async (req, res) => {
  const { page, limit, offset } = v.pageParams(req.query);
  const where = [];
  const args = [];
  if (req.query.q) {
    const t = v.likeTerm(req.query.q);
    where.push('(t.nama LIKE ? OR t.cabang LIKE ? OR t.lokasi LIKE ?)');
    args.push(t, t, t);
  }
  if (req.query.status) {
    where.push('t.status = ?');
    args.push(v.oneOf(req.query.status, 'Status', STATUS));
  }
  const w = where.length ? 'WHERE ' + where.join(' AND ') : '';
  const [[{ total }]] = await db.query(`SELECT COUNT(*) AS total FROM turnamen t ${w}`, args);
  const [items] = await db.query(
    `SELECT t.id, t.panitia_id, u.nama AS panitia_nama, t.nama, t.cabang, t.lokasi,
            t.tanggal_mulai, t.tanggal_selesai, t.status
       FROM turnamen t JOIN users u ON u.id = t.panitia_id
       ${w} ORDER BY t.tanggal_mulai DESC, t.id DESC LIMIT ? OFFSET ?`,
    [...args, limit, offset]
  );
  ok(res, { items, page, limit, total });
}));

// GET /api/turnamen/:id   (REQ-TRN-4)
router.get('/:id', wrap(async (req, res) => {
  const id = v.positiveId(req.params.id);
  const [rows] = await db.query(
    `SELECT t.*, u.nama AS panitia_nama,
            (SELECT COUNT(*) FROM tim WHERE turnamen_id = t.id) AS jumlah_tim,
            (SELECT COUNT(*) FROM pertandingan WHERE turnamen_id = t.id) AS jumlah_pertandingan
       FROM turnamen t JOIN users u ON u.id = t.panitia_id WHERE t.id = ?`,
    [id]
  );
  if (!rows.length) throw missing('Turnamen');
  ok(res, rows[0]);
}));

// POST /api/turnamen
router.post('/', requirePanitia, wrap(async (req, res) => {
  const d = parseBody(req.body);
  const [r] = await db.query(
    `INSERT INTO turnamen (panitia_id, nama, cabang, lokasi, tanggal_mulai, tanggal_selesai, deskripsi, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
    [req.user.id, d.nama, d.cabang, d.lokasi, d.tanggal_mulai, d.tanggal_selesai, d.deskripsi, d.status]
  );
  ok(res, { id: r.insertId, ...d }, 'Turnamen berhasil dibuat', 201);
}));

// PUT /api/turnamen/:id
router.put('/:id', requirePanitia, wrap(async (req, res) => {
  const id = v.positiveId(req.params.id);
  await assertOwnsTurnamen(id, req.user.id);
  const d = parseBody(req.body);
  await db.query(
    `UPDATE turnamen SET nama=?, cabang=?, lokasi=?, tanggal_mulai=?, tanggal_selesai=?, deskripsi=?, status=?
      WHERE id = ?`,
    [d.nama, d.cabang, d.lokasi, d.tanggal_mulai, d.tanggal_selesai, d.deskripsi, d.status, id]
  );
  ok(res, { id, ...d }, 'Turnamen berhasil diubah');
}));

// DELETE /api/turnamen/:id  (tim, pemain, pertandingan, pengumuman ikut terhapus: ON DELETE CASCADE)
router.delete('/:id', requirePanitia, wrap(async (req, res) => {
  const id = v.positiveId(req.params.id);
  await assertOwnsTurnamen(id, req.user.id);
  await db.query('DELETE FROM turnamen WHERE id = ?', [id]);
  ok(res, null, 'Turnamen berhasil dihapus');
}));

module.exports = router;
