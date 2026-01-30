import Review from '../models/Review';
import Order from '../models/Order';
import User from '../models/User';
import Seller from '../models/Seller';
import Courier from '../models/Courier';
import { NotFoundError, BadRequestError, ForbiddenError } from '../utils/errors';
import { ORDER_STATUS, PAGINATION } from '../utils/constants';
import * as notificationService from './notification.service';

interface CreateReviewData {
    order_id: number;
    reviewer_id: number;
    reviewee_id: number;
    reviewee_type: 'seller' | 'courier' | 'buyer';
    rating: number;
    comment?: string;
    images?: string[];
}

export const createReview = async (data: CreateReviewData) => {
    const { order_id, reviewer_id, reviewee_id, reviewee_type, rating, comment, images } = data;

    const order = await Order.findByPk(order_id);
    if (!order) {
        throw new NotFoundError('Order not found');
    }

    if (order.status !== ORDER_STATUS.DELIVERED) {
        throw new BadRequestError('Can only review delivered orders');
    }

    const isPartOfOrder =
        order.buyer_id === reviewer_id ||
        (await Seller.findOne({ where: { id: order.seller_id } }))?.user_id === reviewer_id ||
        (order.courier_id && (await Courier.findByPk(order.courier_id))?.user_id === reviewer_id);

    if (!isPartOfOrder) {
        throw new ForbiddenError('You can only review orders you participated in');
    }

    const existingReview = await Review.findOne({
        where: { order_id, reviewer_id, reviewee_id },
    });

    if (existingReview) {
        throw new BadRequestError('You have already reviewed this user for this order');
    }

    const review = await Review.create({
        order_id,
        reviewer_id,
        reviewee_id,
        reviewee_type,
        rating,
        comment,
        images: images || [],
    });

    await updateUserRating(reviewee_id, reviewee_type);

    await notificationService.sendReviewNotification(reviewee_id, reviewer_id, rating);

    return review;
};

export const updateUserRating = async (userId: number, userType: 'seller' | 'courier' | 'buyer') => {
    const reviews = await Review.findAll({
        where: { reviewee_id: userId, reviewee_type: userType },
    });

    if (reviews.length === 0) return;

    const totalRating = reviews.reduce((sum, review) => sum + review.rating, 0);
    const avgRating = totalRating / reviews.length;

    if (userType === 'seller') {
        const seller = await Seller.findOne({ where: { user_id: userId } });
        if (seller) {
            await seller.update({
                rating: avgRating,
                total_reviews: reviews.length,
            });
        }
    } else if (userType === 'courier') {
        const courier = await Courier.findOne({ where: { user_id: userId } });
        if (courier) {
            await courier.update({
                rating: avgRating,
                total_reviews: reviews.length,
            });
        }
    }
};

export const getReviewsForUser = async (
    userId: number,
    userType: 'seller' | 'courier' | 'buyer',
    page: number = 1,
    limit: number = PAGINATION.DEFAULT_LIMIT
) => {
    const offset = (page - 1) * limit;

    const { rows: reviews, count: total } = await Review.findAndCountAll({
        where: { reviewee_id: userId, reviewee_type: userType },
        include: [
            { model: User, as: 'reviewer', attributes: ['id', 'first_name', 'last_name', 'avatar_url'] },
        ],
        order: [['created_at', 'DESC']],
        limit,
        offset,
    });

    return {
        reviews,
        pagination: {
            total,
            page,
            pages: Math.ceil(total / limit),
            limit,
        },
    };
};

export const getReviewById = async (reviewId: number) => {
    const review = await Review.findByPk(reviewId, {
        include: [
            { model: User, as: 'reviewer', attributes: ['id', 'first_name', 'last_name', 'avatar_url'] },
            { model: User, as: 'reviewee', attributes: ['id', 'first_name', 'last_name', 'avatar_url'] },
            { model: Order, as: 'order' },
        ],
    });

    if (!review) {
        throw new NotFoundError('Review not found');
    }

    return review;
};