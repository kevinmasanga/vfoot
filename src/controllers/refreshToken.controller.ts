import { pool } from "../database/connectDb";
import { Request, Response } from "express";
import jwt from "jsonwebtoken";
import { JwtPayload } from "../types/types";

export const refreshTokenController = async (req: Request, res: Response) => {
    const cookies = req.cookies;
    
    if (!cookies?.jwt) {
        return res.status(401).json({ 
            success: false, 
            message: "No refresh token provided" 
        });
    }

    const refreshToken = cookies.jwt;
    // console.log(refreshToken || "No refresh token");

    try {
        const result = await pool.query(
            `SELECT * FROM users WHERE refresh_token = $1`,
            [refreshToken]
        );

        if (result.rows.length === 0) {
            return res.status(403).json({ 
                success: false, 
                message: "Invalid refresh token" 
            });
        }

        const foundUser = result.rows[0];

        // Verify refresh token
        jwt.verify(
            refreshToken,
            process.env.SECRET_REFRESH_TOKEN as string,
            (err: any, decoded: any) => {
                if (err || foundUser.id !== (decoded as { userInfo: JwtPayload }).userInfo.id) {
                    return res.status(403).json({ 
                        success: false, 
                        message: "Token expired or invalid" 
                    });
                }
                
                const payload: JwtPayload = {
                    id: foundUser.id,
                    username: foundUser.username,
                    email: foundUser.email,
                    role: foundUser.role
                };

                const accessToken = jwt.sign(
                    { userInfo: payload },
                    process.env.SECRET_ACCESS_TOKEN as string,
                    { expiresIn: "15m" }
                );

                return res.status(200).json({ 
                    success: true, 
                    message: "Token refreshed successfully", 
                    accessToken 
                });
            }
        );
    } catch (error) {
        console.error("Error refreshing token:", error);
        return res.status(500).json({ 
            success: false, 
            message: "Internal server error" 
        });
    }
};



