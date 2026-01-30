import { z } from 'zod';

export const createReviewSchema = z.object({
    body: z.object({
        order_id: z.number().int().positive(),
        reviewee_id: z.number().int().positive(),
        reviewee_type: z.enum(['seller', 'courier', 'buyer']),
        rating: z.number().int().min(1, 'Rating must be at least 1').max(5, 'Rating must be at most 5'),
        comment: z.string().min(10, 'Comment must be at least 10 characters').max(1000).optional(),
        images: z.array(z.string().url()).max(5, 'Maximum 5 images allowed').optional(),
    }),
});