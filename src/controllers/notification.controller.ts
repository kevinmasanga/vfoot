import { Request, Response } from "express";
import { 
    sendNotification, 
    getAllNotifications, 
    getNotificationById, 
    deleteNotification,
    markIsRead,
    markAllAsRead
} from "../services/notification.service";
import { getFcmTokenByUserId } from "../services/user.service";

export const sendNotificationController = async (req: Request, res: Response) => {
    try {
        const { title, body, fcm_token, user_id } = req.body;
        
        let targetToken = fcm_token;

        // If user_id is provided, fetch the token from the database
        if (user_id && !targetToken) {
            const tokenResult = await getFcmTokenByUserId(user_id);
            if (!tokenResult.success || !tokenResult.token) {
                return res.status(404).json({ 
                    success: false, 
                    message: tokenResult.message || "FCM token not found for this user" 
                });
            }
            targetToken = tokenResult.token;
        }

        if (!title || !body || !targetToken) {
            return res.status(400).json({ 
                success: false, 
                message: "Title, body, and valid FCM token (or user_id) are required" 
            });
        }

        const result = await sendNotification({ token: targetToken, title, body });

        if(!result){
            return res.status(400).json({
                success: false,
                message: "Failed to send notification"
            });
        }
        
        return res.status(200).json({ 
            success: true, 
            message: "Notification sent successfully",
            data: result 
        });
    } catch (error: any) {
        console.error("Notification Error:", error);
        
        // Handle specific FCM error for invalid tokens
        if (error.code === 'messaging/invalid-argument' || error.message.includes('not a valid FCM registration token')) {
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