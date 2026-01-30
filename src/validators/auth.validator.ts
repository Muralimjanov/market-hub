import { z } from 'zod';
import { USER_TYPES, VEHICLE_TYPES } from '../utils/constants';

export const registerSchema = z.object({
    body: z.object({
        email: z.string().email('Invalid email address'),
        phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number'),
        password: z.string().min(6, 'Password must be at least 6 characters'),
        user_type: z.enum([USER_TYPES.BUYER, USER_TYPES.SELLER, USER_TYPES.COURIER]),
        first_name: z.string().min(1).optional(),
        last_name: z.string().min(1).optional(),
        shop_name: z.string().min(1).optional(),
        market_location: z.string().min(1).optional(),
        vehicle_type: z.enum([
            VEHICLE_TYPES.FOOT,
            VEHICLE_TYPES.BICYCLE,
            VEHICLE_TYPES.MOTORCYCLE,
            VEHICLE_TYPES.CAR,
        ]).optional(),
    }).refine((data) => {
        if (data.user_type === USER_TYPES.SELLER) {
            return data.shop_name && data.market_location;
        }
        return true;
    }, {
        message: 'Sellers must provide shop_name and market_location',
    }).refine((data) => {
        if (data.user_type === USER_TYPES.COURIER) {
            return data.vehicle_type;
        }
        return true;
    }, {
        message: 'Couriers must provide vehicle_type',
    }),
});

export const loginSchema = z.object({
    body: z.object({
        email: z.string().email().optional(),
        phone: z.string().regex(/^\+?[1-9]\d{1,14}$/).optional(),
        password: z.string().min(1, 'Password is required'),
    }).refine((data) => data.email || data.phone, {
        message: 'Either email or phone must be provided',
    }),
});

export const verifyPhoneSchema = z.object({
    body: z.object({
        phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number'),
        code: z.string().length(6, 'Code must be 6 digits'),
    }),
});

export const refreshTokenSchema = z.object({
    body: z.object({
        refreshToken: z.string().min(1, 'Refresh token is required'),
    }),
});

export const forgotPasswordSchema = z.object({
    body: z.object({
        email: z.string().email().optional(),
        phone: z.string().regex(/^\+?[1-9]\d{1,14}$/).optional(),
    }).refine((data) => data.email || data.phone, {
        message: 'Either email or phone must be provided',
    }),
});

export const resetPasswordSchema = z.object({
    body: z.object({
        phone: z.string().regex(/^\+?[1-9]\d{1,14}$/, 'Invalid phone number'),
        code: z.string().length(6, 'Code must be 6 digits'),
        newPassword: z.string().min(6, 'Password must be at least 6 characters'),
    }),
});

export const updateProfileSchema = z.object({
    body: z.object({
        first_name: z.string().min(1).optional(),
        last_name: z.string().min(1).optional(),
        avatar_url: z.string().url().optional(),
    }),
});

export const updateFcmTokenSchema = z.object({
    body: z.object({
        fcmToken: z.string().min(1, 'FCM token is required'),
    }),
});