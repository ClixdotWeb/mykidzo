// Re-export local file storage functions for full backward compatibility
export {
  saveUploadedFile,
  deleteUploadedFile,
  uploadToCloudinaryOrLocal,
  deleteFromCloudinary,
  optimizeImageBuffer,
  getUploadsDir
} from './file-storage.js';
