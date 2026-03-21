"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.getResultsController = exports.verifyResultController = exports.submitResultController = void 0;
const result_submission_1 = require("../modules/leagues/result.submission");
const cloudinary_1 = require("../config/cloudinary");
const fs_1 = __importDefault(require("fs"));
const submitResultController = async (req, res) => {
    const cleanupFiles = () => {
        if (req.files) {
            const filesInfo = req.files;
            Object.values(filesInfo).flat().forEach(file => {
                if (fs_1.default.existsSync(file.path))
                    fs_1.default.unlinkSync(file.path);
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
        const files = req.files;
        if (!files || !files['screenshot_url'] || files['screenshot_url'].length === 0) {
            cleanupFiles();
            return res.status(400).json({ success: false, message: "Screenshot is required" });
        }
        if (files['screenshot_url'].length > 1 || Object.values(files).flat().length > 1) {
            cleanupFiles();
            return res.status(400).json({ success: false, message: "Only one image is allowed" });
        }
        // 🔹 Upload to cloudinary
        const uploadToCloud = async (file) => {
            const result = await cloudinary_1.cloudinaryConfig.uploader.upload(file.path, {
                folder: "vfoot/results",
            });
            if (fs_1.default.existsSync(file.path)) {
                fs_1.default.unlinkSync(file.path);
            }
            return result.secure_url;
        };
        const screenshot_url = await uploadToCloud(files['screenshot_url'][0]);
        const result = await (0, result_submission_1.submitResult)(fixture_id, user_id, player1_score, player2_score, screenshot_url);
        return res.status(result.success ? 200 : 400).json(result);
    }
    catch (error) {
        cleanupFiles();
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.submitResultController = submitResultController;
const verifyResultController = async (req, res) => {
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
        const result = await (0, result_submission_1.verifyMatchResult)(fixture_id, admin_id, decision, rejection_reason);
        return res.status(result.success ? 200 : 400).json(result);
    }
    catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.verifyResultController = verifyResultController;
const getResultsController = async (req, res) => {
    try {
        const user = req.user;
        const role = req.user?.role;
        const user_id = req.user?.id;
        if (!user || !role || !user_id) {
            return res.status(401).json({ success: false, message: "Unauthorized" });
        }
        const result = await (0, result_submission_1.getResultsWithLeaderboard)(user_id, role);
        return res.status(result.success ? 200 : 400).json(result);
    }
    catch (error) {
        return res.status(500).json({ success: false, message: error.message });
    }
};
exports.getResultsController = getResultsController;
