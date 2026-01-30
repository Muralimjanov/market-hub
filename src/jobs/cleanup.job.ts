import cron from 'node-cron';
import { Op } from 'sequelize';
import User from '../models/User';
import Product from '../models/Product';
import Notification from '../models/Notification';
import logger from '../utils/logger';

cron.schedule('0 * * * *', async () => {
    try {
        const result = await User.update(
            {
                verification_code: null,
                verification_code_expires: null,
            },
            {
                where: {
                    verification_code_expires: {
                        [Op.lt]: new Date(),
                    },
                },
            }
        );

        logger.info(`Cleaned up ${result[0]} expired verification codes`);
    } catch (error) {
        logger.error('Error cleaning up verification codes:', error);
    }
});

cron.schedule('0 * * * *', async () => {
    try {
        const result = await Product.update(
            {
                is_on_sale: false,
                sale_priority: null,
                sale_ends_at: null,
            },
            {
                where: {
                    is_on_sale: true,
                    sale_ends_at: {
                        [Op.lt]: new Date(),
                    },
                },
            }
        );

        logger.info(`Cleaned up ${result[0]} expired sale products`);
    } catch (error) {
        logger.error('Error cleaning up sale products:', error);
    }
});

cron.schedule('0 2 * * *', async () => {
    try {
        const thirtyDaysAgo = new Date();
        thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

        const result = await Notification.deleteMany({
            read: true,
            read_at: {
                $lt: thirtyDaysAgo,
            },
        });

        logger.info(`Cleaned up ${result.deletedCount} old notifications`);
    } catch (error) {
        logger.error('Error cleaning up notifications:', error);
    }
});

// Cleanup inactive unverified users (runs daily at 3 AM)
cron.schedule('0 3 * * *', async () => {
    try {
        const sevenDaysAgo = new Date();
        sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);

        const result = await User.destroy({
            where: {
                is_verified: false,
                phone_verified: false,
                created_at: {
                    [Op.lt]: sevenDaysAgo,
                },
            },
        });

        logger.info(`Cleaned up ${result} inactive unverified users`);
    } catch (error) {
        logger.error('Error cleaning up inactive users:', error);
    }
});

// Update product ratings based on reviews (runs every 6 hours)
cron.schedule('0 */6 * * *', async () => {
    try {
        // This would be implemented with a proper aggregation query
        // For now, just log that it would run
        logger.info('Product ratings update job would run here');
    } catch (error) {
        logger.error('Error updating product ratings:', error);
    }
});

logger.info('Cleanup cron jobs scheduled');