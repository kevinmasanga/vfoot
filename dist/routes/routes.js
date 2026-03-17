"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.router = void 0;
const express_1 = __importDefault(require("express"));
const verifyRoles_1 = require("../middleware/verifyRoles");
const verifyJwt_1 = require("../middleware/verifyJwt");
const controlUsers_1 = require("../controller/controlUsers");
const controlMpesa_1 = require("../controller/controlMpesa");
const controlLogin_1 = require("../controller/controlLogin");
const controlReviewKyc_1 = require("../controller/controlReviewKyc");
const controlCounties_1 = require("../controller/controlCounties");
const controlCampuses_1 = require("../controller/controlCampuses");
const controlTournament_1 = require("../controller/controlTournament");
const controlLeagues_1 = require("../controller/controlLeagues");
exports.router = express_1.default.Router();
//unprotected routes
exports.router.post('/auth/login/user', controlLogin_1.LoginUser);
exports.router.post('/auth/google', controlUsers_1.googleAuthController);
exports.router.post('/mpesa/callback', controlMpesa_1.mpesaCallback);
exports.router.post('/users', controlUsers_1.registerController); //register new user
exports.router.post('/users/admin', controlUsers_1.registerAdminController); //register new admin
//protected routes
exports.router.use(verifyJwt_1.verifyJwt);
exports.router.get('/users', (0, verifyRoles_1.verifyRoles)("ADMIN", "SUPER_ADMIN"), controlUsers_1.getAllUsers);
exports.router.get('/users/:id', (0, verifyRoles_1.verifyRoles)('ADMIN', 'SUPER_ADMIN', 'USER'), controlUsers_1.getUserById);
exports.router.delete('/users/:id', (0, verifyRoles_1.verifyRoles)('SUPER_ADMIN', 'ADMIN', 'USER'), controlUsers_1.deleteUser);
//registration steps
exports.router.post('/users/step1', (0, verifyRoles_1.verifyRoles)('USER'), controlUsers_1.controlStepOne);
exports.router.post('/users/step2', (0, verifyRoles_1.verifyRoles)('USER'), controlUsers_1.controlStepTwo);
exports.router.post('/users/step3', (0, verifyRoles_1.verifyRoles)('USER'), controlUsers_1.controlStepThree);
//campuses and counties
exports.router.get("/counties", (0, verifyRoles_1.verifyRoles)("SUPER_ADMIN", "ADMIN", "USER"), controlCounties_1.getAllCounties);
exports.router.get("/campuses", (0, verifyRoles_1.verifyRoles)("SUPER_ADMIN", "ADMIN", "USER"), controlCampuses_1.getCampuses);
//review kyc
exports.router.post('/kyc/review', (0, verifyRoles_1.verifyRoles)("ADMIN", "SUPER_ADMIN"), controlReviewKyc_1.controlReviewKyc);
//mpesa
exports.router.post('/stkpush', (0, verifyRoles_1.verifyRoles)('SUPER_ADMIN', 'ADMIN', 'USER'), controlMpesa_1.triggerStkPush);
//tournaments
exports.router.post('/tournaments', (0, verifyRoles_1.verifyRoles)('SUPER_ADMIN', 'ADMIN'), controlTournament_1.controlCreateTournament);
exports.router.get('/tournaments', (0, verifyRoles_1.verifyRoles)('SUPER_ADMIN', 'ADMIN'), controlTournament_1.controlGetAllTournaments);
exports.router.get('/tournaments/:id', (0, verifyRoles_1.verifyRoles)('SUPER_ADMIN', 'ADMIN'), controlTournament_1.controlGetTournamentById);
exports.router.put('/tournaments/:id', (0, verifyRoles_1.verifyRoles)('SUPER_ADMIN', 'ADMIN'), controlTournament_1.controlUpdateTournament);
exports.router.delete('/tournaments/:id', (0, verifyRoles_1.verifyRoles)('SUPER_ADMIN', 'ADMIN'), controlTournament_1.controlDeleteTournament);
//leagues
exports.router.post('/leagues', (0, verifyRoles_1.verifyRoles)('SUPER_ADMIN', 'ADMIN'), controlLeagues_1.createLeagueController);
exports.router.get('/leagues', (0, verifyRoles_1.verifyRoles)('SUPER_ADMIN', 'ADMIN'), controlLeagues_1.getAllLeagues);
exports.router.get('/leagues/:id', (0, verifyRoles_1.verifyRoles)('SUPER_ADMIN', 'ADMIN'), controlLeagues_1.getLeagueByIdController);
exports.router.put('/leagues/:id', (0, verifyRoles_1.verifyRoles)('SUPER_ADMIN', 'ADMIN'), controlLeagues_1.updateLeagueController);
exports.router.delete('/leagues/:id', (0, verifyRoles_1.verifyRoles)('SUPER_ADMIN', 'ADMIN'), controlLeagues_1.deleteLeagueController);
