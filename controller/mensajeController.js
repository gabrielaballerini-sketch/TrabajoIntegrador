import { Mensaje } from "../models/Mensaje.js";
import { Usuario } from "../models/Usuario.js";
import { Publicacion } from "../models/Publicacion.js";
import { Imagen } from "../models/Imagen.js";
import { Interes } from "../models/Interes.js";

import { Op } from "sequelize";


//primero compruebo q exista innteres entre dos uusuarios

const existeInteresEntreUsuarios = async (
  usuarioId,
  otroUsuarioId
) => {



  // -el usuario actual marco interes en una imagen de otrro usuario 

  const interesEnviado =
    await Interes.findOne({

      where: {

        usuario_id:
          usuarioId

      },

      include: [

        {

          model: Imagen,

          as: "imagen",

          required: true,

          include: [

            {

              model: Publicacion,

              required: true,

              where: {

                usuario_id:
                  otroUsuarioId

              }

            }

          ]

        }

      ]

    });


  if (interesEnviado) {

    return true;

  }



  //el otro usuario marco interes en una imagen del usuario actual 

  const interesRecibido =
    await Interes.findOne({

      where: {

        usuario_id:
          otroUsuarioId

      },

      include: [

        {

          model: Imagen,

          as: "imagen",

          required: true,

          include: [

            {

              model: Publicacion,

              required: true,

              where: {

                usuario_id:
                  usuarioId

              }

            }

          ]

        }

      ]

    });


  return !!interesRecibido;

};




//muestro todas las conversacioones

export const mostrarConversaciones = async (
  req,
  res
) => {

  try {

    const usuarioLogueado =
      req.session.usuario;



    //interes q  yo marquee

    const interesesEnviados =
      await Interes.findAll({

        where: {

          usuario_id:
            usuarioLogueado.id

        },

        include: [

          { model: Imagen,

            as: "imagen",

            required: true,

            include: [

              { model: Publicacion,

                required: true,

                include: [

                  { model: Usuario,

                    as: "autor",

                    required: true

                  }

                ]

              }

            ]

          }

        ],

        order: [ ["createdAt", "DESC"] ]

      });


 
    // alguien se intereso en una imag mia

    const interesesRecibidos =
      await Interes.findAll({

        where: {

          usuario_id: {

            [Op.ne]: usuarioLogueado.id

          }

        },

        include: [

          { model: Usuario,

            as: "usuario",

            required: true

          },

          {

            model: Imagen,

            as: "imagen",

            required: true,

            include: [

              { model: Publicacion,

                required: true,

                where: {usuario_id: usuarioLogueado.id

                }

              }

            ]

          }

        ],

        order: [["createdAt", "DESC"] ]

      });


 
    // crear mapa de conversaciones

    const conversacionesMap =new Map();



    // intereses q yo envie

    for (
      const interes
      of interesesEnviados
    ) {

      const publicacion =
        interes.imagen?.Publicacion;

      const otroUsuario =
        publicacion?.autor;


      if (!otroUsuario) {

        continue;

      }


      if (
        !conversacionesMap.has(
          otroUsuario.id
        )
      ) {

        conversacionesMap.set(

          otroUsuario.id,

          {

            otroUsuario,

            cantidadIntereses: 0,

            ultimoInteres:
              interes,

            ultimoMensaje: null,

            mensajesNoLeidos: 0

          }

        );

      }


      const conversacion =
        conversacionesMap.get(
          otroUsuario.id
        );


      conversacion.cantidadIntereses++;

    }



    // intereses q yo recibi

    for (
      const interes
      of interesesRecibidos
    ) {

      const otroUsuario =
        interes.usuario;


      if (!otroUsuario) {

        continue;

      }


      if (!conversacionesMap.has(otroUsuario.id))
         {

        conversacionesMap.set(

          otroUsuario.id,

          {

            otroUsuario,

            cantidadIntereses: 0,

            ultimoInteres:
              interes,

            ultimoMensaje: null,

            mensajesNoLeidos: 0

          }

        );

      }


      const conversacion =
        conversacionesMap.get( otroUsuario.id);


      conversacion.cantidadIntereses++;

    }


    // --------------------------------------------------------
    //convierto map en array
    // --------------------------------------------------------

    const conversaciones =Array.from(conversacionesMap.values()
      );


    // --------------------------------------------------------
    // BUSCAR MENSAJES
    // --------------------------------------------------------

    const mensajes =
      await Mensaje.findAll({

        where: {

          [Op.or]: [

            {

              remitente_id:usuarioLogueado.id

            },

            {

              destinatario_id:usuarioLogueado.id

            }

          ]

        },

        include: [

          {

            model: Usuario,

            as: "remitente"

          },

          {

            model: Usuario,

            as: "destinatario"

          }

        ],

        order: [ ["createdAt", "DESC"] ]

      });



    // asigno ultimo mensaje y no leidos

    for (const conversacion of conversaciones) 
      {


      for ( const mensaje of mensajes) 
        {

        //aca  tengo mensaje.remitente.id  ( es id q envio el mensaje) 
        //si es el mismo qu el usuario logueado true , vos mandaste ese mensaje
        // si la respuesta es no ..es un mensaje q alguien te mando a vos..

        const otroId = String(mensaje.remitente_id ) === String(usuarioLogueado.id)

            ? mensaje.destinatario_id : mensaje.remitente_id;


        if (String(otroId) !== String( conversacion.otroUsuario.id )         )
           {

          continue;

        }


        // Como vienen ordenados DESC,
        // el primero es el más reciente.

        if ( !conversacion.ultimoMensaje) {

          conversacion.ultimoMensaje = mensaje;

        }


        // Mensajes recibidos que todavía no leí.

        if (

          String( mensaje.destinatario_id) ===String(usuarioLogueado.id)

          &&

          !mensaje.leido

        ) {

          conversacion.mensajesNoLeidos++;

        }

      }

    }


    

    return res.render(

      "mensajes",

      {

        conversaciones,

        usuarioLogueado

      }

    );


  } catch (error) {

    console.error(
      "ERROR LISTANDO CONVERSACIONES:",
      error
    );

    return res
      .status(500)
      .send(
        "Error al mostrar las conversaciones"
      );

  }

};




// mmuestro una conversac


export const mostrarConversacion = async (
  req,
  res
) => {

  try {

    const usuarioLogueado =req.session.usuario;


    const otroUsuarioId = parseInt( req.params.usuarioId);


    if ( Number.isNaN(otroUsuarioId ) ) 
      {

      return res
        .status(400)
        .send(
          "Usuario inválido"
        );

    }



    //busco otro usuario
   

    const otroUsuario =
      await Usuario.findByPk(
        otroUsuarioId
      );


    if (!otroUsuario) {

      return res
        .status(404)
        .send( "Usuario no encontrado" );

    }



    // no podes hablar con vos mismo
  

    if ( String( usuarioLogueado.id) === String( otroUsuario.id)

    ) {

      return res.redirect(
        "/perfil"
      );

    }



    // compruebo q existe un interess

    const puedeConversar =
      await existeInteresEntreUsuarios(

        usuarioLogueado.id,

        otroUsuario.id

      );


    if (!puedeConversar) {

      return res
        .status(403)
        .send(
          'La mensajería entre estos usuarios no está disponible porque todavía no existe un "Me interesa".'
        );

    }



    //busco mensajes


    const mensajes =
      await Mensaje.findAll({

        where: {

          [Op.or]: [

            {  remitente_id: usuarioLogueado.id,

              destinatario_id: otroUsuario.id

            },

            { remitente_id:otroUsuario.id,

              destinatario_id:usuarioLogueado.id

            }

          ]

        },

        include: [

          { model: Usuario,

            as: "remitente"

          }

        ],

        order: [ ["createdAt", "ASC"]]

      });


    // --------------------------------------------------------
    // MARCAR COMO LEÍDOS LOS MENSAJES RECIBIDOS
    // --------------------------------------------------------

    await Mensaje.update(

      {

        leido: true

      },

      {

        where: {

          remitente_id: otroUsuario.id,

          destinatario_id: usuarioLogueado.id,

          leido: false

        }

      }

    );



    return res.render(

      "conversacion",

      { mensajes,

        otroUsuario,

        usuarioLogueado

      }

    );


  } catch (error) {

    console.error(
      "ERROR CONVERSACIÓN:",
      error
    );

    return res
      .status(500)
      .send(
        "Error al mostrar conversación"
      );

  }

};





export const enviarMensaje = async (
  req, res) => {

  try {

    const usuarioLogueado =
      req.session.usuario;


    const destinatarioId =
      parseInt(
        req.params.usuarioId
      );


    const contenido =
      req.body.contenido?.trim();


    if (
      Number.isNaN(
        destinatarioId
      )
    ) {

      return res
        .status(400)
        .send(
          "Usuario inválido"
        );

    }


    if (!contenido) {

      return res.redirect(
        `/mensajes/${destinatarioId}`
      );

    }



    // busco ddestinatario

    const destinatario =
      await Usuario.findByPk(
        destinatarioId
      );


    if (!destinatario) {

      return res
        .status(404)
        .send(
          "Usuario no encontrado"
        );

    }


    // no envio mensajes  a mi mismo

    if ( String( usuarioLogueado.id) === String( destinatario.id)) 
      {

      return res.redirect("/perfil");

    }


 
    // comprobar q existe inters

    const puedeConversar =
      await existeInteresEntreUsuarios(

        usuarioLogueado.id,

        destinatario.id

      );


    if (!puedeConversar) {

      return res
        .status(403)
        .send(
          'No podés enviar mensajes porque todavía no existe un "Me interesa" entre ustedes.'
        );

    }



    await Mensaje.create({

      contenido,

      remitente_id:
        usuarioLogueado.id,

      destinatario_id:
        destinatario.id,

      leido: false

    });


   
    // vuelvo al chat
  

    return res.redirect(
      `/mensajes/${destinatario.id}`
    );


  } catch (error) {

    console.error( "ERROR ENVIANDO MENSAJE:", error );

    return res
      .status(500)
      .send( "Error al enviar mensaje" );

  }

};