/**
 *  app.js  -  Configuracion de Express
 *  CAPA DE PRESENTACION (entrada) + enrutado a CAPA DE LOGICA
 */
const express = require('express');
const path = require('path');
const cookieParser = require('cookie-parser');

const authRoutes = require('./src/routes/auth.routes');
const habitacionesRoutes = require('./src/routes/habitaciones.routes');
const reservasRoutes = require('./src/routes/reservas.routes');

const app = express();

// ---- Middlewares globales ----
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ---- Archivos estaticos (CAPA DE PRESENTACION) ----
app.use(express.static(path.join(__dirname, 'src/capa-presentacion/public')));

// ---- Vistas HTML ----
const viewsDir = path.join(__dirname, 'src/capa-presentacion/views');
const sendView = (file) => (req, res) => res.sendFile(path.join(viewsDir, file));

app.get('/',                    sendView('index.html'));
app.get('/login',               sendView('login.html'));
app.get('/registro',            sendView('registro.html'));
app.get('/catalogo',            sendView('catalogo.html'));
app.get('/crear-reserva',       sendView('crear-reserva.html'));
app.get('/mis-reservas',        sendView('mis-reservas.html'));
app.get('/admin',               sendView('admin/dashboard.html'));

// ---- API REST ----
app.use('/api/auth',         authRoutes);
app.use('/api/habitaciones', habitacionesRoutes);
app.use('/api/reservas',     reservasRoutes);

// ---- 404 ----
app.use((req, res) => {
  if (req.path.startsWith('/api/')) {
    return res.status(404).json({ ok: false, mensaje: 'Endpoint no encontrado' });
  }
  res.status(404).sendFile(path.join(viewsDir, 'index.html'));
});

// ---- Manejador global de errores ----
app.use((err, req, res, next) => {
  console.error('💥 Error:', err);
  res.status(err.status || 500).json({
    ok: false,
    mensaje: err.message || 'Error interno del servidor'
  });
});

module.exports = app;
