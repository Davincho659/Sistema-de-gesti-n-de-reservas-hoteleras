/**
 * CAPA DE LOGICA - Controlador de Autenticacion
 */
const AuthService = require('../servicios/AuthService');

const COOKIE_OPTS = {
  httpOnly: true,
  sameSite: 'lax',
  maxAge: 7 * 24 * 60 * 60 * 1000
};

class AuthController {
  async registrar(req, res) {
    try {
      const usuario = await AuthService.registrar(req.body);
      res.status(201).json({ ok: true, usuario });
    } catch (e) {
      res.status(400).json({ ok: false, mensaje: e.message });
    }
  }

  async login(req, res) {
    try {
      const { token, usuario } = await AuthService.login(req.body);
      res.cookie('token', token, COOKIE_OPTS);
      res.json({ ok: true, token, usuario });
    } catch (e) {
      res.status(401).json({ ok: false, mensaje: e.message });
    }
  }

  logout(req, res) {
    res.clearCookie('token');
    res.json({ ok: true });
  }

  me(req, res) {
    res.json({ ok: true, usuario: req.usuario });
  }
}

module.exports = new AuthController();
