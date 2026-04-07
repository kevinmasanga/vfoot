import { Router } from "express";
import { verifyRoles } from "../middlewares/verifyRoles";
import {
    getAllNotificationsController,
    getNotificationsController,
    deleteNotificationController,
    sendNotificationController,
    markIsReadController,
    markAllIsReadController
} from "../controllers/notification.controller";

const router = Router();

router.get("/", verifyRoles("USER", "ADMIN", "SUPER_ADMIN"), getAllNotificationsController);
router.get("/:id", verifyRoles("USER", "ADMIN", "SUPER_ADMIN"), getNotificationsController);
router.delete("/:id", verifyRoles("USER", "ADMIN", "SUPER_ADMIN"), deleteNotificationController);
router.post("/send", verifyRoles("ADMIN", "SUPER_ADMIN"), sendNotificationController);
router.put("/:id/mark-is-read", verifyRoles("USER", "ADMIN", "SUPER_ADMIN"), markIsReadController);
router.put("/mark-all-is-read", verifyRoles("USER", "ADMIN", "SUPER_ADMIN"), markAllIsReadController);

export default router;