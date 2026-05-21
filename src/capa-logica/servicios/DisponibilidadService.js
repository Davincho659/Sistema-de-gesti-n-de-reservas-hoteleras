/**
 * CAPA DE LOGICA - Servicio de Disponibilidad
 */
const ReservaRepository = require('../../capa-datos/repositorios/ReservaRepository');

class DisponibilidadService {
  async estaDisponible(habitacionId, checkIn, checkOut) {
    const conflictos = await ReservaRepository.buscarSolapadas(habitacionId, checkIn, checkOut);
    return conflictos.length === 0;
  }
}

module.exports = new DisponibilidadService();
