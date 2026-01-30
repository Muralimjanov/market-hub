import { Server, Socket } from 'socket.io';
import Chat, { IMessage } from '../models/Chat';
import { SOCKET_EVENTS } from '../utils/constants';
import logger from '../utils/logger';

interface AuthenticatedSocket extends Socket {
    userId?: number;
    userType?: string;
}

export default (io: Server, socket: AuthenticatedSocket) => {
    socket.on('chat:join', async (data: { conversationId: string }) => {
        try {
            const { conversationId } = data;

            const chat = await Chat.findOne({ conversation_id: conversationId });

            if (!chat || !chat.participants.includes(socket.userId!)) {
                socket.emit('error', { message: 'Access denied to this conversation' });
                return;
            }

            socket.join(conversationId);
            logger.info(`User ${socket.userId} joined conversation ${conversationId}`);
        } catch (error) {
            logger.error('Error joining chat:', error);
            socket.emit('error', { message: 'Failed to join conversation' });
        }
    });

    socket.on('chat:leave', (data: { conversationId: string }) => {
        socket.leave(data.conversationId);
        logger.info(`User ${socket.userId} left conversation ${data.conversationId}`);
    });

    // Send message
    socket.on(SOCKET_EVENTS.MESSAGE_NEW, async (data: {
        conversationId: string;
        receiverId: number;
        text: string;
        imageUrl?: string;
    }) => {
        try {
            const { conversationId, receiverId, text, imageUrl } = data;

            let chat = await Chat.findOne({ conversation_id: conversationId });

            if (!chat) {
                chat = await Chat.create({
                    conversation_id: conversationId,
                    participants: [socket.userId!, receiverId],
                    messages: [],
                    last_message: text,
                    last_message_at: new Date(),
                    unread_count: {},
                });
            }

            const message: IMessage = {
                sender_id: socket.userId!,
                text,
                timestamp: new Date(),
                read: false,
                image_url: imageUrl,
            };

            chat.messages.push(message);
            chat.last_message = text;
            chat.last_message_at = new Date();

            const currentUnread = chat.unread_count.get(receiverId.toString()) || 0;
            chat.unread_count.set(receiverId.toString(), currentUnread + 1);

            await chat.save();

            io.to(conversationId).emit(SOCKET_EVENTS.MESSAGE_NEW, {
                conversationId,
                message: {
                    ...message,
                    _id: chat.messages[chat.messages.length - 1]._id,
                },
            });

            io.to(`user:${receiverId}`).emit('chat:new_message_notification', {
                conversationId,
                senderId: socket.userId,
                text,
                timestamp: message.timestamp,
            });

            logger.info(`Message sent from ${socket.userId} to ${receiverId}`);
        } catch (error) {
            logger.error('Error sending message:', error);
            socket.emit('error', { message: 'Failed to send message' });
        }
    });

    socket.on(SOCKET_EVENTS.MESSAGE_READ, async (data: { conversationId: string }) => {
        try {
            const { conversationId } = data;

            const chat = await Chat.findOne({ conversation_id: conversationId });

            if (!chat) {
                socket.emit('error', { message: 'Conversation not found' });
                return;
            }

            chat.messages.forEach((message) => {
                if (message.sender_id !== socket.userId) {
                    message.read = true;
                }
            });

            chat.unread_count.set(socket.userId!.toString(), 0);

            await chat.save();

            const otherParticipants = chat.participants.filter((p) => p !== socket.userId);
            otherParticipants.forEach((participantId) => {
                io.to(`user:${participantId}`).emit(SOCKET_EVENTS.MESSAGE_READ, {
                    conversationId,
                    readBy: socket.userId,
                });
            });

            logger.info(`Messages marked as read by ${socket.userId} in ${conversationId}`);
        } catch (error) {
            logger.error('Error marking messages as read:', error);
            socket.emit('error', { message: 'Failed to mark messages as read' });
        }
    });

    socket.on(SOCKET_EVENTS.TYPING, (data: { conversationId: string; receiverId: number }) => {
        const { conversationId, receiverId } = data;

        io.to(`user:${receiverId}`).emit(SOCKET_EVENTS.TYPING, {
            conversationId,
            userId: socket.userId,
            isTyping: true,
        });
    });

    socket.on('chat:stop_typing', (data: { conversationId: string; receiverId: number }) => {
        const { conversationId, receiverId } = data;

        io.to(`user:${receiverId}`).emit(SOCKET_EVENTS.TYPING, {
            conversationId,
            userId: socket.userId,
            isTyping: false,
        });
    });
};