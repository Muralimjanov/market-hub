import { Server, Socket } from 'socket.io';
import { SOCKET_EVENTS } from '../utils/constants';
import logger from '../utils/logger';

interface AuthenticatedSocket extends Socket {
    userId?: number;
    userType?: string;
}

export default (_io: Server, socket: AuthenticatedSocket) => {
    socket.on('order:join', (data: { orderId: number }) => {
        const roomName = `order:${data.orderId}`;
        socket.join(roomName);
        logger.info(`User ${socket.userId} joined order room ${roomName}`);
    });

    socket.on('order:leave', (data: { orderId: number }) => {
        const roomName = `order:${data.orderId}`;
        socket.leave(roomName);
        logger.info(`User ${socket.userId} left order room ${roomName}`);
    });
};

export const emitOrderNew = (io: Server, sellerId: number, order: any) => {
    io.to(`user:${sellerId}`).emit(SOCKET_EVENTS.ORDER_NEW, {
        order,
        message: 'You have a new order!',
    });
    logger.info(`New order notification sent to seller ${sellerId}`);
};

export const emitOrderAccepted = (io: Server, buyerId: number, order: any) => {
    io.to(`user:${buyerId}`).emit(SOCKET_EVENTS.ORDER_ACCEPTED, {
        order,
        message: 'Your order has been accepted by the seller',
    });
    logger.info(`Order accepted notification sent to buyer ${buyerId}`);
};

export const emitOrderStatusChanged = (io: Server, orderId: number, status: string, participants: number[]) => {
    const roomName = `order:${orderId}`;

    io.to(roomName).emit(SOCKET_EVENTS.ORDER_STATUS_CHANGED, {
        orderId,
        status,
        timestamp: new Date(),
    });

    participants.forEach((userId) => {
        io.to(`user:${userId}`).emit(SOCKET_EVENTS.ORDER_STATUS_CHANGED, {
            orderId,
            status,
            timestamp: new Date(),
        });
    });

    logger.info(`Order ${orderId} status changed to ${status}`);
};

export const emitOrderCancelled = (io: Server, orderId: number, participants: number[], reason: string) => {
    participants.forEach((userId) => {
        io.to(`user:${userId}`).emit(SOCKET_EVENTS.ORDER_CANCELLED, {
            orderId,
            reason,
            timestamp: new Date(),
        });
    });

    logger.info(`Order ${orderId} cancelled`);
};

export const emitCourierAssigned = (io: Server, buyerId: number, courierId: number, order: any) => {
    io.to(`user:${buyerId}`).emit(SOCKET_EVENTS.COURIER_ASSIGNED, {
        order,
        courierId,
        message: 'A courier has been assigned to your order',
    });

    io.to(`user:${courierId}`).emit('order:assigned_to_you', {
        order,
        message: 'You have been assigned a new delivery',
    });

    logger.info(`Courier ${courierId} assigned to order ${order.id}`);
};