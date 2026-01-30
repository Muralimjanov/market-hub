import { Server, Socket } from 'socket.io';
import Courier from '../models/Courier';
import Order from '../models/Order';
import { SOCKET_EVENTS, USER_TYPES } from '../utils/constants';
import logger from '../utils/logger';

interface AuthenticatedSocket extends Socket {
    userId?: number;
    userType?: string;
}

export default (io: Server, socket: AuthenticatedSocket) => {
    socket.on(SOCKET_EVENTS.COURIER_LOCATION_UPDATE, async (data: {
        latitude: number;
        longitude: number;
        orderId?: number;
    }) => {
        try {
            if (socket.userType !== USER_TYPES.COURIER) {
                socket.emit('error', { message: 'Only couriers can update location' });
                return;
            }

            const { latitude, longitude, orderId } = data;

            await Courier.update(
                {
                    current_latitude: latitude,
                    current_longitude: longitude,
                    last_location_update: new Date(),
                },
                {
                    where: { user_id: socket.userId },
                }
            );

            if (orderId) {
                const order = await Order.findByPk(orderId);

                if (order && order.courier_id) {
                    const courier = await Courier.findByPk(order.courier_id);

                    if (courier && courier.user_id === socket.userId) {
                        io.to(`user:${order.buyer_id}`).emit(SOCKET_EVENTS.COURIER_LOCATION_UPDATE, {
                            orderId,
                            location: {
                                latitude,
                                longitude,
                            },
                            timestamp: new Date(),
                        });

                        io.to(`order:${orderId}`).emit(SOCKET_EVENTS.COURIER_LOCATION_UPDATE, {
                            orderId,
                            location: {
                                latitude,
                                longitude,
                            },
                            timestamp: new Date(),
                        });
                    }
                }
            }

            logger.debug(`Location updated for courier ${socket.userId}`);
        } catch (error) {
            logger.error('Error updating courier location:', error);
            socket.emit('error', { message: 'Failed to update location' });
        }
    });

    socket.on('courier:go_online', async () => {
        try {
            if (socket.userType !== USER_TYPES.COURIER) {
                return;
            }

            await Courier.update(
                { is_online: true },
                { where: { user_id: socket.userId } }
            );

            logger.info(`Courier ${socket.userId} is now online`);
        } catch (error) {
            logger.error('Error setting courier online:', error);
        }
    });

    socket.on('courier:go_offline', async () => {
        try {
            if (socket.userType !== USER_TYPES.COURIER) {
                return;
            }

            await Courier.update(
                { is_online: false },
                { where: { user_id: socket.userId } }
            );

            logger.info(`Courier ${socket.userId} is now offline`);
        } catch (error) {
            logger.error('Error setting courier offline:', error);
        }
    });

    socket.on('disconnect', async () => {
        if (socket.userType === USER_TYPES.COURIER) {
            try {
                await Courier.update(
                    { is_online: false },
                    { where: { user_id: socket.userId } }
                );
                logger.info(`Courier ${socket.userId} auto-disconnected`);
            } catch (error) {
                logger.error('Error auto-disconnecting courier:', error);
            }
        }
    });
};