import { Router } from "express";

import {
  mostrarNotificaciones,
  marcarLeida,
} from "../controller/notificacionController.js"


import { auth } from "../middlewares/authMiddlewares.js";

const router = Router();

router.get("/",  mostrarNotificaciones);

router.post("/:id/leida",  marcarLeida);

export default router;