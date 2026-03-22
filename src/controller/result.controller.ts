import { Request, Response } from "express";
import { submitResult, verifyMatchResult, getResultsWithLeaderboard, submitTournamentResult, verifyTournamentResult } from "../modules/leagues/result.submission";
import { cloudinaryConfig } from "../config/cloudinary";
import fs from 'fs';

const cleanupFiles = (files: any) => {
  if (files) {
    const filesInfo = files as { [fieldname: string]: Express.Multer.File[] };
    Object.values(filesInfo).flat().forEach(file => {
      if (fs.existsSync(file.path)) fs.unlinkSync(file.path);
    });
  } 
};

const uploadToCloud = async (file: any) => {
  const result = await cloudinaryConfig.uploader.upload(file.path, {
    folder: "vfoot/results",
  });
  if (fs.existsSync(file.path)) {
    fs.unlinkSync(file.path);
  }
  return { url: result.secure_url, public_id: result.public_id };
};

const removeFromCloud = async (public_id: string | null) => {
  if (public_id) {
    try {
      await cloudinaryConfig.uploader.destroy(public_id);
    } catch (error) {
      console.error("Cloudinary delete error:", error);
    }
  }
};

export const submitResultController = async (req: Request, res: Response) => {
  const cleanup = () => cleanupFiles(req.files);
  let cloudPublicId: string | null = null;

  try {
    const user_id = req.user?.id;
    const { player1_score, player2_score, fixture_id } = req.body;

    if (!user_id) {
      cleanup();
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (!fixture_id) {
      cleanup();
      return res.status(400).json({ success: false, message: "Fixture ID is required" });
    }

    if (player1_score == null || player2_score == null) {
      cleanup();
      return res.status(400).json({ success: false, message: "Scores are required" });
    }

    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    if (!files || !files['screenshot_url'] || files['screenshot_url'].length === 0) {
      cleanup();
      return res.status(400).json({ success: false, message: "Screenshot is required" });
    }

    if (files['screenshot_url'].length > 1 || Object.values(files).flat().length > 1) {
      cleanup();
      return res.status(400).json({ success: false, message: "Only one image is allowed" });
    }

    // 🔹 Upload to cloudinary
    const { url: screenshot_url, public_id } = await uploadToCloud(files['screenshot_url'][0]);
    cloudPublicId = public_id;

    const result = await submitResult(
      fixture_id,
      user_id,
      player1_score,
      player2_score,
      screenshot_url
    );

    if (!result.success) {
      await removeFromCloud(cloudPublicId);
    }

    return res.status(result.success ? 200 : 400).json(result);

  } catch (error: any) {
    cleanup();
    if (cloudPublicId) await removeFromCloud(cloudPublicId);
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

export const submitTournamentResults = async (req: Request, res: Response) => {
  const cleanup = () => cleanupFiles(req.files);
  let cloudPublicId: string | null = null;
  try {
    const user_id = req.user?.id;
    const { match_id, player1_score, player2_score } = req.body;
    
    
    if (!user_id) {
      cleanup();
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (!match_id) {
      cleanup();
      return res.status(400).json({ success: false, message: "Match ID is required" });
    }

    if (player1_score == null || player2_score == null) {
      cleanup();
      return res.status(400).json({ success: false, message: "Scores are required" });
    }

    const files = req.files as { [fieldname: string]: Express.Multer.File[] };

    if (!files || !files['screenshot_url'] || files['screenshot_url'].length === 0) {
      cleanup();
      return res.status(400).json({ success: false, message: "Screenshot is required" });
    }

    if (files['screenshot_url'].length > 1 || Object.values(files).flat().length > 1) {
      cleanup();
      return res.status(400).json({ success: false, message: "Only one image is allowed" });
    }

    // 🔹 Upload to cloudinary
    const { url: uploaded_url, public_id } = await uploadToCloud(files['screenshot_url'][0]);
    cloudPublicId = public_id;

    const result = await submitTournamentResult({
      match_id: match_id,
      submitted_by: user_id,
      player1_score: Number(player1_score),
      player2_score: Number(player2_score),
      screenshot_url: uploaded_url
    });

    if (!result.success) {
      await removeFromCloud(cloudPublicId);
    }

    return res.status(result.success ? 200 : 400).json(result);

  } catch (error: any) {
    cleanup();
    if (cloudPublicId) await removeFromCloud(cloudPublicId);
    return res.status(500).json({ success: false, message: error.message });
  }
};

export const verifyTournamentResultController = async (req: Request, res: Response) => {
  try {
    const admin_id = req.user?.id;
    const { match_id, decision, rejection_reason } = req.body;
    
    if (!admin_id) {
      return res.status(401).json({ success: false, message: "Unauthorized" });
    }

    if (!match_id) {
      return res.status(400).json({ success: false, message: "Match ID is required" });
    }

    if (!["APPROVED", "REJECTED"].includes(decision)) {
      return res.status(400).json({ success: false, message: "Decision must be APPROVED or REJECTED" });
    }

    const result = await verifyTournamentResult(
      match_id,
      admin_id,
      decision,
      rejection_reason
    );

    return res.status(result.success ? 200 : 400).json(result);

  } catch (error: any) {
    return res.status(500).json({ success: false, message: error.message });
  }
};