import Bull from 'bull';
import config from '../config/env';
import logger from '../utils/logger';

const queueOptions: Bull.QueueOptions = {
    redis: {
        host: config.redis.host,
        port: config.redis.port,
    },
    defaultJobOptions: {
        attempts: 3,
        backoff: {
            type: 'exponential',
            delay: 2000,
        },
        removeOnComplete: true,
        removeOnFail: false,
    },
};

export const notificationQueue = new Bull('notifications', queueOptions);
export const orderQueue = new Bull('orders', queueOptions);
export const emailQueue = new Bull('emails', queueOptions);
export const cleanupQueue = new Bull('cleanup', queueOptions);

const setupQueueListeners = (queue: Bull.Queue, name: string) => {
    queue.on('error', (error) => {
        logger.error(`Queue ${name} error:`, error);
    });

    queue.on('failed', (job, error) => {
        logger.error(`Job ${job.id} in queue ${name} failed:`, error);
    });

    queue.on('completed', (job) => {
        logger.info(`Job ${job.id} in queue ${name} completed`);
    });
};

setupQueueListeners(notificationQueue, 'notifications');
setupQueueListeners(orderQueue, 'orders');
setupQueueListeners(emailQueue, 'emails');
setupQueueListeners(cleanupQueue, 'cleanup');

import './notification.job';
import './order.job';
import './cleanup.job';

logger.info('Job queues initialized');

export default {
    notificationQueue,
    orderQueue,
    emailQueue,
    cleanupQueue,
};