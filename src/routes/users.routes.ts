import { Router } from "express";
import { verifyRoles } from "../middlewares/verifyRoles";
import { verifyJwt } from "../middlewares/verifyJwt";
import {
    getAllUsers, registerController, controlStepOne,
    controlStepTwo, controlStepThree,
    registerAdminController,
    getUserByIdController,
    deleteUserController,
    saveFcmTokenController
} from "../controllers/users.controller";
import upload from "../middlewares/upload";

const router = Router();

// Public routes (no JWT)
router.post('/', registerController);
router.post('/admin', registerAdminController);

// Protected routes
router.use(verifyJwt);

router.get('/', verifyRoles("ADMIN", "SUPER_ADMIN"), getAllUsers);
router.get('/:id', verifyRoles('ADMIN', 'SUPER_ADMIN', 'USER'), getUserByIdController);
router.delete('/:id', verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), deleteUserController);

// Registration steps
router.post('/step1', verifyRoles('USER'), controlStepOne);
router.post("/step2",
    upload.fields([
        { name: 'id_front', maxCount: 1 },
        { name: 'id_back', maxCount: 1 },
        { name: 'selfie', maxCount: 1 }
    ]),
    verifyRoles('USER'), controlStepTwo);
router.post('/step3', verifyRoles('USER'), controlStepThree);

router.post('/save-fcm-token', verifyRoles('USER'), saveFcmTokenController);

export default router;
