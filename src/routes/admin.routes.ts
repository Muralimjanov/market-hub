import { Router } from 'express';
import * as adminController from '../controllers/admin.controller';
import { authenticate, requireAdmin } from '../middlewares/auth.middleware';

const router = Router();

// All admin routes require authentication and admin role
router.use(authenticate);
router.use(requireAdmin);

/**
 * @route   GET /api/v1/admin/statistics
 * @desc    Get platform statistics
 * @access  Private (Admin)
 */
router.get('/statistics', adminController.getStatistics);

/**
 * @route   GET /api/v1/admin/users
 * @desc    Get all users
 * @access  Private (Admin)
 */
router.get('/users', adminController.getUsers);

/**
 * @route   PUT /api/v1/admin/users/:id/status
 * @desc    Toggle user active status
 * @access  Private (Admin)
 */
router.put('/users/:id/status', adminController.toggleUserStatus);

/**
 * @route   GET /api/v1/admin/sellers/pending
 * @desc    Get pending seller verifications
 * @access  Private (Admin)
 */
router.get('/sellers/pending', adminController.getPendingSellers);

/**
 * @route   PUT /api/v1/admin/sellers/:id/verify
 * @desc    Verify or reject seller
 * @access  Private (Admin)
 */
router.put('/sellers/:id/verify', adminController.verifySeller);

/**
 * @route   GET /api/v1/admin/couriers/pending
 * @desc    Get pending courier verifications
 * @access  Private (Admin)
 */
router.get('/couriers/pending', adminController.getPendingCouriers);

/**
 * @route   PUT /api/v1/admin/couriers/:id/verify
 * @desc    Verify or reject courier
 * @access  Private (Admin)
 */
router.put('/couriers/:id/verify', adminController.verifyCourier);

/**
 * @route   GET /api/v1/admin/orders/disputed
 * @desc    Get disputed orders
 * @access  Private (Admin)
 */
router.get('/orders/disputed', adminController.getDisputedOrders);

/**
 * @route   POST /api/v1/admin/orders/:id/resolve
 * @desc    Resolve dispute
 * @access  Private (Admin)
 */
router.post('/orders/:id/resolve', adminController.resolveDispute);

export default router;