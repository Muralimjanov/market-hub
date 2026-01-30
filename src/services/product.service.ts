import { Op } from 'sequelize';
import Product from '../models/Product';
import Seller from '../models/Seller';
import Favorite from '../models/Favorite';
import { NotFoundError, ForbiddenError } from '../utils/errors';
import { PAGINATION } from '../utils/constants';
import * as cacheService from './cache.service';
import * as uploadService from './upload.service';

interface ProductFilters {
    category?: string;
    min_price?: number;
    max_price?: number;
    seller_id?: number;
    is_on_sale?: boolean;
    search?: string;
}

interface ProductSort {
    sort_by?: 'price' | 'rating' | 'created_at' | 'popularity';
    order?: 'asc' | 'desc';
}

export const getProducts = async (
    page: number = 1,
    limit: number = PAGINATION.DEFAULT_LIMIT,
    filters: ProductFilters = {},
    sort: ProductSort = {}
) => {
    const offset = (page - 1) * limit;
    const cacheKey = cacheService.keys.products(page, JSON.stringify({ filters, sort }));

    const cached = await cacheService.get(cacheKey);
    if (cached) {
        return cached;
    }

    const where: any = { is_active: true };

    if (filters.category) {
        where.category = filters.category;
    }

    if (filters.min_price !== undefined || filters.max_price !== undefined) {
        where.price = {};
        if (filters.min_price !== undefined) {
            where.price[Op.gte] = filters.min_price;
        }
        if (filters.max_price !== undefined) {
            where.price[Op.lte] = filters.max_price;
        }
    }

    if (filters.seller_id) {
        where.seller_id = filters.seller_id;
    }

    if (filters.is_on_sale !== undefined) {
        where.is_on_sale = filters.is_on_sale;
    }

    if (filters.search) {
        where[Op.or] = [
            { name: { [Op.iLike]: `%${filters.search}%` } },
            { description: { [Op.iLike]: `%${filters.search}%` } },
        ];
    }

    let order: any = [];

    if (!filters.is_on_sale) {
        order.push(['is_on_sale', 'DESC']);
        order.push(['sale_priority', 'DESC NULLS LAST']);
    }

    if (sort.sort_by) {
        const sortOrder = sort.order || 'desc';
        order.push([sort.sort_by, sortOrder.toUpperCase()]);
    } else {
        order.push(['created_at', 'DESC']);
    }

    const { rows: products, count: total } = await Product.findAndCountAll({
        where,
        include: [
            {
                model: Seller,
                as: 'seller',
                attributes: ['id', 'shop_name', 'rating', 'market_location'],
            },
        ],
        order,
        limit,
        offset,
    });

    const result = {
        products,
        pagination: {
            total,
            page,
            pages: Math.ceil(total / limit),
            limit,
        },
    };

    await cacheService.set(cacheKey, result);

    return result;
};

export const getProductById = async (productId: number, userId?: number) => {
    const cacheKey = cacheService.keys.product(productId);

    let product = await cacheService.get(cacheKey);

    if (!product) {
        product = await Product.findByPk(productId, {
            include: [
                {
                    model: Seller,
                    as: 'seller',
                    attributes: ['id', 'shop_name', 'rating', 'total_sales', 'market_location'],
                },
            ],
        });

        if (!product) {
            throw new NotFoundError('Product not found');
        }

        await Product.increment('views_count', { where: { id: productId } });

        await cacheService.set(cacheKey, product);
    }

    let is_favorited = false;
    if (userId) {
        const favorite = await Favorite.findOne({
            where: { user_id: userId, product_id: productId },
        });
        is_favorited = !!favorite;
    }

    return {
        ...product,
        is_favorited,
    };
};

export const createProduct = async (sellerId: number, data: any, images: Express.Multer.File[]) => {
    const imageUrls = await uploadService.uploadMultipleImages(images, 'products', {
        width: 1200,
        quality: 85,
    });

    let discount_percentage = 0;
    if (data.old_price && data.old_price > data.price) {
        discount_percentage = Math.round(((data.old_price - data.price) / data.old_price) * 100);
    }

    const product = await Product.create({
        seller_id: sellerId,
        name: data.name,
        description: data.description,
        price: data.price,
        old_price: data.old_price,
        discount_percentage,
        category: data.category,
        subcategory: data.subcategory,
        images: imageUrls,
        sizes: data.sizes || [],
        colors: data.colors || [],
        stock_quantity: data.stock_quantity,
    });

    await cacheService.delPattern('products:*');
    await cacheService.delPattern('category:*');

    return product;
};

export const updateProduct = async (productId: number, sellerId: number, updates: any, newImages?: Express.Multer.File[]) => {
    const product = await Product.findByPk(productId);

    if (!product) {
        throw new NotFoundError('Product not found');
    }

    if (product.seller_id !== sellerId) {
        throw new ForbiddenError('You can only update your own products');
    }

    if (newImages && newImages.length > 0) {
        const newImageUrls = await uploadService.uploadMultipleImages(newImages, 'products');
        updates.images = [...product.images, ...newImageUrls].slice(0, 10);
    }

    if (updates.old_price && updates.price) {
        updates.discount_percentage = Math.round(((updates.old_price - updates.price) / updates.old_price) * 100);
    }

    await product.update(updates);

    await cacheService.del(cacheService.keys.product(productId));
    await cacheService.delPattern('products:*');

    return product;
};

export const deleteProduct = async (productId: number, sellerId: number) => {
    const product = await Product.findByPk(productId);

    if (!product) {
        throw new NotFoundError('Product not found');
    }

    if (product.seller_id !== sellerId) {
        throw new ForbiddenError('You can only delete your own products');
    }

    for (const imageUrl of product.images) {
        await uploadService.deleteFile(imageUrl);
    }

    await product.destroy();

    await cacheService.del(cacheService.keys.product(productId));
    await cacheService.delPattern('products:*');
};

export enum SalePriority {
    LOW = 'low',
    MEDIUM = 'medium',
    HIGH = 'high',
}

export const setSale = async (productId: number, sellerId: number, data: {
    discount_percentage: number;
    old_price?: number;
    sale_priority?: SalePriority;
    sale_ends_at?: Date;
}) => {
    const product = await Product.findByPk(productId);

    if (!product) {
        throw new NotFoundError('Product not found');
    }

    if (product.seller_id !== sellerId) {
        throw new ForbiddenError('You can only update your own products');
    }

    const old_price = data.old_price || product.price;
    const new_price = old_price * (1 - data.discount_percentage / 100);

    await product.update({
        old_price,
        price: new_price,
        discount_percentage: data.discount_percentage,
        is_on_sale: true,
        sale_priority: data.sale_priority,
        sale_ends_at: data.sale_ends_at,
    });

    await cacheService.del(cacheService.keys.product(productId));
    await cacheService.delPattern('products:*');

    return product;
};

export const removeSale = async (productId: number, sellerId: number) => {
    const product = await Product.findByPk(productId);

    if (!product) {
        throw new NotFoundError('Product not found');
    }

    if (product.seller_id !== sellerId) {
        throw new ForbiddenError('You can only update your own products');
    }

    await product.update({
        price: product.old_price || product.price,
        old_price: null,
        discount_percentage: 0,
        is_on_sale: false,
        sale_priority: null,
        sale_ends_at: null,
    });

    await cacheService.del(cacheService.keys.product(productId));
    await cacheService.delPattern('products:*');

    return product;
};

export const toggleFavorite = async (userId: number, productId: number) => {
    const product = await Product.findByPk(productId);

    if (!product) {
        throw new NotFoundError('Product not found');
    }

    const favorite = await Favorite.findOne({
        where: { user_id: userId, product_id: productId },
    });

    if (favorite) {
        await favorite.destroy();
        await Product.decrement('favorites_count', { where: { id: productId } });
        return { is_favorited: false };
    } else {
        await Favorite.create({ user_id: userId, product_id: productId });
        await Product.increment('favorites_count', { where: { id: productId } });
        return { is_favorited: true };
    }
};

export const getFavorites = async (userId: number, page: number = 1, limit: number = 20) => {
    const offset = (page - 1) * limit;

    const { rows: favorites, count: total } = await Favorite.findAndCountAll({
        where: { user_id: userId },
        include: [
            {
                model: Product,
                as: 'product',
                include: [
                    {
                        model: Seller,
                        as: 'seller',
                        attributes: ['id', 'shop_name', 'rating'],
                    },
                ],
            },
        ],
        order: [['created_at', 'DESC']],
        limit,
        offset,
    });

    return {
        products: favorites.map((f) => f.product),
        pagination: {
            total,
            page,
            pages: Math.ceil(total / limit),
            limit,
        },
    };
};