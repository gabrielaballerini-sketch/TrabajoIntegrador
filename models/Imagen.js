import { Model, DataTypes } from "sequelize";
import sequelize from "./config.js";

export class Imagen extends Model {}

Imagen.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },

     publicacion_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },

     
     data: {
      type: DataTypes.BLOB('long'),
       allowNull: false,
      },




    licencia: {
      type: DataTypes.ENUM('copyright', 'sincopyright'),
      allowNull: false,
      defaultValue:'sincopyright'
     
    },
    marca_agua: {
      type: DataTypes.STRING,

    },

    metadata:{

      type:DataTypes.STRING,
      allowNull:false
    },

    comentarios_abiertos: {
      type: DataTypes.BOOLEAN,
      allowNull: false,
      defaultValue: true, 
    }

    
  },
  {
    sequelize, 
    modelName: 'Imagen', 
    tableName: 'imagenes', 
     createdAt: true,
     updatedAt: true
  },
);

