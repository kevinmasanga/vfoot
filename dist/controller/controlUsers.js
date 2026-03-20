"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.deleteUser = exports.getUserById = exports.controlStepThree = exports.controlStepTwo = exports.controlStepOne = exports.googleAuthController = exports.registerAdminController = exports.registerController = exports.getAllUsers = void 0;
const connectDb_1 = require("../database/connectDb");
const users_1 = require("../modules/registration/users");
const auth_1 = require("../modules/googleAuth/auth");
const fs_1 = __importDefault(require("fs"));
const cloudinary_1 = require("../config/cloudinary");
// import { uploadImage } from './upload.controller';
const getAllUsers = async (req, res) => {
    try {
        const page = parseInt(req.query.page) || 1;
        const limit = parseInt(req.query.limit) || 10;
        const offset = (page - 1) * limit;
        const countResult = await connectDb_1.pool.query(`SELECT COUNT(*) FROM users`);
        const total = parseInt(countResult.rows[0].count);
        const results = await connectDb_1.pool.query(`SELECT id, username, email, phone, role, registration_status, is_verified, created_at, updated_at 
             FROM users 
             ORDER BY created_at DESC 
             LIMIT $1 OFFSET $2`, [limit, offset]);
        const users = results.rows;
        res.status(200).json({
            success: true,
            data: users,
            pagination: {
                total,
                page,
                limit,
                totalPages: Math.ceil(total / limit)
            }
        });
    }
    catch (err) {
        console.log(err);
        res.status(500).json({ success: false, message: "Internal server error" });
    }
};
exports.getAllUsers = getAllUsers;
//for normal users
const registerController = async (req, res) => {
    const result = await (0, users_1.registerUser)(req.body, false);
    if (!result.success) {
        return res.status(400).json(result);
    }
    //  Set refresh token as HTTP-only cookie
    res.cookie("jwt", result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000 // 7 days
    });
    return res.status(201).json({
        success: true,
        data: result.data,
        accessToken: result.accessToken
    });
};
exports.registerController = registerController;
//for admins
const registerAdminController = async (req, res) => {
    const result = await (0, users_1.registerUser)(req.body, true); // 'true' = admin request
    if (!result.success) {
        return res.status(400).json(result);
    }
    return res.status(201).json({
        success: true,
        data: result.data,
        accessToken: result.accessToken
    });
};
exports.registerAdminController = registerAdminController;
const googleAuthController = async (req, res) => {
    const { idToken } = req.body;
    if (!idToken) {
        return res.status(400).json({ message: "No Google token provided" });
    }
    const result = await (0, auth_1.googleAuth)(idToken);
    if (!result.success) {
        return res.status(401).json(result);
    }
    // Set refresh token cookie
    res.cookie("jwt", result.refreshToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production", // i will change this in production
        sameSite: "strict",
        maxAge: 7 * 24 * 60 * 60 * 1000
    });
    return res.status(200).json({
        user: result.user,
        accessToken: result.accessToken
    });
};
exports.googleAuthController = googleAuthController;
const controlStepOne = async (req, res) => {
    const user_id = req.user?.id;
    const payload = { ...req.body, user_id };
    const result = await (0, users_1.submitStep1)(payload);
    if (!result.success) {
        return res.status(400).json(result);
    }
    return res.status(201).json({
        success: true,
        message: "Successfully submitted step 1",
        data: result.data
    });
};
exports.controlStepOne = controlStepOne;
const controlStepTwo = async (req, res) => {
    try {
        const user_id = req.user?.id;
        if (!user_id) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }
        const files = req.files;
        // check files
        if (!files ||
            !files['id_front'] ||
            !files['id_back'] ||
            !files['selfie']) {
            return res.status(400).json({
                success: false,
                message: "All KYC images are required"
            });
        }
        // Delete existing old files if user is re-uploading
        try {
            const existingKyc = await connectDb_1.pool.query(`SELECT id_front_url, id_back_url, selfie_url FROM kyc_submissions WHERE user_id = $1`, [user_id]);
            if (existingKyc.rows.length > 0) {
                const { id_front_url, id_back_url, selfie_url } = existingKyc.rows[0];
                const deleteFromCloudinary = async (url) => {
                    if (!url)
                        return;
                    try {
                        // Extracts standard Cloudinary URL to get the public_id
                        // Split by '/upload/' and then get the path after the version number and strip extension
                        const urlParts = url.split('/upload/');
                        if (urlParts.length > 1) {
                            const pathWithVersion = urlParts[1];
                            const pathWithoutVersion = pathWithVersion.replace(/^v\d+\//, '');
                            const publicId = pathWithoutVersion.substring(0, pathWithoutVersion.lastIndexOf('.'));
                            if (publicId) {
                                await cloudinary_1.cloudinaryConfig.uploader.destroy(publicId);
                            }
                        }
                    }
                    catch (error) {
                        console.error("Failed to delete old image from Cloudinary:", error);
                    }
                };
                await Promise.all([
                    deleteFromCloudinary(id_front_url),
                    deleteFromCloudinary(id_back_url),
                    deleteFromCloudinary(selfie_url)
                ]);
            }
        }
        catch (dbError) {
            console.error("Failed fetching existing KYC for deletion:", dbError);
        }
        // helper upload function
        const uploadToCloud = async (file) => {
            const result = await cloudinary_1.cloudinaryConfig.uploader.upload(file.path, {
                folder: 'vfoot/kyc'
            });
            fs_1.default.unlinkSync(file.path);
            return result.secure_url;
        };
        // upload images
        const idFrontUrl = await uploadToCloud(files['id_front'][0]);
        const idBackUrl = await uploadToCloud(files['id_back'][0]);
        const selfieUrl = await uploadToCloud(files['selfie'][0]);
        // combine payload
        const payload = {
            user_id,
            id_front_url: idFrontUrl,
            id_back_url: idBackUrl,
            selfie_url: selfieUrl,
            nationality: req.body.nationality,
            date_of_birth: req.body.date_of_birth,
            status: 'PENDING'
        };
        const result = await (0, users_1.submitStep2)(payload);
        if (!result.success) {
            return res.status(400).json(result);
        }
        return res.status(201).json({
            success: true,
            message: "Successfully submitted step 2",
            data: result.data
        });
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
};
exports.controlStepTwo = controlStepTwo;
const controlStepThree = async (req, res) => {
    try {
        const user_id = req.user?.id;
        if (!user_id) {
            return res.status(401).json({
                success: false,
                message: "Unauthorized"
            });
        }
        const payload = { ...req.body, user_id };
        const result = await (0, users_1.submitStep3)(payload);
        if (!result.success) {
            return res.status(400).json(result);
        }
        return res.status(200).json({
            success: true,
            message: "Successfully submitted step 3",
            data: result.data
        });
    }
    catch (error) {
        return res.status(500).json({
            success: false,
            message: "Internal server error",
            error: error.message
        });
    }
};
exports.controlStepThree = controlStepThree;
const getUserById = async (req, res) => {
    const user = req.user;
    const { id } = req.params;
    try {
        if (user && user.role === "USER") {
            if (user.id !== id) {
                return res.status(403).json({
                    success: false,
                    message: "Unauthorize"
                });
            }
        }
        const result = await connectDb_1.pool.query(`SELECT 
            id, username, email, phone, 
            role, registration_status, is_verified, 
            created_at, updated_at FROM users  
             WHERE id = $1
      `, [id]);
        if (result.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found"
            });
        }
        res.status(200).json({
            success: true,
            data: result.rows[0]
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            error: error?.message
        });
    }
};
exports.getUserById = getUserById;
const deleteUser = async (req, res) => {
    const loggedInUser = req.user; // the one making the request
    const { id } = req.params; // the target user to delete
    try {
        // First, fetch the target user
        const targetResult = await connectDb_1.pool.query(`SELECT id, role FROM users WHERE id = $1`, [id]);
        if (targetResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "Target user not found",
            });
        }
        const targetUser = targetResult.rows[0];
        // Role-based deletion logic
        if (loggedInUser && loggedInUser.role === "USER") {
            // Normal users can only delete themselves
            if (loggedInUser && loggedInUser.id !== id) {
                return res.status(403).json({
                    success: false,
                    message: "Unauthorized: you can only delete your own account",
                });
            }
        }
        else if (loggedInUser && loggedInUser.role === "ADMIN") {
            // Admins can delete themselves or normal users
            if (loggedInUser.id !== id && targetUser.role !== "USER") {
                return res.status(403).json({
                    success: false,
                    message: "Unauthorized: admins cannot delete other admins or super admins",
                });
            }
        }
        // Perform deletion
        const deleteResult = await connectDb_1.pool.query(`DELETE FROM users WHERE id = $1 RETURNING *`, [id]);
        if (deleteResult.rows.length === 0) {
            return res.status(404).json({
                success: false,
                message: "User not found",
            });
        }
        res.status(200).json({
            success: true,
            message: "User deleted successfully",
            data: deleteResult.rows[0],
        });
    }
    catch (error) {
        res.status(500).json({
            success: false,
            message: error?.message,
        });
    }
};
exports.deleteUser = deleteUser;
