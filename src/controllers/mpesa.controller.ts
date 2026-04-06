import { Request, Response } from "express";
import { initiateStkPush, processMpesaCallback, initiateB2c, processB2cCallback } from "../services/mpesa.service";

export const triggerStkPush = async (req: Request, res: Response) => {
    const user_id = req.user?.id;
    const { amount, phone } = req.body;

    if (!amount || !phone) {
        return res.status(400).json({ success: false, message: "Amount and phone are required" });
    }
    const payload = {
        user_id: user_id!,
        amount: amount!,
        phone: phone!
    };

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

export const triggerB2c = async (req: Request, res: Response) => {
    const user_id = req.user?.id;
    const {amount, phone, remarks} = req.body;

    if (!amount || !phone) {
        return res.status(400).json({ success: false, message: "Amount and phone are required" });
    }
    const payload = {
        user_id: user_id!,
        amount: amount!,
        phone: phone!,
        remarks: remarks || "Withdrawal"
    };

    const result = await initiateB2c(payload);

    if (!result.success) {
        return res.status(400).json(result);
    }

    return res.status(200).json({
        success: true,
        message: "Withdrawal initiated successfully",
        data: result.data
    });
};

//call back urls
export const mpesaCallback = async (req: Request, res: Response) => {
    const callback = req.body.Body?.stkCallback;
    if (!callback) {
        return res.status(400).json({ success: false, message: "Invalid callback data" });
    }

    const result = await processMpesaCallback(callback);
    res.json({ ResultCode: 0, ResultDesc: "Accepted" });
};

export const b2cResult = async (req: Request, res: Response) => {
    // console.log("B2C Result received:", JSON.stringify(req.body, null, 2));
    const callback = req.body;
    await processB2cCallback(callback);
    return res.json({ ResultCode: 0, ResultDesc: "Accepted" });
}

export const b2cTimeout = async (req: Request, res: Response) => {
    // console.log("B2C Timeout received:", JSON.stringify(req.body, null, 2));
    const callback = req.body;
    await processB2cCallback(callback);
    return res.json({ ResultCode: 0, ResultDesc: "Accepted" });
}
