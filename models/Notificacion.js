import { Model, DataTypes } from "sequelize";
import sequelize from "./config.js";

export class Notificacion extends Model {}

Notificacion.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
//enum, me interesaa? 
tipo: {
      type: DataTypes.ENUM('comentario','valoracion','seguidor','denuncia'),
      allowNull: false,
    },
    leida: {
      type: DataTypes.BOOLEAN,
       allowNull: false,
       defaultValue: false,
    },


    //destinatario
 usuario_id:{
type:DataTypes.INTEGER,
allowNull:false,

 },
//quien notifico
  actor_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
   
 texto:{
type:DataTypes.STRING,
allowNull:false,

 },

 fecha_lectura:{

type:DataTypes.DATE,
allowNull:true


 }
  



  },



{
    sequelize, 
    modelName: 'Notificacion', 
    tableName: 'notificaciones', 
    createdAt: true,
    updatedAt: true
    
  },

);

