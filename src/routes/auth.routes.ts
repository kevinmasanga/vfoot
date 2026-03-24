import { Router } from "express";
import { LoginUser } from "../controllers/login.controller";
import { googleAuthController } from "../controllers/users.controller";
import { refreshTokenController } from "../controllers/refreshToken.controller";
import { logoutController } from "../controllers/logout.controller";

const router = Router();

router.post('/login/user', LoginUser);
router.post('/google', googleAuthController);
router.get('/refresh', refreshTokenController);
router.post('/logout', logoutController);

export default router;
