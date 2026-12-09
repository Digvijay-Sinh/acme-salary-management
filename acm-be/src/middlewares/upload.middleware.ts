import path from 'node:path';
import { NextFunction, Request, Response } from 'express';
import multer from 'multer';
import { BadRequestError } from '../errors';

const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

const ALLOWED_XLSX_MIME_TYPES = new Set([
  'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  'application/octet-stream',
]);

const xlsxUpload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_UPLOAD_BYTES,
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const mimeOk = !file.mimetype || ALLOWED_XLSX_MIME_TYPES.has(file.mimetype);
    if (ext !== '.xlsx' || !mimeOk) {
      cb(new BadRequestError('Only .xlsx files are supported', 'INVALID_FILE_TYPE'));
      return;
    }
    cb(null, true);
  },
});

export function uploadXlsxFile(req: Request, res: Response, next: NextFunction): void {
  xlsxUpload.single('file')(req, res, (err: unknown) => {
    if (!err) {
      next();
      return;
    }

    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        next(new BadRequestError('File size exceeds the 10 MB limit', 'FILE_TOO_LARGE'));
        return;
      }
      next(new BadRequestError(err.message, 'UPLOAD_ERROR'));
      return;
    }

    next(err);
  });
}
