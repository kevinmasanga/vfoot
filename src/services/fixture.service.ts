import { pool } from "../database/connectDb";
import { notifyUser } from "./notification.service";


export const generateLeagueFixtures = async (league_id: string) => {
  if(!league_id) {
    return { success: false, message: "League ID is required" };
  }
  const client = await pool.connect();

  try {
    await client.query("BEGIN");
    // Get players
    const existing = await client.query(
      `SELECT id FROM league_fixtures WHERE league_id = $1 LIMIT 1`,
      [league_id]
    );
    if(existing.rows.length > 0){
      return { success: false, message: "Fixtures already generated" };
    }
    const playersDataRes = await client.query(
      `
      SELECT 
        lp.user_id, 
        rp.konami_username, 
        u.fcm_token 
      FROM league_players lp
      LEFT JOIN registration_profiles rp ON lp.user_id = rp.user_id
      LEFT JOIN users u ON lp.user_id = u.id
      WHERE lp.league_id = $1
      `,
      [league_id]
    );

    const playersData = new Map();
    playersDataRes.rows.forEach(row => {
      playersData.set(row.user_id, row);
    });

    const players = playersDataRes.rows.map(p => p.user_id);

    if (players.length < 2) {
      return { success: false, message: "Not enough players" };
    }

    // Generate rounds
    const rounds = roundRobin(players);

    // Insert fixtures and send notifications
    for (let roundIndex = 0; roundIndex < rounds.length; roundIndex++) {
      const matches = rounds[roundIndex];

      for (const match of matches) {
        if (!match.player1 || !match.player2) continue; // Safety check for missing players

        const fixtureRes = await client.query(
          `INSERT INTO league_fixtures 
          (league_id, player1_id, player2_id, round)
          VALUES ($1, $2, $3, $4) RETURNING id`,
          [league_id, match.player1, match.player2, roundIndex + 1]
        );

        const fixture_id = fixtureRes.rows[0].id;

        const p1Data = playersData.get(match.player1) || {};
        const p2Data = playersData.get(match.player2) || {};

        const p1Username = p1Data.konami_username || "Opponent";
        const p2Username = p2Data.konami_username || "Opponent";

        const stringifiedData = {
          fixture_id: String(fixture_id),
          league_id: String(league_id),
          round: String(roundIndex + 1),
          player1_id: String(match.player1),
          player2_id: String(match.player2),
        };

        try {
          await notifyUser(match.player1, {
            title: "New Fixture",
            message: `You have a new fixture against ${p2Username}`,
            data: stringifiedData,
            sender_id: "system",
          }, client, p1Data.fcm_token || null);
        } catch (err) {
          console.error("Failed to notify player 1:", err);
        }

        try {
          await notifyUser(match.player2, {
            title: "New Fixture",
            message: `You have a new fixture against ${p1Username}`,
            data: stringifiedData,
            sender_id: "system",
          }, client, p2Data.fcm_token || null);
        } catch (err) {
          console.error("Failed to notify player 2:", err);
        }
      }
    }

    await client.query("COMMIT");
    return { success: true, message: "Fixtures generated" };

  } catch (error) {
    console.error("Error generating fixtures:", error);
    await client.query("ROLLBACK");
    return { success: false, message: "Failed to generate fixtures" };
  } finally {
    client.release();
  }
};

function roundRobin(players: string[]) {
  const list: (string | null)[] = [...players];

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
    list.splice(1, 0, list.pop()!);
  }

  return rounds;
}

export const getLeagueFixtures = async (league_id: string, user?: {id: string, role: string}) => {
  const client = await pool.connect();

  try {
    const checkLeague = await client.query( 
      `SELECT * FROM leagues WHERE id = $1`,
      [league_id]
    );
    if(checkLeague.rows.length === 0){
      return { success: false, message: "League not found" };
    }
    
    if(user?.role === "USER"){
      const checkUser = await client.query(
        `SELECT * FROM league_players WHERE league_id = $1 AND user_id = $2`,
        [league_id, user.id]
      );
      if(checkUser.rows.length === 0){
        return { success: false, message: "You are not in this league" };
      }
    }
    
  const fixturesRes = await client.query(

    `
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
    `,
    [league_id]
  );

    return { success: true, data: fixturesRes.rows };

  } catch (error) {
    return { success: false, message: "Failed to get league fixtures" };
  } finally {
    client.release();
  }
}

//schedule fixture
export const scheduleFixture = async (fixture_id: string, scheduled_at: Date) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Fetch fixture
    const fixtureRes = await client.query(
      `SELECT * FROM league_fixtures WHERE id = $1`,
      [fixture_id]
    );

    if (fixtureRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return { success: false, message: "Fixture not found" };
    }

    const fixture = fixtureRes.rows[0];

    if (fixture.status !== "PENDING") {
      await client.query("ROLLBACK");
      return { success: false, message: "Fixture cannot be scheduled again" };
    }

    // Update fixture
    await client.query(
      `UPDATE league_fixtures 
       SET scheduled_at = $1, status = 'SCHEDULED' 
       WHERE id = $2`,
      [scheduled_at, fixture_id]
    );

    // Fetch both usernames in one query
    const usersRes = await client.query(
      `SELECT user_id, konami_username 
       FROM registration_profiles 
       WHERE user_id = ANY($1)`,
      [[fixture.player1_id, fixture.player2_id]]
    );

    const usernameMap = new Map<string, string>();
    usersRes.rows.forEach((u) => {
      usernameMap.set(u.user_id, u.konami_username);
    });

    const player1_username = usernameMap.get(fixture.player1_id);
    const player2_username = usernameMap.get(fixture.player2_id);

    const formattedDate = new Date(scheduled_at).toLocaleString();

    // Commit main transaction before notifications
    await client.query("COMMIT");

    // Send notifications (outside transaction)
    try {
      await Promise.all([
        notifyUser(fixture.player1_id, {
          title: "Fixture Scheduled",
          message: `Your fixture against ${player2_username} has been scheduled for ${formattedDate}`,
          data: {
            fixture_id: fixture_id,
            league_id: fixture.league_id,
            round: String(fixture.round),
            player1_id: fixture.player1_id,
            player2_id: fixture.player2_id,
          },
          sender_id: "system",
        }),
        

        notifyUser(fixture.player2_id, {
          title: "Fixture Scheduled",
          message: `Your fixture against ${player1_username} has been scheduled for ${formattedDate}`,
          data: {
            fixture_id: fixture_id,
            league_id: fixture.league_id,
            round: String(fixture.round),
            player1_id: fixture.player1_id,
            player2_id: fixture.player2_id,
          },
          sender_id: "system",
        }),
      ]);
    } catch (notificationError) {
      console.error("Notification error:", notificationError);
    }

    return { success: true, message: "Fixture scheduled successfully" };

  } catch (error: any) {
    await client.query("ROLLBACK");
    console.error(error);
    return { success: false, message: error?.message };
  } finally {
    client.release();
  }
};