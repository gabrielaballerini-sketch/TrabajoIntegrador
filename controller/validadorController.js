
import sequelize from '../models/config.js';

import { Publicacion } from '../models/Publicacion.js';
import { Imagen } from '../models/Imagen.js';
import { Usuario } from '../models/Usuario.js';
import { Denuncia } from '../models/Denuncia.js';
import { MotivoDenuncia } from '../models/MotivoDenuncia.js';
import { AccionValidador } from '../models/AccionValidador.js';

import { Op } from 'sequelize';


// panel del validador y administrador

export const mostrarPanel = async (req, res) => {

    try {

        // publicaciones pendientes

        const publicaciones = await Publicacion.findAll({

            where: {
                estado: 'en_revision'
            },

            include: [
                {
                    model: Imagen,
                    as: 'imagenes',

                    include: [
                        {
                            model: Denuncia,
                            as: 'denuncias',

                            where: {
                                estado: 'pendiente',
                                tipo: 'imagen'
                            },

                            required: false,

                            include: [
                                {
                                    model: Usuario,
                                    as: 'denunciante',
                                    attributes: ['id', 'nombre', 'apellido', 'email']
                                },
                                {
                                    model: MotivoDenuncia,
                                    as: 'motivoDenuncia'
                                }
                            ]
                        }
                    ]
                },

                {
                    model: Usuario,
                    as: 'autor',
                    attributes: ['id', 'nombre', 'apellido', 'email']
                }
            ]
        });


        // Convertimos imágenes a base64

        const publicacionesPlanas = publicaciones.map(p =>
            p.get({ plain: true })
        );

        for (const pub of publicacionesPlanas) {

            for (const img of pub.imagenes || []) {

                if (img.data) {

                    const base64 = img.data.toString('base64');

                    img.src = `data:image/${img.metadata};base64,${base64}`;
                }
            }
        }


        // historial de moderacion

        const historial = await AccionValidador.findAll({

            include: [
                {
                    model: Usuario,
                    as: 'validador',
                    attributes: ['id', 'nombre', 'apellido', 'email']
                },

                {
                    model: Publicacion,
                    as: 'publicacion',

                    attributes: ['id', 'titulo', 'estado'],

                    include: [
                        {
                            model: Usuario,
                            as: 'autor',
                            attributes: ['id', 'nombre', 'apellido']
                        }
                    ]
                }
            ],

            order: [['createdAt', 'DESC']]
        });


        // usuarios inactivos 

        const usuariosInactivos = await Usuario.findAll({

            where: {
                activo: false
            },

            attributes: [
                'id',
                'nombre',
                'apellido',
                'email',
                'activo'
            ],

            include: [
                {
                    model: Publicacion,
                    as: 'publicaciones',

                    attributes: ['id', 'titulo'],

                    where: {
                        estado: 'dada_de_baja'
                    },

                    required: false
                }
            ]
        });


        //  contadores

        const totalBajas = await Publicacion.count({
            where: {
                estado: 'dada_de_baja'
            }
        });

        const totalDesestimaciones = await AccionValidador.count({
            where: {
                accion: 'desestimacion'
            }
        });


        res.render('validador', {

            publicaciones: publicacionesPlanas,

            historial,

            usuariosInactivos,

            totalBajas,

            totalDesestimaciones,

            usuarioLogueado: req.session.usuario

        });

    } catch (error) {

        console.error('Error en panel de moderación:', error);

        res.status(500).send('Error al cargar el panel de moderación');
    }
};


// 
// dar de baja una publicacion
//

export const darDeBaja = async (req, res) => {

    const transaction = await sequelize.transaction();

    try {

        const { id } = req.params;

        const validadorId = req.session.usuario.id;


        // Buscar publicación

        const publicacion = await Publicacion.findByPk(id, {
            transaction
        });


        if (!publicacion) {
            await transaction.rollback();

            return res.status(404).send('Publicación inexistente');
        }


        // Evitar sancionar dos veces la misma publicación

        if (publicacion.estado !== 'en_revision') {

            await transaction.rollback();

            return res.status(400).send(
                'La publicación ya fue resuelta o no está en revisión'
            );
        }


        // Dar de baja

        await publicacion.update({

            estado: 'dada_de_baja',

            bloqueada: true

        }, { transaction });


        // Buscar imágenes de la publicación

        const imagenes = await Imagen.findAll({

            where: {
                publicacion_id: publicacion.id
            },

            attributes: ['id'],

            transaction
        });


        const idsImagenes = imagenes.map(img => img.id);


        // Marcar denuncias como ejecutadas

        if (idsImagenes.length > 0) {

            await Denuncia.update({

                estado: 'ejecutado'

            }, {

                where: {
                    tipo: 'imagen',

                    imagen_id: {
                        [Op.in]: idsImagenes
                    },

                    estado: 'pendiente'
                },

                transaction
            });
        }


        // Registrar la acción del validador

        await AccionValidador.create({

            validador_id: validadorId,

            publicacion_id: publicacion.id,

            accion: 'baja',

            observacion: 'Publicación dada de baja por moderación'

        }, { transaction });


        // Contar publicaciones sancionadas del autor

        const cantidadBajas = await Publicacion.count({

            where: {
                usuario_id: publicacion.usuario_id,

                estado: 'dada_de_baja'
            },

            transaction
        });


        // Al llegar a tres, inactivar al usuario

        if (cantidadBajas >= 3) {

            await Usuario.update({

                activo: false

            }, {

                where: {
                    id: publicacion.usuario_id
                },

                transaction
            });
        }


        await transaction.commit();

        res.redirect('/validador');


    } catch (error) {

        await transaction.rollback();

        console.error('Error al dar de baja:', error);

        res.status(500).send('Error al dar de baja la publicación');
    }
};



// desestimar denuncias


export const desestimar = async (req, res) => {

    const transaction = await sequelize.transaction();

    try {

        const { id } = req.params;

        const validadorId = req.session.usuario.id;


        const publicacion = await Publicacion.findByPk(id, {
            transaction
        });


        if (!publicacion) {

            await transaction.rollback();

            return res.status(404).send('Publicación inexistente');
        }


        if (publicacion.estado !== 'en_revision') {

            await transaction.rollback();

            return res.status(400).send(
                'La publicación ya fue resuelta'
            );
        }


        // Buscar imágenes

        const imagenes = await Imagen.findAll({

            where: {
                publicacion_id: publicacion.id
            },

            attributes: ['id'],

            transaction
        });


        const idsImagenes = imagenes.map(img => img.id);


        // Conservar denuncias y cambiar su estado

        if (idsImagenes.length > 0) {

            await Denuncia.update({

                estado: 'desestimado'

            }, {

                where: {
                    tipo: 'imagen',

                    imagen_id: {
                        [Op.in]: idsImagenes
                    },

                    estado: 'pendiente'
                },

                transaction
            });
        }


        // Reactivar publicación

        await publicacion.update({

            estado: 'activa',

            bloqueada: false

        }, { transaction });


        // Registrar decisión

        await AccionValidador.create({

            validador_id: validadorId,

            publicacion_id: publicacion.id,

            accion: 'desestimacion',

            observacion: 'Denuncias desestimadas por moderación'

        }, { transaction });


        await transaction.commit();

        res.redirect('/validador');


    } catch (error) {

        await transaction.rollback();

        console.error('Error al desestimar:', error);

        res.status(500).send('Error al desestimar las denuncias');
    }
};
