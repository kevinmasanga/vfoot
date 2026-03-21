"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.scheduleFixtureController = exports.getLeagueFixturesController = void 0;
const fixtureGen_1 = require("../modules/leagues/fixtureGen");
const getLeagueFixturesController = async (req, res) => {
    try {
        const user = req.user;
        const { league_id } = req.body;
        if (!league_id) {
            return res.status(400).json({
                success: false,
                message: "League id is required"
            });
        }
        const fixtures = await (0, fixtureGen_1.getLeagueFixtures)(league_id, user);
        if (!fixtures.success) {
            return res.status(400).json(fixtures);
        }
        res.status(200).json(fixtures);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error?.message
        });
    }
};
exports.getLeagueFixturesController = getLeagueFixturesController;
const scheduleFixtureController = async (req, res) => {
    try {
        const { fixture_id, scheduled_at } = req.body;
        if (!fixture_id || !scheduled_at) {
            return res.status(400).json({
                success: false,
                message: "Fixture id and scheduled at are required"
            });
        }
        const fixture = await (0, fixtureGen_1.scheduleFixture)(fixture_id, scheduled_at);
        if (!fixture.success) {
            return res.status(400).json(fixture);
        }
        res.status(200).json(fixture);
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error?.message
        });
    }
};
exports.scheduleFixtureController = scheduleFixtureController;
