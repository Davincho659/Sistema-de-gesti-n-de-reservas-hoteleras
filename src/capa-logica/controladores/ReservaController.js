/**
 * CAPA DE LOGICA - Controlador de Reservas
 */
const ReservaBuilder = require('../builders/ReservaBuilder');
const ReservaRepository = require('../../capa-datos/repositorios/ReservaRepository');
const HabitacionRepository = require('../../capa-datos/repositorios/HabitacionRepository');
const DisponibilidadService = require('../servicios/DisponibilidadService');
const { SERVICIOS, CUPONES } = require('../modelos/ServicioExtra');

const ESTADOS_VALIDOS = ['pendiente', 'confirmada', 'cancelada', 'completada'];

class ReservaController {
  catalogos(req, res) {
    res.json({
      ok: true,
      servicios: SERVICIOS,
      metodosPago: ['efectivo', 'tarjeta', 'transferencia', 'pse']
    });
  }

  async cotizar(req, res) {
    try {
      const { habitacionId, checkIn, checkOut, huespedes, servicios, cupon } = req.body;
      const builder = new ReservaBuilder(req.usuario.id);

      if (habitacionId) {
        const h = await HabitacionRepository.buscarPorId(habitacionId);
        if (!h) return res.status(404).json({ ok: false, mensaje: 'Habitacion no existe' });
        builder.conHabitacion(h.id, h.toJSON());
      }
      if (checkIn && checkOut)      builder.conFechas(checkIn, checkOut);
      if (Array.isArray(huespedes)) builder.conHuespedes(huespedes);
      if (Array.isArray(servicios)) builder.conServiciosExtras(servicios);
      if (cupon !== undefined)      builder.conDescuento(cupon, CUPONES);

      // Validacion extra: conflicto de fechas
      let conflicto = false;
      if (habitacionId && checkIn && checkOut && new Date(checkOut) > new Date(checkIn)) {
        conflicto = !(await DisponibilidadService.estaDisponible(habitacionId, checkIn, checkOut));
      }

      const errores = builder.getErrores();
      if (conflicto) errores.push({ campo: 'fechas', mensaje: 'La habitacion ya esta ocupada en esas fechas' });

      res.json({
        ok: !errores.length,
        errores,
        conflicto,
        reserva: builder.obtenerEstadoActual()
      });
    } catch (e) {
      res.status(400).json({ ok: false, mensaje: e.message });
    }
  }

  async crear(req, res) {
    try {
      const { habitacionId, checkIn, checkOut, huespedes, servicios, cupon, metodoPago } = req.body;

      const libre = await DisponibilidadService.estaDisponible(habitacionId, checkIn, checkOut);
      if (!libre) return res.status(409).json({ ok: false, mensaje: 'La habitacion no esta disponible en esas fechas' });

      const habitacion = await HabitacionRepository.buscarPorId(habitacionId);
      if (!habitacion) return res.status(404).json({ ok: false, mensaje: 'Habitacion no existe' });

      const reserva = new ReservaBuilder(req.usuario.id)
        .conHabitacion(habitacion.id, habitacion.toJSON())
        .conFechas(checkIn, checkOut)
        .conHuespedes(huespedes || [])
        .conServiciosExtras(servicios || [])
        .conDescuento(cupon, CUPONES)
        .conMetodoPago(metodoPago)
        .construir();

      const creada = await ReservaRepository.crear(reserva);
      res.status(201).json({ ok: true, reserva: creada });
    } catch (e) {
      res.status(400).json({ ok: false, mensaje: e.message });
    }
  }

  async misReservas(req, res) {
    const reservas = await ReservaRepository.listarPorUsuario(req.usuario.id);
    res.json({ ok: true, reservas });
  }

  async cancelar(req, res) {
    const r = await ReservaRepository.buscarPorId(req.params.id);
    if (!r) return res.status(404).json({ ok: false, mensaje: 'Reserva no encontrada' });
    if (r.usuarioId !== req.usuario.id && req.usuario.rol !== 'administrador') {
      return res.status(403).json({ ok: false, mensaje: 'No autorizado' });
    }
    await ReservaRepository.actualizarEstado(r.id, 'cancelada');
    res.json({ ok: true });
  }

  // ---- ADMIN ----
  async listarTodas(req, res) {
    try {
      const reservas = await ReservaRepository.listarTodas();
      res.json({ ok: true, reservas });
    } catch (e) { res.status(500).json({ ok: false, mensaje: e.message }); }
  }

  async cambiarEstado(req, res) {
    try {
      const { estado } = req.body;
      if (!ESTADOS_VALIDOS.includes(estado))
        return res.status(400).json({ ok: false, mensaje: 'Estado invalido' });
      const r = await ReservaRepository.buscarPorId(req.params.id);
      if (!r) return res.status(404).json({ ok: false, mensaje: 'Reserva no encontrada' });
      await ReservaRepository.actualizarEstado(r.id, estado);
      res.json({ ok: true });
    } catch (e) { res.status(400).json({ ok: false, mensaje: e.message }); }
  }

  async estadisticas(req, res) {
    try {
      const [habitaciones, reservas] = await Promise.all([
        HabitacionRepository.listar(),
        ReservaRepository.listarTodas()
      ]);

      const activas = reservas.filter(r => ['pendiente', 'confirmada'].includes(r.estado));
      const hoy = new Date().toISOString().slice(0, 10);
      const ocupadasHoy = activas.filter(r => r.checkIn <= hoy && r.checkOut > hoy).length;

      const ingresosPorMes = {};
      reservas.filter(r => r.estado !== 'cancelada').forEach(r => {
        const k = new Date(r.createdAt).toISOString().slice(0, 7); // YYYY-MM
        ingresosPorMes[k] = (ingresosPorMes[k] || 0) + (r.precioTotal || 0);
      });

      const porEstado = { pendiente: 0, confirmada: 0, cancelada: 0, completada: 0 };
      reservas.forEach(r => { porEstado[r.estado] = (porEstado[r.estado] || 0) + 1; });

      const porTipo = {};
      reservas.filter(r => r.habitacion && r.estado !== 'cancelada').forEach(r => {
        porTipo[r.habitacion.tipo] = (porTipo[r.habitacion.tipo] || 0) + 1;
      });

      const ingresosTotales = reservas.filter(r => r.estado !== 'cancelada')
        .reduce((a, r) => a + (r.precioTotal || 0), 0);
      const promedio = habitaciones.length
        ? Math.round(habitaciones.reduce((a, h) => a + h.precioPorNoche, 0) / habitaciones.length) : 0;

      res.json({
        ok: true,
        stats: {
          totalHabitaciones: habitaciones.length,
          habitacionesDisponibles: habitaciones.filter(h => h.disponible).length,
          ocupadasHoy,
          ocupacionPct: habitaciones.length ? Math.round((ocupadasHoy / habitaciones.length) * 100) : 0,
          totalReservas: reservas.length,
          reservasActivas: activas.length,
          ingresosTotales,
          precioPromedio: promedio,
          tipos: new Set(habitaciones.map(h => h.tipo)).size,
          ingresosPorMes,
          porEstado,
          porTipo
        }
      });
    } catch (e) { res.status(500).json({ ok: false, mensaje: e.message }); }
  }
}

module.exports = new ReservaController();
