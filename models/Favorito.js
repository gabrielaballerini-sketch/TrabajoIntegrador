
import { Model, DataTypes } from "sequelize";
import sequelize from "./config.js";

export class Favorito extends Model {}

Favorito.init(
  {
    usuario_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false
    },

    publicacion_id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      allowNull: false
    }
  },
  {
    sequelize,
    modelName: "Favorito",
    tableName: "favoritos",
    createdAt: true,
    updatedAt: false
  }
);
