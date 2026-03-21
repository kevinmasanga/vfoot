"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.joinLeague = void 0;
const connectDb_1 = require("../../database/connectDb");
const fixtureGen_1 = require("./fixtureGen");
const joinLeague = async (user_id, league_id) => {
    try {
        const client = await connectDb_1.pool.connect();
        const checkUser = await client.query("SELECT * FROM users WHERE id = $1", [user_id]);
        if (checkUser.rows.length === 0) {
            return { success: false, message: "User not found" };
        }
        const checkLeague = await client.query("SELECT * FROM leagues WHERE id = $1", [league_id]);
        if (checkLeague.rows.length === 0) {
            return { success: false, message: "League not found" };
        }
        if (checkLeague.rows[0]?.status !== "REGISTRATION_OPEN") {
            return { success: false, message: "Registration is not open" };
        }
        const existing = await client.query("SELECT  *FROM league_players WHERE league_id = $1 AND user_id = $2", [league_id, user_id]);
        if (existing.rows.length > 0) {
            return { success: false, message: "You are already in this league" };
        }
        const checkRegistrationProfile = await client.query("SELECT * FROM registration_profiles WHERE user_id = $1", [user_id]);
        if (checkRegistrationProfile.rows.length === 0) {
            return { success: false, message: "Complete all registration step to join league" };
        }
        if (checkRegistrationProfile.rows[0]?.campus_id !== checkLeague.rows[0]?.campus_id) {
            return { success: false, message: "You are not in the same campus" };
        }
        //check if the league is full
        const count = await client.query(`SELECT COUNT(*) FROM league_players WHERE league_id=$1`, [league_id]);
        if (Number(count.rows[0].count) >= checkLeague.rows[0].max_players) {
            //auto lock league
            await client.query(`UPDATE leagues SET status = 'REGISTRATION_CLOSED' WHERE id = $1`, [league_id]);
            await (0, fixtureGen_1.generateLeagueFixtures)(league_id);
            return { success: false, message: "League is full" };
        }
        // Insert player
        await client.query(`INSERT INTO league_players (league_id, user_id) VALUES ($1,$2)`, [league_id, user_id]);
        return { success: true, message: "Joined league successfully" };
    }
    catch (error) {
        console.log(error);
        return { success: false, message: error?.message };
    }
};
exports.joinLeague = joinLeague;
