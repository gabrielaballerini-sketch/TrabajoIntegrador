import { Comentario } from '../models/Comentario.js';
import { Imagen } from '../models/Imagen.js';
import { Publicacion } from '../models/Publicacion.js';
import { Denuncia } from '../models/Denuncia.js';
import { Usuario } from '../models/Usuario.js';
import { MotivoDenuncia } from '../models/MotivoDenuncia.js';
import { crearNotificacion } from './NotificacionController.js';





export const crearComentario = async (req, res) => {
  try {

    const usuario = req.session.usuario;

    if (!usuario) {
      return res.redirect('/auth/login');
    }

    const { imagenId } = req.params;

    const contenido = String(req.body.contenido || '').trim();

    if (!contenido) {
      return res.redirect(`/home?imagenActiva=${imagenId}`);
    }



    // Busco la imagen 
    // busco model publicacion para saber el usuario_id


   const imagen = await Imagen.findByPk(imagenId, {
  include: [
    {
      model: Publicacion
    }
  ]
});

    if (!imagen) {
      return res.status(404).send('Imagen no encontrada');
    }


  // verifico q los comentarios esten abiertos.. 

    if (!imagen.comentarios_abiertos) {

      return res.redirect(
        `/home?imagenActiva=${imagenId}`
      );

    }



    // Creamos el comentario
  

    await Comentario.create({

      contenido,

      usuario_id: usuario.id,

      imagen_id: imagen.id

    });

    await crearNotificacion(
  imagen.Publicacion.usuario_id,
  usuario.id,
  'comentario',
  `${usuario.nombre} ${usuario.apellido} comentó tu publicación`
);


    return res.redirect(
      `/home?imagenActiva=${imagenId}`
    );


  } catch (error) {

    console.error(
      'Error al crear comentario:',
      error
    );

    return res.redirect('/home');

  }
};




// CERRAR COMENTARIOS , reutilizo la funcion 2x1


export const cerrarComentarios = async (req, res) => {

  await cambiarEstadoComentarios(
    req,
    res,
    false
  );

};




// ABRIR


export const abrirComentarios = async (req, res) => {

  await cambiarEstadoComentarios(
    req,
    res,
    true
  );

};




// CAMBIAR ESTADO DE COMENTARIOS DE UNA IMAGEN


const cambiarEstadoComentarios = async (
  req,
  res,
  abiertos
) => {

  try {

    const usuario = req.session.usuario;

    if (!usuario) {
      return res.redirect('/auth/login');
    }

    const { imagenId } = req.params;


   
    // Buscamos la imagen con la publicacion pra poder
    // chequear que el q  pide el cambio sea el autor.



    const imagen = await Imagen.findOne({

      where: { id: imagenId },

      include: [{ model: Publicacion, required: true }]

    });


    if (!imagen || imagen.Publicacion.usuario_id !== usuario.id) {

      return res.status(403).send(
        'No tenés permiso para modificar los comentarios de esta imagen'
      );

    }



    // Actualizamos
 

    await imagen.update({

      comentarios_abiertos: abiertos

    });


    // Volvemos a la página desde donde se hizo la acción

    return res.redirect(
      req.get('referer') || '/home'
    );


  } catch (error) {

    console.error(
      'Error al cambiar estado de comentarios:',
      error
    );

    return res.status(500).send(
      'Error al cambiar el estado de los comentarios'
    );

  }

};




// MOSTRAMOS  AL AUTOR


export const mostrarComentariosDenunciados = async (req, res) => {

  try {

    const usuario = req.session.usuario;

    if (!usuario) {
      return res.redirect('/auth/login');
    }

    const denuncias = await Denuncia.findAll({

      where: { tipo: 'comentario', estado: 'pendiente' },

      include: [
        {
          model: Comentario,
          as: 'comentario',
          required: true,
          include: [
            { model: Usuario, as: 'usuario' },
            {
              model: Imagen,
              required: true,
              include: [
                {
                  model: Publicacion,
                  required: true,
                  where: { usuario_id: usuario.id } // solo comentarios en MIS publicaciones
                }
              ]
            }
          ]
        },
        { model: Usuario, as: 'denunciante' },
        { model: MotivoDenuncia, as: 'motivoDenuncia' }
      ],

      order: [['createdAt', 'DESC']]

    });

    return res.render('comentariosDenunciados', {
      denuncias,
      usuarioLogueado: usuario
    });

  } catch (error) {

    console.error(
      'Error al listar comentarios denunciados:',
      error
    );

    return res.status(500).send('Error al listar comentarios denunciados');

  }

};



// Busca la denuncia de comentario y verifica que quien pide
// borrar/desestimar sea dueño de la publicación donde vive
// ese comentario.


const buscarDenunciaPropia = async (denunciaId, usuarioId) => {

  const denuncia = await Denuncia.findOne({

    where: { id: denunciaId, tipo: 'comentario' },

    include: [
      {
        model: Comentario,
        as: 'comentario',
        required: true,
        include: [
          {
            model: Imagen,
            required: true,
            include: [{ model: Publicacion, required: true }]
          }
        ]
      }
    ]

  });

  if (!denuncia) return null;
  if (denuncia.comentario.Imagen.Publicacion.usuario_id !== usuarioId) return null;

  return denuncia;

};


export const borrarComentarioDenunciado = async (req, res) => {

  try {

    const usuario = req.session.usuario;

    if (!usuario) {
      return res.redirect('/auth/login');
    }

    const { denunciaId } = req.params;

    const denuncia = await buscarDenunciaPropia(denunciaId, usuario.id);

    if (!denuncia) {
      return res.status(403).send('Acceso denegado');
    }

    const comentarioId = denuncia.comentario.id;

    // aca primero pongo la denuncia como ejecutada cuando aun existe el comentario_id
    

 await Denuncia.update(
      { estado: 'ejecutado' },
      { where: { comentario_id: comentarioId, tipo: 'comentario' } }
    );


// solo borrado logico

    await Comentario.destroy({ where: { id: comentarioId } });

    // si tengo varias denuncias en el mismo comentario , soluciono todas 
    // marcamos como ejecutado todas las denuncias pendientes sobre ese comentario


   

    return res.redirect('/comentarios/denunciados');

  } catch (error) {

    console.error(
      'Error al borrar comentario denunciado:',
      error
    );

    return res.status(500).send('Error al borrar comentario denunciado');

  }

};


export const desestimarComentarioDenunciado = async (req, res) => {

  try {

    const usuario = req.session.usuario;

    if (!usuario) {
      return res.redirect('/auth/login');
    }

    const { denunciaId } = req.params;

    const denuncia = await buscarDenunciaPropia(denunciaId, usuario.id);

    if (!denuncia) {
      return res.status(403).send('Acceso denegado');
    }

    // acá desestimamos solo ESTA denuncia puntual 



    denuncia.estado = 'desestimado';
    await denuncia.save();

    return res.redirect('/comentarios/denunciados');

  } catch (error) {

    console.error(
      'Error al desestimar denuncia de comentario:',
      error
    );

    return res.status(500).send('Error al desestimar denuncia de comentario');

  }

};