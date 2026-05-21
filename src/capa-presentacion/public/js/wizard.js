/* ============================================================
   Wizard de Reserva - Frontend del Patron Builder
   - Carga fechas ocupadas y las deshabilita en el calendario
   - Valida que el rango [checkIn, checkOut) no cruce ninguna ocupada
   - Validaciones en tiempo real con feedback inmediato
   ============================================================ */
(async function () {
  const usuario = await Sesion.actual();
  if (!usuario) { location.href = '/login'; return; }

  const params = new URLSearchParams(location.search);
  const state = {
    habitacionId:    params.get('habitacion') ? +params.get('habitacion') : null,
    habitacion:      null,
    checkIn:         params.get('checkIn')  || '',
    checkOut:        params.get('checkOut') || '',
    huespedes:       [{ nombre: '', cedula: '', edad: '' }],
    serviciosExtras: [],
    cupon:           '',
    metodoPago:      null,
    cotizacion:      null,
    nochesOcupadas:  []   // YYYY-MM-DD[] - se recarga al cambiar habitacion
  };

  let step = state.habitacionId ? 2 : 1;
  let habitaciones = [];
  let servicios = [];
  let metodos = [];
  let fpIn = null, fpOut = null;

  try {
    const [hab, cat] = await Promise.all([
      API.get('/api/habitaciones'),
      API.get('/api/reservas/catalogos')
    ]);
    habitaciones = hab.habitaciones;
    servicios    = cat.servicios;
    metodos      = cat.metodosPago;
    if (state.habitacionId) {
      state.habitacion = habitaciones.find(h => h.id === state.habitacionId);
      await cargarOcupadas();
    }
  } catch (e) { toast(e.message, 'error'); }

  renderHabitaciones();
  renderServicios();
  renderMetodos();
  initDatepickers();
  renderHuespedes();
  goToStep(step);

  // ============================================================
  // Helpers
  // ============================================================
  function expandirNoches(checkIn, checkOut) {
    const out = [];
    const a = new Date(checkIn + 'T00:00:00');
    const b = new Date(checkOut + 'T00:00:00');
    for (let d = new Date(a); d < b; d.setDate(d.getDate() + 1)) {
      out.push(d.toISOString().slice(0, 10));
    }
    return out;
  }
  function rangoCruzaOcupada(checkIn, checkOut) {
    if (!checkIn || !checkOut) return false;
    const set = new Set(state.nochesOcupadas);
    return expandirNoches(checkIn, checkOut).some(d => set.has(d));
  }
  async function cargarOcupadas() {
    if (!state.habitacionId) { state.nochesOcupadas = []; return; }
    try {
      const r = await API.get(`/api/habitaciones/${state.habitacionId}/ocupadas`);
      state.nochesOcupadas = r.fechas || [];
    } catch { state.nochesOcupadas = []; }
  }

  // ============================================================
  // Render
  // ============================================================
  function renderHabitaciones() {
    document.getElementById('listaHabitaciones').innerHTML = habitaciones.map(h => {
      const sel = state.habitacionId === h.id;
      const dis = h.disponible === false;
      return `
      <div class="col-md-6">
        <label class="hr-card h-100 d-block p-0" style="cursor:${dis?'not-allowed':'pointer'};opacity:${dis?'.55':'1'};${sel?'border-color:var(--hr-primary);box-shadow:0 0 0 2px rgba(13,107,107,.15)':''}">
          <input type="radio" name="hab" value="${h.id}" class="d-none" ${sel?'checked':''} ${dis?'disabled':''}>
          <img src="${(h.imagenes&&h.imagenes[0])||''}" class="card-cover" style="height:150px">
          <div class="p-3">
            <div class="d-flex justify-content-between align-items-start">
              <span class="hr-badge-tipo">${h.tipo}</span>
              ${dis ? '<span class="estado cancelada">No disponible</span>' : ''}
            </div>
            <h6 class="fw-bold mt-2 mb-1">Habitacion ${h.numero}</h6>
            <div class="small text-muted mb-1"><i class="fa-solid fa-user-group me-1"></i>${h.capacidad} pers.</div>
            <div class="hr-price" style="font-size:1rem">${fmtMoney(h.precioPorNoche)} <small>/noche</small></div>
          </div>
        </label>
      </div>`;
    }).join('');
    document.querySelectorAll('input[name=hab]').forEach(r => {
      r.addEventListener('change', async () => {
        state.habitacionId = +r.value;
        state.habitacion = habitaciones.find(h => h.id === state.habitacionId);
        await cargarOcupadas();
        // re-aplicar al calendario
        if (fpIn)  fpIn.set('disable', buildDisable());
        if (fpOut) fpOut.set('disable', buildDisable());
        // Si las fechas previas ahora chocan, limpiarlas
        if (rangoCruzaOcupada(state.checkIn, state.checkOut)) {
          state.checkIn = ''; state.checkOut = '';
          if (fpIn)  fpIn.clear();
          if (fpOut) fpOut.clear();
          toast('Las fechas seleccionadas ya estan ocupadas para esta habitacion', 'error');
        }
        renderHabitaciones();
        renderHuespedes(); // refresca capacidad
        cotizar();
      });
    });
  }

  function renderHuespedes() {
    const list = document.getElementById('huespedesList');
    list.innerHTML = state.huespedes.map((h, i) => `
      <div class="hr-card p-3 mb-2">
        <div class="fw-semibold small mb-2">Huesped ${i + 1}</div>
        <div class="row g-2">
          <div class="col-md-5">
            <input class="form-control form-control-sm" placeholder="Nombre completo" value="${h.nombre}" data-i="${i}" data-k="nombre" minlength="3" maxlength="80">
            <div class="error-message"></div>
          </div>
          <div class="col-md-4">
            <input class="form-control form-control-sm" placeholder="Cedula" value="${h.cedula}" data-i="${i}" data-k="cedula" inputmode="numeric" pattern="\\d{6,12}" maxlength="12">
            <div class="error-message"></div>
          </div>
          <div class="col-md-3">
            <input class="form-control form-control-sm" type="number" placeholder="Edad" value="${h.edad}" data-i="${i}" data-k="edad" min="0" max="120">
            <div class="error-message"></div>
          </div>
        </div>
      </div>
    `).join('');
    list.querySelectorAll('input').forEach(inp => {
      inp.addEventListener('input', () => {
        const i = +inp.dataset.i, k = inp.dataset.k;
        state.huespedes[i][k] = inp.value;
        const errEl = inp.parentElement.querySelector('.error-message');
        let msg = '';
        if (k === 'nombre' && inp.value && inp.value.trim().length < 3) msg = 'Minimo 3 caracteres';
        if (k === 'cedula' && inp.value && !/^\d{6,12}$/.test(inp.value)) msg = 'Solo numeros, 6 a 12 digitos';
        if (k === 'edad' && inp.value && (+inp.value < 0 || +inp.value > 120)) msg = 'Edad invalida';
        const ok = inp.value.length > 0 && !msg;
        inp.classList.toggle('is-valid', ok);
        inp.classList.toggle('is-invalid', !!msg);
        if (errEl) errEl.textContent = msg;
      });
    });
    if (state.habitacion) {
      document.getElementById('capacidadInfo').textContent =
        `(maximo ${state.habitacion.capacidad} para esta habitacion)`;
      document.getElementById('numHuespedes').max = state.habitacion.capacidad;
    }
  }

  document.getElementById('numHuespedes').addEventListener('input', e => {
    const max = state.habitacion ? state.habitacion.capacidad : 10;
    const n = Math.max(1, Math.min(max, +e.target.value || 1));
    e.target.value = n;
    while (state.huespedes.length < n) state.huespedes.push({ nombre: '', cedula: '', edad: '' });
    while (state.huespedes.length > n) state.huespedes.pop();
    renderHuespedes();
  });

  function renderServicios() {
    document.getElementById('serviciosList').innerHTML = servicios.map(s => `
      <div class="col-md-6">
        <label class="hr-card p-3 d-flex align-items-start gap-3" style="cursor:pointer">
          <input type="checkbox" class="form-check-input mt-1" value="${s.id}" data-svc='${JSON.stringify(s)}'>
          <div>
            <div class="fw-semibold"><i class="fa-solid ${s.icono} me-1" style="color:var(--hr-primary)"></i> ${s.nombre}</div>
            <div class="small text-muted">${s.descripcion}</div>
            <div class="small mt-1"><strong>${fmtMoney(s.precio)}</strong> ${s.porNoche?'/noche':''}</div>
          </div>
        </label>
      </div>
    `).join('');
    document.querySelectorAll('#serviciosList input[type=checkbox]').forEach(cb => {
      cb.addEventListener('change', () => {
        const svc = JSON.parse(cb.dataset.svc);
        if (cb.checked) state.serviciosExtras.push(svc);
        else state.serviciosExtras = state.serviciosExtras.filter(s => s.id !== svc.id);
        cotizar();
      });
    });
  }

  function renderMetodos() {
    const labels = { efectivo:'Efectivo', tarjeta:'Tarjeta de credito', transferencia:'Transferencia', pse:'PSE' };
    const iconos = { efectivo:'fa-money-bill', tarjeta:'fa-credit-card', transferencia:'fa-building-columns', pse:'fa-globe' };
    document.getElementById('metodosPago').innerHTML = metodos.map(m => `
      <div class="col-md-6 col-lg-3">
        <label class="hr-card p-3 d-block text-center" style="cursor:pointer">
          <input type="radio" name="metodo" value="${m}" class="d-none">
          <i class="fa-solid ${iconos[m]} fs-4" style="color:var(--hr-primary)"></i>
          <div class="small fw-semibold mt-2">${labels[m]}</div>
        </label>
      </div>
    `).join('');
    document.querySelectorAll('input[name=metodo]').forEach(r => {
      r.addEventListener('change', () => {
        state.metodoPago = r.value;
        document.querySelectorAll('input[name=metodo]').forEach(x => {
          x.closest('label').style.borderColor = x.checked ? 'var(--hr-primary)' : '';
          x.closest('label').style.boxShadow   = x.checked ? '0 0 0 2px rgba(13,107,107,.15)' : '';
        });
      });
    });
  }

  function buildDisable() {
    return state.nochesOcupadas.slice();
  }

  function initDatepickers() {
    fpIn = flatpickr('#checkIn', {
      minDate: 'today', locale: 'es', dateFormat: 'Y-m-d',
      defaultDate: state.checkIn || null,
      disable: buildDisable(),
      onChange: ([d]) => {
        state.checkIn = d ? d.toISOString().slice(0,10) : '';
        // Si el checkout previo ya no es coherente, limpiar
        if (state.checkOut && new Date(state.checkOut) <= new Date(state.checkIn)) {
          state.checkOut = ''; if (fpOut) fpOut.clear();
        }
        validarFechas(); cotizar();
      }
    });
    fpOut = flatpickr('#checkOut', {
      minDate: new Date(Date.now()+86400000), locale: 'es', dateFormat: 'Y-m-d',
      defaultDate: state.checkOut || null,
      disable: buildDisable(),
      onChange: ([d]) => {
        state.checkOut = d ? d.toISOString().slice(0,10) : '';
        validarFechas(); cotizar();
      }
    });
  }

  function validarFechas() {
    const inEl  = document.getElementById('checkIn');
    const outEl = document.getElementById('checkOut');
    const errIn  = inEl.parentElement.querySelector('.error-message');
    const errOut = outEl.parentElement.querySelector('.error-message');
    errIn.textContent = ''; errOut.textContent = '';
    inEl.classList.remove('is-invalid','is-valid');
    outEl.classList.remove('is-invalid','is-valid');
    document.getElementById('infoFechas').style.display = 'none';

    if (!state.checkIn) return;
    const hoy = new Date(); hoy.setHours(0,0,0,0);
    const fIn = new Date(state.checkIn);
    if (fIn < hoy) { inEl.classList.add('is-invalid'); errIn.textContent = 'No puede ser en el pasado'; return; }
    inEl.classList.add('is-valid');

    if (!state.checkOut) return;
    const fOut = new Date(state.checkOut);
    if (fOut <= fIn) { outEl.classList.add('is-invalid'); errOut.textContent = 'Debe ser posterior al check-in'; return; }

    // Validar que el rango no cruce noches ocupadas
    if (rangoCruzaOcupada(state.checkIn, state.checkOut)) {
      outEl.classList.add('is-invalid');
      errOut.textContent = 'El rango cruza fechas ya reservadas';
      return;
    }
    outEl.classList.add('is-valid');

    const noches = Math.ceil((fOut - fIn) / 86400000);
    const total = state.habitacion ? fmtMoney(noches * state.habitacion.precioPorNoche) : '';
    document.getElementById('infoFechas').style.display = 'block';
    document.getElementById('textoNoches').innerHTML =
      `<strong>${noches}</strong> noche(s) ${total ? '- precio base estimado: <strong>'+total+'</strong>' : ''}`;
  }

  document.getElementById('aplicarCupon').addEventListener('click', () => {
    state.cupon = document.getElementById('cupon').value.trim();
    cotizar(true);
  });

  async function cotizar(mostrarErrorCupon = false) {
    try {
      const r = await API.post('/api/reservas/cotizar', {
        habitacionId:    state.habitacionId,
        checkIn:         state.checkIn || undefined,
        checkOut:        state.checkOut || undefined,
        huespedes:       state.huespedes.filter(h => h.nombre && h.cedula),
        servicios:       state.serviciosExtras,
        cupon:           state.cupon || undefined
      });
      state.cotizacion = r.reserva;
      pintarResumen();

      const errCupon = (r.errores || []).find(e => e.campo === 'cupon');
      const inputCupon = document.getElementById('cupon');
      const msg = inputCupon.parentElement.querySelector('.error-message');
      if (errCupon && mostrarErrorCupon) {
        inputCupon.classList.add('is-invalid'); inputCupon.classList.remove('is-valid');
        msg.textContent = errCupon.mensaje;
      } else if (state.cupon && !errCupon) {
        inputCupon.classList.add('is-valid'); inputCupon.classList.remove('is-invalid');
        msg.textContent = '';
        if (mostrarErrorCupon) toast('Cupon aplicado: -' + r.reserva.descuentoPorcentaje + '%');
      }
    } catch (e) { /* cotizacion parcial */ }
  }

  function pintarResumen() {
    const r = state.cotizacion;
    const box = document.getElementById('resumenLateral');
    if (!r || !r.habitacion) {
      box.innerHTML = '<span class="text-muted">Comienza seleccionando una habitacion</span>';
      return;
    }
    const lines = [];
    lines.push(`<div class="summary-line"><span>Habitacion ${r.habitacion.numero} (${r.habitacion.tipo})</span><span>${fmtMoney(r.habitacion.precioPorNoche)}/noche</span></div>`);
    if (r.noches) lines.push(`<div class="summary-line"><span>${r.noches} noche(s)</span><span>${fmtMoney(r.habitacion.precioPorNoche*r.noches)}</span></div>`);
    r.serviciosExtras.forEach(s => {
      lines.push(`<div class="summary-line"><span><i class="fa-solid ${s.icono} me-1"></i>${s.nombre}</span><span>${fmtMoney(s.precio*(s.porNoche?r.noches||1:1))}</span></div>`);
    });
    if (r.descuentoMonto > 0) {
      lines.push(`<div class="summary-line text-success"><span>Descuento (${r.descuentoPorcentaje}%)</span><span>- ${fmtMoney(r.descuentoMonto)}</span></div>`);
    }
    lines.push(`<div class="summary-line total"><span>Total</span><span>${fmtMoney(r.precioTotal)}</span></div>`);
    box.innerHTML = lines.join('');

    document.getElementById('resumenFinal').innerHTML = `
      <div class="hr-card p-3">${lines.join('')}</div>
      <div class="mt-3 small text-muted">
        <strong>Check-in:</strong> ${r.checkIn || '-'} &nbsp;
        <strong>Check-out:</strong> ${r.checkOut || '-'} <br>
        <strong>Huespedes:</strong> ${r.huespedes.length} &nbsp;
        <strong>Pago:</strong> ${state.metodoPago || '-'}
      </div>`;
  }

  function validarPaso(n) {
    if (n === 1 && !state.habitacionId) return 'Selecciona una habitacion';
    if (n === 2) {
      if (!state.checkIn || !state.checkOut) return 'Selecciona ambas fechas';
      if (new Date(state.checkOut) <= new Date(state.checkIn)) return 'La fecha de salida debe ser posterior al check-in';
      if (rangoCruzaOcupada(state.checkIn, state.checkOut)) return 'El rango cruza fechas ya reservadas';
    }
    if (n === 3) {
      if (!state.huespedes.length) return 'Agrega al menos un huesped';
      if (state.habitacion && state.huespedes.length > state.habitacion.capacidad) return 'Excede la capacidad de la habitacion';
      if (state.huespedes.some(h => !h.nombre || h.nombre.trim().length < 3)) return 'Nombre minimo 3 caracteres en cada huesped';
      if (state.huespedes.some(h => !/^\d{6,12}$/.test(h.cedula || ''))) return 'Cedula invalida (6-12 digitos) en algun huesped';
    }
    if (n === 5 && !state.metodoPago) return 'Selecciona un metodo de pago';
    return null;
  }

  function goToStep(n) {
    step = n;
    document.querySelectorAll('.wizard-step').forEach(el => {
      el.classList.toggle('active', +el.dataset.step === n);
    });
    document.querySelectorAll('.wizard-progress .step').forEach(el => {
      const s = +el.dataset.step;
      el.classList.toggle('active', s === n);
      el.classList.toggle('done',   s < n);
    });
    document.getElementById('btnAnterior').disabled = n === 1;
    document.getElementById('btnSiguiente').innerHTML = n === 6
      ? '<i class="fa-solid fa-check me-1"></i> Confirmar reserva'
      : 'Siguiente <i class="fa-solid fa-arrow-right ms-1"></i>';
  }

  document.getElementById('btnAnterior').addEventListener('click', () => goToStep(Math.max(1, step - 1)));
  document.getElementById('btnSiguiente').addEventListener('click', async () => {
    const err = validarPaso(step);
    if (err) { toast(err, 'error'); return; }
    if (step < 6) { goToStep(step + 1); cotizar(); return; }
    try {
      const confirm = await Swal.fire({
        icon: 'question', title: 'Confirmar reserva',
        text: 'Se generara la reserva por ' + fmtMoney(state.cotizacion.precioTotal) + '. Continuar?',
        showCancelButton: true, confirmButtonText: 'Si, confirmar', cancelButtonText: 'Cancelar',
        confirmButtonColor: '#0d6b6b'
      });
      if (!confirm.isConfirmed) return;
      const r = await API.post('/api/reservas', {
        habitacionId:  state.habitacionId,
        checkIn:       state.checkIn,
        checkOut:      state.checkOut,
        huespedes:     state.huespedes,
        servicios:     state.serviciosExtras,
        cupon:         state.cupon || undefined,
        metodoPago:    state.metodoPago
      });
      await Swal.fire({
        icon: 'success', title: 'Reserva creada!',
        html: `Codigo: <strong>${r.reserva.id}</strong><br>Total: <strong>${fmtMoney(r.reserva.precioTotal)}</strong>`,
        confirmButtonColor: '#0d6b6b'
      });
      location.href = '/mis-reservas';
    } catch (e) {
      Swal.fire({ icon:'error', title:'Error', text:e.message, confirmButtonColor:'#0d6b6b' });
    }
  });

  document.querySelectorAll('.wizard-progress .step').forEach(el => {
    el.addEventListener('click', () => {
      const target = +el.dataset.step;
      if (target < step) goToStep(target);
    });
  });

  if (state.habitacion) { cotizar(); }
  montarNavbar(''); montarFooter();
})();
