import { Request, Response, NextFunction } from 'express';
import * as productService from '../services/product.service';

export const getProducts = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;

        const filters = {
            category: req.query.category as string,
            min_price: req.query.min_price ? parseFloat(req.query.min_price as string) : undefined,
            max_price: req.query.max_price ? parseFloat(req.query.max_price as string) : undefined,
            seller_id: req.query.seller_id ? parseInt(req.query.seller_id as string) : undefined,
            is_on_sale: req.query.is_on_sale === 'true',
            search: req.query.search as string,
        };

        const sort = {
            sort_by: req.query.sort_by as any,
            order: req.query.order as any,
        };

        const result = await productService.getProducts(page, limit, filters, sort);

        res.json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getProductById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const productId = parseInt(req.params.id);
        const userId = req.user?.id;

        const product = await productService.getProductById(productId, userId);

        res.json({
            success: true,
            data: { product },
        });
    } catch (error) {
        next(error);
    }
};

export const searchProducts = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const query = req.query.q as string;
        const page = parseInt(req.query.page as string) || 1;

        const result = await productService.getProducts(page, 20, { search: query });

        res.json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const toggleFavorite = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const productId = parseInt(req.params.id);

        const result = await productService.toggleFavorite(userId, productId);

        res.json({
            success: true,
            data: result,
            message: result.is_favorited ? 'Added to favorites' : 'Removed from favorites',
        });
    } catch (error) {
        next(error);
    }
};

export const getFavorites = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;

        const result = await productService.getFavorites(userId, page, limit);

        res.json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};