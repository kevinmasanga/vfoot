import { Request, Response } from "express";
import { pool } from "../database/connectDb";

export const logoutController = async (req: Request, res: Response) => {
    const cookies = req.cookies;
    
    if (!cookies?.jwt) {
        return res.sendStatus(204); // No content
    }

    const refreshToken = cookies.jwt;

    try {
        // Find user with this refresh token
        const result = await pool.query(
            "SELECT id FROM users WHERE refresh_token = $1",
            [refreshToken]
        );

        if (result.rows.length !== 0) {
            const userId = result.rows[0].id;
            // Remove refresh token from database
            await pool.query(
                "UPDATE users SET refresh_token = NULL WHERE id = $1",
                [userId]
            );
        }

        // Clear cookie
        res.clearCookie("jwt", { 
            httpOnly: true, 
            sameSite: "strict", 
            secure: process.env.NODE_ENV === "production" 
        });

        return res.sendStatus(204);
    } catch (error) {
        console.error("Logout error:", error);
        return res.status(500).json({ 
            success: false, 
            message: "Internal server error" 
        });
    }
};