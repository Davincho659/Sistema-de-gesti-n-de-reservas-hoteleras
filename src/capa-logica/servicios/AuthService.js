/**
 * CAPA DE LOGICA - Servicio de Autenticacion
 */
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const UsuarioRepository = require('../../capa-datos/repositorios/UsuarioRepository');

class AuthService {
  async registrar({ nombre, email, password, telefono }) {
    if (!nombre || !email || !password) throw new Error('Faltan campos obligatorios');
    if (password.length < 6) throw new Error('La contrasena debe tener al menos 6 caracteres');

    const existe = await UsuarioRepository.buscarPorEmail(email);
    if (existe) throw new Error('El email ya esta registrado');

    const hash = await bcrypt.hash(password, 10);
    const usuario = await UsuarioRepository.crear({
      nombre, email, telefono, password: hash, rol: 'cliente'
    });
    return this._publico(usuario);
  }

  async login({ email, password }) {
    const usuario = await UsuarioRepository.buscarPorEmail(email);
    if (!usuario) throw new Error('Credenciales invalidas');

    const ok = await bcrypt.compare(password, usuario.password);
    if (!ok) throw new Error('Credenciales invalidas');

    const token = jwt.sign(
      { id: usuario.id, email: usuario.email, rol: usuario.rol, nombre: usuario.nombre },
      process.env.JWT_SECRET || 'cambia_esta_clave_super_secreta_en_produccion',
      { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
    );
    return { token, usuario: this._publico(usuario) };
  }

  _publico(u) {
    return { id: u.id, nombre: u.nombre, email: u.email, telefono: u.telefono, rol: u.rol };
  }
}

module.exports = new AuthService();
