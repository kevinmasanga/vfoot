import express from "express";
import { verifyRoles } from "../middleware/verifyRoles";
import { verifyJwt } from "../middleware/verifyJwt";
import {
    getAllUsers, googleAuthController, registerController, controlStepOne,
    controlStepTwo, controlStepThree,
    registerAdminController,
    getUserById,
    deleteUser
} from "../controller/users.controller";
import { triggerStkPush, mpesaCallback } from "../controller/mpesa.controller";
import { LoginUser } from "../controller/login.controller";
import { controlReviewKyc } from "../controller/kycReviews.controller";
import { getCounties,getCountyByCode  } from "../controller/counties.controller";
import { getCampuses, getCampusById, addCampus, updateCampus, deleteCampus } from "../controller/campuses.controller";
import { createTournamentController, getAllTournamentsController, getTournamentByIdController, updateTournamentController, deleteTournamentController ,setupLeagueTournamentController, activateMatchController, getTournamentMatchesController} from "../controller/tournament.controller";
import { createLeagueController, getAllLeagues, updateLeagueController, getLeagueByIdController, deleteLeagueController, joinLeagueController, getTop16PlayersController } from "../controller/leagues.controller";
import { getLeagueFixturesController, scheduleFixtureController } from "../controller/fixtures.controller";
import { submitResultController, verifyResultController, getResultsController, submitTournamentResults , verifyTournamentResultController} from "../controller/result.controller";
import { createInvitationCodeController, updateInvitationCodeController, deleteInvitationCodeController, getInvitationCodeController, getInvitationCodeByCodeController } from "../controller/invitation.controller";
import { refreshTokenController } from "../controller/refreshToken.controller";
import { logoutController } from "../controller/logout.controller";
import upload  from "../middleware/upload";
export const router = express.Router();


//unprotected routes
router.post('/auth/login/user', LoginUser);
router.post('/auth/google', googleAuthController);
router.get('/auth/refresh', refreshTokenController);
router.post('/auth/logout', logoutController);
router.post('/mpesa/callback', mpesaCallback);


router.post('/users', registerController); //register new user
router.post('/users/admin', registerAdminController); //register new admin

//protected routes
router.use(verifyJwt);

router.get('/users', verifyRoles("ADMIN", "SUPER_ADMIN"), getAllUsers);
router.get('/users/:id',verifyRoles('ADMIN', 'SUPER_ADMIN', 'USER') , getUserById);
router.delete('/users/:id', verifyRoles('SUPER_ADMIN','ADMIN' ,'USER') , deleteUser);
//registration steps
router.post('/users/step1', verifyRoles('USER'), controlStepOne);
router.post("/users/step2",
    upload.fields([
        { name: 'id_front', maxCount: 1 },
        { name: 'id_back', maxCount: 1 },
        { name: 'selfie', maxCount: 1 }
    ]),
    verifyRoles('USER'),controlStepTwo);
router.post('/users/step3', verifyRoles('USER'), controlStepThree);


//campuses and counties
router.get("/counties", verifyRoles("SUPER_ADMIN", "ADMIN", "USER"), getCounties);
router.get("/counties/:code", verifyRoles("SUPER_ADMIN", "ADMIN", "USER"), getCountyByCode);

router.get("/campuses", verifyRoles("SUPER_ADMIN", "ADMIN", "USER"), getCampuses);
router.get("/campuses/:id", verifyRoles("SUPER_ADMIN", "ADMIN", "USER"), getCampusById);
router.post("/campuses", verifyRoles("SUPER_ADMIN", "ADMIN"), addCampus);
router.put("/campuses/:id", verifyRoles("SUPER_ADMIN", "ADMIN"), updateCampus);
router.delete("/campuses/:id", verifyRoles("SUPER_ADMIN", "ADMIN"), deleteCampus);


//review kyc
router.post('/kyc/review', verifyRoles("ADMIN", "SUPER_ADMIN"), controlReviewKyc);

//mpesa
router.post('/stkpush', verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), triggerStkPush);

//tournaments
router.post('/tournaments', verifyRoles('SUPER_ADMIN', 'ADMIN'), createTournamentController);
router.get('/tournaments', verifyRoles('SUPER_ADMIN', 'ADMIN'), getAllTournamentsController);
router.get('/tournaments/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), getTournamentByIdController);
router.put('/tournaments/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), updateTournamentController);
router.delete('/tournaments/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), deleteTournamentController);
router.post('/tournaments/setup-league', verifyRoles('SUPER_ADMIN', 'ADMIN'), setupLeagueTournamentController);
router.post('/tournaments/activate-match/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), activateMatchController);
router.get('/tournaments/matches/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), getTournamentMatchesController);
router.post('/tournaments/matches/result',
    upload.fields([
        { name: 'screenshot_url', maxCount: 1 }
    ]),
    verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), submitTournamentResults);
router.post('/tournaments/matches/result/verify', verifyRoles('SUPER_ADMIN', 'ADMIN'), verifyTournamentResultController);

//leagues
router.post('/leagues', verifyRoles('SUPER_ADMIN', 'ADMIN'), createLeagueController);
router.get('/leagues', verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), getAllLeagues);
router.get('/leagues/:id', verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), getLeagueByIdController);
router.put('/leagues/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), updateLeagueController);
router.delete('/leagues/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), deleteLeagueController);

router.post('/leagues/join', verifyRoles('USER'), joinLeagueController);

router.post('/leagues/fixtures', verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), getLeagueFixturesController);

router.post('/leagues/fixtures/schedule', verifyRoles('SUPER_ADMIN', 'ADMIN'), scheduleFixtureController);
router.post('/leagues/fixtures/result',
    upload.fields([
        { name: 'screenshot_url', maxCount: 1 }
    ]),
    verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), submitResultController);

router.post('/leagues/fixtures/result/verify', verifyRoles('SUPER_ADMIN', 'ADMIN'), verifyResultController);
router.post('/leagues/fixtures/result/get', verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), getResultsController);

router.get('/leagues/:league_id/top16', verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), getTop16PlayersController);

//invitation codes
router.post('/invitation-codes', verifyRoles('SUPER_ADMIN', 'ADMIN'), createInvitationCodeController);
router.put('/invitation-codes/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), updateInvitationCodeController);
router.delete('/invitation-codes/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), deleteInvitationCodeController);
router.get('/invitation-codes/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), getInvitationCodeController);
router.get('/invitation-codes/code/:code', verifyRoles('SUPER_ADMIN', 'ADMIN'), getInvitationCodeByCodeController);