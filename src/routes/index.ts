import { Router } from "express";
import { verifyJwt } from "../middlewares/verifyJwt";
import authRoutes from "./auth.routes";
import userRoutes from "./users.routes";
import tournamentRoutes from "./tournaments.routes";
import leagueRoutes from "./leagues.routes";
import campusRoutes from "./campuses.routes";
import mpesaRoutes from "./mpesa.routes";
import invitationRoutes from "./invitations.routes";
import notificationRoutes from "./notifications.routes";
import kycRoutes from "./kyc.routes";

const router = Router();

// Public Routes (No Authentication) 
router.use('/auth', authRoutes);
router.use('/', mpesaRoutes); // mounted at root for /mpesa/callback and /stkpush

// User registration routes (some are public, registration steps are protected internally)
router.use('/users', userRoutes);

// Protected Routes (JWT Required) 
router.use(verifyJwt);

router.use('/tournaments', tournamentRoutes);
router.use('/leagues', leagueRoutes);
router.use('/kyc', kycRoutes);
router.use('/invitation-codes', invitationRoutes);

// Counties and campuses routes (mounted at root for /counties and /campuses)
router.use(campusRoutes);

// Notifications routes
router.use('/notifications', notificationRoutes);

export { router };
