// Uji integrasi sederhana (REQ-QUAL-6). Server harus sudah berjalan dan KODE_PANITIA
// pada lingkungan pengujian harus sama dengan server.
//   KODE_PANITIA=... npm test            (BASE_URL bawaan: http://127.0.0.1:3000)
const test = require('node:test');
const assert = require('node:assert');

const BASE = process.env.BASE_URL || 'http://127.0.0.1:3000';
const KODE = process.env.KODE_PANITIA || 'ganti-kode-panitia';
const stamp = Date.now();

async function call(method, path, { body, token } = {}) {
  const res = await fetch(BASE + path, {
    method,
    headers: {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const json = await res.json();
  return { status: res.status, ...json };
}

const ctx = {};

test('registrasi dan login', async () => {
  let r = await call('POST', '/api/auth/register', {
    body: { nama: 'Panitia A', email: `a${stamp}@t.test`, password: 'password123', peran: 'panitia', kode_panitia: KODE },
  });
  assert.equal(r.status, 201);
  r = await call('POST', '/api/auth/register', {
    body: { nama: 'Panitia A', email: `a${stamp}@t.test`, password: 'password123', peran: 'panitia', kode_panitia: KODE },
  });
  assert.equal(r.status, 409);
  r = await call('POST', '/api/auth/register', {
    body: { nama: 'X', email: `x${stamp}@t.test`, password: 'password123', peran: 'panitia', kode_panitia: 'salah' },
  });
  assert.equal(r.status, 403);
  r = await call('POST', '/api/auth/register', { body: { nama: 'X', email: 'bukan-email', password: 'password123', peran: 'peserta' } });
  assert.equal(r.status, 400);
  await call('POST', '/api/auth/register', {
    body: { nama: 'Peserta B', email: `b${stamp}@t.test`, password: 'password123', peran: 'peserta' },
  });
  r = await call('POST', '/api/auth/login', { body: { email: `a${stamp}@t.test`, password: 'salah-salah' } });
  assert.equal(r.status, 401);
  assert.equal(r.message, 'Email atau password salah');
  r = await call('POST', '/api/auth/login', { body: { email: `a${stamp}@t.test`, password: 'password123' } });
  assert.equal(r.status, 200);
  ctx.panitia = r.data;
  r = await call('POST', '/api/auth/login', { body: { email: `b${stamp}@t.test`, password: 'password123' } });
  ctx.peserta = r.data;
  assert.equal(ctx.peserta.user.peran, 'peserta');
});

test('refresh token diputar dan logout mencabut', async () => {
  let r = await call('POST', '/api/auth/refresh', { body: { refresh_token: ctx.panitia.refresh_token } });
  assert.equal(r.status, 200);
  const baru = r.data;
  r = await call('POST', '/api/auth/refresh', { body: { refresh_token: ctx.panitia.refresh_token } });
  assert.equal(r.status, 401); // token lama sudah dicabut
  ctx.panitia = baru;
  r = await call('POST', '/api/auth/logout', { token: baru.access_token, body: { refresh_token: baru.refresh_token } });
  assert.equal(r.status, 200);
  r = await call('POST', '/api/auth/refresh', { body: { refresh_token: baru.refresh_token } });
  assert.equal(r.status, 401);
  r = await call('POST', '/api/auth/login', { body: { email: `a${stamp}@t.test`, password: 'password123' } });
  ctx.panitia = r.data;
});

test('endpoint terlindungi menolak tanpa token', async () => {
  const r = await call('GET', '/api/turnamen');
  assert.equal(r.status, 401);
});

test('CRUDS turnamen dan hak akses', async () => {
  const t = ctx.panitia.access_token;
  const body = { nama: `Liga ${stamp}`, cabang: 'Futsal', lokasi: 'GOR', tanggal_mulai: '2026-12-10', tanggal_selesai: '2026-12-20' };
  let r = await call('POST', '/api/turnamen', { token: ctx.peserta.access_token, body });
  assert.equal(r.status, 403);
  r = await call('POST', '/api/turnamen', { token: t, body: { ...body, tanggal_selesai: '2026-12-01' } });
  assert.equal(r.status, 400);
  r = await call('POST', '/api/turnamen', { token: t, body });
  assert.equal(r.status, 201);
  ctx.turnamenId = r.data.id;
  r = await call('GET', `/api/turnamen?q=${stamp}`, { token: ctx.peserta.access_token });
  assert.equal(r.data.total, 1);
  r = await call('GET', `/api/turnamen/${ctx.turnamenId}`, { token: ctx.peserta.access_token });
  assert.equal(r.data.jumlah_tim, 0);
  r = await call('PUT', `/api/turnamen/${ctx.turnamenId}`, { token: ctx.peserta.access_token, body });
  assert.equal(r.status, 403);
  r = await call('PUT', `/api/turnamen/${ctx.turnamenId}`, { token: t, body: { ...body, status: 'berlangsung' } });
  assert.equal(r.status, 200);
  // panitia lain bukan pemilik
  await call('POST', '/api/auth/register', {
    body: { nama: 'Panitia C', email: `c${stamp}@t.test`, password: 'password123', peran: 'panitia', kode_panitia: KODE },
  });
  const c = (await call('POST', '/api/auth/login', { body: { email: `c${stamp}@t.test`, password: 'password123' } })).data;
  r = await call('DELETE', `/api/turnamen/${ctx.turnamenId}`, { token: c.access_token });
  assert.equal(r.status, 403);
});

test('tim dan pemain', async () => {
  const t = ctx.panitia.access_token;
  const tim = { nama: 'FT United', singkatan: 'FTU', asal_instansi: 'Teknik', nama_manajer: 'Rizky' };
  let r = await call('POST', `/api/turnamen/${ctx.turnamenId}/tim`, { token: t, body: { ...tim, singkatan: 'F' } });
  assert.equal(r.status, 400);
  r = await call('POST', `/api/turnamen/${ctx.turnamenId}/tim`, { token: t, body: tim });
  assert.equal(r.status, 201);
  const timId = r.data.id;
  r = await call('POST', `/api/turnamen/${ctx.turnamenId}/tim`, { token: t, body: tim });
  assert.equal(r.status, 409);
  assert.equal(r.message, 'Nama tim sudah digunakan');

  r = await call('POST', `/api/tim/${timId}/pemain`, { token: t, body: { nama: 'Andi', nomor_punggung: 10, posisi: 'Pivot' } });
  assert.equal(r.status, 201);
  const pemainId = r.data.id;
  r = await call('POST', `/api/tim/${timId}/pemain`, { token: t, body: { nama: 'Budi', nomor_punggung: 10 } });
  assert.equal(r.status, 409);
  r = await call('POST', `/api/tim/${timId}/pemain`, { token: t, body: { nama: 'Budi', nomor_punggung: 1000 } });
  assert.equal(r.status, 400);
  await call('POST', `/api/tim/${timId}/pemain`, { token: t, body: { nama: 'Candra', nomor_punggung: 1 } });

  r = await call('GET', `/api/tim/${timId}`, { token: ctx.peserta.access_token });
  assert.deepEqual(r.data.pemain.map((p) => p.nomor_punggung), [1, 10]); // urut nomor punggung
  r = await call('GET', `/api/turnamen/${ctx.turnamenId}/tim?q=ftu`, { token: ctx.peserta.access_token });
  assert.equal(r.data[0].jumlah_pemain, 2);
  r = await call('GET', `/api/tim/${timId}/pemain?q=pivot`, { token: ctx.peserta.access_token });
  assert.equal(r.data.length, 1);
  r = await call('PUT', `/api/pemain/${pemainId}`, { token: t, body: { nama: 'Andi S', nomor_punggung: 10, aktif: false } });
  assert.equal(r.data.aktif, false);
  r = await call('DELETE', `/api/pemain/${pemainId}`, { token: t });
  assert.equal(r.status, 200);
  r = await call('DELETE', `/api/tim/${timId}`, { token: t });
  assert.equal(r.status, 200);
});

test('hapus turnamen', async () => {
  const r = await call('DELETE', `/api/turnamen/${ctx.turnamenId}`, { token: ctx.panitia.access_token });
  assert.equal(r.status, 200);
  const g = await call('GET', `/api/turnamen/${ctx.turnamenId}`, { token: ctx.panitia.access_token });
  assert.equal(g.status, 404);
});
