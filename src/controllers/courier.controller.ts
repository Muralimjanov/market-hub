import { Request, Response, NextFunction } from 'express';
import Courier from '../models/Courier';
import Order from '../models/Order';
import * as orderService from '../services/order.service';
import * as uploadService from '../services/upload.service';
import { NotFoundError } from '../utils/errors';
import { SUCCESS_MESSAGES, ORDER_STATUS } from '../utils/constants';

export const getProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;

        const courier = await Courier.findOne({ where: { user_id: userId } });

        if (!courier) {
            throw new NotFoundError('Courier profile not found');
        }

        res.json({
            success: true,
            data: { courier },
        });
    } catch (error) {
        next(error);
    }
};

export const updateProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;

        const courier = await Courier.findOne({ where: { user_id: userId } });
        if (!courier) throw new NotFoundError('Courier profile not found');

        const updates: any = {};
        if (req.body.vehicle_type) updates.vehicle_type = req.body.vehicle_type;
        if (req.body.license_number) updates.license_number = req.body.license_number;
        if (req.body.bank_account_holder) updates.bank_account_holder = req.body.bank_account_holder;
        if (req.body.bank_account_number) updates.bank_account_number = req.body.bank_account_number;
        if (req.body.bank_name) updates.bank_name = req.body.bank_name;

        await courier.update(updates);

        res.json({
            success: true,
            message: SUCCESS_MESSAGES.UPDATED,
            data: { courier },
        });
    } catch (error) {
        next(error);
    }
};

export const uploadVerificationDocuments = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const files = req.files as { [fieldname: string]: Express.Multer.File[] };

        const courier = await Courier.findOne({ where: { user_id: userId } });
        if (!courier) throw new NotFoundError('Courier profile not found');

        const updates: any = {};

        if (files.passport_front) {
            updates.passport_front_url = await uploadService.uploadDocument(files.passport_front[0], 'verification/couriers');
        }
        if (files.passport_back) {
            updates.passport_back_url = await uploadService.uploadDocument(files.passport_back[0], 'verification/couriers');
        }
        if (files.license_photo) {
            updates.license_photo_url = await uploadService.uploadDocument(files.license_photo[0], 'verification/couriers');
        }
        if (files.vehicle_photo) {
            updates.vehicle_photo_url = await uploadService.uploadDocument(files.vehicle_photo[0], 'verification/couriers');
        }

        updates.documents_verified = false;
        updates.verification_status = 'pending';

        await courier.update(updates);

        res.json({
            success: true,
            message: 'Documents uploaded successfully',
            data: { courier },
        });
    } catch (error) {
        next(error);
    }
};

export const toggleOnlineStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const { is_online } = req.body;

        const courier = await Courier.findOne({ where: { user_id: userId } });
        if (!courier) throw new NotFoundError('Courier profile not found');

        await courier.update({ is_online });

        res.json({
            success: true,
            message: is_online ? 'You are now online' : 'You are now offline',
            data: { courier },
        });
    } catch (error) {
        next(error);
    }
};

export const updateLocation = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const { latitude, longitude } = req.body;

        const courier = await Courier.findOne({ where: { user_id: userId } });
        if (!courier) throw new NotFoundError('Courier profile not found');

        await courier.update({
            current_latitude: latitude,
            current_longitude: longitude,
            last_location_update: new Date(),
        });

        res.json({
            success: true,
            message: 'Location updated',
        });
    } catch (error) {
        next(error);
    }
};

export const getAvailableOrders = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const courier = await Courier.findOne({ where: { user_id: userId } });
        if (!courier) throw new NotFoundError('Courier profile not found');

        const latitude = req.query.latitude ? parseFloat(req.query.latitude as string) : undefined;
        const longitude = req.query.longitude ? parseFloat(req.query.longitude as string) : undefined;

        const orders = await orderService.getAvailableOrders(courier.id, latitude, longitude);

        res.json({
            success: true,
            data: { orders },
        });
    } catch (error) {
        next(error);
    }
};

export const acceptOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const orderId = parseInt(req.params.id);

        const courier = await Courier.findOne({ where: { user_id: userId } });
        if (!courier) throw new NotFoundError('Courier profile not found');

        const order = await orderService.assignCourier(orderId, courier.id);

        res.json({
            success: true,
            message: 'Order accepted',
            data: { order },
        });
    } catch (error) {
        next(error);
    }
};

export const updateOrderStatus = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const orderId = parseInt(req.params.id);
        const { status } = req.body;

        const courier = await Courier.findOne({ where: { user_id: userId } });
        if (!courier) throw new NotFoundError('Courier profile not found');

        let order;

        switch (status) {
            case ORDER_STATUS.PICKED_UP:
                order = await orderService.markOrderPickedUp(orderId, courier.id);
                break;
            case ORDER_STATUS.IN_TRANSIT:
                order = await orderService.markOrderInTransit(orderId, courier.id);
                break;
            default:
                throw new NotFoundError('Invalid status');
        }

        res.json({
            success: true,
            message: 'Order status updated',
            data: { order },
        });
    } catch (error) {
        next(error);
    }
};

export const getActiveDeliveries = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const courier = await Courier.findOne({ where: { user_id: userId } });
        if (!courier) throw new NotFoundError('Courier profile not found');

        const orders = await Order.findAll({
            where: {
                courier_id: courier.id,
                status: [ORDER_STATUS.COURIER_ASSIGNED, ORDER_STATUS.PICKED_UP, ORDER_STATUS.IN_TRANSIT],
            },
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

export const getEarnings = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const courier = await Courier.findOne({ where: { user_id: userId } });
        if (!courier) throw new NotFoundError('Courier profile not found');

        const completedOrders = await Order.findAll({
            where: {
                courier_id: courier.id,
                status: ORDER_STATUS.DELIVERED,
            },
            attributes: ['id', 'order_number', 'delivery_fee', 'courier_commission', 'delivered_at'],
            order: [['delivered_at', 'DESC']],
            limit: 50,
        });

        res.json({
            success: true,
            data: {
                balance: courier.earnings_balance,
                total_earnings: courier.total_earnings,
                total_deliveries: courier.total_deliveries,
                completed_deliveries: courier.completed_deliveries,
                rating: courier.rating,
                recent_deliveries: completedOrders,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const requestWithdrawal = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const { amount } = req.body;

        const courier = await Courier.findOne({ where: { user_id: userId } });
        if (!courier) throw new NotFoundError('Courier profile not found');

        if (amount > parseFloat(courier.earnings_balance.toString())) {
            throw new NotFoundError('Insufficient balance');
        }

        // TODO: Create withdrawal request and process

        res.json({
            success: true,
            message: 'Withdrawal request submitted',
        });
    } catch (error) {
        next(error);
    }
};