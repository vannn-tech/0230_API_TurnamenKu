const notFound = (req, res) =>
  res.status(404).json({ success: false, message: 'Endpoint tidak ditemukan', data: null });

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ success: false, message: 'Format JSON tidak valid', data: null });
  }
  const status = err.status || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({
    success: false,
    message: status >= 500 ? 'Terjadi kesalahan pada server' : err.message,
    data: null,
  });
};

module.exports = { notFound, errorHandler };
