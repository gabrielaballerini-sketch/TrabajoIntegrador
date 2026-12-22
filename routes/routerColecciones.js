
import { Router } from "express";

import { mostrarColecciones, crearColeccion, mostrarColeccion, agregarPublicacionColeccion, quitarPublicacionColeccion, eliminarColeccion} from "../controller/guardadosController.js";

const router = Router();

router.get("/", mostrarColecciones);

router.post("/crear", crearColeccion);

router.post("/agregar-publicacion", agregarPublicacionColeccion);

router.get("/:id", mostrarColeccion);

router.post("/:id/publicaciones/:publicacionId/quitar", quitarPublicacionColeccion);

router.post("/:id/eliminar", eliminarColeccion);

export default router;
