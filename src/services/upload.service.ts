import sharp from 'sharp';
import { v4 as uuidv4 } from 'uuid';
import AWS from 'aws-sdk';
import config from '../config/env';
import logger from '../utils/logger';
import { InternalServerError } from '../utils/errors';

const s3 = new AWS.S3({
    accessKeyId: config.aws.accessKeyId,
    secretAccessKey: config.aws.secretAccessKey,
    region: config.aws.region,
});

let cloudinary: any = null;
if (config.cloudinary) {
    const cloudinaryModule = require('cloudinary').v2;
    cloudinaryModule.config({
        cloud_name: config.cloudinary.cloudName,
        api_key: config.cloudinary.apiKey,
        api_secret: config.cloudinary.apiSecret,
    });
    cloudinary = cloudinaryModule;
}

interface ImageOptions {
    width?: number;
    height?: number;
    quality?: number;
    format?: 'jpeg' | 'png' | 'webp';
}

export const optimizeImage = async (
    buffer: Buffer,
    options: ImageOptions = {}
): Promise<Buffer> => {
    const {
        width = 1200,
        height,
        quality = 80,
        format = 'jpeg',
    } = options;

    try {
        let sharpInstance = sharp(buffer);

        if (width || height) {
            sharpInstance = sharpInstance.resize(width, height, {
                fit: 'inside',
                withoutEnlargement: true,
            });
        }

        if (format === 'jpeg') {
            sharpInstance = sharpInstance.jpeg({ quality });
        } else if (format === 'png') {
            sharpInstance = sharpInstance.png({ quality });
        } else if (format === 'webp') {
            sharpInstance = sharpInstance.webp({ quality });
        }

        return await sharpInstance.toBuffer();
    } catch (error) {
        logger.error('Error optimizing image:', error);
        throw new InternalServerError('Failed to optimize image');
    }
};

export const uploadToS3 = async (
    buffer: Buffer,
    folder: string,
    mimetype: string
): Promise<string> => {
    try {
        const filename = `${folder}/${uuidv4()}.${mimetype.split('/')[1]}`;

        const params: AWS.S3.PutObjectRequest = {
            Bucket: config.aws.s3Bucket,
            Key: filename,
            Body: buffer,
            ContentType: mimetype,
            ACL: 'public-read',
        };

        const result = await s3.upload(params).promise();
        return result.Location;
    } catch (error) {
        logger.error('Error uploading to S3:', error);
        throw new InternalServerError('Failed to upload file');
    }
};

export const uploadToCloudinary = async (
    buffer: Buffer,
    folder: string
): Promise<string> => {
    if (!cloudinary) {
        throw new InternalServerError('Cloudinary not configured');
    }

    return new Promise((resolve, reject) => {
        const uploadStream = cloudinary.uploader.upload_stream(
            {
                folder: `markethub/${folder}`,
                resource_type: 'auto',
            },
            (error: any, result: any) => {
                if (error) {
                    logger.error('Error uploading to Cloudinary:', error);
                    reject(new InternalServerError('Failed to upload file'));
                } else {
                    resolve(result.secure_url);
                }
            }
        );

        uploadStream.end(buffer);
    });
};

export const uploadImage = async (
    file: Express.Multer.File,
    folder: string,
    options: ImageOptions = {}
): Promise<string> => {
    try {
        const optimizedBuffer = await optimizeImage(file.buffer, options);

        if (cloudinary) {
            return await uploadToCloudinary(optimizedBuffer, folder);
        } else {
            return await uploadToS3(optimizedBuffer, folder, file.mimetype);
        }
    } catch (error) {
        logger.error('Error uploading image:', error);
        throw error;
    }
};

export const uploadMultipleImages = async (
    files: Express.Multer.File[],
    folder: string,
    options: ImageOptions = {}
): Promise<string[]> => {
    try {
        const uploadPromises = files.map((file) => uploadImage(file, folder, options));
        return await Promise.all(uploadPromises);
    } catch (error) {
        logger.error('Error uploading multiple images:', error);
        throw error;
    }
};

export const uploadDocument = async (
    file: Express.Multer.File,
    folder: string
): Promise<string> => {
    try {
        if (cloudinary) {
            return await uploadToCloudinary(file.buffer, folder);
        } else {
            return await uploadToS3(file.buffer, folder, file.mimetype);
        }
    } catch (error) {
        logger.error('Error uploading document:', error);
        throw error;
    }
};

export const deleteFromS3 = async (fileUrl: string): Promise<void> => {
    try {
        const key = fileUrl.split('.com/')[1];

        await s3.deleteObject({
            Bucket: config.aws.s3Bucket,
            Key: key,
        }).promise();
    } catch (error) {
        logger.error('Error deleting from S3:', error);
    }
};

export const deleteFromCloudinary = async (fileUrl: string): Promise<void> => {
    if (!cloudinary) return;

    try {
        const publicId = fileUrl.split('/').slice(-2).join('/').split('.')[0];
        await cloudinary.uploader.destroy(publicId);
    } catch (error) {
        logger.error('Error deleting from Cloudinary:', error);
    }
};

export const deleteFile = async (fileUrl: string): Promise<void> => {
    try {
        if (cloudinary && fileUrl.includes('cloudinary')) {
            await deleteFromCloudinary(fileUrl);
        } else {
            await deleteFromS3(fileUrl);
        }
    } catch (error) {
        logger.error('Error deleting file:', error);
    }
};