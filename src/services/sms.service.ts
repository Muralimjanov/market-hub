import axios from 'axios';
import config from '../config/env';
import logger from '../utils/logger';
import { InternalServerError } from '../utils/errors';

export const sendVerificationCode = async (phone: string, code: string): Promise<void> => {
    const message = `MarketHub: Ваш код подтверждения: ${code}. Действителен 10 минут.`;

    try {
        if (config.sms.provider === 'twilio' && config.sms.twilio) {
            await sendViaTwilio(phone, message);
        } else if (config.sms.provider === 'smskg' && config.sms.smsKg) {
            await sendViaSmsKg(phone, message);
        } else {
            logger.info(`SMS (dev mode): ${phone} - ${message}`);
        }
    } catch (error) {
        logger.error('Error sending SMS:', error);
        if (config.env === 'development') {
            throw new InternalServerError('Failed to send SMS');
        }
    }
};

export const sendPasswordResetCode = async (phone: string, code: string): Promise<void> => {
    const message = `MarketHub: Ваш код сброса пароля: ${code}. Действителен 15 минут.`;

    try {
        if (config.sms.provider === 'twilio' && config.sms.twilio) {
            await sendViaTwilio(phone, message);
        } else if (config.sms.provider === 'smskg' && config.sms.smsKg) {
            await sendViaSmsKg(phone, message);
        } else {
            logger.info(`SMS (dev mode): ${phone} - ${message}`);
        }
    } catch (error) {
        logger.error('Error sending password reset SMS:', error);
        if (config.env === 'development') {
            throw new InternalServerError('Failed to send SMS');
        }
    }
};

export const sendOrderNotification = async (phone: string, orderNumber: string, status: string): Promise<void> => {
    const message = `MarketHub: Заказ ${orderNumber} - ${getStatusMessage(status)}`;

    try {
        if (config.sms.provider === 'twilio' && config.sms.twilio) {
            await sendViaTwilio(phone, message);
        } else if (config.sms.provider === 'smskg' && config.sms.smsKg) {
            await sendViaSmsKg(phone, message);
        } else {
            logger.info(`SMS (dev mode): ${phone} - ${message}`);
        }
    } catch (error) {
        logger.error('Error sending order notification SMS:', error);
    }
};

const sendViaTwilio = async (phone: string, message: string): Promise<void> => {
    if (!config.sms.twilio) {
        throw new Error('Twilio configuration not found');
    }

    const twilio = require('twilio');
    const client = twilio(
        config.sms.twilio.accountSid,
        config.sms.twilio.authToken
    );

    await client.messages.create({
        body: message,
        from: config.sms.twilio.phoneNumber,
        to: phone,
    });

    logger.info(`SMS sent via Twilio to ${phone}`);
};

const sendViaSmsKg = async (phone: string, message: string): Promise<void> => {
    if (!config.sms.smsKg) {
        throw new Error('SMS.kg configuration not found');
    }

    const response = await axios.post('https://smspro.nikita.kg/api/message', {
        login: config.sms.smsKg.login,
        password: config.sms.smsKg.password,
        sender: config.sms.smsKg.sender,
        phone: phone.replace('+', ''),
        text: message,
    });

    if (response.data.status !== 'ok') {
        throw new Error(`SMS.kg error: ${response.data.message}`);
    }

    logger.info(`SMS sent via SMS.kg to ${phone}`);
};

const getStatusMessage = (status: string): string => {
    const messages: { [key: string]: string } = {
        'pending': 'Ожидает подтверждения',
        'accepted': 'Принят продавцом',
        'preparing': 'Готовится',
        'ready_for_pickup': 'Готов к отправке',
        'courier_assigned': 'Курьер назначен',
        'picked_up': 'Забран курьером',
        'in_transit': 'В пути',
        'delivered': 'Доставлен',
        'cancelled': 'Отменен',
    };

    return messages[status] || 'Обновлен';
};