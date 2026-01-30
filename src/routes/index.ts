import { Router } from 'express';
import authRoutes from './auth.routes';
import buyerRoutes from './buyer.routes';
import sellerRoutes from './seller.routes';
import courierRoutes from './courier.routes';
import adminRoutes from './admin.routes';

const router = Router();

router.use('/auth', authRoutes);
router.use('/buyer', buyerRoutes);
router.use('/seller', sellerRoutes);
router.use('/courier', courierRoutes);
router.use('/admin', adminRoutes);

export default router;