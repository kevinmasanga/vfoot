"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.scheduleFixture = exports.getLeagueFixtures = exports.generateLeagueFixtures = void 0;
const connectDb_1 = require("../../database/connectDb");
const generateLeagueFixtures = async (league_id) => {
    const client = await connectDb_1.pool.connect();
    try {
        // Get players
        const existing = await client.query(`SELECT id FROM league_fixtures WHERE league_id = $1 LIMIT 1`, [league_id]);
        if (existing.rows.length > 0) {
            return { success: false, message: "Fixtures already generated" };
        }
        const playersRes = await client.query(`SELECT user_id FROM league_players WHERE league_id = $1`, [league_id]);
        const players = playersRes.rows.map(p => p.user_id);
        if (players.length < 2) {
            return { success: false, message: "Not enough players" };
        }
        // Generate rounds
        const rounds = roundRobin(players);
        // Insert fixtures
        for (let roundIndex = 0; roundIndex < rounds.length; roundIndex++) {
            const matches = rounds[roundIndex];
            for (const match of matches) {
                await client.query(`INSERT INTO league_fixtures 
          (league_id, player1_id, player2_id, round)
          VALUES ($1, $2, $3, $4)`, [league_id, match.player1, match.player2, roundIndex + 1]);
            }
        }
        return { success: true, message: "Fixtures generated" };
    }
    catch (error) {
        return { success: false, message: "Failed to generate fixtures" };
    }
    finally {
        client.release();
    }
};
exports.generateLeagueFixtures = generateLeagueFixtures;
function roundRobin(players) {
    const list = [...players];
    // if odd players → add bye
    if (list.length % 2 !== 0) {
        list.push(null);
    }
    const rounds = [];
    const totalRounds = list.length - 1;
    const matchesPerRound = list.length / 2;
    for (let round = 0; round < totalRounds; round++) {
        const matches = [];
        for (let i = 0; i < matchesPerRound; i++) {
            const p1 = list[i];
            const p2 = list[list.length - 1 - i];
            if (p1 && p2) {
                matches.push({ player1: p1, player2: p2 });
            }
        }
        rounds.push(matches);
        // rotate (keep first fixed)
        list.splice(1, 0, list.pop());
    }
    return rounds;
}
const getLeagueFixtures = async (league_id, user) => {
    const client = await connectDb_1.pool.connect();
    try {
        const checkLeague = await client.query(`SELECT * FROM leagues WHERE id = $1`, [league_id]);
        if (checkLeague.rows.length === 0) {
            return { success: false, message: "League not found" };
        }
        if (user?.role === "USER") {
            const checkUser = await client.query(`SELECT * FROM league_players WHERE league_id = $1 AND user_id = $2`, [league_id, user.id]);
            if (checkUser.rows.length === 0) {
                return { success: false, message: "You are not in this league" };
            }
        }
        const fixturesRes = await client.query(`
    SELECT 
      f.id AS fixture_id,
      u1.username AS player1,
      u2.username AS player2,
      f.round,
      f.status,
      f.scheduled_at

    FROM league_fixtures f

    JOIN users u1 ON f.player1_id = u1.id
    JOIN users u2 ON f.player2_id = u2.id

    WHERE f.league_id = $1

    ORDER BY f.scheduled_at ASC
    `, [league_id]);
        return { success: true, data: fixturesRes.rows };
    }
    catch (error) {
        return { success: false, message: "Failed to get league fixtures" };
    }
    finally {
        client.release();
    }
};
exports.getLeagueFixtures = getLeagueFixtures;
//schedule fixture
const scheduleFixture = async (fixture_id, scheduled_at) => {
    const client = await connectDb_1.pool.connect();
    try {
        const checkFixture = await client.query(`SELECT * FROM league_fixtures WHERE id = $1`, [fixture_id]);
        if (checkFixture.rows.length === 0) {
            return { success: false, message: "Fixture not found" };
        }
        if (checkFixture.rows[0].status !== "PENDING") {
            return { success: false, message: "Fixture is already scheduled" };
        }
        await client.query(`UPDATE league_fixtures SET scheduled_at = $1, status = 'SCHEDULED' WHERE id = $2`, [scheduled_at, fixture_id]);
        return { success: true, message: "Fixture scheduled successfully" };
    }
    catch (error) {
        console.log(error);
        return { success: false, message: error?.message };
    }
    finally {
        client.release();
    }
};
exports.scheduleFixture = scheduleFixture;
