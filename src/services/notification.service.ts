import admin from "../utils/firebase";
import {pool} from "../database/connectDb";

export const sendNotification = async ({ token, title, body, data = {} }: { token: string, title: string, body: string, data?: Record<string, any> }) => {
  try {
    const stringData: Record<string, string> = {};
    for (const key of Object.keys(data)) {
      stringData[key] = String(data[key]);
    }

    const message = {
      token,
      notification: {
        title,
        body,
      },
      data: stringData, // optional extra info
    };

    const response = await admin.messaging().send(message);
    return response;
  } catch (error) {
    console.error("FCM Error:", error);
    // Removed throw error so failures do not break the main logic
    return null;
  }
};

export const notifyUser = async (
  userId: string, 
  payload: { title: string, body?: string, message?: string, data?: Record<string, any>, sender_id?: string },
  client: any = pool,
  preloadedToken?: string | null
) => {
  if (!userId) return;

  let fcm_token = preloadedToken;

  if (fcm_token === undefined) {
    try {
      const user = await client.query("SELECT fcm_token FROM users WHERE id = $1", [userId]);
      fcm_token = user.rows[0]?.fcm_token || null;
    } catch (e) {
      console.error("Error fetching user token:", e);
      fcm_token = null;
    }
  }

  // Use either body or message from the payload
  const content = payload.body || payload.message || "";
  
  // Format sender_id: If it's "system" or not provided, we store as null (system sender)
  // assuming UUID column in DB.
  let dbSenderId = payload.sender_id;
  if (!dbSenderId || dbSenderId === "system") {
      dbSenderId = undefined; // pool.query will treat undefined/null as NULL if mapped correctly
  }

  try {
    // 1. Save to internal database notifications table
    await client.query(
      `INSERT INTO notifications (user_id, title, message, data, sender_id) VALUES ($1, $2, $3, $4, $5)`,
      [userId, payload.title, content, payload.data ? JSON.stringify(payload.data) : null, dbSenderId || null]
    );
  } catch (err) {
    console.error("Error saving notification to DB:", err);
  }

  // 2. Send push notification if token exists
  if (fcm_token) {
    try {
      return await sendNotification({
        token: fcm_token,
        title: payload.title,
        body: content,
        data: payload.data || {}
      });
    } catch (fcmError) {
      console.error("Failed to push FCM notification:", fcmError);
    }
  }
};

export const getAllNotifications = async (
  user: { id: string; role: string }
) => {
  try {
    let query: string;
    let values: any[] = [];

    if (user.role === "ADMIN" || user.role === "SUPER_ADMIN") {
      query = `SELECT * FROM notifications`;
    } else {
      query = `SELECT * FROM notifications WHERE user_id = $1`;
      values = [user.id];
    }

    const result = await pool.query(query, values);
    return result.rows;

  } catch (error) {
    console.error("getAllNotifications error:", error);
    return null;
  }
};


export const getNotificationById= async (
  user: { id: string; role: string },
  notificationId: string
) => {
  try {
    let query: string;
    let values: any[] = [];

    if (user.role === "ADMIN" || user.role === "SUPER_ADMIN") {
      query = `SELECT * FROM notifications WHERE id = $1`;
      values = [notificationId];
    } else {
      query = `SELECT * FROM notifications WHERE id = $1 AND user_id = $2`;
      values = [notificationId, user.id];
    }

    const result = await pool.query(query, values);
    return result.rows[0] || null;

  } catch (error) {
    console.error("getNotifications error:", error);
    return null;
  }
};

export const deleteNotification = async (
  user: { id: string; role: string },
  notificationId: string
) => {
  try {
    const notification = await getNotificationById(user, notificationId);

    if (!notification) {
      return {
        success: false,
        message: "Notification not found",
      };
    }

    await pool.query(`DELETE FROM notifications WHERE id = $1`, [
      notificationId,
    ]);

    return {
      success: true,
      message: "Notification deleted successfully",
    };
  } catch (error) {
    console.error("deleteNotification error:", error);
    return {
      success: false,
      message: "Failed to delete notification",
    };
  }
}

export const markIsRead = async (
  user: { id: string; role: string },
  notificationId: string
) => {
  try {
    const notification = await getNotificationById(user, notificationId);

    if (!notification) {
      return {
        success: false,
        message: "Notification not found",
      };
    }

    if(notification.user_id !== user.id){
      return {
        success: false,
        message: "You are not authorized to perform this action",
      };
    }

    if (notification.is_read) {
      return {
        success: true,
        message: "Already marked as read",
      };
    }

    await pool.query(
      `UPDATE notifications SET is_read = true WHERE id = $1`,
      [notificationId]
    );

    return {
      success: true,
      message: "Notification marked as read successfully",
    };
  } catch (error) {
    console.error("markIsRead error:", error);
    return {
      success: false,
      message: "Failed to mark notification as read",
    };
  }
};

export const markAllAsRead = async (
  user: { id: string; role: string }
) => {
  try {
    const result = await pool.query(
      `UPDATE notifications 
       SET is_read = true 
       WHERE user_id = $1 AND is_read = false`,
      [user.id]
    );

    return {
      success: true,
      message: "All notifications marked as read successfully",
      updated: result.rowCount,
    };
  } catch (error) {
    console.error("markAllAsRead error:", error);
    return {
      success: false,
      message: "Failed to mark all notifications as read",
    };
  }
}


export const saveNotification = async (
  user_id: string,
  notification: { title: string, message: string, data: Record<string, any>, sender_id: string }
) => {
  try {
    const result = await pool.query(
      `INSERT INTO notifications (user_id, title, message, data, sender_id) VALUES ($1, $2, $3, $4, $5) RETURNING *`,
      [user_id, notification.title, notification.message, JSON.stringify(notification.data), notification.sender_id]
    );
    return result.rows[0];
  } catch (error) {
    console.error("saveNotification error:", error);
    return null;
  }
}


    

