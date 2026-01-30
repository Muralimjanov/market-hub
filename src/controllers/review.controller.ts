import { Request, Response, NextFunction } from 'express';
import * as reviewService from '../services/review.service';
export const createReview = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = req.user!.id;

        const reviewData = {
            order_id: req.body.order_id,
            reviewer_id: userId,
            reviewee_id: req.body.reviewee_id,
            reviewee_type: req.body.reviewee_type,
            rating: req.body.rating,
            comment: req.body.comment,
            images: req.body.images,
        };

        const review = await reviewService.createReview(reviewData);

        res.status(201).json({
            success: true,
            message: 'Review created successfully',
            data: { review },
        });
    } catch (error) {
        next(error);
    }
};

export const getReviewsForUser = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const userId = parseInt(req.params.userId);
        const userType = req.query.type as 'seller' | 'courier' | 'buyer';
        const page = parseInt(req.query.page as string) || 1;
        const limit = parseInt(req.query.limit as string) || 20;

        const result = await reviewService.getReviewsForUser(userId, userType, page, limit);

        res.json({
            success: true,
            data: result,
        });
    } catch (error) {
        next(error);
    }
};

export const getReviewById = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const reviewId = parseInt(req.params.id);
        const review = await reviewService.getReviewById(reviewId);

        res.json({
            success: true,
            data: { review },
        });
    } catch (error) {
        next(error);
    }
};