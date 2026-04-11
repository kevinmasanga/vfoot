import fs from "fs";
import { cloudinaryConfig } from "../config/cloudinary";

/**
 * Utility to clean up local files
 * @param files - Express Multer files object or array
 */
export const cleanupLocalFiles = (files: any) => {
  if (!files) return;

  const flattenedFiles = Array.isArray(files) 
    ? files 
    : Object.values(files).flat() as Express.Multer.File[];

  flattenedFiles.forEach((file: any) => {
    if (file.path && fs.existsSync(file.path)) {
      try {
        fs.unlinkSync(file.path);
      } catch (err) {
        console.error(`Failed to delete local file ${file.path}:`, err);
      }
    }
  });
};

/**
 * Utility to roll back Cloudinary uploads
 * @param publicIds - Array of Cloudinary public IDs to destroy
 */
export const rollbackCloudinaryUploads = async (publicIds: string[]) => {
  for (const id of publicIds) {
    try {
      await cloudinaryConfig.uploader.destroy(id);
    } catch (e) {
      console.error(`Cloudinary rollback error for ID ${id}:`, e);
    }
  }
};

/**
 * Helper to extract Cloudinary public ID from URL
 * @param url - Cloudinary URL
 */
export const extractPublicIdFromUrl = (url: string): string | null => {
  if (!url) return null;
  try {
    const urlParts = url.split("/upload/");
    if (urlParts.length > 1) {
      // Remove version (v12345/) and extension (.png)
      return urlParts[1]
        .replace(/^v\d+\//, "")
        .substring(0, urlParts[1].replace(/^v\d+\//, "").lastIndexOf("."));
    }
    return null;
  } catch (error) {
    console.error("Failed to extract public ID from URL:", error);
    return null;
  }
};
