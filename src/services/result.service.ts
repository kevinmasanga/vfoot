import { pool } from "../database/connectDb";
import {formatZodError} from "../utils/formatZodError";
import {tournamentResultSchema} from "../schemas/schemaCheck";
import {tournamentResult} from "../types/types";
import { notifyUser } from "./notification.service";
import { success } from "zod";


export const submitResult = async (
  fixture_id: string,
  user_id: string,
  player1_score: number,
  player2_score: number,
  screenshot_url: string
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Check fixture
    const fixtureRes = await client.query(
      `SELECT * FROM league_fixtures WHERE id = $1`,
      [fixture_id]
    );
    // console.log(fixtureRes.rows)

    if (fixtureRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return { success: false, message: "Fixture not found" };
    }

    const fixture = fixtureRes.rows[0];

    // Check player belongs to match
    if (fixture.player1_id !== user_id && fixture.player2_id !== user_id) {
      await client.query("ROLLBACK");
      return { success: false, message: "You are not part of this match" };
    }
    
    if (fixture.scheduled_at === null) {
      await client.query("ROLLBACK");
      return { success: false, message: "Match not scheduled" };
    }

    // Prevent completed match submissions
    if (fixture.status === "COMPLETED") {
      await client.query("ROLLBACK");
      return { success: false, message: "Match already completed" };
    }

    // Prevent duplicate submission
    const existing = await client.query(
      `SELECT 1 FROM match_submissions 
       WHERE fixture_id = $1 AND submitted_by = $2`,
      [fixture_id, user_id]
    );

    if (existing.rows.length > 0) {
      await client.query("ROLLBACK");
      return { success: false, message: "You already submitted" };
    }

    // Insert submission
    await client.query(
      `INSERT INTO match_submissions 
       (fixture_id, submitted_by, player1_score, player2_score, screenshot_url)
       VALUES ($1, $2, $3, $4, $5)`,
      [fixture_id, user_id, player1_score, player2_score, screenshot_url]
    );

    // Count submissions
    const countRes = await client.query(
      `SELECT COUNT(*) FROM match_submissions WHERE fixture_id = $1`,
      [fixture_id]
    );

    const submissionsCount = parseInt(countRes.rows[0].count, 10);

    // Update fixture status
    if (submissionsCount === 1) {
      await client.query(
        `UPDATE league_fixtures 
         SET status = 'AWAITING_OPPONENT' 
         WHERE id = $1`,
        [fixture_id]
      );
    }

    if (submissionsCount === 2) {
      await client.query(
        `UPDATE league_fixtures 
         SET status = 'UNDER_REVIEW' 
         WHERE id = $1`,
        [fixture_id]
      );
    }

    await client.query("COMMIT");

    // Notification to opponent
    const opponent_id = fixture.player1_id === user_id ? fixture.player2_id : fixture.player1_id;
    notifyUser(opponent_id, {
      title: "Opponent Submitted Result",
      message: `Your opponent has submitted their match result. Please submit your result to finalize the match.`,
      sender_id: "system",
      data: {
        fixture_id,
        type: "RESULT_NOTIFICATION"
      }
    }).catch((e: any) => console.error(e));

    return { success: true, message: "Result submitted successfully" };

  } catch (error: any) {
    await client.query("ROLLBACK");
    return { success: false, message: error.message };
  } finally {
    client.release();
  }
};

export const verifyMatchResult = async (
  fixture_id: string,
  admin_id: string,
  decision: "APPROVED" | "REJECTED",
  rejection_reason?: string
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Get fixture
    const fixtureRes = await client.query(
      `SELECT * FROM league_fixtures WHERE id = $1 FOR UPDATE`,
      [fixture_id]
    );

    if (fixtureRes.rows.length === 0) {
      await client.query("ROLLBACK");
      return { success: false, message: "Fixture not found" };
    }

    const fixture = fixtureRes.rows[0];

    // Check if match is already COMPLETED (Prevent double update)
    if (fixture.status === 'COMPLETED') {
      await client.query("ROLLBACK");
      return { success: false, message: "This match has already been verified" };
    }

    // Get submissions
    const submissionsRes = await client.query(
      `SELECT * FROM match_submissions WHERE fixture_id = $1`,
      [fixture_id]
    );

    if (submissionsRes.rows.length < 2) {
      if (decision === "REJECTED") {
        const submittedUsers = submissionsRes.rows.map((r: any) => r.submitted_by);
        const players = [fixture.player1_id, fixture.player2_id];
        const missingUsers = players.filter((p) => !submittedUsers.includes(p));
        
        // Deduct 10 CP for missing submission
        for (const missingUser of missingUsers) {
          await client.query(
            `UPDATE league_players SET courtesy_points = GREATEST(courtesy_points - 10, 0) WHERE league_id = $1 AND user_id = $2`,
            [fixture.league_id, missingUser]
          );
        }
        
        await client.query(
          `INSERT INTO league_results (fixture_id, player1_score, player2_score, verified, verified_by, verified_at, rejection_reason)
           VALUES ($1, 0, 0, false, $2, NOW(), 'REJECTED due to missing submissions - 10 CP deducted')
           ON CONFLICT (fixture_id) DO UPDATE SET verified = false, verified_by = EXCLUDED.verified_by, verified_at = NOW(), rejection_reason = EXCLUDED.rejection_reason`,
          [fixture_id, admin_id]
        );
        
        await client.query(
          `UPDATE league_fixtures SET status = 'COMPLETED' WHERE id = $1`,
          [fixture_id]
        );
        
        await client.query("COMMIT");

        Promise.all([
          notifyUser(fixture.player1_id, {
            title: "Match Rejected",
            message: "Match rejected due to missing submissions. -10 CP applied for players who did not submit.",
            sender_id: "system",
            data: { fixture_id, type: "MATCH_VERIFIED", status: "REJECTED" }
          }),
          notifyUser(fixture.player2_id, {
            title: "Match Rejected",
            message: "Match rejected due to missing submissions. -10 CP applied for players who did not submit.",
            sender_id: "system",
            data: { fixture_id, type: "MATCH_VERIFIED", status: "REJECTED" }
          })
        ]).catch((e: any) => console.error(e));

        return { success: true, message: "Match rejected due to missing submissions. Penalties applied." };
      }

      await client.query("ROLLBACK");
      return { success: false, message: "Both players have not submitted" };
    }

    if (decision === "REJECTED") {
      await client.query(
        `INSERT INTO league_results (fixture_id, player1_score, player2_score, verified, verified_by, verified_at, rejection_reason)
         VALUES ($1, 0, 0, false, $2, NOW(), $3)
         ON CONFLICT (fixture_id) DO UPDATE SET verified = false, verified_by = EXCLUDED.verified_by, verified_at = NOW(), rejection_reason = EXCLUDED.rejection_reason`,
        [fixture_id, admin_id, rejection_reason || "Rejected by admin"]
      );

      // Deduct 15 CP for admin rejection
      await client.query(
        `UPDATE league_players SET courtesy_points = GREATEST(courtesy_points - 15, 0) WHERE league_id = $1 AND user_id IN ($2, $3)`,
        [fixture.league_id, fixture.player1_id, fixture.player2_id]
      );

      await client.query("COMMIT");

      Promise.all([
        notifyUser(fixture.player1_id, {
          title: "Match Rejected by Admin",
          message: `Your match result was rejected: ${rejection_reason || "Admin decision"}. -15 CP applied.`,
          sender_id: "system",
          data: { fixture_id, type: "MATCH_VERIFIED", status: "REJECTED" }
        }),
        notifyUser(fixture.player2_id, {
          title: "Match Rejected by Admin",
          message: `Your match result was rejected: ${rejection_reason || "Admin decision"}. -15 CP applied.`,
          sender_id: "system",
          data: { fixture_id, type: "MATCH_VERIFIED", status: "REJECTED" }
        })
      ]).catch((e: any) => console.error(e));

      return { success: true, message: "Result rejected. -15 CP applied to players." };
    }

    const isMatch = submissionsRes.rows[0].player1_score === submissionsRes.rows[1].player1_score && submissionsRes.rows[0].player2_score === submissionsRes.rows[1].player2_score;

    if (!isMatch) {
      // Mismatch submissions -> -5 CP
      await client.query(
        `UPDATE league_players SET courtesy_points = GREATEST(courtesy_points - 5, 0) WHERE league_id = $1 AND user_id IN ($2, $3)`,
        [fixture.league_id, fixture.player1_id, fixture.player2_id]
      );
      await client.query(
        `UPDATE league_fixtures SET status = 'AWAITING_OPPONENT' WHERE id = $1`,
        [fixture_id]
      );
      await client.query("COMMIT");

      Promise.all([
        notifyUser(fixture.player1_id, {
          title: "Mismatch Submitted Scores",
          message: "Scores submitted do not match with opponent. -5 CP deducted.",
          sender_id: "system",
          data: { fixture_id, type: "MATCH_VERIFIED", status: "MISMATCH" }
        }),
        notifyUser(fixture.player2_id, {
          title: "Mismatch Submitted Scores",
          message: "Scores submitted do not match with opponent. -5 CP deducted.",
          sender_id: "system",
          data: { fixture_id, type: "MATCH_VERIFIED", status: "MISMATCH" }
        })
      ]).catch((e: any) => console.error(e));

      return { success: false, message: "Scores do not match. -5 CP deducted from both players." };
    }

    const [s1] = submissionsRes.rows;

    // both score matches
    const score1 = parseInt(s1.player1_score, 10);
    const score2 = parseInt(s1.player2_score, 10);

    // Fetch players current stats to calculate Opponent Strength
    const playersRes = await client.query(
      `SELECT user_id, points FROM league_players WHERE league_id = $1 AND user_id IN ($2, $3)`,
      [fixture.league_id, fixture.player1_id, fixture.player2_id]
    );

    let p1_points = 0;
    let p2_points = 0;
    
    playersRes.rows.forEach((p: any) => {
      if (p.user_id === fixture.player1_id) p1_points = parseInt(p.points, 10) || 0;
      if (p.user_id === fixture.player2_id) p2_points = parseInt(p.points, 10) || 0;
    });

    const p1_opp_strength = Math.floor(p2_points / 10);
    const p2_opp_strength = Math.floor(p1_points / 10);

    let p1_rp = 0;
    let p2_rp = 0;

    if (score1 > score2) {
      p1_rp = 10 + p1_opp_strength;
      p2_rp = 1 + p2_opp_strength;
    } else if (score1 === score2) {
      p1_rp = 5 + p1_opp_strength;
      p2_rp = 5 + p2_opp_strength;
    } else {
      p1_rp = 1 + p1_opp_strength;
      p2_rp = 10 + p2_opp_strength;
    }

    // Insert final result
    await client.query(
      `INSERT INTO league_results 
       (fixture_id, player1_score, player2_score, verified, verified_by, verified_at)
       VALUES ($1, $2, $3, true, $4, NOW())
       ON CONFLICT (fixture_id) DO UPDATE SET
         player1_score = EXCLUDED.player1_score,
         player2_score = EXCLUDED.player2_score,
         verified = true,
         verified_by = EXCLUDED.verified_by,
         verified_at = NOW()
      `,
      [fixture_id, score1, score2, admin_id]
    );

    // Update standings (player 1)
    await client.query(
      `UPDATE league_players
       SET 
         matches_played = matches_played + 1::int,
         wins = wins + (CASE WHEN $1::int > $2::int THEN 1 ELSE 0 END)::int,
         draws = draws + (CASE WHEN $1::int = $2::int THEN 1 ELSE 0 END)::int,
         losses = losses + (CASE WHEN $1::int < $2::int THEN 1 ELSE 0 END)::int,
         goals_for = goals_for + $1::int,
         goals_against = goals_against + $2::int,
         points = points + (
           CASE 
             WHEN $1::int > $2::int THEN 3
             WHEN $1::int = $2::int THEN 1
             ELSE 0
           END
         )::int,
         ranked_points = ranked_points + $3::int
       WHERE user_id = $4 AND league_id = $5`,
      [score1, score2, p1_rp, fixture.player1_id, fixture.league_id]
    );

    // Update standings (player 2)
    await client.query(
      `UPDATE league_players
       SET 
         matches_played = matches_played + 1::int,
         wins = wins + (CASE WHEN $2::int > $1::int THEN 1 ELSE 0 END)::int,
         draws = draws + (CASE WHEN $1::int = $2::int THEN 1 ELSE 0 END)::int,
         losses = losses + (CASE WHEN $2::int < $1::int THEN 1 ELSE 0 END)::int,
         goals_for = goals_for + $2::int,
         goals_against = goals_against + $1::int,
         points = points + (
           CASE 
             WHEN $2::int > $1::int THEN 3
             WHEN $1::int = $2::int THEN 1
             ELSE 0
           END
         )::int,
         ranked_points = ranked_points + $3::int
       WHERE user_id = $4 AND league_id = $5`,
      [score1, score2, p2_rp, fixture.player2_id, fixture.league_id]
    );

    //  Mark fixture completed
    await client.query(
      `UPDATE league_fixtures 
       SET status = 'COMPLETED'
       WHERE id = $1`,
      [fixture_id]
    );

    await client.query("COMMIT");

    Promise.all([
      notifyUser(fixture.player1_id, {
        title: "Match Verified",
        message: `Your match result has been verified. You earned ${p1_rp} RP.`,
        sender_id: "system",
        data: { fixture_id, type: "MATCH_VERIFIED", status: "APPROVED" }
      }),
      notifyUser(fixture.player2_id, {
        title: "Match Verified",
        message: `Your match result has been verified. You earned ${p2_rp} RP.`,
        sender_id: "system",
        data: { fixture_id, type: "MATCH_VERIFIED", status: "APPROVED" }
      })
    ]).catch((e: any) => console.error(e));

    return { success: true, message: "Match verified and standings updated" };

  } catch (error: any) {
    await client.query("ROLLBACK");
    return { success: false, message: error.message };
  } finally {
    client.release();
  }
};



export const getResultsWithLeaderboard = async (
  user_id: string,
  role: "USER" | "ADMIN" | "SUPER_ADMIN"
) => {
  const client = await pool.connect();

  try {
    let query = `
      SELECT 
        lr.id AS result_id,
        lr.fixture_id,
        lr.player1_score,
        lr.player2_score,
        lr.verified,
        lr.verified_by,
        lr.verified_at,
        lr.rejection_reason,
        f.status AS fixture_status,
        l.title AS league_name,
        l.season AS league_season,

        -- Player 1 info
        u1.username AS player1_name,
        lp1.matches_played AS player1_matches_played,
        lp1.wins AS player1_wins,
        lp1.draws AS player1_draws,
        lp1.losses AS player1_losses,
        lp1.goals_for AS player1_goals_for,
        lp1.goals_against AS player1_goals_against,
        (lp1.goals_for - lp1.goals_against) AS player1_goal_diff,
        lp1.points AS player1_points,
        lp1.ranked_points AS player1_ranked_points,
        lp1.courtesy_points AS player1_courtesy_points,

        -- Player 2 info
        u2.username AS player2_name,
        lp2.matches_played AS player2_matches_played,
        lp2.wins AS player2_wins,
        lp2.draws AS player2_draws,
        lp2.losses AS player2_losses,
        lp2.goals_for AS player2_goals_for,
        lp2.goals_against AS player2_goals_against,
        (lp2.goals_for - lp2.goals_against) AS player2_goal_diff,
        lp2.points AS player2_points,
        lp2.ranked_points AS player2_ranked_points,
        lp2.courtesy_points AS player2_courtesy_points

      FROM league_results lr
      JOIN league_fixtures f ON lr.fixture_id = f.id
      JOIN leagues l ON f.league_id = l.id
      JOIN users u1 ON f.player1_id = u1.id
      JOIN users u2 ON f.player2_id = u2.id
      LEFT JOIN league_players lp1 
        ON lp1.user_id = f.player1_id AND lp1.league_id = f.league_id
      LEFT JOIN league_players lp2 
        ON lp2.user_id = f.player2_id AND lp2.league_id = f.league_id
    `;

    const params: any[] = [];

    // Role-based filter
    if (String(role).toUpperCase() === "USER") {
      query += ` WHERE f.player1_id = $1 OR f.player2_id = $1`;
      params.push(user_id);
    }

    query += ` ORDER BY lr.created_at DESC`;

    const res = await client.query(query, params);

    return { success: true, results: res.rows };
  } catch (error: any) {
    return { success: false, message: error.message };
  } finally {
    client.release();
  }
};

export const submitTournamentResult = async (input: tournamentResult) => {
  const parsed = tournamentResultSchema.safeParse(input);

  if(!parsed.success){
    return { success: false, message: formatZodError(parsed.error) };
  }
  const { match_id, submitted_by, player1_score, player2_score, screenshot_url } = parsed.data;
  const client = await pool.connect();

  try {
    const tournamentMatch = await client.query( 
      `SELECT * FROM tournament_matches WHERE id = $1`,
      [match_id]
    );
    if(tournamentMatch.rows.length === 0){
      return { success: false, message: "Match not found" };
    }
    const match = tournamentMatch.rows[0];

    //prevent anyone from submitting only players who played in the match
    if(match.player1_id !== submitted_by && match.player2_id !== submitted_by){
      return { success: false, message: "You are not authorized to submit the result" };
    }
    
    if(match.status === "PENDING"){
      return {
        success: false,
        message: "Match not activated"
      }
        
    }
    if(match.status === "COMPLETED"){
      return {
        success: false,
        message: "Match already completed"
      }
    }
    const existing = await client.query(
      `SELECT *FROM match_submissions WHERE match_id = $1 AND submitted_by = $2`,
      [match_id, submitted_by]
    );
    if(existing.rows.length > 0){
      return { success: false, message: "You have already submitted the result" };
    }
    
    const query = `INSERT INTO match_submissions (match_id, submitted_by, player1_score, player2_score, screenshot_url) VALUES ($1, $2, $3, $4, $5) RETURNING *`;
    const values = [match_id, submitted_by, player1_score, player2_score, screenshot_url];
    const result = await client.query(query, values);

    // Notification to opponent
    const opponent_id = match.player1_id === submitted_by ? match.player2_id : match.player1_id;
    notifyUser(opponent_id, {
      title: "Opponent Submitted Tournament Result",
      message: `Your opponent has submitted their tournament match result. Please submit yours.`,
      sender_id: "system",
      data: {
        match_id,
        type: "TOURNAMENT_RESULT_NOTIFICATION"
      }
    }).catch((e: any) => console.error(e));

    return { success: true, message: "Result submitted successfully", data: result.rows[0] };
    
  } catch (error: any) {
    return { success: false, message: error.message };
  } finally {
    client.release();
  }
}

export const verifyTournamentResult = async (
  match_id: string,
  admin_id: string,
  decision: "APPROVED" | "REJECTED",
  rejection_reason?: string
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Get match
    const matchRes = await client.query(
      `SELECT * FROM tournament_matches WHERE id = $1`,
      [match_id]
    );

    if (!matchRes.rows.length) {
      return {
        success: false,
        message: "Match not found"
      }
    }

    const match = matchRes.rows[0];

    if (match.status === "COMPLETED") {
       return{
          success: false,
          message: "Match already completed"
        }
    }

    // Get submissions
    const submissionsRes = await client.query(
      `SELECT * FROM match_submissions WHERE match_id = $1`,
      [match_id]
    );
    console.log(submissionsRes.rows)

    if (submissionsRes.rows.length < 2) {
       return{
          success: false,
          message: "Both players have not submitted yet"
        }
    }

    const [s1, s2] = submissionsRes.rows;

    // Handle rejection
    if (decision === "REJECTED") {
      await client.query(
        `UPDATE tournament_matches 
         SET status = 'REJECTED'
         WHERE id = $1`,
        [match_id]
      );

      await client.query("COMMIT"); 

      Promise.all([
        notifyUser(match.player1_id, {
          title: "Tournament Match Rejected",
          message: `Your match result was rejected: ${rejection_reason || "Admin decision"}.`,
          sender_id: "system",
          data: { match_id, type: "TOURNAMENT_MATCH_VERIFIED", status: "REJECTED" }
        }),
        notifyUser(match.player2_id, {
          title: "Tournament Match Rejected",
          message: `Your match result was rejected: ${rejection_reason || "Admin decision"}.`,
          sender_id: "system",
          data: { match_id, type: "TOURNAMENT_MATCH_VERIFIED", status: "REJECTED" }
        })
      ]).catch((e: any) => console.error(e));

      return { success: false, message: rejection_reason || "Result rejected" };
    }

    //  Parse scores safely
    const p1_score = parseInt(s1.player1_score, 10);
    const p2_score = parseInt(s1.player2_score, 10);

    const p1_score_2 = parseInt(s2.player1_score, 10);
    const p2_score_2 = parseInt(s2.player2_score, 10);

    //  Ensure both submissions match
    if (p1_score !== p1_score_2 || p2_score !== p2_score_2) {
      return{
        success: false,
        message: "Score mismatch between players"
      }
    }

    //  Determine winner
    let winner_id: string;
    let loser_id: string;

    if (p1_score > p2_score) {
      winner_id = match.player1_id;
      loser_id = match.player2_id;
    } else if (p2_score > p1_score) {
      winner_id = match.player2_id;
      loser_id = match.player1_id;
    } else {
      return{
          success: false,
          message: "Draws are not allowed in knockout stage"
        }
    }

    //  Update match
    await client.query(
      `UPDATE tournament_matches
       SET 
         player1_score = $1::int,
         player2_score = $2::int,
         winner_id = $3,
         status = 'COMPLETED'
       WHERE id = $4`,
      [p1_score, p2_score, winner_id, match_id]
    );

    // Eliminate loser
    await client.query(
      `UPDATE tournament_players
       SET eliminated = true
       WHERE tournament_id = $1 AND user_id = $2`,
      [match.tournament_id, loser_id]
    );

    await client.query("COMMIT");

    Promise.all([
      notifyUser(winner_id, {
        title: "Tournament Match Verified",
        message: `Your match is verified! You advanced to the next round.`,
        sender_id: "system",
        data: { match_id, type: "TOURNAMENT_MATCH_VERIFIED", status: "APPROVED" }
      }),
      notifyUser(loser_id, {
        title: "Tournament Match Verified",
        message: `Your match is verified! You have been eliminated from the tournament.`,
        sender_id: "system",
        data: { match_id, type: "TOURNAMENT_MATCH_VERIFIED", status: "APPROVED" }
      })
    ]).catch((e: any) => console.error(e));

    return {
      success: true,
      message: "Match verified successfully",
      data: { winner_id, loser_id }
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
  

  
  