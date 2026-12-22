import { Router } from "express";

import { mostrarPopulares } from "../controller/guardadosController.js";

const router = Router();

router.get("/", mostrarPopulares);

export default router;
