import { pool } from "../database/connectDb";
import { z } from "zod";
import { formatZodError } from "../utils/formatZodError";
import { notifyUser } from "./notification.service";

export const reviewKyc = async (
  input: { user_id: string; decision: "APPROVED" | "REJECTED"; rejection_reason?: string },
  adminId: string
) => {
  // Use strict UUID validation
  const parsed = z.object({
    user_id: z.string().uuid(),
    decision: z.enum(["APPROVED", "REJECTED"]),
    rejection_reason: z.string().optional()
  }).safeParse(input);

  if (!parsed.success) {
    return { success: false, message: formatZodError(parsed.error) };
  }

  const { user_id, decision, rejection_reason } = parsed.data;

  try {
    // Check if KYC exists
    const kycCheck = await pool.query(
      `SELECT * FROM kyc_submissions WHERE user_id = $1`,
      [user_id]
    );

    if (kycCheck.rows.length === 0) {
      return { success: false, message: "KYC submission not found" };
    }

    // Update KYC submission
    await pool.query(
      `UPDATE kyc_submissions
       SET status = $1,
           reviewed_by = $2,
           reviewed_at = NOW(),
           rejection_reason = $3
       WHERE user_id = $4`,
      [decision, adminId, rejection_reason || null, user_id]
    );

    // Update user registration status
    if (decision === "APPROVED") {
      await pool.query(
        `UPDATE users 
         SET registration_status = 'KYC_APPROVED'
         WHERE id = $1`,
        [user_id]
      );

      notifyUser(user_id, {
        title: "KYC Approved",
        message: "Your KYC submission has been approved. You can now proceed to the final step of registration.",
        sender_id: "system",
        data: { type: "KYC_REVIEW", status: decision }
      }).catch((e: any) => console.error("KYC notification failed:", e));

    } else {
      await pool.query(
        `UPDATE users 
         SET registration_status = 'STEP_1_COMPLETED'
         WHERE id = $1`,
        [user_id]
      );

      notifyUser(user_id, {
        title: "KYC Rejected",
        message: `Your KYC submission was rejected. Reason: ${rejection_reason || "Invalid documents."}`,
        sender_id: "system",
        data: { type: "KYC_REVIEW", status: decision }
      }).catch((e: any) => console.error("KYC notification failed:", e));
    }

    return { success: true, message: `KYC ${decision}` };
  } catch (err: any) {
    return { success: false, message: err.message };
  }
};