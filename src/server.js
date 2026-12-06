require('dotenv').config();
const app = require('./app');

const port = Number(process.env.PORT || 3000);
if (!process.env.JWT_SECRET) {
  console.error('JWT_SECRET belum diisi. Salin .env.example menjadi .env lalu isi nilainya.');
  process.exit(1);
}
// 0.0.0.0 agar dapat diakses emulator (10.0.2.2) dan perangkat di jaringan yang sama
app.listen(port, '0.0.0.0', () => console.log(`TurnamenKu API berjalan di http://localhost:${port}`));
