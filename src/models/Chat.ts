import mongoose, { Schema, Document } from 'mongoose';

export interface IMessage {
    _id?: mongoose.Types.ObjectId;
    sender_id: number;
    text: string;
    timestamp: Date;
    read: boolean;
    image_url?: string;
}

export interface IChat extends Document {
    conversation_id: string;
    participants: number[];
    participant_types: string[];
    order_id?: number;
    messages: IMessage[];
    last_message: string;
    last_message_at: Date;
    unread_count: Map<string, number>; 
    created_at: Date;
    updated_at: Date;
}

const MessageSchema = new Schema<IMessage>({
    sender_id: {
        type: Number,
        required: true,
    },
    text: {
        type: String,
        required: true,
    },
    timestamp: {
        type: Date,
        default: Date.now,
    },
    read: {
        type: Boolean,
        default: false,
    },
    image_url: {
        type: String,
        required: false,
    },
});

const ChatSchema = new Schema<IChat>({
    conversation_id: {
        type: String,
        required: true,
        unique: true,
        index: true,
    },
    participants: [{
        type: Number,
        required: true,
    }],
    participant_types: [{
        type: String,
        enum: ['buyer', 'seller', 'courier'],
    }],
    order_id: {
        type: Number,
        required: false,
    },
    messages: [MessageSchema],
    last_message: {
        type: String,
        default: '',
    },
    last_message_at: {
        type: Date,
        default: Date.now,
    },
    unread_count: {
        type: Map,
        of: Number,
        default: {},
    },
}, {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
});

ChatSchema.index({ participants: 1 });
ChatSchema.index({ order_id: 1 });
ChatSchema.index({ last_message_at: -1 });

ChatSchema.statics.generateConversationId = function (participant1: number, participant2: number): string {
    const sorted = [participant1, participant2].sort((a, b) => a - b);
    return `chat_${sorted[0]}_${sorted[1]}`;
};

ChatSchema.methods.markMessagesAsRead = function (userId: number) {
    this.messages.forEach((message: IMessage) => {
        if (message.sender_id !== userId) {
            message.read = true;
        }
    });
    this.unread_count.set(userId.toString(), 0);
    return this.save();
};

export default mongoose.model<IChat>('Chat', ChatSchema);