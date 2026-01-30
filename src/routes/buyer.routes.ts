import { Router } from 'express';
import * as productController from '../controllers/product.controller';
import * as orderController from '../controllers/order.controller';
import * as reviewController from '../controllers/review.controller';
import { authenticate, requirePhoneVerified } from '../middlewares/auth.middleware';
import { validateRequest } from '../middlewares/validation.middleware';
import { createReviewSchema } from '../validators/review.validator';

const router = Router();

// All buyer routes require authentication
router.use(authenticate);
router.use(requirePhoneVerified);

/**
 * @route   GET /api/v1/buyer/products
 * @desc    Get all products with filters
 * @access  Private
 */
router.get('/products', productController.getProducts);

/**
 * @route   GET /api/v1/buyer/products/search
 * @desc    Search products
 * @access  Private
 */
router.get('/products/search', productController.searchProducts);

/**
 * @route   GET /api/v1/buyer/products/:id
 * @desc    Get product details
 * @access  Private
 */
router.get('/products/:id', productController.getProductById);

/**
 * @route   POST /api/v1/buyer/products/:id/favorite
 * @desc    Toggle favorite
 * @access  Private
 */
router.post('/products/:id/favorite', productController.toggleFavorite);

/**
 * @route   GET /api/v1/buyer/favorites
 * @desc    Get user's favorite products
 * @access  Private
 */
router.get('/favorites', productController.getFavorites);

/**
 * @route   POST /api/v1/buyer/orders
 * @desc    Create new order
 * @access  Private
 */
router.post('/orders', orderController.createOrder);

/**
 * @route   GET /api/v1/buyer/orders
 * @desc    Get user's orders
 * @access  Private
 */
router.get('/orders', orderController.getUserOrders);

/**
 * @route   GET /api/v1/buyer/orders/:id
 * @desc    Get order details
 * @access  Private
 */
router.get('/orders/:id', orderController.getOrderById);

/**
 * @route   GET /api/v1/buyer/orders/:id/track
 * @desc    Track order
 * @access  Private
 */
router.get('/orders/:id/track', orderController.trackOrder);

/**
 * @route   POST /api/v1/buyer/orders/:id/confirm
 * @desc    Confirm delivery
 * @access  Private
 */
router.post('/orders/:id/confirm', orderController.confirmDelivery);

/**
 * @route   POST /api/v1/buyer/orders/:id/cancel
 * @desc    Cancel order
 * @access  Private
 */
router.post('/orders/:id/cancel', orderController.cancelOrder);

/**
 * @route   POST /api/v1/buyer/orders/:id/dispute
 * @desc    Open dispute
 * @access  Private
 */
router.post('/orders/:id/dispute', orderController.openDispute);

/**
 * @route   POST /api/v1/buyer/reviews
 * @desc    Create review
 * @access  Private
 */
router.post('/reviews', validateRequest(createReviewSchema), reviewController.createReview);

/**
 * @route   GET /api/v1/buyer/reviews/user/:userId
 * @desc    Get reviews for a user
 * @access  Private
 */
router.get('/reviews/user/:userId', reviewController.getReviewsForUser);

/**
 * @route   GET /api/v1/buyer/reviews/:id
 * @desc    Get review by ID
 * @access  Private
 */
router.get('/reviews/:id', reviewController.getReviewById);

export default router;