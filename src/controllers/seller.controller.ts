import { Request, Response, NextFunction } from 'express';
import Seller from '../models/Seller';
import Product from '../models/Product';
import Order from '../models/Order';
import * as productService from '../services/product.service';
import * as orderService from '../services/order.service';
import * as uploadService from '../services/upload.service';
import { NotFoundError } from '../utils/errors';
import { SUCCESS_MESSAGES, ORDER_STATUS } from '../utils/constants';

export const getProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;

        const seller = await Seller.findOne({
            where: { user_id: userId },
        });

        if (!seller) {
            throw new NotFoundError('Seller profile not found');
        }

        res.json({
            success: true,
            data: { seller },
        });
    } catch (error) {
        next(error);
    }
};

export const updateProfile = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;

        const seller = await Seller.findOne({ where: { user_id: userId } });
        if (!seller) throw new NotFoundError('Seller profile not found');

        const updates: any = {};
        if (req.body.shop_name) updates.shop_name = req.body.shop_name;
        if (req.body.description) updates.description = req.body.description;
        if (req.body.market_location) updates.market_location = req.body.market_location;
        if (req.body.container_number) updates.container_number = req.body.container_number;
        if (req.body.working_hours) updates.working_hours = req.body.working_hours;
        if (req.body.contact_phone) updates.contact_phone = req.body.contact_phone;
        if (req.body.bank_account_holder) updates.bank_account_holder = req.body.bank_account_holder;
        if (req.body.bank_account_number) updates.bank_account_number = req.body.bank_account_number;
        if (req.body.bank_name) updates.bank_name = req.body.bank_name;

        await seller.update(updates);

        res.json({
            success: true,
            message: SUCCESS_MESSAGES.UPDATED,
            data: { seller },
        });
    } catch (error) {
        next(error);
    }
};

export const uploadVerificationDocuments = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const files = req.files as { [fieldname: string]: Express.Multer.File[] };

        const seller = await Seller.findOne({ where: { user_id: userId } });
        if (!seller) throw new NotFoundError('Seller profile not found');

        const updates: any = {};

        if (files.passport_front) {
            updates.passport_front_url = await uploadService.uploadDocument(files.passport_front[0], 'verification/sellers');
        }
        if (files.passport_back) {
            updates.passport_back_url = await uploadService.uploadDocument(files.passport_back[0], 'verification/sellers');
        }
        if (files.container_photo) {
            updates.container_photo_url = await uploadService.uploadDocument(files.container_photo[0], 'verification/sellers');
        }

        updates.documents_verified = false;
        updates.verification_status = 'pending';

        await seller.update(updates);

        res.json({
            success: true,
            message: 'Documents uploaded successfully',
            data: { seller },
        });
    } catch (error) {
        next(error);
    }
};

export const getProducts = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const seller = await Seller.findOne({ where: { user_id: userId } });
        if (!seller) throw new NotFoundError('Seller profile not found');

        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;

        const result = await productService.getProducts(page, limit, { seller_id: seller.id });

        res.json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const createProduct = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const seller = await Seller.findOne({ where: { user_id: userId } });
        if (!seller) throw new NotFoundError('Seller profile not found');

        const files = req.files as Express.Multer.File[];
        if (!files || files.length === 0) {
            throw new NotFoundError('At least one product image is required');
        }

        const product = await productService.createProduct(seller.id, req.body, files);

        res.status(201).json({
            success: true,
            message: SUCCESS_MESSAGES.CREATED,
            data: { product },
        });
    } catch (error) {
        next(error);
    }
};

export const updateProduct = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const productId = parseInt(req.params.id);
        const seller = await Seller.findOne({ where: { user_id: userId } });
        if (!seller) throw new NotFoundError('Seller profile not found');

        const files = req.files as Express.Multer.File[];

        const product = await productService.updateProduct(productId, seller.id, req.body, files);

        res.json({
            success: true,
            message: SUCCESS_MESSAGES.UPDATED,
            data: { product },
        });
    } catch (error) {
        next(error);
    }
};

export const deleteProduct = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const productId = parseInt(req.params.id);
        const seller = await Seller.findOne({ where: { user_id: userId } });
        if (!seller) throw new NotFoundError('Seller profile not found');

        await productService.deleteProduct(productId, seller.id);

        res.json({
            success: true,
            message: SUCCESS_MESSAGES.DELETED,
        });
    } catch (error) {
        next(error);
    }
};

export const setSale = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const productId = parseInt(req.params.id);
        const seller = await Seller.findOne({ where: { user_id: userId } });
        if (!seller) throw new NotFoundError('Seller profile not found');

        const product = await productService.setSale(productId, seller.id, req.body);

        res.json({
            success: true,
            message: 'Sale set successfully',
            data: { product },
        });
    } catch (error) {
        next(error);
    }
};

export const removeSale = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const productId = parseInt(req.params.id);
        const seller = await Seller.findOne({ where: { user_id: userId } });
        if (!seller) throw new NotFoundError('Seller profile not found');

        const product = await productService.removeSale(productId, seller.id);

        res.json({
            success: true,
            message: 'Sale removed successfully',
            data: { product },
        });
    } catch (error) {
        next(error);
    }
};

export const getOrders = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;

        const result = await orderService.getUserOrders(userId, 'seller', page, limit);

        res.json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const acceptOrder = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const orderId = parseInt(req.params.id);
        const seller = await Seller.findOne({ where: { user_id: userId } });
        if (!seller) throw new NotFoundError('Seller profile not found');

        const order = await orderService.acceptOrder(orderId, seller.id);

        res.json({
            success: true,
            message: 'Order accepted',
            data: { order },
        });
    } catch (error) {
        next(error);
    }
};

export const markOrderReady = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const orderId = parseInt(req.params.id);
        const seller = await Seller.findOne({ where: { user_id: userId } });
        if (!seller) throw new NotFoundError('Seller profile not found');

        const order = await orderService.markOrderReady(orderId, seller.id);

        res.json({
            success: true,
            message: 'Order marked as ready',
            data: { order },
        });
    } catch (error) {
        next(error);
    }
};

export const getAnalytics = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const seller = await Seller.findOne({ where: { user_id: userId } });
        if (!seller) throw new NotFoundError('Seller profile not found');

        const [
            totalProducts,
            activeProducts,
            totalOrders,
            pendingOrders,
            completedOrders,
            totalRevenue,
        ] = await Promise.all([
            Product.count({ where: { seller_id: seller.id } }),
            Product.count({ where: { seller_id: seller.id, is_active: true } }),
            Order.count({ where: { seller_id: seller.id } }),
            Order.count({ where: { seller_id: seller.id, status: ORDER_STATUS.PENDING } }),
            Order.count({ where: { seller_id: seller.id, status: ORDER_STATUS.DELIVERED } }),
            Order.sum('subtotal', { where: { seller_id: seller.id, status: ORDER_STATUS.DELIVERED } }),
        ]);

        res.json({
            success: true,
            data: {
                products: {
                    total: totalProducts,
                    active: activeProducts,
                },
                orders: {
                    total: totalOrders,
                    pending: pendingOrders,
                    completed: completedOrders,
                },
                revenue: {
                    total: totalRevenue || 0,
                },
                seller: {
                    rating: seller.rating,
                    total_sales: seller.total_sales,
                    total_reviews: seller.total_reviews,
                },
            },
        });
    } catch (error) {
        next(error);
    }
};