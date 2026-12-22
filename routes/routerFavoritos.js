
import { Router } from "express";

import { mostrarFavoritos, agregarFavorito, quitarFavorito} from "../controller/guardadosController.js";

const router = Router();

router.get("/", mostrarFavoritos);

router.post("/:publicacionId/agregar", agregarFavorito);

router.post("/:publicacionId/quitar", quitarFavorito);

export default router;
