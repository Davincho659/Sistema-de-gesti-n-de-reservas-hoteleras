/**
 * CAPA DE DATOS - Repositorio de Habitaciones
 */
const Habitacion = require('../../capa-logica/modelos/Habitacion');

class HabitacionRepository {
  listar(where = {}) { return Habitacion.findAll({ where, order: [['numero', 'ASC']] }); }
  buscarPorId(id)    { return Habitacion.findByPk(id); }
  buscarPorNumero(n) { return Habitacion.findOne({ where: { numero: n } }); }
  crear(data)        { return Habitacion.create(data); }
  actualizar(id, d)  { return Habitacion.update(d, { where: { id } }); }
  eliminar(id)       { return Habitacion.destroy({ where: { id } }); }
  contar()           { return Habitacion.count(); }
}

module.exports = new HabitacionRepository();
