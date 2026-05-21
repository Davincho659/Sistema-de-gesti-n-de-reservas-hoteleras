/**
 * CAPA DE DATOS - Repositorio de Usuarios
 * Abstrae el acceso al modelo Sequelize.
 */
const Usuario = require('../../capa-logica/modelos/Usuario');

class UsuarioRepository {
  crear(data)         { return Usuario.create(data); }
  buscarPorEmail(e)   { return Usuario.findOne({ where: { email: e } }); }
  buscarPorId(id)     { return Usuario.findByPk(id); }
  listar()            { return Usuario.findAll({ attributes: { exclude: ['password'] } }); }
}

module.exports = new UsuarioRepository();
