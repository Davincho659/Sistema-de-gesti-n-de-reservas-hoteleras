/**
 * ====================================================================
 *  PATRON BUILDER  -  ReservaBuilder
 * ====================================================================
 *
 *  Problema que resuelve
 *  ---------------------
 *  Una "Reserva" es un objeto complejo:
 *    - se construye en multiples pasos (habitacion, fechas, huespedes,
 *      servicios extras, cupon, metodo de pago)
 *    - tiene parametros opcionales (servicios extras, cupon)
 *    - requiere validaciones incrementales y calculos automaticos
 *      (noches, subtotal, descuento, total) DESPUES de cada paso
 *
 *  Sin Builder caeriamos en un constructor con 10+ parametros, mezclando
 *  validacion y representacion, dificil de leer y mantener.
 *
 *  Ventajas obtenidas con Builder
 *  ------------------------------
 *    1. API fluida y legible: builder.conHabitacion().conFechas()...
 *    2. Validacion en cada paso -> feedback inmediato en el frontend
 *    3. Recalculo automatico de precios
 *    4. Facilmente extensible (agregar un nuevo paso = un nuevo metodo)
 *    5. Separa el "como se arma" del "que es" (Reserva final inmutable)
 *
 *  Ubicacion en la arquitectura: CAPA DE LOGICA DE NEGOCIO
 * ====================================================================
 */
class ReservaBuilder {
  constructor(usuarioId) {
    this.reset();
    this.reserva.usuarioId = usuarioId;
    this.errores = [];
  }

  reset() {
    this.reserva = {
      id: null,
      usuarioId: null,
      habitacionId: null,
      habitacion: null,
      checkIn: null,
      checkOut: null,
      noches: 0,
      huespedes: [],
      serviciosExtras: [],
      cuponDescuento: null,
      descuentoPorcentaje: 0,
      subtotal: 0,
      descuentoMonto: 0,
      precioTotal: 0,
      metodoPago: null,
      estado: 'pendiente',
      fechaCreacion: new Date()
    };
  }

  // ----------------------------------------------------------------
  // PASO 1 - Habitacion
  // ----------------------------------------------------------------
  conHabitacion(habitacionId, habitacionData) {
    this.errores = [];

    if (!habitacionId || !habitacionData) {
      this.errores.push({ campo: 'habitacion', mensaje: 'Debe seleccionar una habitacion' });
      return this;
    }
    if (habitacionData.disponible === false) {
      this.errores.push({ campo: 'habitacion', mensaje: 'Habitacion no disponible' });
      return this;
    }

    this.reserva.habitacionId = habitacionId;
    this.reserva.habitacion = {
      id: habitacionId,
      tipo: habitacionData.tipo,
      numero: habitacionData.numero,
      capacidad: habitacionData.capacidad,
      precioPorNoche: habitacionData.precioPorNoche,
      imagenes: habitacionData.imagenes || []
    };
    this.calcularSubtotal();
    return this;
  }

  // ----------------------------------------------------------------
  // PASO 2 - Fechas
  // ----------------------------------------------------------------
  conFechas(checkIn, checkOut) {
    this.errores = [];
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const fIn  = new Date(checkIn);
    const fOut = new Date(checkOut);

    if (isNaN(fIn) || isNaN(fOut)) {
      this.errores.push({ campo: 'checkIn', mensaje: 'Fechas invalidas' });
      return this;
    }
    if (fIn < hoy) {
      this.errores.push({ campo: 'checkIn', mensaje: 'La fecha de entrada no puede ser en el pasado' });
    }
    if (fOut <= fIn) {
      this.errores.push({ campo: 'checkOut', mensaje: 'La fecha de salida debe ser posterior a la de entrada' });
    }
    if (this.errores.length > 0) return this;

    this.reserva.checkIn  = checkIn;
    this.reserva.checkOut = checkOut;
    this.reserva.noches   = Math.ceil((fOut - fIn) / (1000 * 60 * 60 * 24));
    this.calcularSubtotal();
    return this;
  }

  // ----------------------------------------------------------------
  // PASO 3 - Huespedes
  // ----------------------------------------------------------------
  conHuespedes(huespedes) {
    this.errores = [];

    if (!Array.isArray(huespedes) || huespedes.length === 0) {
      this.errores.push({ campo: 'huespedes', mensaje: 'Debe agregar al menos un huesped' });
      return this;
    }
    if (this.reserva.habitacion && huespedes.length > this.reserva.habitacion.capacidad) {
      this.errores.push({
        campo: 'huespedes',
        mensaje: `La habitacion solo admite ${this.reserva.habitacion.capacidad} personas`
      });
      return this;
    }
    huespedes.forEach((h, i) => {
      if (!h.nombre || !h.cedula) {
        this.errores.push({ campo: `huesped-${i}`, mensaje: `Complete los datos del huesped ${i + 1}` });
      }
    });
    if (this.errores.length > 0) return this;

    this.reserva.huespedes = huespedes;
    return this;
  }

  // ----------------------------------------------------------------
  // PASO 4 - Servicios extras (OPCIONAL)
  // ----------------------------------------------------------------
  conServiciosExtras(servicios) {
    this.errores = [];
    this.reserva.serviciosExtras = Array.isArray(servicios) ? servicios : [];
    this.calcularSubtotal();
    return this;
  }

  agregarServicioExtra(servicio) {
    this.reserva.serviciosExtras.push(servicio);
    this.calcularSubtotal();
    return this;
  }

  removerServicioExtra(nombre) {
    this.reserva.serviciosExtras = this.reserva.serviciosExtras.filter(s => s.nombre !== nombre);
    this.calcularSubtotal();
    return this;
  }

  // ----------------------------------------------------------------
  // PASO 5 - Cupon de descuento (OPCIONAL)
  // ----------------------------------------------------------------
  conDescuento(codigo, cuponesDisponibles = []) {
    this.errores = [];
    if (!codigo) {
      this.reserva.cuponDescuento = null;
      this.reserva.descuentoPorcentaje = 0;
      this.calcularPrecioFinal();
      return this;
    }
    const cupon = cuponesDisponibles.find(c => c.codigo === codigo && c.activo);
    if (!cupon) {
      this.errores.push({ campo: 'cupon', mensaje: 'Cupon invalido o expirado' });
      return this;
    }
    this.reserva.cuponDescuento = codigo;
    this.reserva.descuentoPorcentaje = cupon.descuento;
    this.calcularPrecioFinal();
    return this;
  }

  // ----------------------------------------------------------------
  // PASO 6 - Metodo de pago
  // ----------------------------------------------------------------
  conMetodoPago(metodo) {
    this.errores = [];
    const validos = ['efectivo', 'tarjeta', 'transferencia', 'pse'];
    if (!validos.includes(metodo)) {
      this.errores.push({ campo: 'metodoPago', mensaje: 'Metodo de pago invalido' });
      return this;
    }
    this.reserva.metodoPago = metodo;
    return this;
  }

  // ----------------------------------------------------------------
  // Calculos automaticos
  // ----------------------------------------------------------------
  calcularSubtotal() {
    if (!this.reserva.habitacion || !this.reserva.noches) {
      this.reserva.subtotal = 0;
      return;
    }
    let subtotal = this.reserva.habitacion.precioPorNoche * this.reserva.noches;
    this.reserva.serviciosExtras.forEach(s => {
      subtotal += s.precio * (s.porNoche ? this.reserva.noches : 1);
    });
    this.reserva.subtotal = subtotal;
    this.calcularPrecioFinal();
  }

  calcularPrecioFinal() {
    this.reserva.descuentoMonto = Math.round(this.reserva.subtotal * (this.reserva.descuentoPorcentaje / 100));
    this.reserva.precioTotal    = this.reserva.subtotal - this.reserva.descuentoMonto;
  }

  // ----------------------------------------------------------------
  // Validacion + construccion final
  // ----------------------------------------------------------------
  validar() {
    const e = [];
    if (!this.reserva.habitacionId)             e.push('Falta seleccionar habitacion');
    if (!this.reserva.checkIn || !this.reserva.checkOut) e.push('Faltan fechas');
    if (this.reserva.huespedes.length === 0)    e.push('Faltan huespedes');
    if (!this.reserva.metodoPago)               e.push('Falta metodo de pago');
    return e;
  }

  getErrores()      { return this.errores; }
  tieneErrores()    { return this.errores.length > 0; }
  obtenerEstadoActual() { return { ...this.reserva }; }

  construir() {
    const errs = this.validar();
    if (errs.length > 0) throw new Error('Reserva incompleta: ' + errs.join(', '));

    this.reserva.id = 'RES-' + Date.now() + '-' + Math.random().toString(36).substr(2, 6).toUpperCase();
    this.reserva.fechaCreacion = new Date();
    return { ...this.reserva };
  }
}

module.exports = ReservaBuilder;
