/**
 * CAPA DE LOGICA / MODELOS - Usuario
 */
const { DataTypes } = require('sequelize');
const { sequelize } = require('../../capa-datos/config/database');

const Usuario = sequelize.define('Usuario', {
  id:       { type: DataTypes.INTEGER, primaryKey: true, autoIncrement: true },
  nombre:   { type: DataTypes.STRING, allowNull: false },
  email:    { type: DataTypes.STRING, allowNull: false, unique: true,
              validate: { isEmail: true } },
  password: { type: DataTypes.STRING, allowNull: false },
  telefono: { type: DataTypes.STRING },
  rol:      { type: DataTypes.ENUM('cliente', 'administrador'),
              defaultValue: 'cliente' }
}, { tableName: 'usuarios', timestamps: true });

module.exports = Usuario;
