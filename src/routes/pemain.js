const express = require('express');
const db = require('../config/db');
const { ok, HttpError, wrap } = require('../utils/response');
const v = require('../utils/validate');
const { requireLogin, requirePanitia } = require('../middleware/auth');
const { assertOwnsTim, assertOwnsPemain, missing } = require('../utils/owner');

// Dipasang pada /api/tim/:id/pemain dan /api/pemain
const nested = express.Router({ mergeParams: true });
const flat = express.Router();
nested.use(requireLogin);
flat.use(requireLogin);

function parseBody(b = {}) {
  let aktif = 1;
  if (b.aktif !== undefined) {
    if (![true, false, 0, 1].includes(b.aktif)) throw new HttpError(400, 'Aktif harus true atau false');
    aktif = b.aktif ? 1 : 0;
  }
  return {
    nama: v.text(b.nama, 'Nama pemain', { max: 80 }),
    nomor_punggung: v.intRange(b.nomor_punggung, 'Nomor punggung', 0, 999),
    posisi: v.text(b.posisi, 'Posisi', { max: 50, required: false }),
    aktif,
  };
}

const dupToConflict = (e) => {
  if (e.code === 'ER_DUP_ENTRY') throw new HttpError(409, 'Nomor punggung sudah digunakan'); // REQ-PMN-2
  throw e;
};

const asBool = (p) => ({ ...p, aktif: !!p.aktif });

// GET /api/tim/:id/pemain?q=   (REQ-PMN-3, REQ-PMN-6)
nested.get('/', wrap(async (req, res) => {
  const timId = v.positiveId(req.params.id);
  const [t] = await db.query('SELECT id FROM tim WHERE id = ?', [timId]);
  if (!t.length) throw missing('Tim');
  const args = [timId];
  let w = '';
  if (req.query.q) {
    const term = v.likeTerm(req.query.q);
    w = 'AND (nama LIKE ? OR CAST(nomor_punggung AS CHAR) LIKE ? OR posisi LIKE ?)';
    args.push(term, term, term);
  }
  const [items] = await db.query(
    `SELECT id, tim_id, nama, nomor_punggung, posisi, aktif FROM pemain
      WHERE tim_id = ? ${w} ORDER BY nomor_punggung`,
    args
  );
  ok(res, items.map(asBool));
}));

// POST /api/tim/:id/pemain
nested.post('/', requirePanitia, wrap(async (req, res) => {
  const timId = v.positiveId(req.params.id);
  await assertOwnsTim(timId, req.user.id);
  const d = parseBody(req.body);
  try {
    const [r] = await db.query(
      'INSERT INTO pemain (tim_id, nama, nomor_punggung, posisi, aktif) VALUES (?, ?, ?, ?, ?)',
      [timId, d.nama, d.nomor_punggung, d.posisi, d.aktif]
    );
    ok(res, asBool({ id: r.insertId, tim_id: timId, ...d }), 'Pemain berhasil ditambahkan', 201);
  } catch (e) { dupToConflict(e); }
}));

// GET /api/pemain/:id
flat.get('/:id', wrap(async (req, res) => {
  const id = v.positiveId(req.params.id);
  const [rows] = await db.query(
    'SELECT id, tim_id, nama, nomor_punggung, posisi, aktif FROM pemain WHERE id = ?', [id]
  );
  if (!rows.length) throw missing('Pemain');
  ok(res, asBool(rows[0]));
}));

// PUT /api/pemain/:id
flat.put('/:id', requirePanitia, wrap(async (req, res) => {
  const id = v.positiveId(req.params.id);
  await assertOwnsPemain(id, req.user.id);
  const d = parseBody(req.body);
  try {
    await db.query(
      'UPDATE pemain SET nama=?, nomor_punggung=?, posisi=?, aktif=? WHERE id = ?',
      [d.nama, d.nomor_punggung, d.posisi, d.aktif, id]
    );
    ok(res, asBool({ id, ...d }), 'Pemain berhasil diubah');
  } catch (e) { dupToConflict(e); }
}));

// DELETE /api/pemain/:id
flat.delete('/:id', requirePanitia, wrap(async (req, res) => {
  const id = v.positiveId(req.params.id);
  await assertOwnsPemain(id, req.user.id);
  await db.query('DELETE FROM pemain WHERE id = ?', [id]);
  ok(res, null, 'Pemain berhasil dihapus');
}));

module.exports = { nested, flat };
