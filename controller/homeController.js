import { Publicacion } from "../models/Publicacion.js";
import { Imagen } from "../models/Imagen.js";

import { Comentario } from "../models/Comentario.js";

import { Usuario } from "../models/Usuario.js";

import { Seguidor } from "../models/Seguidor.js";

import { Valoracion } from "../models/Valoracion.js"

import { MotivoDenuncia } from '../models/MotivoDenuncia.js'

import { Op } from 'sequelize'

import { Interes } from "../models/Interes.js";



//req.session.usuario será undefined para invitados

export const mostrarHome=async(req, res)=>{
try{


const usuarioLogueado = req.session.usuario;

console.log('USUARIO EN HOME:', usuarioLogueado);
//voy a bd 
// con este includes consigo el comentario de cada imagen , usuarios y 


    const publicaciones1 = await Publicacion.findAll({
    where: {
     estado: { [Op.ne]: 'dada_de_baja' } //  excluye las dadas de baja
     },


      include: [
        {
          model: Imagen,
          as: 'imagenes',
          include: [
            {
              model: Comentario,
              as: 'comentarios',
              include: [{ model: Usuario, as: 'usuario' }]
            },
            {
              //  trae todas las valoraciones de cada imagen
              model: Valoracion,
             as: 'valoraciones',
              attributes: ['puntaje', 'usuario_id']
            }
          ]
        },
        { model: Usuario, as: 'autor' }
      ],
      order: [['createdAt', 'DESC']] // publicaciones mas recientes primero
    });




// Convierte los objetos complejos de Sequelize en objetos de JS puros (planos). 
// Esto es fundamental para poder agregarles o modificarles propiedades después sin que Sequelize se queje.
    const publicaciones = publicaciones1.map(p => p.get({ plain: true }));

// Buscamos a quiénes sigue el usuario que está logueado actualmente
    let idsSeguidos = [];
    
    if (usuarioLogueado) {
      const misSeguidos = await Seguidor.findAll({
 // busco en la tabla del  seguidor que tiene el ID del logueado
       where: { seguidor_id: usuarioLogueado.id }
      });
      // Guardamos solo los IDs numéricos en un array simple: [2, 5, 8]
      idsSeguidos = misSeguidos.map(s => s.seguido_id);
    }


// no creo intereses, solo consulto cuales imagenes tienen me interesa marcado por
//ese usuario , para poder marcar si debo poner interes enviado



 let imagenesConInteres = new Set();

    if (usuarioLogueado) {

      const intereses = await Interes.findAll({

        where: { usuario_id: usuarioLogueado.id
        },

        attributes: ['imagen_id'],

        raw: true

      });




      imagenesConInteres = new Set( intereses.map(interes => String(interes.imagen_id))
);
    }

const idsSeguidosSet = new Set((idsSeguidos || []).map(id => String(id)));
  const idUsuarioActual = usuarioLogueado ? String(usuarioLogueado.id) : null;



// Filtramos publicaciones privadas, si el usuariio cumple alguna de estas puede ver las publicaciones
//reviso todas las imagenes 

// modif los IDs a texto para comparar correctamente y hago conjunto set sin repetidos






const publicacionesFiltradas = publicaciones.map(publicacion => {

    const autorId = publicacion.autor ? String(publicacion.autor.id)
      : null;

    const esMia = Boolean(idUsuarioActual && autorId && autorId === idUsuarioActual );

    const sigueAlAutor = Boolean( idUsuarioActual && autorId && idsSeguidosSet.has(autorId));

    const imagenesVisibles = (publicacion.imagenes || []).filter(imagen => {

        const esPublica = imagen.licencia === 'sincopyright';

        return esPublica || esMia || sigueAlAutor;

      }).map(imagen => ({ ...imagen }));

    return {
      ...publicacion,
      imagenes: imagenesVisibles
    };
  })
  .filter(publicacion => publicacion.imagenes.length > 0);

  
// pasamos de binario a texto formato base 64 

for(const publicacion of publicacionesFiltradas  ){


    for(const imagen of publicacion.imagenes || [] ){

        if (!imagen?.data) continue;

//La imagen guardada como bytes en la base de datos se transforma en un texto largo  para que el HTML pueda mostrarla
//  directamente en un <img src="">

    const imagenBase64=imagen.data.toString('base64');

    const sufijo=`data:image/${imagen.metadata};base64,`;

    imagen.src=sufijo+imagenBase64;


// Cálculos de valoraciones
//reduce, saca un promedio


const valoraciones = imagen.valoraciones || [];

imagen.cantidadValoraciones = valoraciones.length;

imagen.promedio = valoraciones.length
    ? (valoraciones.reduce((acc, v) => acc + v.puntaje, 0) / valoraciones.length).toFixed(1)
    : 0;

// Determinamos si el usuario ya votó

imagen.miVoto = usuarioLogueado
    ? (valoraciones.find(v => String(v.usuario_id) === String(usuarioLogueado.id))?.puntaje || null)
    : null;

// Lógica de permisos para votar

imagen.puedeVotar = usuarioLogueado 
    && publicacion.autor 
    && String(publicacion.autor.id) !== String(usuarioLogueado.id) 
    && !imagen.miVoto;

    
  // solo   para saber si ya existe el interes

imagen.interesMarcado = usuarioLogueado ? imagenesConInteres.has(String(imagen.id))
  : false;


    }
    

    //seguir 
   //  Evaluamos si el usuario actual sigue al autor de ESTA publicación
      // Si el id del autor esta en nuestra lista de seguidos, da true. Si no, false.
     

  publicacion.siguiendoAutor = Boolean( usuarioLogueado &&  publicacion.autor &&
  idsSeguidosSet.has(String(publicacion.autor.id))
);

}

const motivos = await MotivoDenuncia.findAll({ raw: true });





res.render('home',{
    
  publicaciones: publicacionesFiltradas, 
  
  usuarioLogueado:req.session.usuario,
   
  query: req.query,
   
  motivos,
   
    origen: '/home'

});
   


}catch(error){
console.error(error)
return res.status(500).send("Error en home");

}
}
