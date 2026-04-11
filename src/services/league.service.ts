import { pool } from "../database/connectDb";
import { Leagues } from "../types/types";
import { leaguesSchema } from "../schemas/schemaCheck";
import { formatZodError } from "../utils/formatZodError";
import { generateLeagueFixtures } from "./fixture.service";
import { notifyUser } from "./notification.service";

export const createLeague = async (league: Leagues) => {
    const parsed = leaguesSchema.safeParse(league);

    if (!parsed.success) {
        return {
            success: false,
            message: formatZodError(parsed.error)

        }
    }

    const { title, type, campus_id, category, season, year, status, start_date, end_date, max_players, requires_invite } = parsed.data;

    if(!title || title.trim() === ""){
      return {
        success: false,
        message: "Title is required"
      }
    }

    if(!type){
      return {
        success: false,
        message: "Type is required"
      }
    }

    if(!category){
      return {
        success: false,
        message: "Category is required"
      }
    }

    if(season === undefined || season === null){
      return {
        success: false,
        message: "Season is required"
      }
    }

    if(year === undefined || year === null){
      return {
        success: false,
        message: "Year is required"
      }
    }

    if(!status){
      return {
        success: false,
        message: "Status is required"
      }
    }

    if(!start_date){
      return {
        success: false,
        message: "Start date is required"
      }
    }

    if(!end_date){
      return {
        success: false,
        message: "End date is required"
      }
    }

    if(max_players === undefined || max_players === null){
      return {
        success: false,
        message: "Max players is required"
      }
    }

    if(requires_invite === undefined || requires_invite === null){
      return {
        success: false,
        message: "Requires invite is required"
      }
    }

    const query = `INSERT INTO leagues (title, type, campus_id, category, season, year, status, start_date, end_date, max_players, requires_invite) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) RETURNING *`;
    const values = [title, type, type === 'NATIONAL' ? null : campus_id, category, season, year, status, start_date, end_date, max_players, requires_invite];

    const client = await pool.connect();

    try {
        //check if league already exists
        const checkLeague = await client.query(`SELECT * FROM leagues WHERE title = $1`, [title]);
        if (checkLeague.rows.length > 0) {
            return {
                success: false,
                message: "League already exists"
            }
        }

        //check if campus id is valid if type is CAMPUS
        if (type === 'CAMPUS') {
            if (!campus_id) {
                return {
                    success: false,
                    message: "Campus ID is required for campus leagues"
                }
            }
            const checkCampus = await client.query(`SELECT * FROM campuses WHERE id = $1`, [campus_id]);
            if (checkCampus.rows.length === 0) {
                return {
                    success: false,
                    message: "Invalid campus id"
                }
            }
        }
        const result = await client.query(query, values);

        return {
            success: true,
            message: "League created successfully",
            data: result.rows[0]
        };

    } catch (error) {

        return {
            success: false,
            message: "Failed to create league"
        };

    } finally {
        client.release();
    }
};

export const getAllLeagues = async () => {
    const client = await pool.connect();
    try {
        const result = await client.query(`SELECT * FROM leagues`);
        return { success: true, message: "Leagues retrieved successfully", data: result.rows };
    } catch (error) {
        return { success: false, message: "Failed to retrieve leagues" };
    } finally {
        client.release();
    }
}
export const updateLeague = async (input: Leagues) => {
    const parsed = leaguesSchema.safeParse(input);

    if (!parsed.success) {
        return {
            success: false,
            message: formatZodError(parsed.error),
        };
    }

    const { id, title, type, campus_id, category, season, year, status, start_date, end_date, max_players, requires_invite } = parsed.data;

    // check if league exists
    const checkLeague = await pool.query(`SELECT * FROM leagues WHERE id = $1`, [id]);
    if (checkLeague.rows.length === 0) {
        return { success: false, message: "League not found" };
    }

    const fields: string[] = [];
    const values: any[] = [];
    let index = 1;

    if (title && title.trim() !== "") {
        fields.push(`title = $${index}`);
        values.push(title);
        index++;
    }
    if (type) {
        fields.push(`type = $${index}`);
        values.push(type);
        index++;
    }
    if (campus_id && campus_id.trim() !== "") {
        const checkCampus = await pool.query(`SELECT * FROM campuses WHERE id = $1`, [campus_id]);
        if (checkCampus.rows.length === 0) {
            return { success: false, message: "Invalid campus id" };
        }
        fields.push(`campus_id = $${index}`);
        values.push(campus_id);
        index++;
    }
    if (requires_invite !== undefined && requires_invite !== null) {
        fields.push(`requires_invite = $${index}`);
        values.push(requires_invite);
        index++;
    }
    if (category) {
        fields.push(`category = $${index}`);
        values.push(category);
        index++;
    }
    if (season) {
        fields.push(`season = $${index}`);
        values.push(season);
        index++;
    }
    if (max_players !== undefined && max_players !== null) {
        fields.push(`max_players = $${index}`);
        values.push(max_players);
        index++;
    }
    if (year !== undefined && year !== null) {
        fields.push(`year = $${index}`);
        values.push(year);
        index++;
    }
    if (status) {
        fields.push(`status = $${index}`);
        values.push(status);
        index++;
    }
    if (start_date) {
        fields.push(`start_date = $${index}`);
        values.push(start_date);
        index++;
    }
    if (end_date) {
        fields.push(`end_date = $${index}`);
        values.push(end_date);
        index++;
    }

    if (fields.length === 0) {
        return { success: false, message: "No fields to update provided" };
    }

    // finally push id for WHERE clause
    values.push(id);

    const query = `
    UPDATE leagues
    SET ${fields.join(", ")}
    WHERE id = $${index}
    RETURNING *;
  `;



    try {
        const result = await pool.query(query, values);
        return {
            success: true,
            message: "League updated successfully",
            data: result.rows[0],
        };
    } catch (error: any) {
        return { success: false, message: error.message };
    }
};

export const getLeagueById = async (id: unknown) => {
    try {
        const query = `SELECT * FROM leagues WHERE id = $1`;
        const result = await pool.query(query, [id]);
        if (result.rows.length === 0) {
            return {
                success: false,
                message: "League not found"
            };
        }
        return {
            success: true,
            message: "League retrieved successfully",
            data: result.rows[0]
        };
    } catch (error: any) {
        return {
            success: false,
            message: error.message
        };
    }
}


export const deleteLeague = async (id: string) => {
    const query = `DELETE FROM leagues WHERE id = $1`;
    const values = [id];

    const client = await pool.connect();

    try {
        //check if id is valid
        const checkLeague = await client.query(`SELECT * FROM leagues WHERE id = $1`, [id]);
        if (checkLeague.rows.length === 0) {
            return {
                success: false,
                message: "Invalid league id"
            }
        }
        const result = await client.query(query, values);
        return {
            success: true,
            message: "League deleted successfully",
            data: result.rows[0],
        };
    } catch (error: any) {
        return { success: false, message: error.message };
    } finally {
        client.release();
    }
}

export const getTop16Players = async (league_id: string) => {
  const client = await pool.connect();

  try {
    //check if league exists
    const checkLeague = await client.query(
      `
      SELECT * FROM leagues WHERE id = $1
      `,
      [league_id]
    );
    if (checkLeague.rows.length === 0) {
      return {
        success: false,
        message: "League not found"
      }
    }
    const league = await client.query(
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
        AND lp.ranked_points >= 0      -- optional threshold
        AND lp.courtesy_points >= 0      -- optional threshold
      ORDER BY total_score DESC
      LIMIT 16
      `,
      [league_id]
    );

    return {
      success: true,
      message: "Top 16 players retrieved successfully",
      data: league.rows
    }
  } catch (error: any) {
    return {
      success: false,
      message: error.message
    };
  } finally {
    client.release();
  }
};

export const joinLeague = async (
  user_id: string,
  league_id: string,
  invitation_code?: string
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Validate user, verification, and registration profile
    const userRes = await client.query(
      `SELECT 
         u.registration_status, 
         u.is_verified, 
         rp.user_id as profile_exists,
         rp.campus_id 
       FROM users u
       LEFT JOIN registration_profiles rp ON u.id = rp.user_id
       WHERE u.id = $1`,
      [user_id]
    );
    if (!userRes.rows.length) throw new Error("User not found");

    const user = userRes.rows[0];
    if (user.registration_status !== 'ACTIVE' || !user.is_verified) {
      throw new Error("You must complete account verification to join a league");
    }
    if (!user.profile_exists) {
      throw new Error("Complete registration first");
    }

    const leagueRes = await client.query(
      `SELECT * FROM leagues WHERE id = $1 FOR UPDATE`,
      [league_id]
    );
    if (!leagueRes.rows.length) throw new Error("League not found");

    const league = leagueRes.rows[0];

    if (league.status !== "REGISTRATION_OPEN") {
      throw new Error("Registration is not open");
    }

    // 2. Invitation code handling
    let invCode: any = null;

    if (league.requires_invite && !invitation_code) {
      throw new Error("This league requires an invitation code");
    }

    if (league.requires_invite || invitation_code) {
      const codeRes = await client.query(
        `SELECT * FROM invitation_codes
         WHERE code = $1 AND league_id = $2
         FOR UPDATE`,
        [invitation_code, league_id]
      );

      if (!codeRes.rows.length) {
        throw new Error("Invalid invitation code");
      }

      invCode = codeRes.rows[0];

      if (invCode.used_count >= invCode.max_uses) {
        throw new Error("Invitation code exhausted");
      }

      if (invCode.expires_at && new Date(invCode.expires_at) < new Date()) {
        throw new Error("Invitation code expired");
      }
    }

    //3. Prevent duplicate join
    const exists = await client.query(
      `SELECT id FROM league_players WHERE league_id = $1 AND user_id = $2`,
      [league_id, user_id]
    );
    if (exists.rows.length) {
      throw new Error("Already in this league");
    }

    // 4. Check campus
    if (league.type === "CAMPUS" && user.campus_id !== league.campus_id) {
      throw new Error("You are not in the same campus");
    }

    // 5. Check league capacity
    const countRes = await client.query(
      `SELECT COUNT(*) FROM league_players WHERE league_id = $1`,
      [league_id]
    );

    const currentCount = parseInt(countRes.rows[0].count, 10);

    if (currentCount >= league.max_players) {
      throw new Error("League is full");
    }

    // 6. Insert player
    await client.query(
      `INSERT INTO league_players (league_id, user_id)
       VALUES ($1, $2)`,
      [league_id, user_id]
    );

    //7. Increment invite usage (AFTER success)
    if (invCode) {
      await client.query(
        `UPDATE invitation_codes
         SET used_count = used_count + 1
         WHERE id = $1`,
        [invCode.id]
      );
    }

    //8. Auto-close league if full
    if (currentCount + 1 >= league.max_players) {
      await client.query(
        `UPDATE leagues SET status = 'REGISTRATION_CLOSED'
         WHERE id = $1`,
        [league_id]
      );

      await client.query("COMMIT");

      // async task (don’t block transaction)
      generateLeagueFixtures(league_id).catch(err =>
        console.error("Fixture generation failed", err)
      );

      notifyUser(user_id, {
        title: "Joined League",
        message: `You successfully joined ${league.title}. The league is now full and fixtures will be generated.`,
        sender_id: "system",
        data: {
          league_id: league_id,
          type: "LEAGUE_JOINED"
        }
      }).catch(e => console.error("Failed to notify user:", e));

      return {
        success: true,
        message: "Joined successfully. League is now full.",
      };
    }

    await client.query("COMMIT");

    notifyUser(user_id, {
      title: "Joined League",
      message: `You successfully joined ${league.title}.`,
      sender_id: "system",
      data: {
        league_id: league_id,
        type: "LEAGUE_JOINED"
      }
    }).catch(e => console.error("Failed to notify user:", e));

    return { success: true, message: "Joined league successfully" };

  } catch (error: any) {
    await client.query("ROLLBACK");

    return {
      success: false,
      message: error.message || "Something went wrong",
    };
  } finally {
    client.release();
  }
};