import { z } from 'zod';
import { PRODUCT_CATEGORIES, SALE_PRIORITY } from '../utils/constants';

export const createProductSchema = z.object({
    body: z.object({
        name: z.string().min(3, 'Name must be at least 3 characters').max(255),
        description: z.string().min(10).max(5000).optional(),
        price: z.number().positive('Price must be positive'),
        old_price: z.number().positive().optional(),
        category: z.enum([
            PRODUCT_CATEGORIES.CLOTHING,
            PRODUCT_CATEGORIES.ELECTRONICS,
            PRODUCT_CATEGORIES.SHOES,
            PRODUCT_CATEGORIES.ACCESSORIES,
            PRODUCT_CATEGORIES.HOME,
            PRODUCT_CATEGORIES.BEAUTY,
            PRODUCT_CATEGORIES.SPORTS,
            PRODUCT_CATEGORIES.TOYS,
            PRODUCT_CATEGORIES.BOOKS,
            PRODUCT_CATEGORIES.FOOD,
            PRODUCT_CATEGORIES.OTHER,
        ]),
        subcategory: z.string().max(100).optional(),
        sizes: z.array(z.string()).optional(),
        colors: z.array(z.string()).optional(),
        stock_quantity: z.number().int().min(0, 'Stock must be non-negative'),
    }),
});

export const updateProductSchema = z.object({
    body: z.object({
        name: z.string().min(3).max(255).optional(),
        description: z.string().min(10).max(5000).optional(),
        price: z.number().positive().optional(),
        old_price: z.number().positive().optional(),
        category: z.enum([
            PRODUCT_CATEGORIES.CLOTHING,
            PRODUCT_CATEGORIES.ELECTRONICS,
            PRODUCT_CATEGORIES.SHOES,
            PRODUCT_CATEGORIES.ACCESSORIES,
            PRODUCT_CATEGORIES.HOME,
            PRODUCT_CATEGORIES.BEAUTY,
            PRODUCT_CATEGORIES.SPORTS,
            PRODUCT_CATEGORIES.TOYS,
            PRODUCT_CATEGORIES.BOOKS,
            PRODUCT_CATEGORIES.FOOD,
            PRODUCT_CATEGORIES.OTHER,
        ]).optional(),
        subcategory: z.string().max(100).optional(),
        sizes: z.array(z.string()).optional(),
        colors: z.array(z.string()).optional(),
        stock_quantity: z.number().int().min(0).optional(),
        is_active: z.boolean().optional(),
    }),
});

export const setSaleSchema = z.object({
    body: z.object({
        discount_percentage: z.number().int().min(1).max(99),
        old_price: z.number().positive().optional(),
        sale_priority: z.enum([SALE_PRIORITY.LOW, SALE_PRIORITY.MEDIUM, SALE_PRIORITY.HIGH]).optional(),
        sale_ends_at: z.string().datetime().optional(),
    }),
});