/**
 * CAPA DE LOGICA - Controlador de Habitaciones
 */
const HabitacionRepository = require('../../capa-datos/repositorios/HabitacionRepository');
const ReservaRepository = require('../../capa-datos/repositorios/ReservaRepository');
const DisponibilidadService = require('../servicios/DisponibilidadService');

/* ---------- helpers ---------- */
function expandirNoches(checkIn, checkOut) {
  const out = [];
  const a = new Date(checkIn + 'T00:00:00');
  const b = new Date(checkOut + 'T00:00:00');
  for (let d = new Date(a); d < b; d.setDate(d.getDate() + 1)) {
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

function validarHabitacion(data, parcial = false) {
  const errs = [];
  const req = (k, msg) => { if (!parcial && (data[k] === undefined || data[k] === null || data[k] === '')) errs.push(msg); };
  req('numero', 'Numero requerido');
  req('tipo',   'Tipo requerido');
  req('capacidad', 'Capacidad requerida');
  req('precioPorNoche', 'Precio requerido');

  if (data.numero !== undefined && (!Number.isInteger(+data.numero) || +data.numero < 1 || +data.numero > 9999))
    errs.push('Numero invalido (1-9999)');
  if (data.capacidad !== undefined && (+data.capacidad < 1 || +data.capacidad > 10))
    errs.push('Capacidad debe estar entre 1 y 10');
  if (data.precioPorNoche !== undefined && (+data.precioPorNoche < 10000 || +data.precioPorNoche > 10000000))
    errs.push('Precio debe estar entre $10.000 y $10.000.000');
  if (data.tipo !== undefined && !['Estandar', 'Deluxe', 'Suite Presidencial', 'Familiar', 'Economica'].includes(data.tipo))
    errs.push('Tipo invalido');
  if (data.descripcion !== undefined && String(data.descripcion).length > 500)
    errs.push('Descripcion demasiado larga (max 500)');
  return errs;
}

class HabitacionController {
  async listar(req, res) {
    try {
      const { checkIn, checkOut, tipo, capacidadMin, precioMax } = req.query;
      let habitaciones = await HabitacionRepository.listar();

      if (tipo)         habitaciones = habitaciones.filter(h => h.tipo === tipo);
      if (capacidadMin) habitaciones = habitaciones.filter(h => h.capacidad >= +capacidadMin);
      if (precioMax)    habitaciones = habitaciones.filter(h => h.precioPorNoche <= +precioMax);

      if (checkIn && checkOut) {
        habitaciones = await Promise.all(habitaciones.map(async h => {
          const libre = await DisponibilidadService.estaDisponible(h.id, checkIn, checkOut);
          return { ...h.toJSON(), disponible: h.disponible && libre };
        }));
      } else {
        habitaciones = habitaciones.map(h => h.toJSON());
      }
      res.json({ ok: true, habitaciones });
    } catch (e) { res.status(500).json({ ok: false, mensaje: e.message }); }
  }

  async detalle(req, res) {
    try {
      const h = await HabitacionRepository.buscarPorId(req.params.id);
      if (!h) return res.status(404).json({ ok: false, mensaje: 'Habitacion no encontrada' });
      res.json({ ok: true, habitacion: h });
    } catch (e) { res.status(500).json({ ok: false, mensaje: e.message }); }
  }

  /**
   * GET /api/habitaciones/:id/ocupadas
   * Devuelve lista de noches ocupadas (YYYY-MM-DD) por reservas activas.
   */
  async fechasOcupadas(req, res) {
    try {
      const reservas = await ReservaRepository.listarActivasPorHabitacion(req.params.id);
      const fechas = new Set();
      reservas.forEach(r => expandirNoches(r.checkIn, r.checkOut).forEach(d => fechas.add(d)));
      res.json({ ok: true, fechas: [...fechas].sort(), rangos: reservas.map(r => ({ checkIn: r.checkIn, checkOut: r.checkOut })) });
    } catch (e) { res.status(500).json({ ok: false, mensaje: e.message }); }
  }

  async crear(req, res) {
    try {
      const errs = validarHabitacion(req.body);
      if (errs.length) return res.status(400).json({ ok: false, mensaje: errs.join(' - '), errores: errs });

      const existe = await HabitacionRepository.buscarPorNumero(+req.body.numero);
      if (existe) return res.status(409).json({ ok: false, mensaje: 'Ya existe una habitacion con ese numero' });

      const data = {
        numero: +req.body.numero,
        tipo: req.body.tipo,
        capacidad: +req.body.capacidad,
        precioPorNoche: +req.body.precioPorNoche,
        descripcion: req.body.descripcion || '',
        servicios: Array.isArray(req.body.servicios) ? req.body.servicios : [],
        imagenes: Array.isArray(req.body.imagenes) ? req.body.imagenes : [],
        disponible: req.body.disponible !== false
      };
      const creada = await HabitacionRepository.crear(data);
      res.status(201).json({ ok: true, habitacion: creada });
    } catch (e) { res.status(400).json({ ok: false, mensaje: e.message }); }
  }

  async actualizar(req, res) {
    try {
      const h = await HabitacionRepository.buscarPorId(req.params.id);
      if (!h) return res.status(404).json({ ok: false, mensaje: 'Habitacion no encontrada' });

      const errs = validarHabitacion(req.body, true);
      if (errs.length) return res.status(400).json({ ok: false, mensaje: errs.join(' - '), errores: errs });

      if (req.body.numero && +req.body.numero !== h.numero) {
        const otra = await HabitacionRepository.buscarPorNumero(+req.body.numero);
        if (otra) return res.status(409).json({ ok: false, mensaje: 'Ya existe una habitacion con ese numero' });
      }

      const campos = ['numero', 'tipo', 'capacidad', 'precioPorNoche', 'descripcion', 'servicios', 'imagenes', 'disponible'];
      const data = {};
      campos.forEach(c => { if (req.body[c] !== undefined) data[c] = req.body[c]; });
      await HabitacionRepository.actualizar(req.params.id, data);
      const actualizada = await HabitacionRepository.buscarPorId(req.params.id);
      res.json({ ok: true, habitacion: actualizada });
    } catch (e) { res.status(400).json({ ok: false, mensaje: e.message }); }
  }

  async eliminar(req, res) {
    try {
      const h = await HabitacionRepository.buscarPorId(req.params.id);
      if (!h) return res.status(404).json({ ok: false, mensaje: 'Habitacion no encontrada' });

      const activas = await ReservaRepository.listarActivasPorHabitacion(req.params.id);
      if (activas.length > 0) {
        return res.status(409).json({
          ok: false,
          mensaje: `No se puede eliminar: tiene ${activas.length} reserva(s) activa(s). Cancelelas primero.`
        });
      }
      await HabitacionRepository.eliminar(req.params.id);
      res.json({ ok: true });
    } catch (e) { res.status(400).json({ ok: false, mensaje: e.message }); }
  }
}

module.exports = new HabitacionController();
