import { Model, DataTypes } from "sequelize";
import sequelize from "./config.js";


export class Mensaje extends Model {}


Mensaje.init(

  {

    id: {

      type: DataTypes.INTEGER,

      autoIncrement: true,

      primaryKey: true

    },


    contenido: {

      type: DataTypes.TEXT,

      allowNull: false

    },


    remitente_id: {

      type: DataTypes.INTEGER,

      allowNull: false

    },


    destinatario_id: {

      type: DataTypes.INTEGER,

      allowNull: false

    },


    leido: {

      type: DataTypes.BOOLEAN,

      allowNull: false,

      defaultValue: false

    }

  },

  {

    sequelize,

    modelName: "Mensaje",

    tableName: "mensajes",

    createdAt: true,

    updatedAt: true

  }

);