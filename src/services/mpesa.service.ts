import moment from "moment"
import axios from "axios"
import { pool } from "../database/connectDb";
import { mpesaPaymentTriggerSchema, mpesaStkPayload, mpesaB2cTriggerSchema, mpesaB2cPayload } from "../schemas/schemaCheck";
import { formatZodError } from "../utils/formatZodError";

const formatPhoneNumber = (phone: string): string => {
  let formatted = phone.replace(/[^0-9]/g, "");
  if (formatted.length < 9) return formatted;
  if (formatted.startsWith("254") && formatted.length === 12) return formatted;
  if (formatted.startsWith("0")) formatted = "254" + formatted.substring(1);
  if (formatted.length === 9) formatted = "254" + formatted;
  return formatted;
};

// c to b
export const initiateStkPush = async (input: 
  {
    user_id: string,
    amount: number, 
    phone: string
  }) => {
  const parsed = mpesaPaymentTriggerSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: formatZodError(parsed.error)
    };
  }

  try {
    const { user_id } = parsed.data;
    const amount = Math.floor(parsed.data.amount); // Ensure integer
    const phone = formatPhoneNumber(parsed.data.phone);
    const accessToken = await getAccessToken();

    const userCheck = await pool.query(
      `SELECT registration_status FROM users WHERE id=$1`,
      [user_id]
    );

    if (userCheck.rows.length === 0) {
      return { success: false, message: "User not found" };
    }

    if (userCheck.rows[0].registration_status !== "STEP_3_COMPLETED" && userCheck.rows[0].registration_status !== "PAYMENT_PENDING") {
      return { success: false, message: "Complete Step 3 first" };
    }

    const url = process.env.MPESA_STK_PUSH_URL as string;
    const auth = "Bearer " + accessToken;
    const timestamp = moment().format("YYYYMMDDHHmmss");

    const shortCode = (process.env.MPESA_SHORT_CODE || "").trim();
    const passKey = (process.env.MPESA_PASS_kEY || "").trim();

    // Generate base64 encoded password
    const password = Buffer.from(shortCode + passKey + timestamp).toString("base64");

    const payload = {
      BusinessShortCode: shortCode,
      Password: password,
      Timestamp: timestamp,
      TransactionType: "CustomerPayBillOnline",
      Amount: amount,
      PartyA: phone,
      PartyB: shortCode,
      PhoneNumber: phone,
      CallBackURL: (process.env.NGROK_URL || "").trim() + "/api/v1/mpesa/callback",
      AccountReference: "VFOOT",
      TransactionDesc: "Payment"
    }
    console.log(process.env.NGROK_URL);

    const result = mpesaStkPayload.safeParse(payload);

    if (!result.success) {
      console.error("STK Payload Validation Error:", result.error.format());
      return { success: false, message: "Internal payload validation error", data: result.error.format() };
    }

    try {
      const response = await axios.post(url, payload, {
        headers: { 
          Authorization: auth,
          "Content-Type": "application/json",
          "Accept": "application/json",
          "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36"
        },
        timeout: 20000
      });

      console.log("STK Push response received. Status:", response.status);
      console.log("Response Body:", response.data);

      if (response.status === 200) {
        await pool.query(
          `INSERT INTO payments (user_id, amount, phone, status, checkout_request_id, merchant_request_id)
               VALUES ($1,$2,$3,'PENDING',$4,$5)
               RETURNING id, status`,
          [user_id, amount, phone, response.data.CheckoutRequestID, response.data.MerchantRequestID]
        );
        await pool.query(
          `UPDATE users
               SET registration_status='PAYMENT_PENDING'
               WHERE id=$1`,
          [user_id]
        );
        return { success: true, data: response.data };
      } else {
        const errorMessage = response.data?.errorMessage || response.data?.ResponseDescription || "Safaricom API Error";
        return { success: false, message: errorMessage, data: response.data };
      }
    } catch (error: any) {
      console.error("STK Push Request Error:", error.response?.data || error.message);
      const errorMessage = error.response?.data?.errorMessage || error.response?.data || error.message;
      return { success: false, message: "Safaricom API Error", data: errorMessage };
    }
  } catch (err: any) {
    console.error("initiateStkPush error:", err);
    return { success: false, message: err?.message || "Internal server error" };
  }
};

// b to c
export const initiateB2c = async (input: {
  user_id: string,
  amount: number,
  phone: string,
  remarks?: string
}) => {
  const parsed = mpesaB2cTriggerSchema.safeParse(input);

  if (!parsed.success) {
    return {
      success: false,
      message: formatZodError(parsed.error)
    };
  }

  try {
    const { user_id, remarks } = parsed.data;
    const amount = Math.floor(parsed.data.amount);
    const phone = formatPhoneNumber(parsed.data.phone);

    // 1. Check Wallet Balance
    const walletRes = await pool.query(`SELECT balance FROM wallets WHERE user_id=$1`, [user_id]);
    if (walletRes.rows.length === 0) {
      return { success: false, message: "Wallet not found for this user." };
    }
    
    const balance = parseFloat(walletRes.rows[0].balance);
    
    if (balance < amount) {
      return { success: false, message: "Insufficient balance for withdrawal." };
    }
    
    if (balance - amount <= 50) {
      return { success: false, message: "A minimum balance of 50 must remain in the wallet." };
    }

    const accessToken = await getAccessToken();

    const url = process.env.MPESA_B2C_URL as string;
    const auth = "Bearer " + accessToken;

    const shortCode = (process.env.MPESA_B2C_SHORT_CODE || process.env.MPESA_SHORT_CODE || "").trim();
    const initiatorName = (process.env.MPESA_B2C_INITIATOR_NAME || "testapi").trim();
    const securityCredential = (process.env.MPESA_SECURITY_CREDENTIALS || "").trim();
    const initiatorPassword = (process.env.MPESA_B2C_INITIATOR_PASSWORD || "").trim();

    // console.log(shortCode)
    // console.log(initiatorName)
    // console.log(securityCredential)
    // console.log(initiatorPassword)

    console.log("----------")
    const payload = {
      InitiatorName: initiatorName,
      ResponseType: "Completed",
      SecurityCredential: "HOdY2MQBnRjV/Hay+sb+Zt7GehK9Fll4rE78WwsvlVOj74TwbtXRGPLL3QQajsKrSo4jnO40fTYfTZvye41S/vtu/pj5udGSqnKPTrqCSCAvPVXhdQ0rnjELahw9alTTv3YE8h6qvyBYJnFXohSNMm6HLqaQUxEheSgZZTBo0Nzk16z+G4KR6S0QvwtVUlD4gVpg29qpA5faqi65iwoJUICoUbJKHazQUagfN7ioPe+UJG6GyNdQ462BSvXEvR1s8mveoq4yjR+W4OcEGxEHlXU9iaiW58yzlnfQslNcWILy6Z3ih24mGEUpoayZaxyhGHiQAfwUJae8UYKAoS1kJA==",
      CommandID: "BusinessPayment",
      Amount: amount,
      PartyA: shortCode,
      PartyB: phone,
      Remarks: remarks || "Withdrawal",
      QueueTimeOutURL: (process.env.NGROK_URL || "").trim() + "/api/v1/mpesa/b2c-timeout",
      ResultURL: (process.env.NGROK_URL || "").trim() + "/api/v1/mpesa/b2c-result",
      Occasion: "Withdrawal",
      OriginatorConversationID: `vfoot_b2c_${Date.now()}_${Math.random().toString(36).substring(2, 10)}`
    };

    const result = mpesaB2cPayload.safeParse(payload);

    if (!result.success) {
      console.error("B2C Payload Validation Error:", result.error.format());
      return { success: false, message: "Internal payload validation error", data: result.error.format() };
    }

    try {
      const response = await axios.post(url, payload, {
        headers: {
          Authorization: auth,
          "Content-Type": "application/json",
          "Accept": "application/json"
        },
        timeout: 20000
      });

      console.log("B2C Push response received. Status:", response.status);
      console.log("Response Body:", response.data);

      if (response.status === 200) {
        //Register this withdrawal in a withdrawals table tracking this transaction
        await pool.query(
          `INSERT INTO withdrawals (user_id, amount, phone, reference, status)
               VALUES ($1,$2,$3,$4,'PENDING')`,
          [user_id, amount, phone, response.data.OriginatorConversationID]
        );
        return { success: true, data: response.data };
      } else {
        const errorMessage = response.data?.errorMessage || response.data?.ResponseDescription || "Safaricom API Error";
        return { success: false, message: errorMessage, data: response.data };
      }
    } catch (error: any) {
      console.error("B2C Request Error:", error.response?.data || error.message);
      const errorMessage = error.response?.data?.errorMessage || error.response?.data || error.message;
      return { success: false, message: "Safaricom API Error", data: errorMessage };
    }
  } catch (err: any) {
    console.error("initiateB2c error:", err);
    return { success: false, message: err?.message || "Internal server error" };
  }
};


async function getAccessToken() {
  const url = process.env.MPESA_TOKEN_URL as string;
  const auth = Buffer.from(`${process.env.MPESA_CONSUMER_KEY}:${process.env.MPESA_SECRET_KEY}`).toString("base64");

  try {
    const response = await axios.get(url, {
      headers: { Authorization: "Basic " + auth }
    });

    if (response.data && response.data.access_token){
      return response.data.access_token;
    } else {
      throw new Error("Access token not found in response");
    }
  } catch (error: any) {
    console.error("Failed to get Safaricom access token:", error.response?.data || error.message);
    throw new Error(`Invalid response from Safaricom API: ${JSON.stringify(error.response?.data || error.message)}`);
  }
}

export const processMpesaCallback = async (callback: any) => {
    const checkoutRequestId = callback.CheckoutRequestID;
    const resultCode = callback.ResultCode;
    const resultDesc = callback.ResultDesc;

    console.log("MPESA STK Callback received:", JSON.stringify(callback, null, 2));

    try {
        const existingPayment = await pool.query(`SELECT status FROM payments WHERE checkout_request_id=$1`, [checkoutRequestId]);
        if (existingPayment.rows.length === 0) return { success: true };

        if (existingPayment.rows[0].status === "SUCCESS") return { success: true };

        if (resultCode === 0) {
            const metadata = callback.CallbackMetadata.Item;
            const mpesaReceipt = metadata.find((item: any) => item.Name === "MpesaReceiptNumber")?.Value;

            await pool.query(
                `UPDATE payments SET status='SUCCESS', mpesa_receipt=$1, updated_at=NOW() WHERE checkout_request_id=$2`,
                [mpesaReceipt, checkoutRequestId]
            );

            await pool.query(
                `INSERT INTO wallets (user_id, is_activated) VALUES ((SELECT user_id FROM payments WHERE checkout_request_id=$1), true)`,
                [checkoutRequestId]
            );

            await pool.query(
                `UPDATE users SET registration_status = 'ACTIVE', is_verified = true WHERE id = (SELECT user_id FROM payments WHERE checkout_request_id = $1)`,
                [checkoutRequestId]
            );
        } else {
            await pool.query(
                `UPDATE payments SET status='FAILED', failure_reason=$1, updated_at=NOW() WHERE checkout_request_id=$2`,
                [resultDesc, checkoutRequestId]
            );
        }
        return { success: true };
    } catch (error: any) {
        return { success: false, message: error.message };
    }
}

export const processB2cCallback = async (callback: any) => {
    const result = callback.Result;
    if (!result) return { success: false, message: "Invalid payload" };

    const originatorConversationId = result.OriginatorConversationID;
    const resultCode = result.ResultCode;
    const resultDesc = result.ResultDesc;

    console.log("MPESA B2C Callback processing:", JSON.stringify(callback, null, 2));
    
    try {
        const existingWithdrawal = await pool.query(`SELECT status FROM withdrawals WHERE reference=$1`, [originatorConversationId]);
        // console.log(existingWithdrawal.rows)

        if (existingWithdrawal.rows.length === 0) return { success: true };

        if (existingWithdrawal.rows[0].status === "SUCCESS") return { success: true };
        // console.log(resultCode)
        if (resultCode === 0) {
            const resultParameters = result.ResultParameters?.ResultParameter || [];
            const transactionReceiptRaw = resultParameters.find((item: any) => item.Key === "TransactionReceipt");
            const mpesaReceipt = transactionReceiptRaw ? transactionReceiptRaw.Value : null;

            // Mark withdrawal successful
            await pool.query(
                `UPDATE withdrawals SET status='SUCCESS', mpesa_receipt=$1, updated_at=NOW() WHERE reference=$2`,
                [mpesaReceipt, originatorConversationId]
            );

            // Fetch the user and amount to decrement from wallet
            const withdrawalInfo = await pool.query(
                `SELECT user_id, amount FROM withdrawals WHERE reference=$1`, 
                [originatorConversationId]
            );
            console.log("Hey")
            console.log(withdrawalInfo.rows)

            if (withdrawalInfo.rows.length > 0) {
                const wUserId = withdrawalInfo.rows[0].user_id;
                const wAmount = parseFloat(withdrawalInfo.rows[0].amount);
               
                
                await pool.query(
                    `UPDATE wallets SET balance = balance - $1 WHERE user_id=$2`,
                    [wAmount, wUserId]
                );
            }
        } else {
            await pool.query(
                `UPDATE withdrawals SET status='FAILED', updated_at=NOW() WHERE reference=$1`,
                [originatorConversationId]
            );
        }
        return { success: true };
    } catch (error: any) {
        return { success: false, message: error.message };
    }
}


