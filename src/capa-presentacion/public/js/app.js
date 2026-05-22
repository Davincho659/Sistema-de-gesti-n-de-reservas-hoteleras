/* ============================================================
   BookingSoft - Cliente API + Sesion
   ============================================================ */
const API = {
  async req(path, opts = {}) {
    const res = await fetch(path, {
      method: opts.method || 'GET',
      credentials: 'include',
      headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
      body: opts.body ? JSON.stringify(opts.body) : undefined
    });
    let data = {};
    try { data = await res.json(); } catch {}
    if (!res.ok) throw new Error(data.mensaje || ('Error ' + res.status));
    return data;
  },
  get  (p)        { return this.req(p); },
  post (p, body)  { return this.req(p, { method: 'POST',  body }); },
  put  (p, body)  { return this.req(p, { method: 'PUT',   body }); },
  del  (p)        { return this.req(p, { method: 'DELETE' }); }
};

const Sesion = {
  async actual() {
    try { const r = await API.get('/api/auth/me'); return r.usuario; }
    catch { return null; }
  },
  async logout() {
    await API.post('/api/auth/logout', {});
    location.href = '/';
  }
};

function toast(msg, type = 'success') {
  Toastify({
    text: msg,
    duration: 3000,
    gravity: 'top',
    position: 'right',
    style: {
      background: type === 'success' ? 'linear-gradient(135deg,#0d6b6b,#10b981)' :
                  type === 'error'   ? 'linear-gradient(135deg,#ef4444,#b91c1c)' :
                                       'linear-gradient(135deg,#0d6b6b,#074f4f)',
      borderRadius: '10px'
    }
  }).showToast();
}

function fmtMoney(n) {
  return '$' + Number(n || 0).toLocaleString('es-CO');
}

/* --------- Navbar dinamico --------- */
async function montarNavbar(active) {
  const usuario = await Sesion.actual();
  const links = [
    { href: '/',          label: 'Inicio',    key: 'inicio'    },
    { href: '/catalogo',  label: 'Habitaciones', key: 'catalogo' }
  ];
  if (usuario) {
    links.push({ href: '/mis-reservas', label: 'Mis reservas', key: 'mis-reservas' });
    if (usuario.rol === 'administrador') {
      links.push({ href: '/admin', label: 'Panel admin', key: 'admin' });
    }
  }

  const nav = `
  <nav class="hr-navbar navbar navbar-expand-lg">
    <div class="container">
      <a class="navbar-brand fs-4 mb-0" href="/">
        <i class="fa-solid fa-hotel me-1"></i> Booking  <span style="color:var(--hr-accent)">Soft</span>
      </a>
      <button class="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#hrNavContent" aria-label="Abrir menu">
        <i class="fa-solid fa-bars"></i>
      </button>
      <div class="collapse navbar-collapse" id="hrNavContent">
        <ul class="navbar-nav ms-lg-auto align-items-lg-center gap-lg-1">
          ${links.map(l => `<li class="nav-item"><a class="nav-link ${active===l.key?'active':''}" href="${l.href}">${l.label}</a></li>`).join('')}
        </ul>
        <div class="nav-actions ms-lg-3 d-flex align-items-lg-center gap-2">
          ${usuario ? `
            <span class="text-muted small d-none d-lg-inline">
              <i class="fa-regular fa-circle-user me-1"></i>${usuario.nombre}
            </span>
            <button class="btn btn-hr-outline btn-sm" onclick="Sesion.logout()">
              <i class="fa-solid fa-arrow-right-from-bracket me-1"></i> Salir
            </button>` : `
            <a class="btn btn-hr-outline btn-sm" href="/login">Ingresar</a>
            <a class="btn btn-hr-primary btn-sm" href="/registro">Crear cuenta</a>`}
        </div>
      </div>
    </div>
  </nav>`;
  document.getElementById('hr-navbar').innerHTML = nav;
}

function montarFooter() {
  const el = document.getElementById('hr-footer');
  if (!el) return;
  el.innerHTML = `
  <footer class="hr-footer">
    <div class="container d-flex flex-wrap justify-content-between align-items-center gap-3">
      <div>
        <div class="fw-bold text-white mb-1"><i class="fa-solid fa-hotel me-1" style="color:var(--hr-accent)"></i> BookingSoft</div>
        <small>Proyecto academico - Arquitectura en capas + Patron Builder</small>
        <div class="text-muted-50">
          <small class="fw-bold d-block mb-1"><i class="fa-solid fa-code me-1"></i> Autores:</small>
          <small class="d-block ms-3">David Velasquez Ortiz</small>
          <small class="d-block ms-3">Jose Luis Menco Atencio</small>
          <small class="d-block ms-3">Elizabeth Cristina Barros Adrianza</small>
        </div>
      </div>
      <small>&copy; ${new Date().getFullYear()} BookingSoft</small>
    </div>
  </footer>`;
}
