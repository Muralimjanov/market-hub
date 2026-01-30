import { Router } from 'express';
import * as sellerController from '../controllers/seller.controller';
import { authenticate, requireSeller, requireVerifiedSeller } from '../middlewares/auth.middleware';
import { uploadDocuments, uploadProductImages, handleUploadError } from '../middlewares/upload.middleware';

const router = Router();

router.use(authenticate);
router.use(requireSeller);

router.get('/profile', sellerController.getProfile);
router.put('/profile', sellerController.updateProfile);
router.post('/verify', uploadDocuments, handleUploadError, sellerController.uploadVerificationDocuments);

router.use('/products', requireVerifiedSeller);
router.get('/products', sellerController.getProducts);
router.post('/products', uploadProductImages, handleUploadError, sellerController.createProduct);
router.put('/products/:id', uploadProductImages, handleUploadError, sellerController.updateProduct);
router.delete('/products/:id', sellerController.deleteProduct);
router.post('/products/:id/sale', sellerController.setSale);
router.delete('/products/:id/sale', sellerController.removeSale);

router.use('/orders', requireVerifiedSeller);
router.get('/orders', sellerController.getOrders);
router.post('/orders/:id/accept', sellerController.acceptOrder);
router.post('/orders/:id/ready', sellerController.markOrderReady);
router.get('/analytics', requireVerifiedSeller, sellerController.getAnalytics);

export default router;