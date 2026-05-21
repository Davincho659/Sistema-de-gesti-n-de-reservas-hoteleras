/**
 * CAPA DE LOGICA / MODELOS - Habitacion
 */
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../capa-datos/config/database');

const Habitacion = sequelize.define('Habitacion', {
  id:             { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  numero:         { type: DataTypes.INTEGER, allowNull: false, unique: true },
  tipo:           { type: DataTypes.STRING, allowNull: false },
  capacidad:      { type: DataTypes.INTEGER, allowNull: false, defaultValue: 2 },
  precioPorNoche: { type: DataTypes.INTEGER, allowNull: false },
  descripcion:    { type: DataTypes.TEXT },
  servicios:      { type: DataTypes.TEXT,
                    get() {
                      const raw = this.getDataValue('servicios');
                      return raw ? JSON.parse(raw) : [];
                    },
                    set(val) { this.setDataValue('servicios', JSON.stringify(val || [])); } },
  imagenes:       { type: DataTypes.TEXT,
                    get() {
                      const raw = this.getDataValue('imagenes');
                      return raw ? JSON.parse(raw) : [];
                    },
                    set(val) { this.setDataValue('imagenes', JSON.stringify(val || [])); } },
  disponible:     { type: DataTypes.BOOLEAN, defaultValue: true }
}, { tableName: 'habitaciones', timestamps: true });

module.exports = Habitacion;
