import { Router } from "express";

import {  mostrarConversaciones, mostrarConversacion,  enviarMensaje} from "../controller/mensajeController.js";


const router = Router();


router.get(  "/",  mostrarConversaciones);


router.get(  "/:usuarioId", mostrarConversacion);


router.post( "/:usuarioId",  enviarMensaje);


export default router;