import { Router } from 'express';
import * as courierController from '../controllers/courier.controller';
import { authenticate, requireCourier, requireVerifiedCourier } from '../middlewares/auth.middleware';
import { uploadDocuments, handleUploadError } from '../middlewares/upload.middleware';

const router = Router();

router.use(authenticate);
router.use(requireCourier);

router.get('/profile', courierController.getProfile);
router.put('/profile', courierController.updateProfile);
router.post('/verify', uploadDocuments, handleUploadError, courierController.uploadVerificationDocuments);

router.use('/orders', requireVerifiedCourier);
router.post('/online', requireVerifiedCourier, courierController.toggleOnlineStatus);
router.put('/location', requireVerifiedCourier, courierController.updateLocation);
router.get('/orders/available', courierController.getAvailableOrders);
router.get('/orders/active', courierController.getActiveDeliveries);
router.post('/orders/:id/accept', courierController.acceptOrder);
router.put('/orders/:id/status', courierController.updateOrderStatus);
router.get('/earnings', requireVerifiedCourier, courierController.getEarnings);
router.post('/earnings/withdraw', requireVerifiedCourier, courierController.requestWithdrawal);

export default router;