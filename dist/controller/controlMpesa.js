"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.mpesaCallback = exports.triggerStkPush = void 0;
const connectDb_1 = require("../database/connectDb");
const mpesaServices_1 = require("../modules/payments/mpesaServices");
const triggerStkPush = async (req, res) => {
    const user_id = req.user?.id;
    const payload = { ...req.body, user_id };
    // console.log(payload)
    const result = await (0, mpesaServices_1.initiateStkPush)(payload);
    if (!result.success) {
        return res.status(400).json(result);
    }
    return res.status(200).json({
        success: true,
        message: "Payment initiated successfully",
        data: result.data
    });
};
exports.triggerStkPush = triggerStkPush;
const mpesaCallback = async (req, res) => {
    const callback = req.body.Body.stkCallback;
    console.log(req.body);
    const checkoutRequestId = callback.CheckoutRequestID;
    const resultCode = callback.ResultCode;
    const resultDesc = callback.ResultDesc;
    // Check if payment already processed
    const existingPayment = await connectDb_1.pool.query(`SELECT status FROM payments WHERE checkout_request_id=$1`, [checkoutRequestId]);
    if (existingPayment.rows.length === 0) {
        return res.json({ ResultCode: 0, ResultDesc: "Accepted" });
    }
    const paymentStatus = existingPayment.rows[0].status;
    //Idempotency protection
    if (paymentStatus === "SUCCESS") {
        console.log("Duplicate callback ignored:", checkoutRequestId);
        return res.json({ ResultCode: 0, ResultDesc: "Already processed" });
    }
    if (resultCode === 0) {
        const metadata = callback.CallbackMetadata.Item;
        const mpesaReceipt = metadata.find((item) => item.Name === "MpesaReceiptNumber")?.Value;
        await connectDb_1.pool.query(`
      UPDATE payments
      SET status='SUCCESS',
          mpesa_receipt=$1,
          updated_at=NOW()
      WHERE checkout_request_id=$2
      `, [mpesaReceipt, checkoutRequestId]);
        await connectDb_1.pool.query(`
      INSERT INTO wallets (user_id, is_activated)
      VALUES (
        (SELECT user_id FROM payments WHERE checkout_request_id=$1),
        true
      )
      `, [checkoutRequestId]);
        await connectDb_1.pool.query(`
        UPDATE users
        SET registration_status = 'ACTIVE',
            is_verified = true
        WHERE id = (
          SELECT user_id FROM payments
          WHERE checkout_request_id = $1
        )
    `, [checkoutRequestId]);
    }
    else {
        await connectDb_1.pool.query(`
      UPDATE payments
      SET status='FAILED',
          failure_reason=$1,
          updated_at=NOW()
      WHERE checkout_request_id=$2
      `, [resultDesc, checkoutRequestId]);
    }
    res.json({ ResultCode: 0, ResultDesc: "Accepted" });
};
exports.mpesaCallback = mpesaCallback;
