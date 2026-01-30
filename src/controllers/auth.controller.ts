import { Request, Response, NextFunction } from 'express';
import * as authService from '../services/auth.service';
import { SUCCESS_MESSAGES } from '../utils/constants';

export const register = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const result = await authService.register(req.body);

        res.status(201).json({
            success: true,
            message: SUCCESS_MESSAGES.REGISTERED,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const login = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, phone, password } = req.body;
        const result = await authService.login({ email, phone, password });

        res.json({
            success: true,
            message: SUCCESS_MESSAGES.LOGGED_IN,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const verifyPhone = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { phone, code } = req.body;
        const result = await authService.verifyPhone(phone, code);

        res.json({
            success: true,
            message: SUCCESS_MESSAGES.VERIFIED,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const resendCode = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { phone } = req.body;
        await authService.resendVerificationCode(phone);

        res.json({
            success: true,
            message: 'Verification code sent successfully',
        });
    } catch (error) {
        next(error);
    }
};

export const refreshToken = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { refreshToken } = req.body;
        const result = await authService.refreshAccessToken(refreshToken);

        res.json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const logout = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        await authService.logout(userId);

        res.json({
            success: true,
            message: SUCCESS_MESSAGES.LOGGED_OUT,
        });
    } catch (error) {
        next(error);
    }
};

export const forgotPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { email, phone } = req.body;
        await authService.forgotPassword({ email, phone });

        res.json({
            success: true,
            message: 'Password reset code sent successfully',
        });
    } catch (error) {
        next(error);
    }
};

export const resetPassword = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { phone, code, newPassword } = req.body;
        await authService.resetPassword(phone, code, newPassword);

        res.json({
            success: true,
            message: 'Password reset successfully',
        });
    } catch (error) {
        next(error);
    }
};

export const getCurrentUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const user = await authService.getUserById(userId);

        res.json({
            success: true,
            data: { user },
        });
    } catch (error) {
        next(error);
    }
};

export const updateProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const updates = req.body;
        const user = await authService.updateProfile(userId, updates);

        res.json({
            success: true,
            message: SUCCESS_MESSAGES.UPDATED,
            data: { user },
        });
    } catch (error) {
        next(error);
    }
};

export const updateFcmToken = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const { fcmToken } = req.body;
        await authService.updateFcmToken(userId, fcmToken);

        res.json({
            success: true,
            message: 'FCM token updated successfully',
        });
    } catch (error) {
        next(error);
    }
};