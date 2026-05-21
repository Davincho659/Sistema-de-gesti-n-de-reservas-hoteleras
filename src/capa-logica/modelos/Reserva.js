/**
 * CAPA DE LOGICA / MODELOS - Reserva
 */
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../capa-datos/config/database');
const Usuario = require('./Usuario');
const Habitacion = require('./Habitacion');

const Reserva = sequelize.define('Reserva', {
  id:                  { type: DataTypes.STRING, primaryKey: true },
  checkIn:             { type: DataTypes.DATEONLY, allowNull: false },
  checkOut:            { type: DataTypes.DATEONLY, allowNull: false },
  noches:              { type: DataTypes.INTEGER, allowNull: false },
  huespedes:           { type: DataTypes.TEXT,
                         get() { const r = this.getDataValue('huespedes'); return r ? JSON.parse(r) : []; },
                         set(v) { this.setDataValue('huespedes', JSON.stringify(v || [])); } },
  serviciosExtras:     { type: DataTypes.TEXT,
                         get() { const r = this.getDataValue('serviciosExtras'); return r ? JSON.parse(r) : []; },
                         set(v) { this.setDataValue('serviciosExtras', JSON.stringify(v || [])); } },
  cuponDescuento:      { type: DataTypes.STRING },
  descuentoPorcentaje: { type: DataTypes.INTEGER, defaultValue: 0 },
  subtotal:            { type: DataTypes.INTEGER, defaultValue: 0 },
  descuentoMonto:      { type: DataTypes.INTEGER, defaultValue: 0 },
  precioTotal:         { type: DataTypes.INTEGER, defaultValue: 0 },
  metodoPago:          { type: DataTypes.STRING },
  estado:              { type: DataTypes.ENUM('pendiente','confirmada','cancelada','completada'),
                         defaultValue: 'pendiente' }
}, { tableName: 'reservas', timestamps: true });

Reserva.belongsTo(Usuario,    { foreignKey: 'usuarioId',    as: 'usuario' });
Reserva.belongsTo(Habitacion, { foreignKey: 'habitacionId', as: 'habitacion' });
Usuario.hasMany(Reserva,      { foreignKey: 'usuarioId',    as: 'reservas' });
Habitacion.hasMany(Reserva,   { foreignKey: 'habitacionId', as: 'reservas' });

module.exports = Reserva;
