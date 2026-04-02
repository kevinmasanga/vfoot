import {pool} from "../database/connectDb";
import {tournamentSchema, tournamentMatchesSchema, tournamentPlayersSchema} from "../schemas/schemaCheck";
import {tournaments, tournamentMatches, tournamentPlayers} from "../types/types";
import { formatZodError } from "../utils/formatZodError";
import { notifyUser } from "./notification.service";

export const createTournament = async (tournament: tournaments) => {
    const parsed = tournamentSchema.safeParse(tournament);

    if (!parsed.success) {
        return {
            success: false,
            message: formatZodError(parsed.error)
        }
    }

    const { name, league_id, max_players, status, requires_invite, start_date, end_date } = parsed.data;

    const query = `INSERT INTO tournaments (name, league_id, max_players, status, requires_invite, start_date, end_date) VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING *`;
    const values = [name, league_id, max_players, status || "REGISTRATION_OPEN", requires_invite, start_date, end_date];

    const client = await pool.connect();

    try {
        //check if tournament already exists
        const checkTournament = await client.query(`SELECT * FROM tournaments WHERE name = $1`, [name]);
        if (checkTournament.rows.length > 0) {
            return {
                success: false,
                message: "Tournament already exists"
            }
        }

        //check if league id is valid
        const checkLeague = await client.query(`SELECT * FROM leagues WHERE id = $1`, [league_id]);
        if (checkLeague.rows.length === 0) {
            return {
                success: false,
                message: "Invalid league id"
            }
        }
        const result = await client.query(query, values);

        return {
            success: true,
            message: "Tournament created successfully",
            data: result.rows[0]
        };

    } catch (error: any) {

        return {
            success: false,
            message: error?.message
        };

    } finally {
        client.release();
    }
};

//updata tournament

export const updateTournament = async (id: string, tournament: any) => {
    const parsed = tournamentSchema.partial().safeParse(tournament);

    if (!parsed.success) {
        return {
            success: false,
            message: formatZodError(parsed.error)
        }
    }
     const client = await pool.connect();

    const { name, league_id, max_players, status, requires_invite, start_date, end_date } = parsed.data;

    let fields: string[] = [];
    let values: any[] = [];
    let index = 1;

    if (name && name.trim() !== "") {
        fields.push(`name = $${index}`);
        values.push(name);
        index++;
    }

    if (league_id !== undefined) {
        //check if league id is valid
        const checkLeague = await client.query(`SELECT * FROM leagues WHERE id = $1`, [league_id]);
        if (checkLeague.rows.length === 0) {
            return {
                success: false,
                message: "Invalid league id"
            }
        }
        fields.push(`league_id = $${index}`);
        values.push(league_id);
        index++;
    }

    if (max_players !== undefined) {
        fields.push(`max_players = $${index}`);
        values.push(max_players);
        index++;
    }

    if (status !== undefined) {
        fields.push(`status = $${index}`);
        values.push(status);
        index++;
    }

    if (requires_invite !== undefined) {
        fields.push(`requires_invite = $${index}`);
        values.push(requires_invite);
        index++;
    }

    if (start_date !== undefined) {
        fields.push(`start_date = $${index}`);
        values.push(start_date);
        index++;
    }

    if (end_date !== undefined) {
        fields.push(`end_date = $${index}`);
        values.push(end_date);
        index++;
    }

    if (fields.length === 0) {
        return {
            success: false,
            message: "No fields to update"
        };
    }

    const query = `UPDATE tournaments SET ${fields.join(", ")} WHERE id = $${index} RETURNING *`;
    values.push(id);

   

    try {
        const result = await client.query(query, values);

        if (result.rows.length === 0) {
            return {
                success: false,
                message: "Tournament not found"
            };
        }

        return {
            success: true,
            message: "Tournament updated successfully",
            data: result.rows[0]
        };

    } catch (error) {

        return {
            success: false,
            message: "Failed to update tournament"
        };

    } finally {
        client.release();
    }
};


//round 1 (16 players)
export const setupLeagueTournament = async (tournament_id: string, league_id: string) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    //check if tournament with the same league id exists
    const checkTournament = await client.query(
      `SELECT * FROM tournaments WHERE id = $1 AND league_id = $2`,
      [tournament_id, league_id]
    );
    if (checkTournament.rows.length ===  0) {
      await client.query("ROLLBACK");
      return {
        success: false,
        message: "Tournament not found"
      }
    }

    // Fetch top 16 players by weighted score
    const top16Res = await client.query(
      `
      SELECT 
        lp.user_id, 
        u.username, 
        lp.ranked_points AS rp, 
        lp.courtesy_points AS cp, 
        lp.points, 
        (lp.goals_for - lp.goals_against) AS goal_diff,
        (lp.ranked_points * 0.5 + lp.courtesy_points * 0.2 + lp.points * 0.2 + (lp.goals_for - lp.goals_against) * 0.1) AS total_score
      FROM league_players lp
      JOIN users u ON lp.user_id = u.id
      WHERE lp.league_id = $1
        AND lp.ranked_points >= 0
        AND lp.courtesy_points >= 0
      ORDER BY total_score DESC
      LIMIT 16
      `,
      [league_id]
    );

    const top16 = top16Res.rows;

    if (top16.length < 16) {
      await client.query("ROLLBACK");
      return {
        success: false,
        message: "Not enough qualified players for a Round of 16 tournament"
      }
    }

    // Insert top 16 into tournament_players
    for (let i = 0; i < top16.length; i++) {
      const player = top16[i];
      await client.query(
        `
        INSERT INTO tournament_players (tournament_id, user_id, seed, eliminated)
        VALUES ($1, $2, $3, $4)
        ON CONFLICT (tournament_id, user_id) DO NOTHING
        `,
        [tournament_id, player.user_id, i + 1, false]
      );
    }

    // Check if Round of 16 matches already exist
    const existingMatches = await client.query(
      `SELECT COUNT(*) FROM tournament_matches WHERE tournament_id = $1 AND round = 1`,
      [tournament_id]
    );
    if (parseInt(existingMatches.rows[0].count, 10) > 0) {
        await client.query("ROLLBACK");
        return {
            success: false,
            message: "Round of 16 matches already generated for this tournament"
        }
    }

    //  Generate Round of 16 matches
    const matchPairs = [
      [top16[0], top16[15]],
      [top16[1], top16[14]],
      [top16[2], top16[13]],
      [top16[3], top16[12]],
      [top16[4], top16[11]],
      [top16[5], top16[10]],
      [top16[6], top16[9]],
      [top16[7], top16[8]],
    ];

    for (let i = 0; i < matchPairs.length; i++) {
      const [p1, p2] = matchPairs[i];
      await client.query(
        `INSERT INTO tournament_matches (tournament_id, player1_id, player2_id, round, status)
         VALUES ($1, $2, $3, 1, 'PENDING')`,
        [tournament_id, p1.user_id, p2.user_id]
      );
    }

    await client.query("COMMIT");
    return { success: true, message: "Tournament setup complete: top 16 inserted and Round of 16 matches generated" };
  } catch (error: any) {
    await client.query("ROLLBACK");
    console.error("Error setting up tournament:", error);
    return { success: false, message: error.message };
  } finally {
    client.release();
  }
};

//activate tournament match to start


export const activateTournamentMatch = async (match_id: string) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    //check if match exists
    const checkMatch = await client.query(
      `SELECT * FROM tournament_matches WHERE id = $1`,
      [match_id]
    );
    if (checkMatch.rows.length === 0) {
      await client.query("ROLLBACK");
      return {
        success: false,
        message: "Match not found"
      }
    }

    if(checkMatch.rows[0].status === "ACTIVE" || checkMatch.rows[0].status === "COMPLETED") {
      await client.query("ROLLBACK");
      return {
        success: false,
        message: "Match is already active or completed"
      }
    }

    //activate match
    await client.query(
      `UPDATE tournament_matches SET status = 'ACTIVE' WHERE id = $1`,
      [match_id]
    );

    await client.query("COMMIT");
    return { success: true, message: "Match activated successfully" };
  } catch (error: any) {
    await client.query("ROLLBACK");
    console.error("Error activating match:", error);
    return { success: false, message: error.message };
  } finally {
    client.release();
  }
};
    
//getting tournament matches

export const getTournamentMatches = async (tournament_id: string): Promise<{ success: boolean; message: string; data?: any[] }> => {
    const client = await pool.connect();

    try {
        const result = await client.query(
            `SELECT 
                tm.id,
                tm.tournament_id,
                tm.player1_id,
                tm.player2_id,
                tm.round,
                tm.status,
                p1.username AS player1_username,
                p2.username AS player2_username
            FROM tournament_matches tm
            JOIN users p1 ON tm.player1_id = p1.id
            JOIN users p2 ON tm.player2_id = p2.id
            WHERE tm.tournament_id = $1`,
            [tournament_id]
        );
        return {
            success: true,
            message: "Tournament matches retrieved successfully",
            data: result.rows
        };
    } catch (error: any) {
        console.error("Error getting tournament matches:", error);
        return { success: false, message: error.message };
    } finally {
        client.release();
    }
}

export const getAllTournaments = async () => {
    const client = await pool.connect();
    try {
        const result = await client.query(`SELECT * FROM tournaments`);
        return { success: true, message: "Tournaments retrieved successfully", data: result.rows };
    } catch (error) {
        return { success: false, message: "Failed to retrieve tournaments" };
    } finally {
        client.release();
    }
}


//round 1 (16 players) - 8 matches
//round 2 (8 players) - 4 matches
//round 3 (4 players) - 2 matches
//round 4 (2 players) - 1 match (winner)
export const advanceToNextRound = async (
  tournament_id: string,
  current_round: number
) => {
  if(!tournament_id || !current_round) {
    return { success: false, message: "Tournament ID and current round are required" };
  }

  const client = await pool.connect();
  
  try {
    await client.query("BEGIN");

    // Check if all matches in current round are completed
    const pendingRes = await client.query(
      `SELECT COUNT(*) FROM tournament_matches
       WHERE tournament_id = $1 
       AND round = $2 
       AND status != 'COMPLETED'`,
      [tournament_id, current_round]
    );
    

    if (parseInt(pendingRes.rows[0].count, 10) > 0) {
      throw new Error("Not all matches are completed yet");
    }

    // Get winners
    const winnersRes = await client.query(
      `SELECT winner_id
       FROM tournament_matches
       WHERE tournament_id = $1 AND round = $2
       ORDER BY id ASC`,
      [tournament_id, current_round]
    );

    const winners = winnersRes.rows.map(r => r.winner_id);
   

    if (winners.length < 2) {
      throw new Error("Not enough winners to proceed");
    }

    //  Check if tournament is finished
    if (winners.length === 1) {
      await client.query(
        `UPDATE tournaments 
         SET status = 'COMPLETED' 
         WHERE id = $1`,
        [tournament_id]
      );

      await client.query("COMMIT");

      return {
        success: true,
        message: "Tournament completed",
        winner: winners[0]
      };
    }

    //  Generate next round matches
    const nextRound = current_round + 1;

    // prevent duplicate generation
    const existing = await client.query(
      `SELECT COUNT(*) FROM tournament_matches 
       WHERE tournament_id = $1 AND round = $2`,
      [tournament_id, nextRound]
    );

    if (parseInt(existing.rows[0].count, 10) > 0) {
      throw new Error("Next round already generated");
    }

    // pair winners
    for (let i = 0; i < winners.length; i += 2) {
      const p1 = winners[i];
      const p2 = winners[i + 1];

      if (!p2) {
        throw new Error("Invalid bracket (odd number of winners)");
      }

      await client.query(
        `INSERT INTO tournament_matches 
         (tournament_id, player1_id, player2_id, round, status)
         VALUES ($1, $2, $3, $4, 'PENDING')`,
        [tournament_id, p1, p2, nextRound]
      );
    }

    await client.query("COMMIT");

    return {
      success: true,
      message: `Round ${nextRound} matches generated successfully`
    };

  } catch (error: any) {
    await client.query("ROLLBACK");

    return {
      success: false,
      message: error.message
    };
  } finally {
    client.release();
  }
};
export const getTournamentById = async (id: string) => {
    const client = await pool.connect();
    try {
        const result = await client.query(`SELECT * FROM tournaments WHERE id = $1`, [id]);
        if (result.rows.length === 0) {
            return { success: false, message: "Tournament not found" };
        }
        return { success: true, message: "Tournament retrieved successfully", data: result.rows[0] };
    } catch (error) {
        return { success: false, message: "Failed to retrieve tournament" };
    } finally {
        client.release();
    }
}

export const deleteTournament = async (id: string) => {
    const client = await pool.connect();
    try {
        const checkTournament = await client.query(`SELECT * FROM tournaments WHERE id = $1`, [id]);
        if (checkTournament.rows.length === 0) {
            return { success: false, message: "Tournament not found" };
        }
        const result = await client.query(`DELETE FROM tournaments WHERE id = $1 RETURNING *`, [id]);
        return { success: true, message: "Tournament deleted successfully", data: result.rows[0] };
    } catch (error) {
        return { success: false, message: "Failed to delete tournament" };
    } finally {
        client.release();
    }
}


export const rewardTournamentWinner = async (
  tournament_id: string,
  national_league_id: string
) => {
  
  const client = await pool.connect();

  try {
    await client.query("BEGIN");


   //check if tournament exists
   const checkTournament = await client.query(
    `
    SELECT * FROM tournaments WHERE id = $1
    `,
    [tournament_id]
   );

   if(!checkTournament.rows.length) {
    throw new Error("Tournament not found");
   }
   const tournament = checkTournament.rows[0];

  //  if(tournament.status !== 'COMPLETED') {
  //   throw new Error("Tournament is not completed");
  //  }
   //check if league exists
   const checkLeague = await client.query(
    `
    SELECT * FROM leagues WHERE id = $1 AND type = 'NATIONAL'
    `,
    [national_league_id]
   );

   if(!checkLeague.rows.length) {
    throw new Error("League not found");
   }
   const league = checkLeague.rows[0];

    // Get tournament winner
    const finalMatch = await client.query(
      `
      SELECT winner_id 
      FROM tournament_matches
      WHERE tournament_id = $1
      ORDER BY round DESC
      LIMIT 1
      `,
      [tournament_id]
    );

    if (!finalMatch.rows.length || !finalMatch.rows[0].winner_id) {
      throw new Error("Tournament winner not found");
    }

    const winner_id = finalMatch.rows[0].winner_id;
    //check if user has already been rewarded
    const checkReward = await client.query(
      `
      SELECT * FROM wallets WHERE user_id = $1 AND tournament_id = $2
      `,
      [winner_id, tournament_id]
    );

    if(checkReward.rows.length) {
      throw new Error("User has already been rewarded");
    }

    //  Reward wallet
    await client.query(
      `
      INSERT INTO wallets (user_id, balance, is_activated, reason, tournament_id)
      VALUES ($1, $2, true, 'Tournament winner reward', $3)
      ON CONFLICT (user_id)
      DO UPDATE SET balance = wallets.balance + $2::numeric
      `,
      [winner_id, 500, tournament_id]
    );
    //notify user
    notifyUser(winner_id, {
      title: "Tournament Winner Reward",
      message: "You have been rewarded for winning the tournament. You have also been promoted to the national league.",
      sender_id: "system",
      data: {
        tournament_id,
        type: "TOURNAMENT_WINNER_REWARD"
      }
    }).catch((e: any) => console.error(e));

    //  Add to national league
    await client.query(
      `
      INSERT INTO league_players (league_id, user_id)
      VALUES ($1, $2)
      ON CONFLICT (league_id, user_id) DO NOTHING
      `,
      [national_league_id, winner_id]
    );

    //  Mark tournament completed
    await client.query(
      `
      UPDATE tournaments
      SET status = 'COMPLETED'
      WHERE id = $1
      `,
      [tournament_id]
    );

    await client.query("COMMIT");

    return {
      success: true,
      message: "Winner rewarded and promoted to national league",
      data: { winner_id }
    };

  } catch (error: any) {
    await client.query("ROLLBACK");

    return {
      success: false,
      message: error.message
    };
  } finally {
    client.release();
  }
};

