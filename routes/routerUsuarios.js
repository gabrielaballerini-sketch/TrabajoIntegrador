import { Router } from 'express';

import{mostrarPerfilPublico, mostrarPerfil} from '../controller/perfilController.js'

import { seguirUsuario, dejarDeSeguir,verSeguidores,verSeguidos, publicacionesDeSeguidos } from '../controller/seguidorController.js';



const router=Router();


router.get('/seguidores', verSeguidores);

router.get('/siguiendo', verSeguidos);

router.get('/siguiendo/publicaciones',  publicacionesDeSeguidos);



// vistas / perfilController
//router.get('/perfil', mostrarPerfil);
router.get('/:id', mostrarPerfilPublico);



// acciones /seguidorController
router.post('/:id/seguir',  seguirUsuario);
router.post('/:id/dejar-seguir',  dejarDeSeguir);



export default router;