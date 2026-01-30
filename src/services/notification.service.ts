import admin from 'firebase-admin';
import Notification from '../models/Notification';
import User from '../models/User';
import { NOTIFICATION_TYPES } from '../utils/constants';
import logger from '../utils/logger';
import config from '../config/env';

// Initialize Firebase Admin
if (config.fcm.serverKey && config.fcm.projectId) {
    try {
        admin.initializeApp({
            credential: admin.credential.cert({
                projectId: config.fcm.projectId,
                privateKey: config.fcm.serverKey.replace(/\\n/g, '\n'),
                clientEmail: `firebase-adminsdk@${config.fcm.projectId}.iam.gserviceaccount.com`,
            }),
        });
        logger.info('Firebase Admin initialized');
    } catch (error) {
        logger.error('Error initializing Firebase Admin:', error);
    }
}

interface NotificationData {
    userId: number;
    type: typeof NOTIFICATION_TYPES[keyof typeof NOTIFICATION_TYPES];
    title: string;
    body: string;
    data?: any;
}

export const createNotification = async ({
    userId,
    type,
    title,
    body,
    data = {},
}: NotificationData): Promise<void> => {
    try {
        await Notification.create({
            user_id: userId,
            type,
            title,
            body,
            data,
            read: false,
            sent_at: new Date(),
        });

        await sendPushNotification(userId, title, body, data);

        logger.info(`Notification created for user ${userId}: ${title}`);
    } catch (error) {
        logger.error('Error creating notification:', error);
    }
};

export const sendPushNotification = async (
    userId: number,
    title: string,
    body: string,
    data: any = {}
): Promise<void> => {
    try {
        const user = await User.findByPk(userId);
        if (!user || !user.fcm_token) {
            logger.warn(`No FCM token for user ${userId}`);
            return;
        }

        const message = {
            notification: {
                title,
                body,
            },
            data: {
                ...data,
                click_action: 'FLUTTER_NOTIFICATION_CLICK',
            },
            token: user.fcm_token,
        };

        await admin.messaging().send(message);
        logger.info(`Push notification sent to user ${userId}`);
    } catch (error) {
        logger.error('Error sending push notification:', error);
    }
};

export const sendOrderNotification = async (
    userId: number,
    orderId: number,
    status: string
): Promise<void> => {
    const statusMessages: { [key: string]: { title: string; body: string } } = {
        accepted: {
            title: 'Заказ принят',
            body: 'Продавец принял ваш заказ',
        },
        ready_for_pickup: {
            title: 'Заказ готов',
            body: 'Ваш заказ готов к отправке',
        },
        courier_assigned: {
            title: 'Курьер назначен',
            body: 'Курьер выехал за вашим заказом',
        },
        in_transit: {
            title: 'Заказ в пути',
            body: 'Курьер везет ваш заказ',
        },
        delivered: {
            title: 'Заказ доставлен',
            body: 'Ваш заказ успешно доставлен',
        },
    };

    const message = statusMessages[status];
    if (message) {
        await createNotification({
            userId,
            type: NOTIFICATION_TYPES.ORDER_STATUS_CHANGED,
            title: message.title,
            body: message.body,
            data: { orderId, status },
        });
    }
};

export const sendNewOrderNotification = async (sellerId: number, orderId: number, orderNumber: string): Promise<void> => {
    await createNotification({
        userId: sellerId,
        type: NOTIFICATION_TYPES.ORDER_NEW,
        title: 'Новый заказ!',
        body: `Вы получили новый заказ #${orderNumber}`,
        data: { orderId, orderNumber },
    });
};

export const sendReviewNotification = async (userId: number, reviewerId: number, rating: number): Promise<void> => {
    await createNotification({
        userId,
        type: NOTIFICATION_TYPES.REVIEW_RECEIVED,
        title: 'Новый отзыв',
        body: `Вы получили оценку ${rating} звезд`,
        data: { reviewerId, rating },
    });
};

export const sendVerificationNotification = async (userId: number, approved: boolean): Promise<void> => {
    await createNotification({
        userId,
        type: approved ? NOTIFICATION_TYPES.VERIFICATION_APPROVED : NOTIFICATION_TYPES.VERIFICATION_REJECTED,
        title: approved ? 'Верификация одобрена' : 'Верификация отклонена',
        body: approved
            ? 'Ваш аккаунт успешно верифицирован'
            : 'К сожалению, ваша верификация была отклонена',
        data: { approved },
    });
};

export const getUserNotifications = async (userId: number, page: number = 1, limit: number = 20) => {
    const skip = (page - 1) * limit;

    const [notifications, total] = await Promise.all([
        Notification.find({ user_id: userId })
            .sort({ created_at: -1 })
            .skip(skip)
            .limit(limit)
            .lean(),
        Notification.countDocuments({ user_id: userId }),
    ]);

    return {
        notifications,
        total,
        page,
        pages: Math.ceil(total / limit),
    };
};

export const markAsRead = async (notificationId: string): Promise<void> => {
    await Notification.findByIdAndUpdate(notificationId, {
        read: true,
        read_at: new Date(),
    });
};

export const markAllAsRead = async (userId: number): Promise<void> => {
    await Notification.updateMany(
        { user_id: userId, read: false },
        { read: true, read_at: new Date() }
    );
};

export const getUnreadCount = async (userId: number): Promise<number> => {
    return await Notification.countDocuments({ user_id: userId, read: false });
};