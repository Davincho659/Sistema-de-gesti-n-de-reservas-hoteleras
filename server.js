/**
 * ============================================================
 *  SERVIDOR PRINCIPAL  -  Hotel Reservas Pro
 *  Arquitectura en Capas (3-Tier)
 * ============================================================
 */
require('dotenv').config();
const app = require('./app');
const { sequelize } = require('./src/capa-datos/config/database');
const ejecutarSeeders = require('./src/capa-datos/seeders/run-seeders');

const PORT = process.env.PORT || 3000;

(async () => {
  try {
    await sequelize.authenticate();
    console.log('✅ Conexion a SQLite establecida');

    await sequelize.sync();
    console.log('✅ Modelos sincronizados');

    // Sembrar datos si la base esta vacia
    await ejecutarSeeders();

    app.listen(PORT, () => {
      console.log('');
      console.log('============================================');
      console.log('🏨  HOTEL RESERVAS PRO');
      console.log(`🚀  Servidor corriendo en http://localhost:${PORT}`);
      console.log('============================================');
      console.log('👤 Admin:   admin@hotel.com   / admin123');
      console.log('👤 Cliente: juan@email.com    / 123456');
      console.log('============================================');
    });
  } catch (error) {
    console.error('❌ Error al iniciar el servidor:', error);
    process.exit(1);
  }
})();
