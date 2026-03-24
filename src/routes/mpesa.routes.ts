import { Router } from "express";
import { verifyJwt } from "../middlewares/verifyJwt";
import { verifyRoles } from "../middlewares/verifyRoles";
import { triggerStkPush, mpesaCallback } from "../controllers/mpesa.controller";

const router = Router();

// Public callback (called by Safaricom)
router.post('/mpesa/callback', mpesaCallback);

// Protected STK push (needs JWT first)
router.post('/stkpush', verifyJwt, verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), triggerStkPush);

export default router;
