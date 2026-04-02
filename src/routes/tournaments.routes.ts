import { Router } from "express";
import { verifyRoles } from "../middlewares/verifyRoles";
import {
    createTournamentController, getAllTournamentsController,
    getTournamentByIdController, updateTournamentController,
    deleteTournamentController, setupLeagueTournamentController,
    activateMatchController, getTournamentMatchesController,
    advanceToNextRoundController,
    rewardTournamentWinnerController
} from "../controllers/tournament.controller";
import { submitTournamentResults, verifyTournamentResultController } from "../controllers/result.controller";
import upload from "../middlewares/upload";

const router = Router();

router.post('/', verifyRoles('SUPER_ADMIN', 'ADMIN'), createTournamentController);
router.get('/', verifyRoles('SUPER_ADMIN', 'ADMIN'), getAllTournamentsController);
router.get('/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), getTournamentByIdController);
router.put('/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), updateTournamentController);
router.delete('/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), deleteTournamentController);
router.post('/setup-league', verifyRoles('SUPER_ADMIN', 'ADMIN'), setupLeagueTournamentController);
router.post('/activate-match/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), activateMatchController);
router.get('/matches/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), getTournamentMatchesController);
router.post('/matches/result',
    upload.fields([
        { name: 'screenshot_url', maxCount: 1 }
    ]),
    verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), submitTournamentResults);
router.post('/matches/result/verify', verifyRoles('SUPER_ADMIN', 'ADMIN'), verifyTournamentResultController);
router.post('/advance-to-next-round', verifyRoles('SUPER_ADMIN', 'ADMIN'), advanceToNextRoundController);
router.post('/reward-winner', verifyRoles('SUPER_ADMIN', 'ADMIN'), rewardTournamentWinnerController);

export default router;
