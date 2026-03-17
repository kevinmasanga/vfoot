"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.controlDeleteTournament = exports.controlUpdateTournament = exports.controlGetTournamentById = exports.controlGetAllTournaments = exports.controlCreateTournament = void 0;
const tournament_1 = require("../modules/tournaments/tournament");
const controlCreateTournament = async (req, res) => {
    try {
        const result = await (0, tournament_1.createTournament)(req.body);
        if (!result.success) {
            return res.status(400).json(result);
        }
        res.status(201).json({
            message: "Tournament created successfully",
            data: result
        });
    }
    catch (error) {
        console.log(error);
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
exports.controlCreateTournament = controlCreateTournament;
const controlGetAllTournaments = async (req, res) => {
    try {
        const tournaments = await (0, tournament_1.getAllTournaments)();
        res.status(200).json({
            success: true,
            data: tournaments
        });
    }
    catch (error) {
        res.status(500).json({ message: error.message });
    }
};
exports.controlGetAllTournaments = controlGetAllTournaments;
const controlGetTournamentById = async (req, res) => {
    try {
        const tournament = await (0, tournament_1.getTournamentById)(req.params.id);
        if (!tournament.success) {
            return res.status(400).json(tournament);
        }
        res.status(200).json({
            success: true,
            message: "Tournament retrieved successfully",
            data: tournament
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
exports.controlGetTournamentById = controlGetTournamentById;
//update tournament
const controlUpdateTournament = async (req, res) => {
    try {
        const result = await (0, tournament_1.updateTournament)(req.params.id, req.body);
        // If updateTournament returned a structured error object
        if (result && result.success === false) {
            return res.status(400).json(result);
        }
        res.status(200).json({
            success: true,
            data: result
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
exports.controlUpdateTournament = controlUpdateTournament;
//delete tournament
const controlDeleteTournament = async (req, res) => {
    try {
        await (0, tournament_1.deleteTournament)(req.params.id);
        res.status(200).json({
            success: true,
            message: "Tournament deleted successfully"
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error.message
        });
    }
};
exports.controlDeleteTournament = controlDeleteTournament;
