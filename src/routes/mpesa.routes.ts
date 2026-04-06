import { Router } from "express";
import { verifyJwt } from "../middlewares/verifyJwt";
import { verifyRoles } from "../middlewares/verifyRoles";
import { triggerStkPush, mpesaCallback , triggerB2c, b2cResult, b2cTimeout} from "../controllers/mpesa.controller";

const router = Router();

// Public callback (called by Safaricom)
router.post('/callback', mpesaCallback);


// Protected STK push (needs JWT first)
router.post('/stkpush', verifyJwt, verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), triggerStkPush);

// User triggering a B2C withdrawal
router.post('/b2c', verifyJwt, verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), triggerB2c);

// Public callbacks (called by Safaricom)
router.post('/b2c-result', b2cResult);
router.post('/b2c-timeout', b2cTimeout);

export default router;
