const express = require('express');
const db = require('../config/db');
const { ok, HttpError, wrap } = require('../utils/response');
const v = require('../utils/validate');
const { requireLogin, requirePanitia } = require('../middleware/auth');
const { assertOwnsTurnamen, assertOwnsPertandingan, missing } = require('../utils/owner');

// Dipasang pada /api/turnamen/:id/pertandingan dan /api/pertandingan
const nested = express.Router({ mergeParams: true });
const flat = express.Router();
nested.use(requireLogin);
flat.use(requireLogin);

const STATUS = ['terjadwal', 'selesai', 'ditunda'];

// Kolom yang dikirim ke klien. Jadwal diformat yyyy-MM-dd HH:mm (UTC, SRS Bab 6).
const SELECT = `
  SELECT p.id, p.turnamen_id, p.tim_a_id, p.tim_b_id,
         a.nama AS tim_a_nama, a.singkatan AS tim_a_singkatan,
         b.nama AS tim_b_nama, b.singkatan AS tim_b_singkatan,
         DATE_FORMAT(p.jadwal, '%Y-%m-%d %H:%i') AS jadwal,
         p.lokasi, p.putaran, p.skor_a, p.skor_b, p.status
    FROM pertandingan p
    JOIN tim a ON a.id = p.tim_a_id
    JOIN tim b ON b.id = p.tim_b_id`;

// Jadwal diterima sebagai "yyyy-MM-dd HH:mm" atau "yyyy-MM-ddTHH:mm" (wajib, REQ-PTD-1)
function parseJadwal(value) {
  const s = v.text(value, 'Jadwal');
  const m = /^(\d{4})-(\d{2})-(\d{2})[ T](\d{2}):(\d{2})(?::\d{2})?$/.exec(s);
  const valid = m && Number(m[2]) >= 1 && Number(m[2]) <= 12 && Number(m[3]) >= 1 && Number(m[3]) <= 31
    && Number(m[4]) <= 23 && Number(m[5]) <= 59 && !Number.isNaN(Date.parse(`${m[1]}-${m[2]}-${m[3]}`));
  if (!valid) throw new HttpError(400, 'Jadwal harus berformat yyyy-MM-dd HH:mm');
  return `${m[1]}-${m[2]}-${m[3]} ${m[4]}:${m[5]}:00`;
}

// Skor bilangan bulat >= 0; wajib berdua saat selesai, harus kosong selain itu (REQ-PTD-3)
function parseSkor(b, status) {
  const empty = (x) => x === undefined || x === null || x === '';
  if (status === 'selesai') {
    if (empty(b.skor_a) || empty(b.skor_b)) throw new HttpError(400, 'Kedua skor wajib diisi untuk pertandingan selesai');
    return [v.intRange(b.skor_a, 'Skor tim A', 0, 999), v.intRange(b.skor_b, 'Skor tim B', 0, 999)];
  }
  if (!empty(b.skor_a) || !empty(b.skor_b)) {
    throw new HttpError(400, 'Skor harus kosong untuk pertandingan terjadwal atau ditunda');
  }
  return [null, null];
}

// Memeriksa tim A dan tim B: berbeda, dan keduanya milik turnamen yang sama (REQ-PTD-2)
async function parseBody(b = {}, turnamenId) {
  const timA = v.intRange(b.tim_a_id, 'Tim A', 1, 2147483647);
  const timB = v.intRange(b.tim_b_id, 'Tim B', 1, 2147483647);
  if (timA === timB) throw new HttpError(400, 'Tim A dan tim B tidak boleh sama');
  const [rows] = await db.query('SELECT id FROM tim WHERE turnamen_id = ? AND id IN (?, ?)', [turnamenId, timA, timB]);
  if (rows.length !== 2) throw new HttpError(400, 'Kedua tim harus berasal dari turnamen ini');
  const status = b.status === undefined ? 'terjadwal' : v.oneOf(b.status, 'Status', STATUS);
  const [skor_a, skor_b] = parseSkor(b, status);
  return {
    tim_a_id: timA,
    tim_b_id: timB,
    jadwal: parseJadwal(b.jadwal),
    lokasi: v.text(b.lokasi, 'Lokasi', { max: 150, required: false }),
    putaran: b.putaran === undefined ? 1 : v.intRange(b.putaran, 'Putaran', 1, 255),
    skor_a,
    skor_b,
    status,
  };
}

async function findOne(id) {
  const [rows] = await db.query(`${SELECT} WHERE p.id = ?`, [id]);
  if (!rows.length) throw missing('Pertandingan');
  return rows[0];
}

// GET /api/turnamen/:id/pertandingan?q=&status=   (REQ-PTD-4, REQ-PTD-7)
nested.get('/', wrap(async (req, res) => {
  const turnamenId = v.positiveId(req.params.id);
  const [t] = await db.query('SELECT id FROM turnamen WHERE id = ?', [turnamenId]);
  if (!t.length) throw missing('Turnamen');
  const where = ['p.turnamen_id = ?'];
  const args = [turnamenId];
  if (req.query.q) {
    const term = v.likeTerm(req.query.q);
    where.push('(a.nama LIKE ? OR a.singkatan LIKE ? OR b.nama LIKE ? OR b.singkatan LIKE ?)');
    args.push(term, term, term, term);
  }
  if (req.query.status) {
    where.push('p.status = ?');
    args.push(v.oneOf(req.query.status, 'Status', STATUS));
  }
  const [items] = await db.query(
    `${SELECT} WHERE ${where.join(' AND ')} ORDER BY p.jadwal, p.id`,
    args
  );
  ok(res, items);
}));

// POST /api/turnamen/:id/pertandingan   (REQ-PTD-1)
nested.post('/', requirePanitia, wrap(async (req, res) => {
  const turnamenId = v.positiveId(req.params.id);
  await assertOwnsTurnamen(turnamenId, req.user.id);
  const d = await parseBody(req.body, turnamenId);
  const [r] = await db.query(
    `INSERT INTO pertandingan (turnamen_id, tim_a_id, tim_b_id, jadwal, lokasi, putaran, skor_a, skor_b, status)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [turnamenId, d.tim_a_id, d.tim_b_id, d.jadwal, d.lokasi, d.putaran, d.skor_a, d.skor_b, d.status]
  );
  ok(res, await findOne(r.insertId), 'Pertandingan berhasil ditambahkan', 201);
}));

// GET /api/pertandingan/:id
flat.get('/:id', wrap(async (req, res) => {
  ok(res, await findOne(v.positiveId(req.params.id)));
}));

// PUT /api/pertandingan/:id : mengubah jadwal, lokasi, status, dan skor kapan saja (REQ-PTD-5)
flat.put('/:id', requirePanitia, wrap(async (req, res) => {
  const id = v.positiveId(req.params.id);
  await assertOwnsPertandingan(id, req.user.id);
  const [[cur]] = await db.query('SELECT turnamen_id FROM pertandingan WHERE id = ?', [id]);
  const d = await parseBody(req.body, cur.turnamen_id);
  await db.query(
    `UPDATE pertandingan SET tim_a_id=?, tim_b_id=?, jadwal=?, lokasi=?, putaran=?, skor_a=?, skor_b=?, status=?
      WHERE id = ?`,
    [d.tim_a_id, d.tim_b_id, d.jadwal, d.lokasi, d.putaran, d.skor_a, d.skor_b, d.status, id]
  );
  ok(res, await findOne(id), 'Pertandingan berhasil diubah');
}));

// DELETE /api/pertandingan/:id   (REQ-PTD-6)
flat.delete('/:id', requirePanitia, wrap(async (req, res) => {
  const id = v.positiveId(req.params.id);
  await assertOwnsPertandingan(id, req.user.id);
  await db.query('DELETE FROM pertandingan WHERE id = ?', [id]);
  ok(res, null, 'Pertandingan berhasil dihapus');
}));

module.exports = { nested, flat };
