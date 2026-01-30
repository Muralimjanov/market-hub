import multer, { FileFilterCallback } from 'multer';
import { Request } from 'express';
import { BadRequestError } from '../utils/errors';
import config from '../config/env';

const storage = multer.memoryStorage();

const fileFilter = (_req: Request, file: Express.Multer.File, cb: FileFilterCallback) => {
    const allowedMimes = config.upload.allowedTypes;

    if (allowedMimes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new BadRequestError(`Invalid file type. Allowed types: ${allowedMimes.join(', ')}`));
    }
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: config.upload.maxFileSize,
    },
});

export const uploadSingle = (fieldName: string) => upload.single(fieldName);

export const uploadMultiple = (fieldName: string, maxCount: number = 10) =>
    upload.array(fieldName, maxCount);

export const uploadFields = (fields: { name: string; maxCount: number }[]) =>
    upload.fields(fields);

export const uploadDocuments = uploadFields([
    { name: 'passport_front', maxCount: 1 },
    { name: 'passport_back', maxCount: 1 },
    { name: 'license_photo', maxCount: 1 },
    { name: 'container_photo', maxCount: 1 },
    { name: 'vehicle_photo', maxCount: 1 },
]);

export const uploadProductImages = uploadMultiple('images', 10);

export const handleUploadError = (err: any, _req: Request, res: any, next: any) => {
    if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
            return res.status(400).json({
                success: false,
                error: {
                    message: `File too large. Maximum size: ${config.upload.maxFileSize / 1024 / 1024}MB`,
                },
            });
        }
        if (err.code === 'LIMIT_FILE_COUNT') {
            return res.status(400).json({
                success: false,
                error: {
                    message: 'Too many files',
                },
            });
        }
    }
    next(err);
};