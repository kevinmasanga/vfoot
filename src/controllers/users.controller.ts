import { Request, Response } from "express";
import { User } from "../types/types";
import { 
    registerUser, 
    submitStep1, 
    submitStep2, 
    submitStep3, 
    getUsers, 
    getUserById as getServiceUserById,
    deleteUser as deleteServiceUser,
    getUserKyc,
    saveFcmToken
} from "../services/user.service";
import { googleAuth } from "../services/auth.service";
import fs from 'fs';
import { cloudinaryConfig } from '../config/cloudinary';

export const getAllUsers = async (req: Request, res: Response) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 10;
        const offset = (page - 1) * limit;

        const result = await getUsers(limit, offset);
        
        if (!result.success) {
            return res.status(500).json(result);
        }

        res.status(200).json({ 
            success: true, 
            data: result.data,
            pagination: {
                total: result.total,
                page,
                limit,
                totalPages: Math.ceil((result.total || 0) / limit)
            }
        });
    } catch (err) {
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};

export const registerController = async (req: Request, res: Response) => {
    const result = await registerUser(req.body, false);
    if (!result.success) return res.status(400).json(result);

    res.cookie("jwt", result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });

    return res.status(201).json({
        success: true,
        data: result.data,
        accessToken: result.accessToken
    });
};

export const registerAdminController = async (req: Request, res: Response) => {
    const result = await registerUser(req.body, true);
    if (!result.success) return res.status(400).json(result);

    return res.status(201).json({
        success: true,
        data: result.data,
        accessToken: result.accessToken
    });
};

export const googleAuthController = async (req: Request, res: Response) => {
    const { idToken, fcm_token } = req.body;
    if (!idToken) return res.status(400).json({ message: "No Google token provided" });

    const result = await googleAuth(idToken, fcm_token);
    if (!result.success) return res.status(401).json(result);

    res.cookie("jwt", result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });

    return res.status(200).json({
        user: result.user,
        accessToken: result.accessToken
    });
};

export const controlStepOne = async (req: Request, res: Response) => {
    const user_id = req.user?.id;
    const result = await submitStep1({ ...req.body, user_id });
    if (!result.success) return res.status(400).json(result);
    
    return res.status(201).json({
        success: true,
        message: "Successfully submitted step 1",
        data: result.data
    });
};

export const controlStepTwo = async (req: Request, res: Response) => {
  const cleanupLocal = () => {
    if (req.files) {
      const filesInfo = req.files as { [fieldname: string]: Express.Multer.File[] };
      Object.values(filesInfo).flat().forEach(file => {
        if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      });
    }
  };

  const newPublicIds: string[] = [];
  const cleanupCloud = async () => {
    for (const id of newPublicIds) {
      try {
        await cloudinaryConfig.uploader.destroy(id);
      } catch (e) {
        console.error("Cloudinary rollback error:", e);
      }
    }
  };

  try {
    const user_id = req.user?.id;
    if (!user_id) {
      cleanupLocal();
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const files = req.files as { [fieldname: string]: Express.Multer.File[] };
    if (!files || !files['id_front'] || !files['id_back'] || !files['selfie']) {
      cleanupLocal();
      return res.status(400).json({ success: false, message: "All KYC images are required" });
    }

    try {
      const kycRes = await getUserKyc(user_id);
      if (kycRes.success && kycRes.data) {
        const { id_front_url, id_back_url, selfie_url } = kycRes.data;
        const deleteFromCloudinary = async (url: string) => {
          if (!url) return;
          try {
            const urlParts = url.split('/upload/');
            if (urlParts.length > 1) {
              const publicId = urlParts[1].replace(/^v\d+\//, '').substring(0, urlParts[1].replace(/^v\d+\//, '').lastIndexOf('.')); 
              if (publicId) await cloudinaryConfig.uploader.destroy(publicId);
            }
          } catch (error) {
            console.error("Failed to delete old image from Cloudinary:", error);
          }
        };
        await Promise.all([deleteFromCloudinary(id_front_url), deleteFromCloudinary(id_back_url), deleteFromCloudinary(selfie_url)]);
      }
    } catch (dbError) {
      console.error("Failed fetching existing KYC for deletion:", dbError);
    }

    const uploadToCloud = async (file: any) => {
      const result = await cloudinaryConfig.uploader.upload(file.path, { folder: 'vfoot/kyc' });
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      return { url: result.secure_url, publicId: result.public_id };
    };

    const idFrontData = await uploadToCloud(files['id_front'][0]);
    newPublicIds.push(idFrontData.publicId);
    const idBackData = await uploadToCloud(files['id_back'][0]);
    newPublicIds.push(idBackData.publicId);
    const selfieData = await uploadToCloud(files['selfie'][0]);
    newPublicIds.push(selfieData.publicId);

    const payload = {
      user_id,
      id_front_url: idFrontData.url,
      id_back_url: idBackData.url,
      selfie_url: selfieData.url,
      nationality: req.body.nationality,
      date_of_birth: req.body.date_of_birth,
      status: 'PENDING'
    };

    const result = await submitStep2(payload);
    if (!result.success) {
      await cleanupCloud();
      return res.status(400).json(result);
    }

    return res.status(201).json({ success: true, message: "Successfully submitted step 2", data: result.data });
  } catch (error: any) {
    cleanupLocal();
    await cleanupCloud();
    return res.status(500).json({ success: false, message: "Internal server error", error: error.message });
  }
};

export const controlStepThree = async (req: Request, res: Response) => {
    try {
        const user_id = req.user?.id;
        if (!user_id) return res.status(401).json({ success: false, message: "Unauthorized" });

        const result = await submitStep3({ ...req.body, user_id });
        if (!result.success) return res.status(400).json(result);

        return res.status(200).json({ success: true, message: "Successfully submitted step 3", data: result.data });
    } catch (error: any) {
        return res.status(500).json({ success: false, message: "Internal server error", error: error.message });
    }
};

export const getUserByIdController = async (req: Request, res: Response) => {
    const user = req.user;
    const id = req.params.id as string;
    try {
        if (user && user.role === "USER" && user.id !== id) {
            return res.status(403).json({ success: false, message: "Unauthorized" });
        }
        const result = await getServiceUserById(id);
        if (!result.success) return res.status(404).json(result);
        res.status(200).json({ success: true, data: result.data });
    } catch (error: any) {
        res.status(500).json({ success: false, error: error?.message });
    }
};

export const deleteUserController = async (req: Request, res: Response) => {
    const loggedInUser = req.user;
    const id = req.params.id as string;
    try {
        const targetResult = await getServiceUserById(id);
        if (!targetResult.success) return res.status(404).json(targetResult);
        const targetUser = targetResult.data;

        if (loggedInUser && loggedInUser.role === "USER" && loggedInUser.id !== id) {
            return res.status(403).json({ success: false, message: "Unauthorized" });
        } else if (loggedInUser && loggedInUser.role === "ADMIN" && loggedInUser.id !== id && targetUser.role !== "USER") {
            return res.status(403).json({ success: false, message: "Unauthorized" });
        }

        const result = await deleteServiceUser(id);
        if (!result.success) return res.status(404).json(result);
        res.status(200).json(result);
    } catch (error: any) {
        res.status(500).json({ success: false, message: error?.message });
    }
};


//save fcm token 
export const saveFcmTokenController = async (req: Request, res: Response) => {
    try {
        const user_id = req.user?.id;
        const { token } = req.body;
        if (!user_id) return res.status(401).json({ success: false, message: "Unauthorized" });
        if (!token) return res.status(400).json({ success: false, message: "Token is required" });
        const result = await saveFcmToken(user_id, token);
        if (!result.success) return res.status(400).json(result);
        return res.status(200).json({ success: true, message: "FCM token saved successfully" });
    } catch (error: any) {
        return res.status(500).json({ success: false, message: "Internal server error", error: error.message });
    }
};