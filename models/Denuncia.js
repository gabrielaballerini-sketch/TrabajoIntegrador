

import { Model, DataTypes,Op } from "sequelize";
import sequelize from "./config.js";

export class Denuncia extends Model {}


Denuncia.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },

   // Usuario que realizó la denuncia
 usuario_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },

    tipo: {
      type: DataTypes.ENUM('comentario','imagen'),
     allowNull:false
    },
imagen_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
    comentario_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },


motivo_id: {
  type: DataTypes.INTEGER,
  allowNull: false,
},

descripcion:{
type:DataTypes.TEXT,
allowNull: false,

},

// La denuncia noo se elimina cuando se resuelve. cambia de estado
estado:{
type:DataTypes.ENUM('pendiente','desestimado','ejecutado'),
allowNull: false,
defaultValue:'pendiente'

  },
  },
  {
    sequelize, 
    modelName: 'Denuncia', 
    tableName: 'denuncia', 
    createdAt: true,
    updatedAt: true,
 validate: {
      referenciaCoherente() {
        if (this.tipo === 'imagen') {
          if (this.imagen_id == null || this.comentario_id != null) {
            throw new Error
            ('Denuncia de tipo imagen requiere imagen_id y no debe tener comentario_id.');
          }
        }
        if (this.tipo === 'comentario') {
          if (this.comentario_id == null || this.imagen_id != null) {
            throw new Error('Denuncia de tipo comentario requiere comentario_id y no debe tener imagen_id.');
          }
        }
      },
    },
    indexes: [
      // evita que el mismo usuario denuncie dos veces la misma imagen
      {
        unique: true,
        fields: ['usuario_id', 'imagen_id'],
       where: {
          imagen_id: {
            [Op.ne]: null,
          },
        },
      },
    
      // evita que el mismo usuario denuncie dos veces el mismo comentario
      {
        unique: true,
        fields: ['usuario_id', 'comentario_id'],
       where: {
          comentario_id: {
            [Op.ne]: null,
      },
      },
      },
    ],
 
  },
);

