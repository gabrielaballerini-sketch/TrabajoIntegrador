
import { Model, DataTypes } from 'sequelize';
import sequelize from './config.js';

export class AccionValidador extends Model {}

AccionValidador.init(
    {
        id: {
            type: DataTypes.INTEGER,
            autoIncrement: true,
            primaryKey: true
        },

        validador_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        publicacion_id: {
            type: DataTypes.INTEGER,
            allowNull: false
        },

        accion: {
            type: DataTypes.ENUM('baja', 'desestimacion'),
            allowNull: false
        },

        observacion: {
            type: DataTypes.TEXT,
            allowNull: true
        }
    },
    {
        sequelize,
        modelName: 'AccionValidador',
        tableName: 'acciones_validador',
        timestamps: true
    }
);
