import { Router } from "express";
import { verifyRoles } from "../middlewares/verifyRoles";
import {
    createInvitationCodeController, updateInvitationCodeController,
    deleteInvitationCodeController, getInvitationCodeController,
    getInvitationCodeByCodeController
} from "../controllers/invitation.controller";

const router = Router();

router.post('/', verifyRoles('SUPER_ADMIN', 'ADMIN'), createInvitationCodeController);
router.put('/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), updateInvitationCodeController);
router.delete('/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), deleteInvitationCodeController);
router.get('/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), getInvitationCodeController);
router.get('/code/:code', verifyRoles('SUPER_ADMIN', 'ADMIN'), getInvitationCodeByCodeController);

export default router;
