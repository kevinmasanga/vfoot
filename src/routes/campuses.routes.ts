import { Router } from "express";
import { verifyRoles } from "../middlewares/verifyRoles";
import { getCounties, getCountyByCode } from "../controllers/counties.controller";
import { getCampuses, getCampusById, addCampus, updateCampus, deleteCampus } from "../controllers/campuses.controller";

const router = Router();

// Counties
router.get("/counties", verifyRoles("SUPER_ADMIN", "ADMIN", "USER"), getCounties);
router.get("/counties/:code", verifyRoles("SUPER_ADMIN", "ADMIN", "USER"), getCountyByCode);

// Campuses
router.get("/campuses", verifyRoles("SUPER_ADMIN", "ADMIN", "USER"), getCampuses);
router.get("/campuses/:id", verifyRoles("SUPER_ADMIN", "ADMIN", "USER"), getCampusById);
router.post("/campuses", verifyRoles("SUPER_ADMIN", "ADMIN"), addCampus);
router.put("/campuses/:id", verifyRoles("SUPER_ADMIN", "ADMIN"), updateCampus);
router.delete("/campuses/:id", verifyRoles("SUPER_ADMIN", "ADMIN"), deleteCampus);

export default router;
