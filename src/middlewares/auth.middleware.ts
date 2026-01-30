import { Request, Response, NextFunction } from 'express';
import * as tokenService from '../services/token.service';
import { UnauthorizedError, ForbiddenError } from '../utils/errors';
import { ERROR_MESSAGES, USER_TYPES } from '../utils/constants';
import User from '../models/User';
import Seller from '../models/Seller';
import Courier from '../models/Courier';

declare global {
    namespace Express {
        interface Request {
            user?: {
                id: number;
                email: string;
                phone: string;
                user_type: string;
            };
        }
    }
}

export const authenticate = async (req: Request, _res: Response, next: NextFunction) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED);
        }

        const token = authHeader.substring(7);
        const payload = tokenService.verifyAccessToken(token);

        const user = await User.findByPk(payload.id);
        if (!user || !user.is_active) {
            throw new UnauthorizedError('User not found or inactive');
        }

        req.user = payload;
        next();
    } catch (error) {
        next(error);
    }
};

export const requireRole = (...roles: string[]) => {
    return (req: Request, _res: Response, next: NextFunction) => {
        if (!req.user) {
            return next(new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED));
        }

        if (!roles.includes(req.user.user_type)) {
            return next(new ForbiddenError(ERROR_MESSAGES.FORBIDDEN));
        }

        next();
    };
};

export const requireBuyer = requireRole(USER_TYPES.BUYER);
export const requireSeller = requireRole(USER_TYPES.SELLER);
export const requireCourier = requireRole(USER_TYPES.COURIER);
export const requireAdmin = requireRole(USER_TYPES.ADMIN);

export const requireVerifiedSeller = async (req: Request, _res: Response, next: NextFunction) => {
    try {
        if (!req.user || req.user.user_type !== USER_TYPES.SELLER) {
            throw new ForbiddenError(ERROR_MESSAGES.FORBIDDEN);
        }

        const seller = await Seller.findOne({ where: { user_id: req.user.id } });

        if (!seller) {
            throw new ForbiddenError('Seller profile not found');
        }

        if (!seller.is_approved) {
            throw new ForbiddenError(ERROR_MESSAGES.SELLER_NOT_APPROVED);
        }

        next();
    } catch (error) {
        next(error);
    }
};

export const requireVerifiedCourier = async (req: Request, _res: Response, next: NextFunction) => {
    try {
        if (!req.user || req.user.user_type !== USER_TYPES.COURIER) {
            throw new ForbiddenError(ERROR_MESSAGES.FORBIDDEN);
        }

        const courier = await Courier.findOne({ where: { user_id: req.user.id } });

        if (!courier) {
            throw new ForbiddenError('Courier profile not found');
        }

        if (!courier.is_approved) {
            throw new ForbiddenError(ERROR_MESSAGES.COURIER_NOT_APPROVED);
        }

        next();
    } catch (error) {
        next(error);
    }
};

export const requirePhoneVerified = async (req: Request, _res: Response, next: NextFunction) => {
    try {
        if (!req.user) {
            throw new UnauthorizedError(ERROR_MESSAGES.UNAUTHORIZED);
        }

        const user = await User.findByPk(req.user.id);

        if (!user || !user.phone_verified) {
            throw new ForbiddenError('Phone number not verified');
        }

        next();
    } catch (error) {
        next(error);
    }
};