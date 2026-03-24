import { cloudinaryConfig } from '../config/cloudinary.js';
import fs from 'fs';
import { Request, Response } from 'express';

export const uploadImage = async (req: Request, res: Response) => {
  try {
    const result = await cloudinaryConfig.uploader.upload(req.file?.path as string, {
      folder: 'vfoot/uploads'
    });

    // delete file from local storage
    fs.unlinkSync(req.file?.path as string);

    const imageUrl = result.secure_url;

    res.status(200).json({
      message: 'Upload successful',
      url: imageUrl
    });

  } catch (error: any) {
    res.status(500).json({
      error: error.message
    });
  }
};