import { Request, Response } from "express";
import { localLogin } from "../services/auth.service";
import { saveFcmToken } from "../services/user.service";

export const LoginUser = async (req: Request, res: Response) => {
    const { email, password, fcm_token } = req.body;
    // console.log(req.body)
    if (!email || !password) {
        return res.status(400).json({ success: false, message: "Email and password are required" });
    }

    const result = await localLogin({ email, password, fcm_token });

    if (!result.success) {
        return res.status(401).json(result);
    }

    res.cookie("jwt", result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });

    return res.status(200).json({
        success: true,
        message: result.message,
        accessToken: result.accessToken,
        user: result.user
    });
};