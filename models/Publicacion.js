import { Model, DataTypes } from "sequelize";
import sequelize from "./config.js";

export class Publicacion extends Model {}

Publicacion.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    titulo: {
      type: DataTypes.STRING,
      allowNull: false,
    },
    descripcion: {
      type: DataTypes.TEXT,
       allowNull: true,
    },
   
    estado: {
    type: DataTypes.ENUM('activa', 'en_revision', 'dada_de_baja'),
    defaultValue: 'activa',
    allowNull: false,
  
    },
    
    bloqueada: {
    type: DataTypes.BOOLEAN,
     defaultValue: false, // se pone en true cuando recibe la primera denuncia
    }


    
  },
  {
    sequelize, 
    modelName: 'Publicacion', 
    tableName: 'publicaciones', 
     createdAt: true,
    updatedAt: true,
    paranoid: true
  },
);

