import { Denuncia } from '../models/Denuncia.js';
import { Imagen } from '../models/Imagen.js';
import { Publicacion } from '../models/Publicacion.js';

export const crearDenuncia = async (req, res) => {
  try {
    const usuario = req.session.usuario;
    const { tipo,  imagen_id, comentario_id, motivo_id, descripcion } = req.body;

// veo si se denuncia imagen o comentario
    const elementoId = tipo === "imagen" ? imagen_id : comentario_id;

const whereDenuncia = {
      usuario_id: usuario.id,
      tipo,
    };



//agrego clave imagen_id x ser imagen 

 if (tipo === "imagen") {
      whereDenuncia.imagen_id = imagen_id;
    }

    if (tipo === "comentario") {
      whereDenuncia.comentario_id = comentario_id;
    }


    // 1. Verificar que no haya denunciado este elemento antes
    const yaDenuncio = await Denuncia.findOne({
      where: whereDenuncia 
    
    });

    if (yaDenuncio) {
      return res.json({ ok: false, error: 'ya_denunciaste', tipo });
    }

    // 2. Crear la denuncia
    await Denuncia.create({

      usuario_id: usuario.id,
      tipo,

      // Si es imagen, se guarda imagen_id.
      // Si es comentario, se guarda comentario_id.
      imagen_id: tipo === "imagen" ? imagen_id : null,
      comentario_id:
        tipo === "comentario" ? comentario_id : null,

      motivo_id,
      descripcion
    });

    // 3. Solo si es denuncia de imagen
    if (tipo === 'imagen') {

      const cantidadDenuncias = await Denuncia.count({
        where: { 
          tipo: 'imagen', 
          imagen_id: imagen_id,
         },
        distinct: true,
        col: 'usuario_id'
      });

      const imagen = await Imagen.findByPk(parseInt(imagen_id));

      if (imagen) {
      //  console.log("=== DEBUG DENUNCIA ===");
      //  console.log("imagen_id recibido:", imagen_id);
      //  console.log("imagen.id:", imagen.id);
      //  console.log(
      //    "imagen.publicacion_id:",
      //    imagen.publicacion_id
     //   );
     //   console.log(
     //     "cantidadDenuncias:",
     //     cantidadDenuncias
    //    );


        await Publicacion.update(
          { bloqueada: true },
          { where: { 
            id: imagen.publicacion_id } }
        );




        if (cantidadDenuncias >= 3) {
          await Publicacion.update(
            { estado: 'en_revision' },
            { where: { id: imagen.publicacion_id } }
          );
        }
      }
    }


// como usamos fetch (de denuncias.js)  el servidor no puede responder a un res.redirect
// responde entonces a un json . 

    res.json({ ok: true, tipo });

  } catch (error) {
    console.error('Error al crear denuncia:', error.message);
    res.status(500).json({ ok: false, error: 'server_error' });
  }
};