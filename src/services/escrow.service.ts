import EscrowTransaction from '../models/EscrowTransaction';
import Order from '../models/Order';
import Seller from '../models/Seller';
import Courier from '../models/Courier';
import { NotFoundError, BadRequestError } from '../utils/errors';
import { PAYMENT_STATUS } from '../utils/constants';
import * as paymentService from './payment.service';
import config from '../config/env';
import logger from '../utils/logger';

interface CreateEscrowData {
  order_id: number;
  amount: number;
  transaction_id: string;
  payment_gateway: string;
}

export const createEscrow = async (data: CreateEscrowData) => {
  const { order_id, amount, transaction_id, payment_gateway } = data;

  const auto_release_at = new Date();
  auto_release_at.setDate(auto_release_at.getDate() + config.escrow.autoReleaseDays);

  const escrow = await EscrowTransaction.create({
    order_id,
    amount,
    status: 'held',
    held_at: new Date(),
    auto_release_at,
    transaction_id,
    payment_gateway,
  });

  logger.info(`Escrow created for order ${order_id}, amount: ${amount}`);

  return escrow;
};

export const releaseEscrow = async (orderId: number, notes?: string) => {
  const escrow = await EscrowTransaction.findOne({ where: { order_id: orderId } });

  if (!escrow) {
    throw new NotFoundError('Escrow transaction not found');
  }

  if (escrow.status !== 'held') {
    throw new BadRequestError('Escrow already released or refunded');
  }

  const order = await Order.findByPk(orderId);
  if (!order) {
    throw new NotFoundError('Order not found');
  }

  await escrow.update({
    status: 'released',
    released_at: new Date(),
    notes: notes || 'Released after successful delivery',
  });

  await order.update({
    payment_status: PAYMENT_STATUS.COMPLETED,
  });

  const seller = await Seller.findByPk(order.seller_id);
  if (seller) {
    const sellerAmount = order.subtotal - order.seller_commission;
    logger.info(`Released ${sellerAmount} to seller ${seller.id} for order ${orderId}`);
  }

  // Transfer delivery fee to courier (minus commission)
  if (order.courier_id) {
    const courier = await Courier.findByPk(order.courier_id);
    if (courier) {
      const courierAmount = order.delivery_fee - order.courier_commission;
      await courier.increment('earnings_balance', { by: courierAmount });
      await courier.increment('total_earnings', { by: courierAmount });
      logger.info(`Released ${courierAmount} to courier ${courier.id} for order ${orderId}`);
    }
  }

  logger.info(`Escrow released for order ${orderId}`);

  return escrow;
};

export const refundEscrow = async (orderId: number, reason?: string) => {
  const escrow = await EscrowTransaction.findOne({ where: { order_id: orderId } });

  if (!escrow) {
    throw new NotFoundError('Escrow transaction not found');
  }

  if (escrow.status !== 'held') {
    throw new BadRequestError('Escrow already released or refunded');
  }

  const order = await Order.findByPk(orderId);
  if (!order) {
    throw new NotFoundError('Order not found');
  }

  const refunded = await paymentService.refundPayment(
    escrow.transaction_id,
    escrow.payment_gateway,
    parseFloat(escrow.amount.toString())
  );

  if (!refunded) {
    throw new BadRequestError('Refund failed');
  }

  await escrow.update({
    status: 'refunded',
    refunded_at: new Date(),
    notes: reason || 'Order cancelled - refund issued',
  });

  await order.update({
    payment_status: PAYMENT_STATUS.REFUNDED,
  });

  logger.info(`Escrow refunded for order ${orderId}`);

  return escrow;
};

export const getEscrowStatus = async (orderId: number) => {
  const escrow = await EscrowTransaction.findOne({ 
    where: { order_id: orderId },
    include: [{ model: Order, as: 'order' }],
  });

  if (!escrow) {
    throw new NotFoundError('Escrow transaction not found');
  }

  return escrow;
};

export const handleDisputeResolution = async (orderId: number, resolution: 'release' | 'refund', adminNotes: string) => {
  const order = await Order.findByPk(orderId);

  if (!order) {
    throw new NotFoundError('Order not found');
  }

  if (!order.dispute_opened) {
    throw new BadRequestError('No dispute opened for this order');
  }

  await order.update({
    dispute_resolution: adminNotes,
  });

  if (resolution === 'release') {
    await releaseEscrow(orderId, `Dispute resolved in favor of seller: ${adminNotes}`);
  } else {
    await refundEscrow(orderId, `Dispute resolved in favor of buyer: ${adminNotes}`);
  }

  logger.info(`Dispute resolved for order ${orderId}: ${resolution}`);

  return order;
};