import mongoose from "mongoose";
import { softDeletePlugin, type ISoftDeletable } from "../plugins/soft-delete.plugin.js";

export enum NotificationType {
    LIKE = "like",
    COMMENT = "comment",
    FOLLOW = "follow",
    FOLLOW_REQUEST = "follow_request",
    REPLY = "reply"
}

export interface INotification extends ISoftDeletable {
    notification_id: mongoose.Types.ObjectId;
    recipient_id: mongoose.Types.ObjectId;
    sender_id: mongoose.Types.ObjectId;
    type: NotificationType;
    target_id?: mongoose.Types.ObjectId | null;
    is_read: boolean;
    created_at: Date;
}

const notificationSchema = new mongoose.Schema<INotification>(
    {
        notification_id: {
            type: mongoose.Schema.Types.ObjectId,
            default: () => new mongoose.Types.ObjectId(),
            unique: true,
            required: true
        },

        recipient_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        sender_id: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        type: {
            type: String,
            enum: Object.values(NotificationType),
            required: true
        },

        target_id: {
            type: mongoose.Schema.Types.ObjectId,
            default: null
        },

        is_read: {
            type: Boolean,
            default: false,
            required: true
        },

        created_at: {
            type: Date,
            default: Date.now,
            required: true
        }
    },
    {
        versionKey: false,
        timestamps: false,
        strict: true
    }
);

notificationSchema.index({ recipient_id: 1, created_at: -1 });

notificationSchema.index({
    recipient_id: 1,
    is_read: 1,
    created_at: -1
});

notificationSchema.plugin(softDeletePlugin);

export const notificationModel =
    mongoose.models.Notification as mongoose.Model<INotification> ||
    mongoose.model<INotification>("Notification", notificationSchema);