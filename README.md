# 🏨 Hotel Reservas Pro

Sistema de gestion de reservas hoteleras con **Arquitectura en Capas (3-Tier)** y **Patron de Diseno Builder**.

> Proyecto academico - Fase 1: Autenticacion + Catalogo + Wizard Builder de 6 pasos.

---

## 🏗️ Arquitectura en Capas

```
src/
├── capa-presentacion/   ← CAPA 1: Frontend (HTML + Bootstrap + JS)
│   ├── public/          ← CSS, JS, assets
│   └── views/           ← Vistas HTML (login, catalogo, wizard, mis-reservas, admin)
│
├── capa-logica/         ← CAPA 2: Logica de negocio
│   ├── builders/        ← ★ PATRON BUILDER (ReservaBuilder.js)
│   ├── controladores/   ← Orquestadores HTTP
│   ├── servicios/       ← AuthService, DisponibilidadService
│   ├── middlewares/     ← Auth JWT
│   └── modelos/         ← Modelos Sequelize + catalogo de servicios/cupones
│
└── capa-datos/          ← CAPA 3: Persistencia
    ├── config/          ← Conexion SQLite (Sequelize)
    ├── repositorios/    ← Acceso a datos (Usuario, Habitacion, Reserva)
    └── seeders/         ← Datos de ejemplo
```

Cada capa **solo conoce a la capa inmediatamente inferior**:
- La presentacion llama a la **API REST** (`/api/...`) expuesta por la capa de logica.
- La logica usa **repositorios** para hablar con la base de datos.
- Los repositorios encapsulan los modelos Sequelize (capa de datos).

---

## 🧩 Patron de Diseno: Builder

Archivo: [`src/capa-logica/builders/ReservaBuilder.js`](src/capa-logica/builders/ReservaBuilder.js)

**Problema:** una reserva involucra muchos pasos (habitacion, fechas, huespedes, extras, cupon, pago), parametros opcionales y calculos automaticos. Un constructor unico con 10+ argumentos seria ilegible y dificil de validar.

**Solucion - API fluida:**
```js
const reserva = new ReservaBuilder(usuarioId)
  .conHabitacion(habitacion.id, habitacion)
  .conFechas('2026-06-01', '2026-06-05')
  .conHuespedes([{ nombre:'Ana', cedula:'123', edad: 30 }])
  .conServiciosExtras([{ nombre:'Desayuno', precio:35000, porNoche:true }])
  .conDescuento('BIENVENIDA2024', CUPONES)
  .conMetodoPago('tarjeta')
  .construir();   // valida todo y devuelve el objeto final
```

**Ventajas obtenidas:**
1. Validacion **incremental** (cada paso reporta sus errores via `getErrores()`).
2. **Recalculo automatico** del subtotal y total despues de cada paso.
3. Parametros opcionales (extras, cupon) sin sobrecarga de constructores.
4. Separa **construccion** de **representacion** (Reserva final inmutable).
5. Extender el flujo = agregar un nuevo metodo `.conX()`.

El frontend usa el mismo Builder via el endpoint `/api/reservas/cotizar` para mostrar
el precio actualizado en tiempo real durante el wizard.

---

## 🚀 Instalacion

```bash
npm install
cp .env.example .env       # ajusta JWT_SECRET si quieres
npm start
```

Abre: <http://localhost:3000>

La base SQLite (`hotel.sqlite`) y los datos de ejemplo se crean automaticamente
la primera vez.

### Scripts
- `npm start` → inicia el servidor (puerto 3000)
- `npm run dev` → modo desarrollo con nodemon
- `npm run seed` → siembra manualmente la base

---

## 👤 Usuarios de prueba

| Rol           | Email             | Password   |
| ------------- | ----------------- | ---------- |
| Administrador | admin@hotel.com   | admin123   |
| Cliente       | juan@email.com    | 123456     |
| Cliente       | maria@email.com   | 123456     |

## 🎟️ Cupones disponibles
`BIENVENIDA2024` (15%) · `VERANO25` (25%) · `FAMILIA10` (10%)

---

## ✨ Funcionalidades (Fase 1)

### Cliente
- ✅ Registro con validacion en tiempo real
- ✅ Login con JWT + cookie httpOnly
- ✅ Catalogo con filtros (tipo, capacidad, fechas)
- ✅ Wizard de reserva en 6 pasos con Builder
- ✅ Validacion en tiempo real en cada paso
- ✅ Resumen y cotizacion en vivo
- ✅ Mis reservas + cancelar

### Administrador
- ✅ KPIs basicos
- ⏳ Dashboard completo con graficas (Fase 2)
- ⏳ Gestion global de reservas/habitaciones (Fase 2)

---

## 📦 Stack

**Backend:** Node.js · Express · Sequelize · SQLite · JWT · bcryptjs
**Frontend:** Bootstrap 5 · Font Awesome · Flatpickr · SweetAlert2 · Toastify

---

## 🔒 Seguridad

- Passwords con `bcryptjs` (10 rounds).
- JWT firmado con secreto desde `.env`.
- Cookies httpOnly, sameSite lax.
- Validacion en cliente Y en servidor (Builder + middlewares).
- Verificacion de propiedad en cancelacion de reservas.
