import { Request, Response } from "express";
import { 
    sendNotification, 
    getAllNotifications, 
    getNotificationById, 
    deleteNotification,
    markIsRead,
    markAllAsRead,
    saveNotification,
    notifyUser
} from "../services/notification.service";
import { getFcmTokenByUserId } from "../services/user.service";

export const sendNotificationController = async (req: Request, res: Response) => {
    try {
        const { title, body, message, fcm_token, recipient_id, payload_data } = req.body;
        
        // Use sender_id from the authenticated user making the request
        const sender_id = req.user?.id;
        
        // Target can be a specific recipient_id, or fallback to the sender (e.g. testing)
        const targetUserId = recipient_id || sender_id;

        const content = body || message;

        if (!title || !content) {
            return res.status(400).json({ 
                success: false, 
                message: "Title and body/message are required" 
            });
        }

        if (!targetUserId && !fcm_token) {
            return res.status(400).json({ 
                success: false, 
                message: "A recipient_id, authentication token, or fcm_token is required to send a notification" 
            });
        }

        if (targetUserId) {
            // We have a target user, so we use the robust `notifyUser` service
            // This handles DB saving, fetching the token (if fcm_token not provided), and pushing FCM.
            await notifyUser(
                targetUserId,
                {
                    title,
                    body: content,
                    data: payload_data || {},
                    sender_id
                },
                undefined, // standard pool connection
                fcm_token // overrides DB token lookup if provided
            );

            return res.status(200).json({ 
                success: true, 
                message: "Notification requested for user successfully" 
            });
        } else {
            // Edge case: No target user ID available, but an fcm_token is directly provided.
            // Just push via FCM without saving to DB.
            const result = await sendNotification({ token: fcm_token, title, body: content, data: payload_data || {} });

            if (!result) {
                return res.status(400).json({
                    success: false,
                    message: "Failed to send direct FCM notification"
                });
            }
            
            return res.status(200).json({ 
                success: true, 
                message: "Notification pushed directly to token successfully",
                data: result 
            });
        }
    } catch (error: any) {
        console.error("sendNotificationController Error:", error);
        
        // Handle specific FCM error for invalid tokens
        if (error.code === 'messaging/invalid-argument' || error?.message?.includes('not a valid FCM registration token')) {
            return res.status(400).json({ 
                success: false, 
                message: "The registration token is not a valid FCM registration token",
                error: error.message 
            });
        }

        return res.status(500).json({ 
            success: false, 
            message: "Internal server error", 
            error: error.message 
        });
    }
};

export const getAllNotificationsController = async (req: Request, res: Response) => {
    try {
        const user = req.user;

        if(!user){
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const result = await getAllNotifications(user);
       
        return res.status(200).json({
            success: true,
            message: "Notifications fetched successfully",
            data: result
        });
    } catch (error: any) {
        console.error("Notification Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
};

export const getNotificationsController = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const user = req.user;

        if(!id){
            return res.status(400).json({
                success: false,
                message: "Notification id is required"
            });
        }
        if(!user){
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const result = await getNotificationById(user, id as string);

        if(!result){
            return res.status(404).json({
                success: false,
                message: "Notification not found"
            });
        }
        return res.status(200).json({
            success: true,
            message: "Notification fetched successfully",
            data: result
        });
    } catch (error: any) {
        console.error("Notification Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
};
export const deleteNotificationController = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const user = req.user;

        if(!id){
            return res.status(400).json({
                success: false,
                message: "Notification id is required"
            });
        }
        if(!user){
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const result = await deleteNotification(user, id as string);

        if(!result.success){
            return res.status(400).json({
                success: false,
                message: result.message
            });
        }
        return res.status(200).json({
            success: true,
            message: "Notification deleted successfully",
            data: result
        });
    } catch (error: any) {
        console.error("Notification Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
}

export const markIsReadController = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        const user = req.user;

        if(!id){
            return res.status(400).json({
                success: false,
                message: "Notification id is required"
            });
        }
        if(!user){
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const result = await markIsRead(user, id as string);

        if(!result.success){
            return res.status(400).json({
                success: false,
                message: result.message
            });
        }
        return res.status(200).json({
            success: true,
            message: "Notification marked as read successfully",
            data: result
        });
    } catch (error: any) {
        console.error("Notification Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
}

export const markAllIsReadController = async (req: Request, res: Response) => {
    try {
        const user = req.user;

        if(!user){
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }

        const result = await markAllAsRead(user);

        if(!result.success){
            return res.status(400).json({
                success: false,
                message: result.message
            });
        }
        return res.status(200).json({
            success: true,
            message: "All notifications marked as read successfully",
            data: result
        });
    } catch (error: any) {
        console.error("Notification Error:", error);
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
}