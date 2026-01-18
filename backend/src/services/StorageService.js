import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import crypto from 'crypto';

import dotenv from 'dotenv';
dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const UPLOAD_DIR = process.env.UPLOAD_DIR 
  ? path.resolve(process.env.UPLOAD_DIR)
  : path.join(__dirname, '../../storage/uploads');
const MAX_FILE_SIZE = parseInt(process.env.UPLOAD_MAX_SIZE) || 50 * 1024 * 1024; // Default 50MB
const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/gif', 'image/webp'];
const ALLOWED_VIDEO_TYPES = ['video/mp4', 'video/webm', 'video/ogg', 'video/quicktime'];
const BASE_URL = '/uploads/';

// Ensure upload directory exists
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

export class StorageService {
  static uploadFile(file, type = 'image') {
    try {
      if (!file) {
        return { success: false, url: null, error: 'Ficheiro não fornecido' };
      }

      // Validate file size
      if (file.size > MAX_FILE_SIZE) {
        return { 
          success: false, 
          url: null, 
          error: `Ficheiro demasiado grande. Máximo: ${MAX_FILE_SIZE / 1024 / 1024}MB` 
        };
      }

      // Validate MIME type
      const allowedTypes = type === 'video' ? ALLOWED_VIDEO_TYPES : ALLOWED_IMAGE_TYPES;
      if (!allowedTypes.includes(file.mimetype)) {
        return { success: false, url: null, error: 'Tipo de ficheiro não permitido' };
      }

      // Generate MD5 hash from file buffer
      const fileHash = crypto.createHash('md5').update(file.buffer).digest('hex');

      // Generate unique filename with MD5 hash
      const extension = this.getExtensionFromMime(file.mimetype);
      const filename = `${fileHash}.${extension}`;
      const filepath = path.join(UPLOAD_DIR, filename);

      // Check if file already exists (same hash = same file)
      // If exists, reuse it instead of overwriting
      if (fs.existsSync(filepath)) {
        // File with same hash already exists, reuse it
        const url = BASE_URL + filename;
        return {
          success: true,
          url,
          error: null,
          path: filepath,
          filename,
          reused: true
        };
      }

      // Save file
      fs.writeFileSync(filepath, file.buffer);

      // Generate URL
      const url = BASE_URL + filename;

      return {
        success: true,
        url,
        error: null,
        path: filepath,
        filename
      };
    } catch (error) {
      console.error('Error uploading file:', error);
      return { success: false, url: null, error: 'Erro ao guardar o ficheiro' };
    }
  }

  static getExtensionFromMime(mimeType) {
    const extensions = {
      'image/jpeg': 'jpg',
      'image/jpg': 'jpg',
      'image/png': 'png',
      'image/gif': 'gif',
      'image/webp': 'webp',
      'video/mp4': 'mp4',
      'video/webm': 'webm',
      'video/ogg': 'ogv',
      'video/quicktime': 'mov'
    };
    return extensions[mimeType] || 'bin';
  }

  static deleteFile(url) {
    try {
      if (!url || !url.startsWith(BASE_URL)) {
        return false;
      }

      const filename = url.replace(BASE_URL, '');
      const filepath = path.join(UPLOAD_DIR, filename);

      if (fs.existsSync(filepath)) {
        fs.unlinkSync(filepath);
        return true;
      }

      return false;
    } catch (error) {
      console.error('Error deleting file:', error);
      return false;
    }
  }
}
