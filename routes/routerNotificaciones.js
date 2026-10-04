import { Router } from "express";

import {
  mostrarNotificaciones,
  marcarLeida,
} from "../controller/NotificacionController.js";


import { auth } from "../middlewares/authMiddlewares.js";

const router = Router();

router.get("/", auth, mostrarNotificaciones);

router.post("/:id/leida", auth, marcarLeida);

export default router;