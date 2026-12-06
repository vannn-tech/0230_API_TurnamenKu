const { HttpError } = require('./response');

const bad = (msg) => new HttpError(400, msg);

const text = (v, label, { max, min = 1, required = true } = {}) => {
  if (v === undefined || v === null || String(v).trim() === '') {
    if (required) throw bad(`${label} wajib diisi`);
    return null;
  }
  const s = String(v).trim();
  if (s.length < min) throw bad(`${label} minimal ${min} karakter`);
  if (max && s.length > max) throw bad(`${label} maksimal ${max} karakter`);
  return s;
};

const dateOnly = (v, label) => {
  const s = text(v, label);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s))) {
    throw bad(`${label} harus berformat yyyy-MM-dd`);
  }
  return s;
};

const intRange = (v, label, min, max) => {
  const n = Number(v);
  if (v === undefined || v === null || v === '' || !Number.isInteger(n)) {
    throw bad(`${label} harus bilangan bulat`);
  }
  if (n < min || n > max) throw bad(`${label} harus antara ${min} dan ${max}`);
  return n;
};

const oneOf = (v, label, list) => {
  if (!list.includes(v)) throw bad(`${label} harus salah satu dari: ${list.join(', ')}`);
  return v;
};

const positiveId = (v) => {
  const n = Number(v);
  if (!Number.isInteger(n) || n < 1) throw new HttpError(404, 'Data tidak ditemukan');
  return n;
};

const pageParams = (query) => {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 20));
  return { page, limit, offset: (page - 1) * limit };
};

const likeTerm = (q) => `%${String(q).replace(/[\\%_]/g, (c) => '\\' + c)}%`;

module.exports = { text, dateOnly, intRange, oneOf, positiveId, pageParams, likeTerm };
