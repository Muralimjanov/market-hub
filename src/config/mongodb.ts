import mongoose from 'mongoose';
import config from './env';
import logger from '../utils/logger';

export const connectMongoDB = async (): Promise<void> => {
    try {
        await mongoose.connect(config.mongodb.url, {
            maxPoolSize: 10,
            serverSelectionTimeoutMS: 5000,
            socketTimeoutMS: 45000,
        });

        mongoose.connection.on('connected', () => {
            logger.info('✅ MongoDB connected successfully');
        });

        mongoose.connection.on('error', (err) => {
            logger.error('MongoDB connection error:', err);
        });

        mongoose.connection.on('disconnected', () => {
            logger.warn('⚠️  MongoDB disconnected');
        });

        process.on('SIGINT', async () => {
            await mongoose.connection.close();
            process.exit(0);
        });
    } catch (error) {
        logger.error('❌ Unable to connect to MongoDB:', error);
        process.exit(1);
    }
};

export default mongoose;