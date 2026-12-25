import mongoose from "mongoose";
import { notificationModel, NotificationType } from "../../DB/models/notification.model.js";
import { NotFoundException } from "../../common/exception/index.js";
import { softDeleteMany, softDeleteOne } from "../../DB/plugins/soft-delete.plugin.js";
import SocketService from "../../common/service/socket.service.js";

class NotificationService {
    // Notifications are created by application events (like/comment/reply/follow),
    // not by arbitrary client requests.
    create = async (input: {
        recipient_id: string;
        sender_id: string;
        type: NotificationType;
        target_id?: string | null;
    }) => {
        if (input.recipient_id === input.sender_id) {
            return null;
        }

        const notification = await notificationModel.create({
            recipient_id: new mongoose.Types.ObjectId(input.recipient_id),
            sender_id: new mongoose.Types.ObjectId(input.sender_id),
            type: input.type,
            target_id: input.target_id
                ? new mongoose.Types.ObjectId(input.target_id)
                : null
        });

        await SocketService.emitToUser(
            input.recipient_id,
            "notification:new",
            {
                _id: notification._id,
                notification_id: notification.notification_id,
                recipient_id: notification.recipient_id,
                sender_id: notification.sender_id,
                type: notification.type,
                target_id: notification.target_id,
                is_read: notification.is_read,
                created_at: notification.created_at
            }
        );

        return notification;
    };

    getMyNotifications = async (userId: string, page = 1, limit = 20) => {
        const filter = {
            recipient_id: new mongoose.Types.ObjectId(userId)
        };

        const [notifications, total, unread] = await Promise.all([
            notificationModel.find(filter)
                .sort({ created_at: -1 })
                .skip((page - 1) * limit)
                .limit(limit)
                .populate("sender_id", "fName lName profilePicture")
                .lean(),
            notificationModel.countDocuments(filter),
            notificationModel.countDocuments({ ...filter, is_read: false })
        ]);

        return {
            notifications,
            unread,
            pagination: {
                page,
                limit,
                total,
                pages: Math.ceil(total / limit)
            }
        };
    };

    getNotificationById = async (userId: string, notificationId: string) => {
        const id = new mongoose.Types.ObjectId(notificationId);
        const notification = await notificationModel.findOne({
            recipient_id: new mongoose.Types.ObjectId(userId),
            $or: [
                { _id: id },
                { notification_id: id }
            ]
        }).populate("sender_id", "fName lName profilePicture");

        if (!notification) throw new NotFoundException("Notification not found");
        return notification;
    };

    markAsSeen = async (userId: string, notificationId: string) => {
        const id = new mongoose.Types.ObjectId(notificationId);
        const result = await notificationModel.findOneAndUpdate(
            {
                recipient_id: new mongoose.Types.ObjectId(userId),
                $or: [
                    { _id: id },
                    { notification_id: id }
                ]
            },
            { $set: { is_read: true } },
            { new: true, runValidators: true }
        ).populate("sender_id", "fName lName profilePicture");

        if (!result) throw new NotFoundException("Notification not found");
        return result;
    };

    markAllAsSeen = async (userId: string) => {
        const result = await notificationModel.updateMany(
            {
                recipient_id: new mongoose.Types.ObjectId(userId),
                is_read: false
            },
            { $set: { is_read: true } },
            { runValidators: true }
        );

        return { modifiedCount: result.modifiedCount };
    };

    deleteNotification = async (userId: string, notificationId: string) => {
        const notification = await this.getNotificationById(userId, notificationId);
        const result = await softDeleteOne(notificationModel, {
            _id: notification._id,
            recipient_id: new mongoose.Types.ObjectId(userId)
        });

        if (result.modifiedCount === 0) {
            throw new NotFoundException("Notification not found");
        }

        return { message: "Notification deleted successfully" };
    };

    deleteAllNotifications = async (userId: string) => {
        const result = await softDeleteMany(notificationModel, {
            recipient_id: new mongoose.Types.ObjectId(userId)
        });

        return { deletedCount: result.modifiedCount };
    };
}

export default new NotificationService();
