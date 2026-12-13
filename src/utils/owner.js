const db = require('../config/db');
const { HttpError } = require('./response');

const forbidden = () => new HttpError(403, 'Anda tidak memiliki akses');
const missing = (what) => new HttpError(404, `${what} tidak ditemukan`);

// Memastikan pengguna adalah panitia pemilik turnamen (REQ-ROLE-3)
async function assertOwnsTurnamen(turnamenId, userId) {
  const [rows] = await db.query('SELECT panitia_id FROM turnamen WHERE id = ?', [turnamenId]);
  if (!rows.length) throw missing('Turnamen');
  if (rows[0].panitia_id !== userId) throw forbidden();
}

async function assertOwnsTim(timId, userId) {
  const [rows] = await db.query(
    'SELECT t.panitia_id FROM tim JOIN turnamen t ON t.id = tim.turnamen_id WHERE tim.id = ?',
    [timId]
  );
  if (!rows.length) throw missing('Tim');
  if (rows[0].panitia_id !== userId) throw forbidden();
}

async function assertOwnsPemain(pemainId, userId) {
  const [rows] = await db.query(
    `SELECT t.panitia_id FROM pemain p
       JOIN tim ON tim.id = p.tim_id
       JOIN turnamen t ON t.id = tim.turnamen_id
      WHERE p.id = ?`,
    [pemainId]
  );
  if (!rows.length) throw missing('Pemain');
  if (rows[0].panitia_id !== userId) throw forbidden();
}

async function assertOwnsPertandingan(pertandinganId, userId) {
  const [rows] = await db.query(
    'SELECT t.panitia_id FROM pertandingan p JOIN turnamen t ON t.id = p.turnamen_id WHERE p.id = ?',
    [pertandinganId]
  );
  if (!rows.length) throw missing('Pertandingan');
  if (rows[0].panitia_id !== userId) throw forbidden();
}

module.exports = { assertOwnsTurnamen, assertOwnsTim, assertOwnsPemain, assertOwnsPertandingan, missing };
