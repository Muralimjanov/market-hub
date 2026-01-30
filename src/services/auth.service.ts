import User from '../models/User';
import Seller from '../models/Seller';
import Courier from '../models/Courier';
import * as tokenService from './token.service';
import * as smsService from './sms.service';
import { UnauthorizedError, BadRequestError, NotFoundError, ConflictError } from '../utils/errors';
import { ERROR_MESSAGES, USER_TYPES } from '../utils/constants';

interface RegisterData {
    email: string;
    phone: string;
    password: string;
    user_type: string;
    first_name?: string;
    last_name?: string;
    shop_name?: string;
    market_location?: string;
    vehicle_type?: string;
}

interface LoginData {
    email?: string;
    phone?: string;
    password: string;
}

export const register = async (data: RegisterData) => {
    const { email, phone, password, user_type, first_name, last_name } = data;

    const existingUser = await User.findOne({
        where: {
            email,
        },
    });

    if (existingUser) {
        throw new ConflictError('Email already registered');
    }

    const existingPhone = await User.findOne({
        where: {
            phone,
        },
    });

    if (existingPhone) {
        throw new ConflictError('Phone number already registered');
    }

    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationCodeExpires = new Date(Date.now() + 10 * 60 * 1000); // 10 min

    const user = await User.create({
        email,
        phone,
        password_hash: password,
        user_type: user_type as any,
        first_name: first_name || null,
        last_name: last_name || null,
        verification_code: verificationCode,
        verification_code_expires: verificationCodeExpires,
    });

    if (user_type === USER_TYPES.SELLER && data.shop_name && data.market_location) {
        await Seller.create({
            user_id: user.id,
            shop_name: data.shop_name,
            market_location: data.market_location,
        });
    }

    if (user_type === USER_TYPES.COURIER && data.vehicle_type) {
        await Courier.create({
            user_id: user.id,
            vehicle_type: data.vehicle_type as any,
        });
    }

    await smsService.sendVerificationCode(phone, verificationCode);

    const tokens = tokenService.generateTokens({
        id: user.id,
        email: user.email,
        phone: user.phone,
        user_type: user.user_type,
    });

    await user.update({ refresh_token: tokens.refreshToken });

    return {
        user: user.toJSON(),
        tokens,
        message: 'Verification code sent to your phone',
    };
};

export const login = async ({ email, phone, password }: LoginData) => {
    const user = await User.findOne({
        where: email ? { email } : { phone },
        include: [
            { model: Seller, as: 'seller' },
            { model: Courier, as: 'courier' },
        ],
    });

    if (!user) {
        throw new UnauthorizedError(ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    if (!user.is_active) {
        throw new UnauthorizedError('Account is disabled');
    }

    const isPasswordValid = await user.comparePassword(password);
    if (!isPasswordValid) {
        throw new UnauthorizedError(ERROR_MESSAGES.INVALID_CREDENTIALS);
    }

    const tokens = tokenService.generateTokens({
        id: user.id,
        email: user.email,
        phone: user.phone,
        user_type: user.user_type,
    });

    await user.update({
        refresh_token: tokens.refreshToken,
        last_login: new Date(),
    });

    return {
        user: user.toJSON(),
        tokens,
    };
};

export const verifyPhone = async (phone: string, code: string) => {
    const user = await User.findOne({ where: { phone } });

    if (!user) {
        throw new NotFoundError('User not found');
    }

    if (user.phone_verified) {
        throw new BadRequestError('Phone already verified');
    }

    if (!user.verification_code || user.verification_code !== code) {
        throw new BadRequestError('Invalid verification code');
    }

    if (user.verification_code_expires && user.verification_code_expires < new Date()) {
        throw new BadRequestError('Verification code expired');
    }

    await user.update({
        phone_verified: true,
        is_verified: true,
        verification_code: null,
        verification_code_expires: null,
    });

    return {
        message: 'Phone verified successfully',
    };
};

export const resendVerificationCode = async (phone: string) => {
    const user = await User.findOne({ where: { phone } });

    if (!user) {
        throw new NotFoundError('User not found');
    }

    if (user.phone_verified) {
        throw new BadRequestError('Phone already verified');
    }

    const verificationCode = Math.floor(100000 + Math.random() * 900000).toString();
    const verificationCodeExpires = new Date(Date.now() + 10 * 60 * 1000);

    await user.update({
        verification_code: verificationCode,
        verification_code_expires: verificationCodeExpires,
    });

    await smsService.sendVerificationCode(phone, verificationCode);

    return {
        message: 'Verification code sent',
    };
};

export const refreshAccessToken = async (refreshToken: string) => {
    const payload = tokenService.verifyRefreshToken(refreshToken);

    const user = await User.findByPk(payload.id);

    if (!user || user.refresh_token !== refreshToken) {
        throw new UnauthorizedError('Invalid refresh token');
    }

    const tokens = tokenService.generateTokens({
        id: user.id,
        email: user.email,
        phone: user.phone,
        user_type: user.user_type,
    });

    await user.update({ refresh_token: tokens.refreshToken });

    return tokens;
};

export const logout = async (userId: number) => {
    const user = await User.findByPk(userId);

    if (!user) {
        throw new NotFoundError('User not found');
    }

    await user.update({ refresh_token: null });

    return {
        message: 'Logged out successfully',
    };
};

export const forgotPassword = async ({ email, phone }: { email?: string; phone?: string }) => {
    const user = await User.findOne({
        where: email ? { email } : { phone: phone! },
    });

    if (!user) {
        return { message: 'If the account exists, a reset code has been sent' };
    }

    const resetCode = Math.floor(100000 + Math.random() * 900000).toString();
    const resetCodeExpires = new Date(Date.now() + 15 * 60 * 1000);
    await user.update({
        verification_code: resetCode,
        verification_code_expires: resetCodeExpires,
    });

    await smsService.sendPasswordResetCode(user.phone, resetCode);

    return {
        message: 'Password reset code sent to your phone',
    };
};

export const resetPassword = async (phone: string, code: string, newPassword: string) => {
    const user = await User.findOne({ where: { phone } });

    if (!user) {
        throw new NotFoundError('User not found');
    }

    if (!user.verification_code || user.verification_code !== code) {
        throw new BadRequestError('Invalid reset code');
    }

    if (user.verification_code_expires && user.verification_code_expires < new Date()) {
        throw new BadRequestError('Reset code expired');
    }

    await user.update({
        password_hash: newPassword,
        verification_code: null,
        verification_code_expires: null,
    });

    return {
        message: 'Password reset successfully',
    };
};

export const getUserById = async (userId: number) => {
    const user = await User.findByPk(userId, {
        include: [
            { model: Seller, as: 'seller' },
            { model: Courier, as: 'courier' },
        ],
    });

    if (!user) {
        throw new NotFoundError('User not found');
    }

    return user.toJSON();
};

export const updateProfile = async (userId: number, updates: Partial<RegisterData>) => {
    const user = await User.findByPk(userId);

    if (!user) {
        throw new NotFoundError('User not found');
    }

    const allowedUpdates = ['first_name', 'last_name', 'avatar_url'];
    const filteredUpdates: any = {};

    Object.keys(updates).forEach((key) => {
        if (allowedUpdates.includes(key)) {
            filteredUpdates[key] = (updates as any)[key];
        }
    });

    await user.update(filteredUpdates);

    return user.toJSON();
};

export const updateFcmToken = async (userId: number, fcmToken: string) => {
    const user = await User.findByPk(userId);

    if (!user) {
        throw new NotFoundError('User not found');
    }

    await user.update({ fcm_token: fcmToken });

    return {
        message: 'FCM token updated',
    };
};