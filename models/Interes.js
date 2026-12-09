import { Model, DataTypes } from "sequelize";
import sequelize from "./config.js";

export class Interes extends Model {}

Interes.init(
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },

    usuario_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },

    imagen_id: {
      type: DataTypes.INTEGER,
      allowNull: false,
    },
  },
  {
    sequelize,
    modelName: "Interes",
    tableName: "intereses",
    createdAt: true,
    updatedAt: true,

    indexes: [
      {
        unique: true,
        fields: ["usuario_id", "imagen_id"],
        name: "uq_interes_usuario_imagen",
      },
    ],
  }
);