import { orderQueue } from './queue';
import Order from '../models/Order';
import EscrowTransaction from '../models/EscrowTransaction';
import Product from '../models/Product';
import OrderItem from '../models/OrderItem';
import { ORDER_STATUS } from '../utils/constants';
import logger from '../utils/logger';
import config from '../config/env';

orderQueue.process('auto-release-escrow', async (job) => {
    const { orderId } = job.data;

    try {
        const order = await Order.findByPk(orderId, {
            include: [{ model: EscrowTransaction, as: 'escrow' }],
        });

        if (!order) {
            logger.warn(`Order ${orderId} not found for escrow release`);
            return { success: false, reason: 'Order not found' };
        }

        if (order.status === ORDER_STATUS.DELIVERED && !order.dispute_opened) {
            const escrow = await EscrowTransaction.findOne({ where: { order_id: orderId } });

            if (escrow && escrow.status === 'held') {
                await escrow.update({
                    status: 'released',
                    released_at: new Date(),
                    notes: 'Auto-released after delivery confirmation period',
                });

                logger.info(`Escrow auto-released for order ${orderId}`);
                return { success: true };
            }
        }

        return { success: false, reason: 'Conditions not met for auto-release' };
    } catch (error) {
        logger.error(`Error auto-releasing escrow for order ${orderId}:`, error);
        throw error;
    }
});

orderQueue.process('cancel-pending-order', async (job) => {
    const { orderId } = job.data;

    try {
        const order = await Order.findByPk(orderId);

        if (!order) {
            return { success: false, reason: 'Order not found' };
        }

        if (order.status === ORDER_STATUS.PENDING) {
            await order.update({
                status: ORDER_STATUS.CANCELLED,
                cancelled_at: new Date(),
                cancellation_reason: 'Автоматически отменен - не принят продавцом',
            });

            const escrow = await EscrowTransaction.findOne({ where: { order_id: orderId } });
            if (escrow && escrow.status === 'held') {
                await escrow.update({
                    status: 'refunded',
                    refunded_at: new Date(),
                    notes: 'Refunded due to order timeout',
                });
            }

            const items = await OrderItem.findAll({ where: { order_id: orderId } });
            for (const item of items) {
                await Product.increment('stock_quantity', {
                    by: item.quantity,
                    where: { id: item.product_id },
                });
            }

            logger.info(`Order ${orderId} auto-cancelled due to timeout`);
            return { success: true };
        }

        return { success: false, reason: 'Order no longer pending' };
    } catch (error) {
        logger.error(`Error cancelling pending order ${orderId}:`, error);
        throw error;
    }
});

export const scheduleEscrowRelease = async (orderId: number) => {
    const delay = config.escrow.autoReleaseDays * 24 * 60 * 60 * 1000;

    await orderQueue.add(
        'auto-release-escrow',
        { orderId },
        {
            delay,
            jobId: `escrow-release-${orderId}`,
            removeOnComplete: true,
        }
    );

    logger.info(`Scheduled escrow release for order ${orderId} in ${config.escrow.autoReleaseDays} days`);
};

export const schedulePendingOrderCancellation = async (orderId: number, delayMinutes: number = 30) => {
    await orderQueue.add(
        'cancel-pending-order',
        { orderId },
        {
            delay: delayMinutes * 60 * 1000,
            jobId: `cancel-pending-${orderId}`,
            removeOnComplete: true,
        }
    );

    logger.info(`Scheduled cancellation for pending order ${orderId} in ${delayMinutes} minutes`);
};

export const cancelScheduledJob = async (jobId: string) => {
    const job = await orderQueue.getJob(jobId);
    if (job) {
        await job.remove();
        logger.info(`Cancelled scheduled job ${jobId}`);
    }
};

logger.info('Order job processor initialized');