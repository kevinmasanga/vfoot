import { Request, Response } from "express";
import { submitResult, verifyMatchResult, getResultsWithLeaderboard } from "../modules/leagues/result.submission";
import { cloudinaryConfig } from "../config/cloudinary";
import fs from 'fs';

export const submitResultController = async (req: Request, res: Response) => {
  const cleanupFiles = () => {
    if (req.files) {
      const filesInfo = req.files as { [fieldname: string]: Express.Multer.File[] };
      Object.values(filesInfo).flat().forEach(file => {
        if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
      });
    } 
  };

  try {
    const user_id = req.user?.id;
    const { player1_score, player2_score, fixture_id } = req.body;
    // console.log(fixture_id)

    if (!user_id) {
      cleanupFiles();
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (!fixture_id) {
      cleanupFiles();
      return res.status(400).json({ success: false, message: "Fixture ID is required" });
    }

    if (player1_score == null || player2_score == null) {
      cleanupFiles();
      return res.status(400).json({ success: false, message: "Scores are required" });
    }

    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    if (!files || !files['screenshot_url'] || files['screenshot_url'].length === 0) {
      cleanupFiles();
      return res.status(400).json({ success: false, message: "Screenshot is required" });
    }

    if (files['screenshot_url'].length > 1 || Object.values(files).flat().length > 1) {
      cleanupFiles();
      return res.status(400).json({ success: false, message: "Only one image is allowed" });
    }

    // 🔹 Upload to cloudinary
    const uploadToCloud = async (file: any) => {
      const result = await cloudinaryConfig.uploader.upload(file.path, {
        folder: "vfoot/results",
      });
      if (fs.existsSync(file.path)) {
        fs.unlinkSync(file.path);
      }
      return result.secure_url;
    };

    const screenshot_url = await uploadToCloud(files['screenshot_url'][0]);

    const result = await submitResult(
      fixture_id,
      user_id,
      player1_score,
      player2_score,
      screenshot_url
    );

    return res.status(result.success ? 200 : 400).json(result);

  } catch (error: any) {
    cleanupFiles();
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const verifyResultController = async (req: Request, res: Response) => {
  try {
    const admin_id = req.user?.id;
    const { fixture_id, decision, rejection_reason } = req.body;
    
    if (!admin_id) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (!fixture_id) {
      return res.status(400).json({ success: false, message: "Fixture ID is required" });
    }

    if (!["APPROVED", "REJECTED"].includes(decision)) {
      return res.status(400).json({ success: false, message: "Decision must be APPROVED or REJECTED" });
    }

    const result = await verifyMatchResult(
      fixture_id,
      admin_id,
      decision,
      rejection_reason
    );

    return res.status(result.success ? 200 : 400).json(result);

  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const getResultsController = async (req: Request, res: Response) => {
  try {
    const user = req.user;
    const role = req.user?.role;
    const user_id = req.user?.id;

    if (!user || !role || !user_id) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    const result = await getResultsWithLeaderboard(user_id, role);
    return res.status(result.success ? 200 : 400).json(result);
  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};