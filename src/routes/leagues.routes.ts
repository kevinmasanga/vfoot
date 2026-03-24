import { Router } from "express";
import { verifyRoles } from "../middlewares/verifyRoles";
import {
    createLeagueController, getAllLeaguesController, updateLeagueController,
    getLeagueByIdController, deleteLeagueController,
    joinLeagueController, getTop16PlayersController
} from "../controllers/leagues.controller";
import { getLeagueFixturesController, scheduleFixtureController } from "../controllers/fixtures.controller";
import { submitResultController, verifyResultController, getResultsController } from "../controllers/result.controller";
import upload from "../middlewares/upload";

const router = Router();

router.post('/', verifyRoles('SUPER_ADMIN', 'ADMIN'), createLeagueController);
router.get('/', verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), getAllLeaguesController);
router.get('/:id', verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), getLeagueByIdController);
router.put('/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), updateLeagueController);
router.delete('/:id', verifyRoles('SUPER_ADMIN', 'ADMIN'), deleteLeagueController);

router.post('/join', verifyRoles('USER'), joinLeagueController);

router.post('/fixtures', verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), getLeagueFixturesController);
router.post('/fixtures/schedule', verifyRoles('SUPER_ADMIN', 'ADMIN'), scheduleFixtureController);
router.post('/fixtures/result',
    upload.fields([
        { name: 'screenshot_url', maxCount: 1 }
    ]),
    verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), submitResultController);
router.post('/fixtures/result/verify', verifyRoles('SUPER_ADMIN', 'ADMIN'), verifyResultController);
router.post('/fixtures/result/get', verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), getResultsController);

router.get('/:league_id/top16', verifyRoles('SUPER_ADMIN', 'ADMIN', 'USER'), getTop16PlayersController);

export default router;
