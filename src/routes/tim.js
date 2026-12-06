const express = require('express');
const db = require('../config/db');
const { ok, HttpError, wrap } = require('../utils/response');
const v = require('../utils/validate');
const { requireLogin, requirePanitia } = require('../middleware/auth');
const { assertOwnsTurnamen, assertOwnsTim, missing } = require('../utils/owner');

// Dipasang pada /api/turnamen/:id/tim dan /api/tim
const nested = express.Router({ mergeParams: true });
const flat = express.Router();
nested.use(requireLogin);
flat.use(requireLogin);

function parseBody(b = {}) {
  return {
    nama: v.text(b.nama, 'Nama tim', { max: 60 }),
    singkatan: v.text(b.singkatan, 'Singkatan', { min: 2, max: 5 }),
    asal_instansi: v.text(b.asal_instansi, 'Asal instansi', { max: 100 }),
    nama_manajer: v.text(b.nama_manajer, 'Nama manajer', { max: 100 }),
    kontak: v.text(b.kontak, 'Kontak', { max: 20, required: false }),
  };
}

const dupToConflict = (e) => {
  if (e.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'Nama tim sudah digunakan'); // REQ-TIM-2
  throw e;
};

// GET /api/turnamen/:id/tim?q=   (REQ-TIM-3, REQ-TIM-6)
nested.get('/', wrap(async (req, res) => {
  const turnamenId = v.positiveId(req.params.id);
  const [t] = await db.query('SELECT id FROM turnamen WHERE id = ?', [turnamenId]);
  if (!t.length) throw missing('Turnamen');
  const args = [turnamenId];
  let w = '';
  if (req.query.q) {
    const term = v.likeTerm(req.query.q);
    w = 'AND (tim.nama LIKE ? OR tim.singkatan LIKE ? OR tim.asal_instansi LIKE ?)';
    args.push(term, term, term);
  }
  const [items] = await db.query(
    `SELECT tim.id, tim.turnamen_id, tim.nama, tim.singkatan, tim.asal_instansi,
            tim.nama_manajer, tim.kontak,
            (SELECT COUNT(*) FROM pemain WHERE tim_id = tim.id) AS jumlah_pemain
       FROM tim WHERE tim.turnamen_id = ? ${w} ORDER BY tim.nama`,
    args
  );
  ok(res, items);
}));

// POST /api/turnamen/:id/tim
nested.post('/', requirePanitia, wrap(async (req, res) => {
  const turnamenId = v.positiveId(req.params.id);
  await assertOwnsTurnamen(turnamenId, req.user.id);
  const d = parseBody(req.body);
  try {
    const [r] = await db.query(
      `INSERT INTO tim (turnamen_id, nama, singkatan, asal_instansi, nama_manajer, kontak)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [turnamenId, d.nama, d.singkatan, d.asal_instansi, d.nama_manajer, d.kontak]
    );
    ok(res, { id: r.insertId, turnamen_id: turnamenId, ...d }, 'Tim berhasil ditambahkan', 201);
  } catch (e) { dupToConflict(e); }
}));

// GET /api/tim/:id : detail tim beserta pemain
flat.get('/:id', wrap(async (req, res) => {
  const id = v.positiveId(req.params.id);
  const [rows] = await db.query('SELECT * FROM tim WHERE id = ?', [id]);
  if (!rows.length) throw missing('Tim');
  const [pemain] = await db.query(
    'SELECT id, tim_id, nama, nomor_punggung, posisi, aktif FROM pemain WHERE tim_id = ? ORDER BY nomor_punggung',
    [id]
  );
  ok(res, { ...rows[0], pemain });
}));

// PUT /api/tim/:id
flat.put('/:id', requirePanitia, wrap(async (req, res) => {
  const id = v.positiveId(req.params.id);
  await assertOwnsTim(id, req.user.id);
  const d = parseBody(req.body);
  try {
    await db.query(
      'UPDATE tim SET nama=?, singkatan=?, asal_instansi=?, nama_manajer=?, kontak=? WHERE id = ?',
      [d.nama, d.singkatan, d.asal_instansi, d.nama_manajer, d.kontak, id]
    );
    ok(res, { id, ...d }, 'Tim berhasil diubah');
  } catch (e) { dupToConflict(e); }
}));

// DELETE /api/tim/:id : ditolak 409 bila tim sudah memiliki pertandingan (REQ-TIM-5)
flat.delete('/:id', requirePanitia, wrap(async (req, res) => {
  const id = v.positiveId(req.params.id);
  await assertOwnsTim(id, req.user.id);
  const [[{ n }]] = await db.query(
    'SELECT COUNT(*) AS n FROM pertandingan WHERE tim_a_id = ? OR tim_b_id = ?', [id, id]
  );
  if (n > 0) throw new HttpError(409, 'Tim tidak dapat dihapus karena sudah memiliki pertandingan');
  await db.query('DELETE FROM tim WHERE id = ?', [id]);
  ok(res, null, 'Tim berhasil dihapus');
}));

module.exports = { nested, flat };
