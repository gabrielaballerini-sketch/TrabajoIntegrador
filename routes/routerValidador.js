import { Router } from 'express';
import { auth, soloValidador } from '../middlewares/authMiddlewares.js';
import { mostrarPanel, darDeBaja, desestimar } from '../controller/validadorController.js';

const router = Router();

router.get('/',  soloValidador, mostrarPanel);
router.post('/:id/dar-de-baja',  soloValidador, darDeBaja);
router.post('/:id/desestimar',  soloValidador, desestimar);

export default router;