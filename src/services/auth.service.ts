import { OAuth2Client } from "google-auth-library";
import jwt from "jsonwebtoken";
import { pool } from "../database/connectDb";
import { JwtPayload, LoginPayload } from "../types/types";
import bcrypt from "bcrypt";

const client = new OAuth2Client(process.env.GOOGLE_CLIENT_ID);

export const googleAuth = async (idToken: string, fcm_token?: string) => {
  try {
    const ticket = await client.verifyIdToken({
      idToken,
      audience: process.env.GOOGLE_CLIENT_ID
    });

    const payloadRaw = ticket.getPayload();

    if (!payloadRaw?.email || !payloadRaw.sub) {
      return { success: false, message: "Invalid Google payload" };
    }

    const { email, name, sub: googleId } = payloadRaw;

    const googleUser = await pool.query(
      `SELECT * FROM users WHERE google_id = $1`,
      [googleId]
    );

    let user;

    if (googleUser.rows.length > 0) {
      user = googleUser.rows[0];
    } else {
      const emailUser = await pool.query(
        `SELECT * FROM users WHERE email = $1`,
        [email]
      );

      if (emailUser.rows.length > 0) {
        await pool.query(
          `UPDATE users SET google_id = $1 WHERE email = $2`,
          [googleId, email]
        );
        user = emailUser.rows[0];
      } else {
        const newUser = await pool.query(
          `INSERT INTO users (username, email, google_id, auth_provider, is_verified, registration_status)
           VALUES ($1, $2, $3, 'GOOGLE', false, 'NOT_STARTED')
           RETURNING *`,
          [name, email, googleId]
        );
        user = newUser.rows[0];
      }
    }

    const payload: JwtPayload = {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role
    };

    const accessToken = jwt.sign({ userInfo: payload }, process.env.SECRET_ACCESS_TOKEN!, { expiresIn: "15m" });
    const refreshToken = jwt.sign({ userInfo: payload }, process.env.SECRET_REFRESH_TOKEN!, { expiresIn: "7d" });

    await pool.query(
      `UPDATE users SET refresh_token = $1, fcm_token = COALESCE($2, fcm_token) WHERE id = $3`, 
      [refreshToken, fcm_token || null, user.id]
    );

    return {
      success: true,
      user: { id: user.id, username: user.username, email: user.email, role: user.role, registration_status: user.registration_status },
      accessToken,
      refreshToken
    };
  } catch (err: any) {
    return { success: false, message: err?.message };
  }
};

export const localLogin = async (input: LoginPayload) => {
    const { email, password , fcm_token} = input;
    try {
        const userRes = await pool.query(`SELECT * FROM users WHERE email = $1`, [email]);
        if (userRes.rows.length === 0) return { success: false, message: "Invalid credentials" };

        const user = userRes.rows[0];
        const validPassword = await bcrypt.compare(password, user.password_hash);
        if (!validPassword) return { success: false, message: "Invalid credentials" };

        const payload: JwtPayload = { id: user.id, username: user.username, email: user.email, role: user.role };
        const accessToken = jwt.sign({ userInfo: payload }, process.env.SECRET_ACCESS_TOKEN!, { expiresIn: "15m" });
        const refreshToken = jwt.sign({ userInfo: payload }, process.env.SECRET_REFRESH_TOKEN!, { expiresIn: "7d" });

        await pool.query(
            `UPDATE users SET refresh_token = $1, fcm_token = COALESCE($2, fcm_token) WHERE id = $3`,
            [refreshToken, fcm_token || null, user.id]
        );

        return { success: true, message: "Login successful", accessToken, refreshToken, user: { id: user.id, username: user.username, email: user.email, role: user.role, registration_status: user.registration_status } };
    } catch (error: any) {
        return { success: false, message: error.message };
    }
}