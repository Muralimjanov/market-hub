import { Server, Socket } from 'socket.io';
import * as tokenService from '../services/token.service';
import logger from '../utils/logger';
import chatHandler from './chat.socket';
import orderHandler from './order.socket';
import locationHandler from './location.socket';

interface AuthenticatedSocket extends Socket {
    userId?: number;
    userType?: string;
}

export const initializeSocketIO = (io: Server) => {
    io.use(async (socket: AuthenticatedSocket, next) => {
        try {
            const token = socket.handshake.auth.token || socket.handshake.headers.authorization?.split(' ')[1];

            if (!token) {
                return next(new Error('Authentication error: Token missing'));
            }

            const payload = tokenService.verifyAccessToken(token);
            socket.userId = payload.id;
            socket.userType = payload.user_type;

            logger.info(`Socket authenticated: User ${socket.userId}`);
            next();
        } catch (error) {
            logger.error('Socket authentication error:', error);
            next(new Error('Authentication error: Invalid token'));
        }
    });

    io.on('connection', (socket: AuthenticatedSocket) => {
        logger.info(`Client connected: ${socket.id}, User: ${socket.userId}`);

        if (socket.userId) {
            socket.join(`user:${socket.userId}`);
        }

        chatHandler(io, socket);
        orderHandler(io, socket);
        locationHandler(io, socket);

        socket.on('disconnect', () => {
            logger.info(`Client disconnected: ${socket.id}, User: ${socket.userId}`);
        });

        socket.on('error', (error) => {
            logger.error(`Socket error for ${socket.id}:`, error);
        });
    });

    logger.info('Socket.IO initialized successfully');
};

export const emitToUser = (io: Server, userId: number, event: string, data: any) => {
    io.to(`user:${userId}`).emit(event, data);
};

export const emitToUsers = (io: Server, userIds: number[], event: string, data: any) => {
    userIds.forEach((userId) => {
        io.to(`user:${userId}`).emit(event, data);
    });
};