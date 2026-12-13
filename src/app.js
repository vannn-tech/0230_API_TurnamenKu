const express = require('express');
const cors = require('cors');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
app.use(cors());
app.use(express.json());

app.get('/api/health', (req, res) =>
  res.json({ success: true, message: 'TurnamenKu API berjalan', data: null })
);

const tim = require('./routes/tim');
const pemain = require('./routes/pemain');
const pertandingan = require('./routes/pertandingan');

app.use('/api/auth', require('./routes/auth'));
app.use('/api/turnamen/:id/tim', tim.nested);
app.use('/api/turnamen/:id/pertandingan', pertandingan.nested);
app.use('/api/turnamen', require('./routes/turnamen'));
app.use('/api/tim/:id/pemain', pemain.nested);
app.use('/api/tim', tim.flat);
app.use('/api/pemain', pemain.flat);
app.use('/api/pertandingan', pertandingan.flat);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
