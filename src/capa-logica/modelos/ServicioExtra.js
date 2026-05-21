/**
 * CAPA DE LOGICA / MODELOS - ServicioExtra (catalogo simple)
 */
const SERVICIOS = [
  { id: 1, nombre: 'Desayuno buffet',     descripcion: 'Buffet continental completo',  precio: 35000,  porNoche: true,  icono: 'fa-utensils' },
  { id: 2, nombre: 'Spa y masajes',       descripcion: 'Sesion de 60 minutos',         precio: 120000, porNoche: false, icono: 'fa-spa' },
  { id: 3, nombre: 'Tour por la ciudad',  descripcion: 'Recorrido guiado de 4 horas',  precio: 80000,  porNoche: false, icono: 'fa-bus' },
  { id: 4, nombre: 'Late checkout',       descripcion: 'Salida hasta las 3:00 PM',     precio: 60000,  porNoche: false, icono: 'fa-clock' },
  { id: 5, nombre: 'Traslado aeropuerto', descripcion: 'Transporte privado',           precio: 70000,  porNoche: false, icono: 'fa-car' }
];

const CUPONES = [
  { codigo: 'BIENVENIDA2024', descuento: 15, activo: true },
  { codigo: 'VERANO25',       descuento: 25, activo: true },
  { codigo: 'FAMILIA10',      descuento: 10, activo: true }
];

module.exports = { SERVICIOS, CUPONES };
