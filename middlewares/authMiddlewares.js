
import { Usuario } from '../models/Usuario.js';

export const auth = async (req, res, next) => {

    //  Verificar que exista una sesión
    if (!req.session.usuario) {
        return res.redirect('/auth/login');
    }

    try {

        // Consultar el usuario directamente en la BD , x si cambia de rol x ejem
        const usuario = await Usuario.findByPk(
            req.session.usuario.id
        );

        // Verificar que exista y siga activo

        if (!usuario || !usuario.activo) {

            return req.session.destroy((error) => {

                if (error) {
                    console.error('Error al destruir sesión:', error);
                }

                return res.redirect('/auth/login');
            });
        }

        // Actualizar los datos de sesión
    
        req.session.usuario = {
            id: usuario.id,
            nombre: usuario.nombre,
            apellido: usuario.apellido,
            email: usuario.email,
            rol_id: usuario.rol_id,
            activo: usuario.activo
        };

        next();

    } catch (error) {

        console.error('Error verificando autenticación:', error);

        next(error);
    }
};


// Acceso exclusivo para el validador
export const soloValidador = (req, res, next) => {

    if (!req.session.usuario) {
        return res.redirect('/auth/login');
    }

    if (req.session.usuario.rol_id !== 1) {
        return res.status(403).send('Acceso denegado');
    }

    next();
};
