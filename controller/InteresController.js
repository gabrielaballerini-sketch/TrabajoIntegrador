import { Interes } from "../models/Interes.js";
import { Imagen } from "../models/Imagen.js";
import { Publicacion } from "../models/Publicacion.js";
import { Usuario } from "../models/Usuario.js";
import { Mensaje } from "../models/Mensaje.js";

import { crearNotificacion } from "./notificacionController.js";



export const marcarInteres = async (req, res) => {

  try {

    const usuarioLogueado = req.session.usuario;

    const imagenId = parseInt(req.params.imagenId);




    if (Number.isNaN(imagenId)) {

      return res
        .status(400)
        .send("Imagen inválida");

    }



    // busco la imagen , mas la publicacion , mas los autores

    const imagen = await Imagen.findByPk(

      imagenId,

      {
        include: [

          {
            model: Publicacion,

            include: [

              {
                model: Usuario,
                as: "autor"
              }

            ]

          }

        ]

      }

    );


    if (!imagen) {

      return res
        .status(404)
        .send("Imagen no encontrada");

    }


    const publicacion = imagen.Publicacion;


    if (!publicacion) {

      return res
        .status(404)
        .send("Publicación no encontrada");

    }


    const autor = publicacion.autor;


    if (!autor) {

      return res
        .status(404)
        .send("Autor no encontrado");

    }


 
    // no podemos marcar interes en una imagen propiaa

    if (
      String(autor.id) ===
      String(usuarioLogueado.id)
    ) {

      return res.redirect("/home");

    }


  
    //creo el interess

    const [interes, creado] =
      await Interes.findOrCreate({

        where: {

          usuario_id:
            usuarioLogueado.id,

          imagen_id:
            imagen.id

        }

      });


   
    // verifico si ya existia de antes

    if (!creado) {

      return res.redirect(
        `/mensajes/${autor.id}`
      );

    }


 
    // mensajitoo al inicio

    await Mensaje.create({

      contenido:
        `${usuarioLogueado.nombre} ${usuarioLogueado.apellido} está interesado/a en adquirir una imagen de tu publicación "${publicacion.titulo}".`,

      remitente_id:
        usuarioLogueado.id,

      destinatario_id:
        autor.id

    });



    // croe la notif

    await crearNotificacion(

      autor.id,

      usuarioLogueado.id,

      "interes",

      `${usuarioLogueado.nombre} ${usuarioLogueado.apellido} está interesado/a en una imagen de tu publicación "${publicacion.titulo}".`

    );


    // 
    // voy a la conversacion
    // 

    return res.redirect(
      `/mensajes/${autor.id}`
    );


  } catch (error) {

    console.error(
      "ERROR AL MARCAR INTERÉS:",
      error
    );

    return res
      .status(500)
      .send(
        "Error al registrar el interés"
      );

  }

};