import { Request, Response, NextFunction } from 'express';
import Seller from '../models/Seller';
import Courier from '../models/Courier';
import Order from '../models/Order';
import User from '../models/User';
import Product from '../models/Product';
import * as escrowService from '../services/escrow.service';
import * as notificationService from '../services/notification.service';
import { NotFoundError, BadRequestError } from '../utils/errors';
import { VERIFICATION_STATUS, ORDER_STATUS } from '../utils/constants';

export const getPendingSellers = async (_req: Request, res: Response, next: NextFunction) => {
    try {
        const sellers = await Seller.findAll({
            where: { verification_status: VERIFICATION_STATUS.PENDING },
            include: [{ model: User, as: 'user', attributes: ['id', 'email', 'phone', 'first_name', 'last_name'] }],
            order: [['created_at', 'ASC']],
        });

        res.json({
            success: true,
            data: { sellers },
        });
    } catch (error) {
        next(error);
    }
};

export const verifySeller = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const sellerId = parseInt(req.params.id);
        const { approved, rejection_reason } = req.body;

        const seller = await Seller.findByPk(sellerId);
        if (!seller) throw new NotFoundError('Seller not found');

        await seller.update({
            verification_status: approved ? VERIFICATION_STATUS.APPROVED : VERIFICATION_STATUS.REJECTED,
            is_approved: approved,
            documents_verified: approved,
            rejection_reason: approved ? null : rejection_reason,
        });

        // Send notification
        await notificationService.sendVerificationNotification(seller.user_id, approved);

        res.json({
            success: true,
            message: approved ? 'Seller approved' : 'Seller rejected',
            data: { seller },
        });
    } catch (error) {
        next(error);
    }
};

export const getPendingCouriers = async (_req: Request, res: Response, next: NextFunction) => {
    try {
        const couriers = await Courier.findAll({
            where: { verification_status: VERIFICATION_STATUS.PENDING },
            include: [{ model: User, as: 'user', attributes: ['id', 'email', 'phone', 'first_name', 'last_name'] }],
            order: [['created_at', 'ASC']],
        });

        res.json({
            success: true,
            data: { couriers },
        });
    } catch (error) {
        next(error);
    }
};

export const verifyCourier = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const courierId = parseInt(req.params.id);
        const { approved, rejection_reason } = req.body;

        const courier = await Courier.findByPk(courierId);
        if (!courier) throw new NotFoundError('Courier not found');

        await courier.update({
            verification_status: approved ? VERIFICATION_STATUS.APPROVED : VERIFICATION_STATUS.REJECTED,
            is_approved: approved,
            documents_verified: approved,
            rejection_reason: approved ? null : rejection_reason,
        });

        // Send notification
        await notificationService.sendVerificationNotification(courier.user_id, approved);

        res.json({
            success: true,
            message: approved ? 'Courier approved' : 'Courier rejected',
            data: { courier },
        });
    } catch (error) {
        next(error);
    }
};

export const getDisputedOrders = async (_req: Request, res: Response, next: NextFunction) => {
    try {
        const orders = await Order.findAll({
            where: {
                status: ORDER_STATUS.DISPUTED,
                dispute_opened: true,
            },
            include: [
                { model: User, as: 'buyer', attributes: ['id', 'first_name', 'last_name', 'phone', 'email'] },
                { model: Seller, as: 'seller', attributes: ['id', 'shop_name', 'user_id'] },
            ],
            order: [['created_at', 'DESC']],
        });

        res.json({
            success: true,
            data: { orders },
        });
    } catch (error) {
        next(error);
    }
};

export const resolveDispute = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const orderId = parseInt(req.params.id);
        const { resolution, admin_notes } = req.body;

        if (!['release', 'refund'].includes(resolution)) {
            throw new BadRequestError('Invalid resolution. Must be "release" or "refund"');
        }

        const order = await escrowService.handleDisputeResolution(orderId, resolution, admin_notes);

        res.json({
            success: true,
            message: `Dispute resolved: ${resolution}`,
            data: { order },
        });
    } catch (error) {
        next(error);
    }
};

export const getStatistics = async (_req: Request, res: Response, next: NextFunction) => {
    try {
        const [
            totalUsers,
            totalSellers,
            totalCouriers,
            pendingSellers,
            pendingCouriers,
            totalOrders,
            pendingOrders,
            completedOrders,
            disputedOrders,
            totalProducts,
            activeProducts,
        ] = await Promise.all([
            User.count(),
            Seller.count(),
            Courier.count(),
            Seller.count({ where: { verification_status: VERIFICATION_STATUS.PENDING } }),
            Courier.count({ where: { verification_status: VERIFICATION_STATUS.PENDING } }),
            Order.count(),
            Order.count({ where: { status: ORDER_STATUS.PENDING } }),
            Order.count({ where: { status: ORDER_STATUS.DELIVERED } }),
            Order.count({ where: { dispute_opened: true } }),
            Product.count(),
            Product.count({ where: { is_active: true } }),
        ]);

        res.json({
            success: true,
            data: {
                users: {
                    total: totalUsers,
                    sellers: totalSellers,
                    couriers: totalCouriers,
                },
                verification: {
                    pending_sellers: pendingSellers,
                    pending_couriers: pendingCouriers,
                },
                orders: {
                    total: totalOrders,
                    pending: pendingOrders,
                    completed: completedOrders,
                    disputed: disputedOrders,
                },
                products: {
                    total: totalProducts,
                    active: activeProducts,
                },
            },
        });
    } catch (error) {
        next(error);
    }
};

export const getUsers = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;
        const offset = (page - 1) * limit;

        const { rows: users, count: total } = await User.findAndCountAll({
            attributes: ['id', 'email', 'phone', 'first_name', 'last_name', 'user_type', 'is_verified', 'is_active', 'created_at'],
            order: [['created_at', 'DESC']],
            limit,
            offset,
        });

        res.json({
            success: true,
            data: {
                users,
                pagination: {
                    total,
                    page,
                    pages: Math.ceil(total / limit),
                    limit,
                },
            },
        });
    } catch (error) {
        next(error);
    }
};

export const toggleUserStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = parseInt(req.params.id);
        const { is_active } = req.body;

        const user = await User.findByPk(userId);
        if (!user) throw new NotFoundError('User not found');

        await user.update({ is_active });

        res.json({
            success: true,
            message: is_active ? 'User activated' : 'User deactivated',
            data: { user },
        });
    } catch (error) {
        next(error);
    }
};