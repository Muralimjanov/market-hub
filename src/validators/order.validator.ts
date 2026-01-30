import { z } from 'zod';
import { PAYMENT_METHODS } from '../utils/constants';

export const createOrderSchema = z.object({
    body: z.object({
        seller_id: z.number().int().positive(),
        items: z.array(z.object({
            product_id: z.number().int().positive(),
            quantity: z.number().int().min(1),
            size: z.string().optional(),
            color: z.string().optional(),
        })).min(1, 'At least one item required'),
        delivery_address: z.string().min(10, 'Delivery address required'),
        delivery_latitude: z.number().min(-90).max(90).optional(),
        delivery_longitude: z.number().min(-180).max(180).optional(),
        buyer_phone: z.string().regex(/^\+?[1-9]\d{1,14}$/),
        buyer_name: z.string().min(2),
        payment_method: z.enum([
            PAYMENT_METHODS.ELSOM,
            PAYMENT_METHODS.O_MONEY,
            PAYMENT_METHODS.MEGAPAY,
            PAYMENT_METHODS.BANK_CARD,
            PAYMENT_METHODS.CASH,
        ]),
        notes: z.string().max(500).optional(),
    }),
});

export const confirmDeliverySchema = z.object({
    body: z.object({
        confirmation_code: z.string().length(6, 'Invalid confirmation code'),
    }),
});

export const cancelOrderSchema = z.object({
    body: z.object({
        reason: z.string().min(10, 'Reason must be at least 10 characters').max(500),
    }),
});

export const openDisputeSchema = z.object({
    body: z.object({
        reason: z.string().min(20, 'Please provide detailed reason (min 20 characters)').max(1000),
    }),
});