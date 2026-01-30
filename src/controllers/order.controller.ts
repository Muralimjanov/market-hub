import { Request, Response, NextFunction } from 'express';
import * as orderService from '../services/order.service';

export const createOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;

        const orderData = {
            buyer_id: userId,
            seller_id: req.body.seller_id,
            items: req.body.items,
            delivery_address: req.body.delivery_address,
            delivery_latitude: req.body.delivery_latitude,
            delivery_longitude: req.body.delivery_longitude,
            buyer_phone: req.body.buyer_phone,
            buyer_name: req.body.buyer_name,
            payment_method: req.body.payment_method,
            notes: req.body.notes,
        };
        const order = await orderService.createOrder(orderData);
        res.status(201).json({
            success: true,
            message: 'Order created successfully',
            data: { order },
        });
    } catch (error) {
        next(error);
    }
};

export const getOrderById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const orderId = parseInt(req.params.id);
        const userId = req.user!.id;
        const order = await orderService.getOrderById(orderId, userId);
        res.json({
            success: true,
            data: { order },
        });
    } catch (error) {
        next(error);
    }
};

export const getUserOrders = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const userType = req.user!.user_type;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;
        const result = await orderService.getUserOrders(userId, userType, page, limit);
        res.json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const trackOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const orderId = parseInt(req.params.id);
        const userId = req.user!.id;
        const order = await orderService.getOrderById(orderId, userId);
        res.json({
            success: true,
            data: {
                order_id: order.id,
                order_number: order.order_number,
                status: order.status,
                created_at: order.created_at,
                accepted_at: order.accepted_at,
                ready_at: order.ready_at,
                picked_up_at: order.picked_up_at,
                delivered_at: order.delivered_at,
                estimated_delivery_time: order.estimated_delivery_time,
                courier: order.courier,
            },
        });
    } catch (error) {
        next(error);
    }
};

export const cancelOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const orderId = parseInt(req.params.id);
        const userId = req.user!.id;
        const userType = req.user!.user_type;
        const reason = req.body.reason || 'No reason provided';
        const order = await orderService.cancelOrder(orderId, userId, userType, reason);
        res.json({
            success: true,
            message: 'Order cancelled successfully',
            data: { order },
        });
    } catch (error) {
        next(error);
    }
};

export const confirmDelivery = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const orderId = parseInt(req.params.id);
        const confirmationCode = req.body.confirmation_code;
        const order = await orderService.confirmDelivery(orderId, confirmationCode);
        res.json({
            success: true,
            message: 'Delivery confirmed successfully',
            data: { order },
        });
    } catch (error) {
        next(error);
    }
};

export const openDispute = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const orderId = parseInt(req.params.id);
        const userId = req.user!.id;
        const reason = req.body.reason;
        const order = await orderService.openDispute(orderId, userId, reason);
        res.json({
            success: true,
            message: 'Dispute opened successfully',
            data: { order },
        });
    } catch (error) {
        next(error);
    }
};