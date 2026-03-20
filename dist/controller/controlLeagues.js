"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.joinLeagueController = exports.deleteLeagueController = exports.getLeagueByIdController = exports.updateLeagueController = exports.getAllLeagues = exports.createLeagueController = void 0;
const leagues_1 = require("../modules/leagues/leagues");
const connectDb_1 = require("../database/connectDb");
const joinLeague_1 = require("../modules/leagues/joinLeague");
const createLeagueController = async (req, res) => {
    try {
        const { title, campus_id, category, season, year, status, start_date, end_date, max_players } = req.body;
        const league = await (0, leagues_1.createLeague)({ title, campus_id, category, season, year, status, start_date, end_date, max_players });
        if (!league.success) {
            return res.status(400).json(league);
        }
        res.status(201).json(league);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to create league"
        });
    }
};
exports.createLeagueController = createLeagueController;
const getAllLeagues = async (req, res) => {
    try {
        const client = await connectDb_1.pool.connect();
        const result = await client.query(`SELECT * FROM leagues`);
        client.release();
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "No leagues found"
            });
        }
        res.status(200).json({
            success: true,
            message: "Leagues retrieved successfully",
            data: result.rows
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve leagues"
        });
    }
};
exports.getAllLeagues = getAllLeagues;
const updateLeagueController = async (req, res) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const { title, campus_id, category, season, year, status, start_date, end_date, max_players } = req.body;
        const league = await (0, leagues_1.updateLeague)({ id, title, campus_id, category, season, year, status, start_date, end_date, max_players });
        if (!league.success) {
            return res.status(400).json(league);
        }
        res.status(201).json(league);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to update league"
        });
    }
};
exports.updateLeagueController = updateLeagueController;
const getLeagueByIdController = async (req, res) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const league = await (0, leagues_1.getLeagueById)(id);
        if (!league.success) {
            return res.status(400).json(league);
        }
        res.status(200).json(league);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: "Failed to retrieve league"
        });
    }
};
exports.getLeagueByIdController = getLeagueByIdController;
const deleteLeagueController = async (req, res) => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const league = await (0, leagues_1.deleteLeague)(id);
    if (!league.success) {
        return res.status(404).json(league);
    }
    res.status(200).json(league);
};
exports.deleteLeagueController = deleteLeagueController;
const joinLeagueController = async (req, res) => {
    try {
        const user_id = req.user?.id;
        const { league_id } = req.body;
        if (!league_id) {
            return res.status(400).json({
                success: false,
                message: "League id is required"
            });
        }
        if (user_id) {
            const league = await (0, joinLeague_1.joinLeague)(user_id, league_id);
            if (!league.success) {
                return res.status(400).json(league);
            }
            res.status(201).json(league);
        }
        else {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error?.message
        });
    }
};
exports.joinLeagueController = joinLeagueController;
