import { notificationQueue } from './queue';
import * as notificationService from '../services/notification.service';
import logger from '../utils/logger';

interface NotificationJob {
    userId: number;
    type: string;
    title: string;
    body: string;
    data?: any;
}

notificationQueue.process(async (job) => {
    const { userId, type, title, body, data } = job.data as NotificationJob;

    try {
        await notificationService.createNotification({
            userId,
            type: type as any,
            title,
            body,
            data,
        });

        logger.info(`Notification job ${job.id} processed for user ${userId}`);
        return { success: true };
    } catch (error) {
        logger.error(`Notification job ${job.id} failed:`, error);
        throw error;
    }
});

export const queueNotification = async (data: NotificationJob) => {
    await notificationQueue.add(data, {
        priority: 1,
        delay: 0,
    });
};

export const queueBatchNotifications = async (notifications: NotificationJob[]) => {
    const jobs = notifications.map((notification) => ({
        data: notification,
        opts: { priority: 2 },
    }));

    await notificationQueue.addBulk(jobs);
};

logger.info('Notification job processor initialized');