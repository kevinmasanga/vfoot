import {pool} from "../../database/connectDb";
import {generateLeagueFixtures} from "./fixtureGen";

export const joinLeague = async (
  user_id: string,
  league_id: string,
  invitation_code?: string
) => {
  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Validate user & league
    const userRes = await client.query(
      `SELECT 1 FROM users WHERE id = $1`,
      [user_id]
    );
    if (!userRes.rows.length) throw new Error("User not found");

    const leagueRes = await client.query(
      `SELECT * FROM leagues WHERE id = $1`,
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
      `SELECT 1 FROM league_players WHERE league_id = $1 AND user_id = $2`,
      [league_id, user_id]
    );
    if (exists.rows.length) {
      throw new Error("Already in this league");
    }

    // 4. Check registration profile
    const profileRes = await client.query(
      `SELECT * FROM registration_profiles WHERE user_id = $1`,
      [user_id]
    );

    if (!profileRes.rows.length) {
      throw new Error("Complete registration first");
    }

    if (profileRes.rows[0].campus_id !== league.campus_id) {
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

      return {
        success: true,
        message: "Joined successfully. League is now full.",
      };
    }

    await client.query("COMMIT");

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