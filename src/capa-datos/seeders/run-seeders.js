/**
 * CAPA DE DATOS - Seeders
 * Pobla la BD con admin, clientes de prueba y habitaciones reales.
 */
const bcrypt = require('bcryptjs');
const Usuario = require('../../capa-logica/modelos/Usuario');
const Habitacion = require('../../capa-logica/modelos/Habitacion');

async function ejecutarSeeders() {
  const totalUsuarios = await Usuario.count();
  if (totalUsuarios === 0) {
    const hashAdmin = await bcrypt.hash('admin123', 10);
    const hashUser  = await bcrypt.hash('123456',   10);
    await Usuario.bulkCreate([
      { nombre: 'Administrador', email: 'admin@hotel.com', password: hashAdmin, telefono: '3001234567', rol: 'administrador' },
      { nombre: 'Juan Perez',    email: 'juan@email.com',  password: hashUser,  telefono: '3101234567', rol: 'cliente' },
      { nombre: 'Maria Garcia',  email: 'maria@email.com', password: hashUser,  telefono: '3201234567', rol: 'cliente' }
    ]);
    console.log('🌱 Usuarios sembrados');
  }

  const totalHabs = await Habitacion.count();
  if (totalHabs === 0) {
    await Habitacion.bulkCreate([
      {
        numero: 101, tipo: 'Estandar', capacidad: 2, precioPorNoche: 180000,
        descripcion: 'Habitacion comoda con cama doble, bano privado y vista a la ciudad',
        servicios: ['WiFi','TV Smart','Aire acondicionado','Bano privado','Minibar'],
        imagenes: [
          'https://images.unsplash.com/photo-1611892440504-42a792e24d32?w=1200',
          'https://images.unsplash.com/photo-1590490360182-c33d57733427?w=1200'
        ],
        disponible: true
      },
      {
        numero: 201, tipo: 'Deluxe', capacidad: 3, precioPorNoche: 280000,
        descripcion: 'Habitacion espaciosa con cama king, sofa cama y balcon privado',
        servicios: ['WiFi','TV Smart','Aire acondicionado','Bano privado','Minibar','Balcon','Jacuzzi'],
        imagenes: [
          'https://images.unsplash.com/photo-1582719478250-c89cae4dc85b?w=1200',
          'https://images.unsplash.com/photo-1566665797739-1674de7a421a?w=1200'
        ],
        disponible: true
      },
      {
        numero: 301, tipo: 'Suite Presidencial', capacidad: 5, precioPorNoche: 500000,
        descripcion: 'Suite de lujo con sala, comedor, cocina equipada y vista panoramica',
        servicios: ['WiFi','TV Smart','Aire acondicionado','Bano privado','Minibar','Balcon','Jacuzzi','Sala','Cocina','Vista panoramica'],
        imagenes: [
          'https://images.unsplash.com/photo-1591088398332-8a7791972843?w=1200',
          'https://images.unsplash.com/photo-1578683010236-d716f9a3f461?w=1200'
        ],
        disponible: true
      },
      {
        numero: 102, tipo: 'Estandar', capacidad: 2, precioPorNoche: 180000,
        descripcion: 'Habitacion luminosa con cama doble y escritorio de trabajo',
        servicios: ['WiFi','TV Smart','Aire acondicionado','Bano privado'],
        imagenes: ['https://images.unsplash.com/photo-1631049307264-da0ec9d70304?w=1200'],
        disponible: true
      },
      {
        numero: 202, tipo: 'Deluxe', capacidad: 4, precioPorNoche: 320000,
        descripcion: 'Deluxe familiar con dos camas dobles y balcon',
        servicios: ['WiFi','TV Smart','Aire acondicionado','Bano privado','Minibar','Balcon'],
        imagenes: ['https://images.unsplash.com/photo-1618773928121-c32242e63f39?w=1200'],
        disponible: true
      }
    ]);
    console.log('🌱 Habitaciones sembradas');
  }
}

// Permite ejecutarlo standalone con: node src/capa-datos/seeders/run-seeders.js
if (require.main === module) {
  require('dotenv').config();
  const { sequelize } = require('../config/database');
  (async () => {
    await sequelize.sync({ alter: true });
    await ejecutarSeeders();
    process.exit(0);
  })();
}

module.exports = ejecutarSeeders;
