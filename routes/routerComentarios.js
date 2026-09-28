import express from 'express';

import {
  crearComentario,
  cerrarComentarios,
  abrirComentarios,
  mostrarComentariosDenunciados,
  borrarComentarioDenunciado,
  desestimarComentarioDenunciado
} from '../controller/comentarioController.js';

const router = express.Router();

router.post('/:imagenId', crearComentario);
router.post('/:imagenId/cerrar', cerrarComentarios);
router.post('/:imagenId/abrir', abrirComentarios);

router.get('/denunciados', mostrarComentariosDenunciados);
router.post('/denunciados/:denunciaId/borrar', borrarComentarioDenunciado);
router.post('/denunciados/:denunciaId/desestimar', desestimarComentarioDenunciado);

export default router;