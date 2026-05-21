/**
 * CAPA DE LOGICA - Middleware de autenticacion (JWT)
 */
const jwt = require('jsonwebtoken');

function obtenerToken(req) {
  const h = req.headers.authorization;
  if (h && h.startsWith('Bearer ')) return h.slice(7);
  if (req.cookies && req.cookies.token) return req.cookies.token;
  return null;
}

function requireAuth(req, res, next) {
  const token = obtenerToken(req);
  if (!token) return res.status(401).json({ ok: false, mensaje: 'No autenticado' });
  try {
    req.usuario = jwt.verify(token, process.env.JWT_SECRET || 'cambia_esta_clave_super_secreta_en_produccion');
    next();
  } catch {
    res.status(401).json({ ok: false, mensaje: 'Token invalido o expirado' });
  }
}

function requireAdmin(req, res, next) {
  if (!req.usuario || req.usuario.rol !== 'administrador') {
    return res.status(403).json({ ok: false, mensaje: 'Acceso solo para administradores' });
  }
  next();
}

module.exports = { requireAuth, requireAdmin };
