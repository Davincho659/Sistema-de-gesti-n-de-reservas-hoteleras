/**
 * CAPA DE DATOS - Repositorio de Reservas
 */
const { Op } = require('sequelize');
const Reserva = require('../../capa-logica/modelos/Reserva');
const Habitacion = require('../../capa-logica/modelos/Habitacion');
const Usuario = require('../../capa-logica/modelos/Usuario');

class ReservaRepository {
  crear(data) { return Reserva.create(data); }

  listarPorUsuario(usuarioId) {
    return Reserva.findAll({
      where: { usuarioId },
      include: [{ model: Habitacion, as: 'habitacion' }],
      order: [['createdAt', 'DESC']]
    });
  }

  listarTodas() {
    return Reserva.findAll({
      include: [
        { model: Habitacion, as: 'habitacion' },
        { model: Usuario,    as: 'usuario', attributes: { exclude: ['password'] } }
      ],
      order: [['createdAt', 'DESC']]
    });
  }

  buscarPorId(id) {
    return Reserva.findByPk(id, {
      include: [
        { model: Habitacion, as: 'habitacion' },
        { model: Usuario,    as: 'usuario', attributes: { exclude: ['password'] } }
      ]
    });
  }

  /** Conflictos: rangos solapados [checkIn, checkOut) en reservas activas. */
  buscarSolapadas(habitacionId, checkIn, checkOut) {
    return Reserva.findAll({
      where: {
        habitacionId,
        estado: { [Op.in]: ['pendiente', 'confirmada'] },
        [Op.and]: [
          { checkIn:  { [Op.lt]: checkOut } },
          { checkOut: { [Op.gt]: checkIn  } }
        ]
      }
    });
  }

  /** Todas las reservas activas (pendiente/confirmada) de una habitacion. */
  listarActivasPorHabitacion(habitacionId) {
    return Reserva.findAll({
      where: {
        habitacionId,
        estado: { [Op.in]: ['pendiente', 'confirmada'] }
      },
      attributes: ['id', 'checkIn', 'checkOut', 'estado'],
      order: [['checkIn', 'ASC']]
    });
  }

  actualizarEstado(id, estado) {
    return Reserva.update({ estado }, { where: { id } });
  }
}

module.exports = new ReservaRepository();
