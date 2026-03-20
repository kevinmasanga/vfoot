"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.uploadImage = void 0;
const cloudinary_js_1 = require("../config/cloudinary.js");
const fs_1 = __importDefault(require("fs"));
const uploadImage = async (req, res) => {
    try {
        const result = await cloudinary_js_1.cloudinaryConfig.uploader.upload(req.file?.path, {
            folder: 'vfoot/uploads'
        });
        // delete file from local storage
        fs_1.default.unlinkSync(req.file?.path);
        const imageUrl = result.secure_url;
        res.status(200).json({
            message: 'Upload successful',
            url: imageUrl
        });
    }
    catch (error) {
        res.status(500).json({
            error: error.message
        });
    }
};
exports.uploadImage = uploadImage;
