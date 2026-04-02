import {
    createTournament,
    updateTournament,
    setupLeagueTournament,
    activateTournamentMatch,
    getTournamentMatches,
    getAllTournaments,
    getTournamentById,
    deleteTournament,
    advanceToNextRound,
    rewardTournamentWinner
} from "../services/tournament.service";
import { Request, Response } from "express";

export const createTournamentController = async (req: Request, res: Response) => {
    try {
        const tournament = await createTournament(req.body);
        if (!tournament.success) {
            return res.status(400).json({ success: false, message: tournament.message });
        }
        return res.status(201).json({ success: true, message: tournament.message, data: tournament.data });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to create tournament" });
    }
}

//get all tournaments

export const getAllTournamentsController = async (req: Request, res: Response) => {
    try {
        const tournament = await getAllTournaments();
        if (!tournament.success) {
            return res.status(404).json({ success: false, message: tournament.message });
        }
        return res.status(200).json({ success: true, message: tournament.message, data: tournament.data });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve tournaments" });
    }
}

//get tournament by id

export const getTournamentByIdController = async (req: Request, res: Response) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const tournament = await getTournamentById(id as string);
        if (!tournament.success) {
            return res.status(404).json({ success: false, message: tournament.message });
        }
        return res.status(200).json({ success: true, message: tournament.message, data: tournament.data });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to retrieve tournament" });
    }
}

//delete tournament

export const deleteTournamentController = async (req: Request, res: Response) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const tournament = await deleteTournament(id as string);
        if (!tournament.success) {
            return res.status(404).json({ success: false, message: tournament.message });
        }
        return res.status(200).json({ success: true, message: tournament.message, data: tournament.data });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to delete tournament" });
    }
}

//update tournament

export const updateTournamentController = async (req: Request, res: Response) => {
    try {
        const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        const tournament = await updateTournament(id as string, req.body);
        if (!tournament.success) {
            return res.status(400).json({ success: false, message: tournament.message });
        }
        return res.status(200).json({ success: true, message: tournament.message, data: tournament.data });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to update tournament" });
    }
}

export const setupLeagueTournamentController = async (req: Request, res: Response) => {
    try {
        const { tournament_id, league_id } = req.body;
        if(!tournament_id || !league_id){
            return res.status(400).json({ success: false, message: "Tournament id and league id are required" });
        }
        const tournament = await setupLeagueTournament(tournament_id, league_id);
        if (!tournament.success) {
            return res.status(400).json({ success: false, message: tournament.message });
        }
        return res.status(200).json({ success: true, message: tournament.message });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to setup league tournament" });
    }
}

export const activateMatchController = async (req: Request, res: Response) => {
    try {
        const match_id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if(!match_id){
            return res.status(400).json({ success: false, message: "Match id is required" });
        }
        const tournament = await activateTournamentMatch(match_id);
        if (!tournament.success) {
            return res.status(400).json({ success: false, message: tournament.message });
        }
        return res.status(200).json({ success: true, message: tournament.message });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to activate match" });
    }
}

export const getTournamentMatchesController = async (req: Request, res: Response) => {

    // const user = req.user;
    // console.log(user);
    try {
        const tournament_id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
        if(!tournament_id){
            return res.status(400).json({ success: false, message: "Tournament id is required" });
        }
        const tournament = await getTournamentMatches(tournament_id);
        if(!tournament.success) {
            return res.status(400).json({ success: false, message: tournament.message });
        }
        return res.status(200).json({ success: true, message: tournament.message, data: tournament.data });
    } catch (error) {
        return res.status(500).json({ success: false, message: "Failed to get tournament matches" });
    }
}

export const advanceToNextRoundController = async (req: Request, res: Response) => {
    try {
        const { tournament_id, current_round } = req.body;
        if(!tournament_id || !current_round){
            return res.status(400).json({ success: false, message: "Tournament id and current round are required" });
        }
        const tournament = await advanceToNextRound(tournament_id, current_round);
        if (!tournament.success) {
            return res.status(400).json({ success: false, message: tournament.message });
        }
        return res.status(200).json({ success: true, message: tournament.message });
    } catch (error: any) {
        return res.status(500).json({ success: false, message: error.message });
    }

}

export const rewardTournamentWinnerController = async (req: Request, res: Response) => {
    try {
        const { tournament_id, national_league_id } = req.body;
        if(!tournament_id || !national_league_id){
            return res.status(400).json({ success: false, message: "Tournament id and national league id are required" });
        }
        const tournament = await rewardTournamentWinner(tournament_id, national_league_id);
        if (!tournament.success) {
            return res.status(400).json({ success: false, message: tournament.message });
        }
        return res.status(200).json({ success: true, message: tournament.message });
    } catch (error: any) {
        return res.status(500).json({ success: false, message: error.message });
    }
}