import { Request, Response } from "express";
import { initiateStkPush, processMpesaCallback } from "../services/mpesa.service";

export const triggerStkPush = async (req: Request, res: Response) => {
    const user_id = req.user?.id;
    const payload = { ...req.body, user_id };

    const result = await initiateStkPush(payload);

    if (!result.success) {
        return res.status(400).json(result);
    }

    return res.status(200).json({
        success: true,
        message: "Payment initiated successfully",
        data: result.data
    });
};

export const mpesaCallback = async (req: Request, res: Response) => {
    const callback = req.body.Body?.stkCallback;
    if (!callback) {
        return res.status(400).json({ success: false, message: "Invalid callback data" });
    }

    const result = await processMpesaCallback(callback);
    res.json({ ResultCode: 0, ResultDesc: "Accepted" });
};
