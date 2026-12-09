import { Router } from "express";

import {  marcarInteres} from "../controller/InteresController.js"


const router = Router();


router.post(  "/:imagenId",  marcarInteres);


export default router;