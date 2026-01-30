import mongoose, { Schema, Document } from 'mongoose';
import { NOTIFICATION_TYPES } from '../utils/constants';

export interface INotification extends Document {
    user_id: number;
    type: typeof NOTIFICATION_TYPES[keyof typeof NOTIFICATION_TYPES];
    title: string;
    body: string;
    data: {
        order_id?: number;
        product_id?: number;
        review_id?: number;
        chat_id?: string;
        [key: string]: any;
    };
    read: boolean;
    read_at: Date | null;
    sent_at: Date;
    created_at: Date;
    updated_at: Date;
}

const NotificationSchema = new Schema<INotification>({
    user_id: {
        type: Number,
        required: true,
        index: true,
    },
    type: {
        type: String,
        enum: Object.values(NOTIFICATION_TYPES),
        required: true,
    },
    title: {
        type: String,
        required: true,
    },
    body: {
        type: String,
        required: true,
    },
    data: {
        type: Schema.Types.Mixed,
        default: {},
    },
    read: {
        type: Boolean,
        default: false,
        index: true,
    },
    read_at: {
        type: Date,
        default: null,
    },
    sent_at: {
        type: Date,
        default: Date.now,
    },
}, {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
});

NotificationSchema.index({ user_id: 1, read: 1 });
NotificationSchema.index({ user_id: 1, created_at: -1 });
NotificationSchema.index({ type: 1 });

NotificationSchema.methods.markAsRead = function () {
    this.read = true;
    this.read_at = new Date();
    return this.save();
};

NotificationSchema.statics.markManyAsRead = function (notificationIds: string[]) {
    return this.updateMany(
        { _id: { $in: notificationIds } },
        {
            $set: {
                read: true,
                read_at: new Date()
            }
        }
    );
};

NotificationSchema.statics.getUnreadCount = function (userId: number) {
    return this.countDocuments({ user_id: userId, read: false });
};

export default mongoose.model<INotification>('Notification', NotificationSchema);