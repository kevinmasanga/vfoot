import {pool} from "../database/connectDb";
import { Request, Response } from "express";
import { getLeagueFixtures, scheduleFixture } from "../modules/leagues/fixtureGen";

export const getLeagueFixturesController = async (req: Request, res: Response) => {
    try {
        const user = req.user;
        const { league_id } = req.body;

        if(!league_id){
            return res.status(400).json({
                success: false,
                message: "League id is required"
            });
        }

        const fixtures = await getLeagueFixtures(league_id, user);

        if (!fixtures.success) {
            return res.status(400).json(fixtures);
        }

        res.status(200).json(fixtures);
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message
        });
    }
}

export const scheduleFixtureController = async (req: Request, res: Response) => {
    try {
        const { fixture_id, scheduled_at } = req.body;

        if(!fixture_id || !scheduled_at){
            return res.status(400).json({
                success: false,
                message: "Fixture id and scheduled at are required"
            });
        }

        
            const fixture = await scheduleFixture(fixture_id, scheduled_at);

            if (!fixture.success) {
                return res.status(400).json(fixture);
            }

            res.status(200).json(fixture);
        
    } catch (error: any) {
        res.status(500).json({
            success: false,
            message: error?.message
        });
    }
}