import Order from '../models/Order';
import OrderItem from '../models/OrderItem';
import Product from '../models/Product';
import Seller from '../models/Seller';
import Courier from '../models/Courier';
import User from '../models/User';
import EscrowTransaction from '../models/EscrowTransaction';
import { NotFoundError, BadRequestError, ForbiddenError } from '../utils/errors';
import { ORDER_STATUS, PAYMENT_STATUS, PAGINATION } from '../utils/constants';
import * as paymentService from './payment.service';
import * as escrowService from './escrow.service';
import * as notificationService from './notification.service';
import * as cacheService from './cache.service';
import { scheduleEscrowRelease, schedulePendingOrderCancellation, cancelScheduledJob } from '../jobs/order.job';
import config from '../config/env';
import { PAYMENT_METHODS } from '../utils/constants';

type PaymentMethod =
    typeof PAYMENT_METHODS[keyof typeof PAYMENT_METHODS];

interface OrderItemInput {
    product_id: number;
    quantity: number;
    size?: string;
    color?: string;
}

interface CreateOrderData {
    buyer_id: number;
    seller_id: number;
    items: OrderItemInput[];
    delivery_address: string;
    delivery_latitude?: number;
    delivery_longitude?: number;
    buyer_phone: string;
    buyer_name: string;
    payment_method: PaymentMethod;
    notes?: string;
}

export const createOrder = async (data: CreateOrderData) => {
    let subtotal = 0;
    const orderItems: any[] = [];

    for (const item of data.items) {
        const product = await Product.findByPk(item.product_id);

        if (!product || !product.is_active) {
            throw new BadRequestError(`Product ${item.product_id} not available`);
        }

        if (product.stock_quantity < item.quantity) {
            throw new BadRequestError(`Insufficient stock for ${product.name}`);
        }

        if (product.seller_id !== data.seller_id) {
            throw new BadRequestError('All products must be from the same seller');
        }

        const itemSubtotal = parseFloat(product.price.toString()) * item.quantity;
        subtotal += itemSubtotal;

        orderItems.push({
            product_id: product.id,
            product_name: product.name,
            product_image: product.images[0] || '',
            price: product.price,
            quantity: item.quantity,
            size: item.size,
            color: item.color,
            subtotal: itemSubtotal,
        });
    }

    const delivery_fee = config.commission.minDeliveryFee;
    const total_amount = subtotal + delivery_fee;
    const seller_commission = (subtotal * config.commission.sellerPercent) / 100;
    const courier_commission = (delivery_fee * config.commission.courierPercent) / 100;

    const order = await Order.create({
        buyer_id: data.buyer_id,
        seller_id: data.seller_id,
        status: ORDER_STATUS.PENDING,
        payment_status: PAYMENT_STATUS.PENDING,
        payment_method: data.payment_method,
        subtotal,
        delivery_fee,
        total_amount,
        seller_commission,
        courier_commission,
        delivery_address: data.delivery_address,
        delivery_latitude: data.delivery_latitude,
        delivery_longitude: data.delivery_longitude,
        buyer_phone: data.buyer_phone,
        buyer_name: data.buyer_name,
        notes: data.notes,
    });

    for (const item of orderItems) {
        await OrderItem.create({
            order_id: order.id,
            ...item,
        });

        await Product.decrement('stock_quantity', {
            by: item.quantity,
            where: { id: item.product_id },
        });
    }

    try {
        const paymentResult = await paymentService.processPayment({
            order_id: order.id,
            amount: total_amount,
            method: data.payment_method,
            buyer_id: data.buyer_id,
        });

        await escrowService.createEscrow({
            order_id: order.id,
            amount: total_amount,
            transaction_id: paymentResult.transaction_id,
            payment_gateway: paymentResult.gateway,
        });

        await order.update({ payment_status: PAYMENT_STATUS.ESCROWED });

        await schedulePendingOrderCancellation(order.id, 30);

        const seller = await Seller.findByPk(data.seller_id);
        if (seller) {
            await notificationService.sendNewOrderNotification(seller.user_id, order.id, order.order_number);
        }

        await cacheService.delPattern('orders:*');

        return await getOrderById(order.id, data.buyer_id);
    } catch (error) {
        await order.destroy();

        for (const item of orderItems) {
            await Product.increment('stock_quantity', {
                by: item.quantity,
                where: { id: item.product_id },
            });
        }

        throw error;
    }
};

export const getOrderById = async (orderId: number, userId?: number) => {
    const order = await Order.findByPk(orderId, {
        include: [
            { model: User, as: 'buyer', attributes: ['id', 'first_name', 'last_name', 'phone', 'avatar_url'] },
            { model: Seller, as: 'seller', attributes: ['id', 'shop_name', 'rating', 'market_location', 'contact_phone'] },
            { model: Courier, as: 'courier', attributes: ['id', 'vehicle_type', 'rating'], include: [{ model: User, as: 'user', attributes: ['first_name', 'last_name', 'phone'] }] },
            { model: OrderItem, as: 'items' },
            { model: EscrowTransaction, as: 'escrow' },
        ],
    });

    if (!order) {
        throw new NotFoundError('Order not found');
    }

    if (userId) {
        const seller = await Seller.findOne({ where: { id: order.seller_id } });
        const courier = order.courier_id ? await Courier.findByPk(order.courier_id) : null;

        const hasAccess =
            order.buyer_id === userId ||
            (seller && seller.user_id === userId) ||
            (courier && courier.user_id === userId);

        if (!hasAccess) {
            throw new ForbiddenError('Access denied to this order');
        }
    }

    return order;
};

export const getUserOrders = async (userId: number, userType: string, page: number = 1, limit: number = PAGINATION.DEFAULT_LIMIT) => {
    const offset = (page - 1) * limit;
    const where: any = {};

    if (userType === 'buyer') {
        where.buyer_id = userId;
    } else if (userType === 'seller') {
        const seller = await Seller.findOne({ where: { user_id: userId } });
        if (!seller) throw new NotFoundError('Seller profile not found');
        where.seller_id = seller.id;
    } else if (userType === 'courier') {
        const courier = await Courier.findOne({ where: { user_id: userId } });
        if (!courier) throw new NotFoundError('Courier profile not found');
        where.courier_id = courier.id;
    }

    const { rows: orders, count: total } = await Order.findAndCountAll({
        where,
        include: [
            { model: User, as: 'buyer', attributes: ['id', 'first_name', 'last_name', 'phone'] },
            { model: Seller, as: 'seller', attributes: ['id', 'shop_name', 'market_location'] },
            { model: Courier, as: 'courier', attributes: ['id', 'vehicle_type'] },
            { model: OrderItem, as: 'items' },
        ],
        order: [['created_at', 'DESC']],
        limit,
        offset,
    });

    return {
        orders,
        pagination: {
            total,
            page,
            pages: Math.ceil(total / limit),
            limit,
        },
    };
};

export const acceptOrder = async (orderId: number, sellerId: number) => {
    const order = await Order.findByPk(orderId);

    if (!order) throw new NotFoundError('Order not found');
    if (order.seller_id !== sellerId) throw new ForbiddenError('Not your order');
    if (order.status !== ORDER_STATUS.PENDING) throw new BadRequestError('Order cannot be accepted in current status');

    await order.update({
        status: ORDER_STATUS.ACCEPTED,
        accepted_at: new Date(),
    });

    // Cancel auto-cancel job
    await cancelScheduledJob(`cancel-pending-${orderId}`);

    // Notify buyer
    await notificationService.sendOrderNotification(order.buyer_id, orderId, ORDER_STATUS.ACCEPTED);

    await cacheService.delPattern('orders:*');

    return order;
};

export const markOrderReady = async (orderId: number, sellerId: number) => {
    const order = await Order.findByPk(orderId);

    if (!order) throw new NotFoundError('Order not found');
    if (order.seller_id !== sellerId) throw new ForbiddenError('Not your order');
    if (order.status !== ORDER_STATUS.ACCEPTED && order.status !== ORDER_STATUS.PREPARING) {
        throw new BadRequestError('Order cannot be marked ready in current status');
    }

    await order.update({
        status: ORDER_STATUS.READY_FOR_PICKUP,
        ready_at: new Date(),
    });

    await notificationService.sendOrderNotification(order.buyer_id, orderId, ORDER_STATUS.READY_FOR_PICKUP);
    await cacheService.delPattern('orders:*');

    return order;
};

export const getAvailableOrders = async (_courierId: number, _latitude?: number, _longitude?: number) => {
    const orders = await Order.findAll({
        where: {
            status: ORDER_STATUS.READY_FOR_PICKUP,
            courier_id: null,
        },
        include: [
            { model: Seller, as: 'seller', attributes: ['id', 'shop_name', 'market_location'] },
            { model: OrderItem, as: 'items', limit: 1 },
        ],
        order: [['created_at', 'ASC']],
        limit: 20,
    });

    // TODO: Filter by distance if coordinates provided
    return orders;
};

export const assignCourier = async (orderId: number, courierId: number) => {
    const order = await Order.findByPk(orderId);
    const courier = await Courier.findByPk(courierId);

    if (!order) throw new NotFoundError('Order not found');
    if (!courier) throw new NotFoundError('Courier not found');
    if (order.status !== ORDER_STATUS.READY_FOR_PICKUP) throw new BadRequestError('Order not ready for pickup');
    if (order.courier_id) throw new BadRequestError('Order already has a courier');

    await order.update({
        courier_id: courierId,
        status: ORDER_STATUS.COURIER_ASSIGNED,
    });

    await notificationService.sendOrderNotification(order.buyer_id, orderId, ORDER_STATUS.COURIER_ASSIGNED);
    await cacheService.delPattern('orders:*');

    return order;
};

export const markOrderPickedUp = async (orderId: number, courierId: number) => {
    const order = await Order.findByPk(orderId);
    if (!order) throw new NotFoundError('Order not found');

    if (!order.courier_id) {
        throw new BadRequestError('Courier not assigned');
    }

    const courier = await Courier.findOne({
        where: { id: order.courier_id },
    });

    if (!courier || courier.id !== courierId) {
        throw new ForbiddenError('Not your delivery');
    }

    if (order.status !== ORDER_STATUS.COURIER_ASSIGNED) {
        throw new BadRequestError('Invalid order status');
    }

    await order.update({
        status: ORDER_STATUS.PICKED_UP,
        picked_up_at: new Date(),
    });

    await notificationService.sendOrderNotification(
        order.buyer_id,
        orderId,
        ORDER_STATUS.PICKED_UP
    );

    await cacheService.delPattern('orders:*');
    return order;
};

export const markOrderInTransit = async (orderId: number, courierId: number) => {
    const order = await Order.findByPk(orderId);
    if (!order) {
        throw new NotFoundError('Order not found');
    }

    if (!order.courier_id) {
        throw new BadRequestError('Courier not assigned');
    }

    const courier = await Courier.findOne({
        where: { id: order.courier_id },
    });

    if (!courier || courier.id !== courierId) {
        throw new ForbiddenError('Not your delivery');
    }

    if (order.status !== ORDER_STATUS.PICKED_UP) {
        throw new BadRequestError('Invalid order status');
    }

    await order.update({
        status: ORDER_STATUS.IN_TRANSIT,
    });

    await notificationService.sendOrderNotification(
        order.buyer_id,
        orderId,
        ORDER_STATUS.IN_TRANSIT
    );

    await cacheService.delPattern('orders:*');

    return order;
};


export const confirmDelivery = async (orderId: number, confirmationCode: string) => {
    const order = await Order.findByPk(orderId);

    if (!order) throw new NotFoundError('Order not found');
    if (order.status !== ORDER_STATUS.IN_TRANSIT) throw new BadRequestError('Order not in transit');
    if (order.confirmation_code !== confirmationCode) throw new BadRequestError('Invalid confirmation code');

    await order.update({
        status: ORDER_STATUS.DELIVERED,
        delivered_at: new Date(),
        confirmed_at: new Date(),
    });

    await scheduleEscrowRelease(orderId);

    await Product.increment('sales_count', {
        where: {
            id: await OrderItem.findAll({ where: { order_id: orderId }, attributes: ['product_id'] }).then(items => items.map(i => i.product_id))
        }
    });

    const courier = await Courier.findByPk(order.courier_id!);
    if (courier) {
        await courier.increment('completed_deliveries');
        await courier.increment('earnings_balance', { by: order.delivery_fee - order.courier_commission });
    }

    await notificationService.sendOrderNotification(order.buyer_id, orderId, ORDER_STATUS.DELIVERED);
    await cacheService.delPattern('orders:*');

    return order;
};

export const cancelOrder = async (orderId: number, userId: number, userType: string, reason: string) => {
    const order = await Order.findByPk(orderId);

    if (!order) throw new NotFoundError('Order not found');

    let canCancel = false;
    if (userType === 'buyer' && order.buyer_id === userId) {
        canCancel = order.status === ORDER_STATUS.PENDING || order.status === ORDER_STATUS.ACCEPTED;
    } else if (userType === 'seller') {
        const seller = await Seller.findOne({ where: { user_id: userId, id: order.seller_id } });
        canCancel = !!seller && order.status === ORDER_STATUS.PENDING;
    }

    if (!canCancel) throw new ForbiddenError('Cannot cancel order in current status');

    await order.update({
        status: ORDER_STATUS.CANCELLED,
        cancelled_at: new Date(),
        cancellation_reason: reason,
    });

    await escrowService.refundEscrow(orderId);

    const items = await OrderItem.findAll({ where: { order_id: orderId } });
    for (const item of items) {
        await Product.increment('stock_quantity', {
            by: item.quantity,
            where: { id: item.product_id },
        });
    }

    await cacheService.delPattern('orders:*');

    return order;
};

export const openDispute = async (orderId: number, userId: number, reason: string) => {
    const order = await Order.findByPk(orderId);

    if (!order) throw new NotFoundError('Order not found');
    if (order.buyer_id !== userId) throw new ForbiddenError('Only buyer can open dispute');
    if (order.status !== ORDER_STATUS.DELIVERED) throw new BadRequestError('Can only dispute delivered orders');
    if (order.dispute_opened) throw new BadRequestError('Dispute already opened');

    const hoursSinceDelivery = (Date.now() - order.delivered_at!.getTime()) / (1000 * 60 * 60);
    if (hoursSinceDelivery > config.escrow.holdPeriodHours) {
        throw new BadRequestError('Dispute period expired');
    }

    await order.update({
        dispute_opened: true,
        dispute_reason: reason,
        status: ORDER_STATUS.DISPUTED,
    });

    await cacheService.delPattern('orders:*');

    return order;
};
