import { Router } from "express";
import { verifyRoles } from "../middlewares/verifyRoles";
import { controlReviewKyc } from "../controllers/kycReviews.controller";

const router = Router();

router.post('/review', verifyRoles("ADMIN", "SUPER_ADMIN"), controlReviewKyc);

export default router;
