
import { Op, fn, col } from "sequelize";

import { Favorito } from "../models/Favorito.js";
import { Coleccion } from "../models/Coleccion.js";
import { ColeccionPublicacion } from "../models/ColeccionPublicacion.js";
import { Publicacion } from "../models/Publicacion.js";
import { Imagen } from "../models/Imagen.js";
import { Usuario } from "../models/Usuario.js";
import { Seguidor } from "../models/Seguidor.js";


// Comprueba que el usuario pueda visualizar la publicación
const puedeVerPublicacion = async (publicacion, usuarioId) => {

  if (!publicacion || publicacion.estado === "dada_de_baja") {
    return false;
  }

  // Si es el autor, puede verla
  if (String(publicacion.usuario_id) === String(usuarioId)) {
    return true;
  }

  // Si tiene al menos una imagen pública, puede verla
  const tieneImagenPublica = (publicacion.imagenes || []).some(
    imagen => imagen.licencia === "sincopyright"
  );

  if (tieneImagenPublica) {
    return true;
  }

  // Si todas sus imágenes son privadas, debe seguir al autor
  const sigueAlAutor = await Seguidor.findOne({
    where: { seguidor_id: usuarioId,
      seguido_id: publicacion.usuario_id }
  });

  return !!sigueAlAutor;
};


// Convierte las imágenes para mostrarlas en Pug
const prepararImagenes = (publicaciones) => {

  for (const publicacion of publicaciones) {

    for (const imagen of publicacion.imagenes || []) {

      if (!imagen.data) continue;

      imagen.src = `data:image/${imagen.metadata};base64,` + imagen.data.toString("base64");

    }
  }

};


// FAVORITOS


export const mostrarFavoritos = async (req, res) => {

  try {

    const usuarioId = req.session.usuario.id;

    const favoritosBD = await Favorito.findAll({ where: { usuario_id: usuarioId },

      include: [
        {
          model: Publicacion,
          as: "publicacion",
          where: {
            estado: { [Op.ne]: "dada_de_baja" }
          },
          include: [
            {
              model: Imagen,
              as: "imagenes"
            },
            {
              model: Usuario,
              as: "autor",
              attributes: ["id", "nombre", "apellido"]
            }
          ]
        }
      ],

      order: [["createdAt", "DESC"]]

    });

    // Solo mostramos publicaciones que el usuario todavía puede ver
   
    const favoritos = [];

    for (const favorito of favoritosBD) {

      const publicacion = favorito.publicacion;

      if (await puedeVerPublicacion(publicacion, usuarioId)) {
        favoritos.push(publicacion.get({ plain: true }));
      }

    }

    prepararImagenes(favoritos);

    res.render("favoritos", {favoritos, usuarioLogueado: req.session.usuario });

  } catch (error) {

    console.error("ERROR FAVORITOS:", error);
    res.status(500).send("Error al mostrar favoritos");

  }
};



// Ppublicaciones populares


export const mostrarPopulares = async (req, res) => {
  try {
    const usuarioId = req.session.usuario.id;

    // Contamos cuántos favoritos tiene cada publicación
    const conteos = await Favorito.findAll({
      attributes: [
        "publicacion_id",
        [fn("COUNT", col("publicacion_id")), "cantidadFavoritos"]
      ],
      group: ["publicacion_id"]
    });

    // Armamos un mapa con el ID y la cantidad de favoritos
    const cantidades = new Map(
      conteos.map(item => [
        String(item.publicacion_id),
        Number(item.get("cantidadFavoritos"))
      ])
    );

    const idsPublicaciones = [...cantidades.keys()];

    // Si ninguna publicación tiene favoritos
    if (idsPublicaciones.length === 0) {
      return res.render("populares", {
        publicaciones: [],
        usuarioLogueado: req.session.usuario
      });
    }

    // Buscamos las publicaciones que tienen favoritos
    const publicacionesBD = await Publicacion.findAll({
      where: {
        id: { [Op.in]: idsPublicaciones },
        estado: { [Op.ne]: "dada_de_baja" }
      },
      include: [
        {
          model: Imagen,
          as: "imagenes"
        },
        {
          model: Usuario,
          as: "autor",
          attributes: ["id", "nombre", "apellido"]
        }
      ]
    });

    // Convertimos los resultados y comprobamos los permisos
    const publicaciones = [];

    for (const item of publicacionesBD) {
      const publicacion = item.get({ plain: true });

      if (await puedeVerPublicacion(publicacion, usuarioId)) {
        publicacion.cantidadFavoritos =
          cantidades.get(String(publicacion.id));

        publicaciones.push(publicacion);
      }
    }


    // Ordenamos por cantidad de favoritos y luego por fecha
    publicaciones.sort((a, b) => {
      const diferencia =
        b.cantidadFavoritos - a.cantidadFavoritos;

      if (diferencia !== 0) return diferencia;

      return new Date(b.createdAt) - new Date(a.createdAt);
    });

    // Asignamos puestos: las publicaciones con igual cantidad
    // de favoritos comparten el mismo puesto
    let puestoActual = 0;
    let favoritosAnterior = null;

    for (const publicacion of publicaciones) {

      if (publicacion.cantidadFavoritos !== favoritosAnterior) {
        puestoActual++;
        favoritosAnterior = publicacion.cantidadFavoritos;
      }

      publicacion.puesto = puestoActual;
    }



    prepararImagenes(publicaciones);

    res.render("populares", {
      publicaciones,
      usuarioLogueado: req.session.usuario
    });

  } catch (error) {
    console.error("ERROR PUBLICACIONES POPULARES:", error);
    res.status(500).send("Error al mostrar publicaciones populares");
  }
};





export const agregarFavorito = async (req, res) => {

  try {

    const usuarioId = req.session.usuario.id;
    const publicacionId = req.params.publicacionId;

    const publicacion = await Publicacion.findByPk(publicacionId, {
      include: [{ model: Imagen, as: "imagenes" }]
    });

    if (!publicacion) {
      return res.status(404).send("Publicación no encontrada");
    }

    if (!(await puedeVerPublicacion(publicacion, usuarioId))) {
      return res.status(403).send("No tenés permiso para guardar esta publicación");
    }

    await Favorito.findOrCreate({
      where: {
        usuario_id: usuarioId,
        publicacion_id: publicacionId
      }
    });

    res.redirect(req.get("referer") || "/home");

  } catch (error) {

    console.error("ERROR AGREGAR FAVORITO:", error);
    res.status(500).send("Error al guardar favorito");

  }
};


export const quitarFavorito = async (req, res) => {

  try {

    await Favorito.destroy({
      where: {
        usuario_id: req.session.usuario.id,
        publicacion_id: req.params.publicacionId
      }
    });

    res.redirect("/favoritos");

  } catch (error) {

    console.error("ERROR QUITAR FAVORITO:", error);
    res.status(500).send("Error al quitar favorito");

  }
};



// COLECCIONES


export const mostrarColecciones = async (req, res) => {

  try {

    const colecciones = await Coleccion.findAll({

      where: {
        usuario_id: req.session.usuario.id
      },

      include: [
        {
          model: Publicacion,
          as: "publicaciones",
          attributes: ["id", "titulo"]
        }
      ],

      order: [["createdAt", "DESC"]]

    });

    res.render("colecciones", {
      colecciones,
      usuarioLogueado: req.session.usuario
    });

  } catch (error) {

    console.error("ERROR COLECCIONES:", error);
    res.status(500).send("Error al mostrar colecciones");

  }
};


export const crearColeccion = async (req, res) => {

  try {

    const nombre = (req.body.nombre || "").trim();

    if (!nombre) {
      return res.redirect("/colecciones");
    }

    if (nombre.length > 60) {
      return res.status(400).send("El nombre no puede superar los 60 caracteres");
    }

    await Coleccion.create({
      nombre,
      usuario_id: req.session.usuario.id
    });

    res.redirect("/colecciones");

  } catch (error) {

    console.error("ERROR CREAR COLECCION:", error);
    res.status(500).send("Error al crear colección");

  }
};


export const mostrarColeccion = async (req, res) => {

  try {

    const coleccion = await Coleccion.findOne({

      where: {
        id: req.params.id,
        usuario_id: req.session.usuario.id
      },

      include: [
        {
          model: Publicacion,
          as: "publicaciones",
          where: {
            estado: { [Op.ne]: "dada_de_baja" }
          },
          required: false,
          include: [
            {
              model: Imagen,
              as: "imagenes"
            },
            {
              model: Usuario,
              as: "autor",
              attributes: ["id", "nombre", "apellido"]
            }
          ]
        }
      ]

    });

    if (!coleccion) {
      return res.status(404).send("Colección no encontrada");
    }

    const datos = coleccion.get({ plain: true });

    const publicacionesVisibles = [];

    for (const publicacion of datos.publicaciones || []) {

      if (await puedeVerPublicacion(publicacion, req.session.usuario.id)) {
        publicacionesVisibles.push(publicacion);
      }

    }

    prepararImagenes(publicacionesVisibles);

    datos.publicaciones = publicacionesVisibles;

    res.render("coleccionDetalle", {
      coleccion: datos,
      usuarioLogueado: req.session.usuario
    });

  } catch (error) {

    console.error("ERROR MOSTRAR COLECCION:", error);
    res.status(500).send("Error al mostrar colección");

  }
};


export const agregarPublicacionColeccion = async (req, res) => {

  try {

    const usuarioId = req.session.usuario.id;
    const { coleccion_id, publicacion_id } = req.body;

    const coleccion = await Coleccion.findOne({
      where: {
        id: coleccion_id,
        usuario_id: usuarioId
      }
    });

    if (!coleccion) {
      return res.status(404).send("Colección no encontrada");
    }

    const publicacion = await Publicacion.findByPk(publicacion_id, {
      include: [{ model: Imagen, as: "imagenes" }]
    });

    if (!publicacion) {
      return res.status(404).send("Publicación no encontrada");
    }

    if (!(await puedeVerPublicacion(publicacion, usuarioId))) {
      return res.status(403).send("No tenés permiso para guardar esta publicación");
    }

    await ColeccionPublicacion.findOrCreate({

      where: {
        coleccion_id: coleccion.id,
        publicacion_id: publicacion.id
      }

    });

    res.redirect(req.get("referer") || "/colecciones");

  } catch (error) {

    console.error("ERROR AGREGAR A COLECCION:", error);
    res.status(500).send("Error al agregar publicación");

  }
};


export const quitarPublicacionColeccion = async (req, res) => {

  try {

    const coleccion = await Coleccion.findOne({
      where: {
        id: req.params.id,
        usuario_id: req.session.usuario.id
      }
    });

    if (!coleccion) {
      return res.status(404).send("Colección no encontrada");
    }

    await ColeccionPublicacion.destroy({

      where: {
        coleccion_id: coleccion.id,
        publicacion_id: req.params.publicacionId
      }

    });

    res.redirect(`/colecciones/${coleccion.id}`);

  } catch (error) {

    console.error("ERROR QUITAR PUBLICACION:", error);
    res.status(500).send("Error al quitar publicación");

  }
};


export const eliminarColeccion = async (req, res) => {

  try {

    const coleccion = await Coleccion.findOne({
      where: {
        id: req.params.id,
        usuario_id: req.session.usuario.id
      }
    });

    if (!coleccion) {
      return res.status(404).send("Colección no encontrada");
    }

    await coleccion.destroy();

    res.redirect("/colecciones");

  } catch (error) {

    console.error("ERROR ELIMINAR COLECCION:", error);
    res.status(500).send("Error al eliminar colección");

  }
};
