const jwt = require('jsonwebtoken');
const { HttpError } = require('../utils/response');

// Memverifikasi access token JWT pada header Authorization: Bearer <token>
const requireLogin = (req, res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    return next(new HttpError(401, 'Token tidak ditemukan'));
  }
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { id: Number(payload.sub), peran: payload.peran };
    next();
  } catch (e) {
    next(new HttpError(401, 'Token tidak valid atau kedaluwarsa'));
  }
};

const requirePanitia = (req, res, next) => {
  if (req.user.peran !== 'panitia') {
    return next(new HttpError(403, 'Anda tidak memiliki akses'));
  }
  next();
};

module.exports = { requireLogin, requirePanitia };
