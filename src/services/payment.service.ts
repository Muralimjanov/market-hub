import axios from 'axios';
import Stripe from 'stripe';
import { v4 as uuidv4 } from 'uuid';
import config from '../config/env';
import logger from '../utils/logger';
import { BadRequestError, InternalServerError } from '../utils/errors';
import { PAYMENT_METHODS } from '../utils/constants';

const stripe = config.payment.stripe.secretKey
    ? new Stripe(config.payment.stripe.secretKey, {
        apiVersion: '2024-11-20.acacia' as Stripe.LatestApiVersion,
    })
    : null;

interface PaymentData {
    order_id: number;
    amount: number;
    method: string;
    buyer_id: number;
    card_token?: string;
}

interface PaymentResult {
    success: boolean;
    transaction_id: string;
    gateway: string;
    message?: string;
}

export const processPayment = async (data: PaymentData): Promise<PaymentResult> => {
    const { method } = data;

    switch (method) {
        case PAYMENT_METHODS.ELSOM:
            return await processElsomPayment(data);
        case PAYMENT_METHODS.O_MONEY:
            return await processOMoneyPayment(data);
        case PAYMENT_METHODS.MEGAPAY:
            return await processMegaPayPayment(data);
        case PAYMENT_METHODS.BANK_CARD:
            return await processCardPayment(data);
        case PAYMENT_METHODS.CASH:
            return await processCashPayment(data);
        default:
            throw new BadRequestError('Invalid payment method');
    }
};

const processElsomPayment = async (data: PaymentData): Promise<PaymentResult> => {
    try {
        const response = await axios.post('https://api.elsom.kg/api/v1/payment', {
            merchant_id: config.payment.elsom.merchantId,
            order_id: `ORDER-${data.order_id}`,
            amount: data.amount,
            currency: 'KGS',
            description: `Оплата заказа #${data.order_id}`,
            callback_url: `${config.urls.web}/api/v1/webhooks/elsom`,
        }, {
            headers: {
                'Authorization': `Bearer ${config.payment.elsom.apiKey}`,
                'Content-Type': 'application/json',
            },
        });

        if (response.data.status === 'success') {
            return {
                success: true,
                transaction_id: response.data.transaction_id,
                gateway: 'elsom',
            };
        }

        throw new Error(response.data.message || 'ELSOM payment failed');
    } catch (error: any) {
        logger.error('ELSOM payment error:', error);
        throw new InternalServerError(error.response?.data?.message || 'Payment processing failed');
    }
};

const processOMoneyPayment = async (data: PaymentData): Promise<PaymentResult> => {
    try {
        const response = await axios.post('https://api.o.kg/payment/create', {
            amount: data.amount,
            order_id: `ORDER-${data.order_id}`,
            description: `Оплата заказа #${data.order_id}`,
            callback_url: `${config.urls.web}/api/v1/webhooks/omoney`,
        }, {
            headers: {
                'X-API-Key': config.payment.oMoney.apiKey,
                'X-API-Secret': config.payment.oMoney.secret,
                'Content-Type': 'application/json',
            },
        });

        if (response.data.success) {
            return {
                success: true,
                transaction_id: response.data.transaction_id,
                gateway: 'o_money',
            };
        }

        throw new Error(response.data.error || 'O! Money payment failed');
    } catch (error: any) {
        logger.error('O! Money payment error:', error);
        throw new InternalServerError(error.response?.data?.error || 'Payment processing failed');
    }
};

const processMegaPayPayment = async (data: PaymentData): Promise<PaymentResult> => {
    try {
        const response = await axios.post('https://api.megapay.kg/v2/payment', {
            merchant_key: config.payment.megaPay.apiKey,
            amount: data.amount,
            currency: 'KGS',
            order_id: `ORDER-${data.order_id}`,
            description: `Заказ #${data.order_id}`,
            success_url: `${config.urls.web}/orders/${data.order_id}`,
            fail_url: `${config.urls.web}/orders/${data.order_id}`,
        }, {
            headers: {
                'Authorization': config.payment.megaPay.secret,
                'Content-Type': 'application/json',
            },
        });

        if (response.data.status === 'created') {
            return {
                success: true,
                transaction_id: response.data.payment_id,
                gateway: 'megapay',
            };
        }

        throw new Error(response.data.message || 'MegaPay payment failed');
    } catch (error: any) {
        logger.error('MegaPay payment error:', error);
        throw new InternalServerError(error.response?.data?.message || 'Payment processing failed');
    }
};

const processCardPayment = async (data: PaymentData): Promise<PaymentResult> => {
    if (!stripe) {
        throw new InternalServerError('Stripe not configured');
    }

    try {
        const paymentIntent = await stripe.paymentIntents.create({
            amount: Math.round(data.amount * 100),
            currency: 'kgs',
            payment_method: data.card_token,
            confirm: true,
            description: `Order #${data.order_id}`,
            metadata: {
                order_id: data.order_id.toString(),
                buyer_id: data.buyer_id.toString(),
            },
            automatic_payment_methods: {
                enabled: true,
                allow_redirects: 'never',
            },
        });

        if (paymentIntent.status === 'succeeded') {
            return {
                success: true,
                transaction_id: paymentIntent.id,
                gateway: 'stripe',
            };
        }

        throw new Error('Card payment failed');
    } catch (error: any) {
        logger.error('Stripe payment error:', error);
        throw new InternalServerError(error.message || 'Card payment processing failed');
    }
};

const processCashPayment = async (_data: PaymentData): Promise<PaymentResult> => {
    return {
        success: true,
        transaction_id: `CASH-${uuidv4()}`,
        gateway: 'cash',
        message: 'Cash on delivery',
    };
};

export const refundPayment = async (transactionId: string, gateway: string, amount: number): Promise<boolean> => {
    try {
        switch (gateway) {
            case 'elsom':
                return await refundElsom(transactionId, amount);
            case 'o_money':
                return await refundOMoney(transactionId, amount);
            case 'megapay':
                return await refundMegaPay(transactionId, amount);
            case 'stripe':
                return await refundStripe(transactionId, amount);
            case 'cash':
                return true;
            default:
                logger.error(`Unknown payment gateway: ${gateway}`);
                return false;
        }
    } catch (error) {
        logger.error('Refund error:', error);
        return false;
    }
};

const refundElsom = async (transactionId: string, amount: number): Promise<boolean> => {
    try {
        const response = await axios.post('https://api.elsom.kg/api/v1/refund', {
            transaction_id: transactionId,
            amount: amount,
        }, {
            headers: {
                'Authorization': `Bearer ${config.payment.elsom.apiKey}`,
            },
        });

        return response.data.status === 'success';
    } catch (error) {
        logger.error('ELSOM refund error:', error);
        return false;
    }
};

const refundOMoney = async (transactionId: string, amount: number): Promise<boolean> => {
    try {
        const response = await axios.post('https://api.o.kg/payment/refund', {
            transaction_id: transactionId,
            amount: amount,
        }, {
            headers: {
                'X-API-Key': config.payment.oMoney.apiKey,
                'X-API-Secret': config.payment.oMoney.secret,
            },
        });

        return response.data.success;
    } catch (error) {
        logger.error('O! Money refund error:', error);
        return false;
    }
};

const refundMegaPay = async (transactionId: string, amount: number): Promise<boolean> => {
    try {
        const response = await axios.post('https://api.megapay.kg/v2/refund', {
            payment_id: transactionId,
            amount: amount,
        }, {
            headers: {
                'Authorization': config.payment.megaPay.secret,
            },
        });

        return response.data.status === 'refunded';
    } catch (error) {
        logger.error('MegaPay refund error:', error);
        return false;
    }
};

const refundStripe = async (transactionId: string, amount: number): Promise<boolean> => {
    if (!stripe) return false;

    try {
        const refund = await stripe.refunds.create({
            payment_intent: transactionId,
            amount: Math.round(amount * 100),
        });

        return refund.status === 'succeeded';
    } catch (error) {
        logger.error('Stripe refund error:', error);
        return false;
    }
};

export const verifyPayment = async (transactionId: string, gateway: string): Promise<boolean> => {
    try {
        switch (gateway) {
            case 'stripe':
                if (!stripe) return false;
                const paymentIntent = await stripe.paymentIntents.retrieve(transactionId);
                return paymentIntent.status === 'succeeded';
            default:
                return true;
        }
    } catch (error) {
        logger.error('Payment verification error:', error);
        return false;
    }
};