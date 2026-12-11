import mongoose from "mongoose";
import { notificationModel, NotificationType } from "../../DB/models/notification.model.js";
import { NotFoundException } from "../../common/exception/index.js";

class NotificationService {
  create = async (input: {
    recipient_id: string;
    sender_id: string;
    type: NotificationType;
    target_id?: string;
}) => {

    if (input.recipient_id === input.sender_id) {
        return null;
    }

    return notificationModel.create({
        recipient_id: new mongoose.Types.ObjectId(input.recipient_id),
        sender_id: new mongoose.Types.ObjectId(input.sender_id),
        type: input.type,
        target_id: input.target_id
            ? new mongoose.Types.ObjectId(input.target_id)
            : null
    });
};
    getMyNotifications = async (userId: string, page = 1, limit = 20) => {
        const filter = { recipient_id: new mongoose.Types.ObjectId(userId) };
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
            pagination: { page, limit, total, pages: Math.ceil(total / limit) }
        };
    };

    markAsRead = async (userId: string, notificationId: string) => {
        const result = await notificationModel.findOneAndUpdate(
            { _id: notificationId, recipient_id: userId },
            { $set: { is_read: true } },
            { new: true }
        );
        if (!result) throw new NotFoundException("Notification not found");
        return result;
    };

    markAllAsRead = async (userId: string) => {
        const result = await notificationModel.updateMany(
            { recipient_id: userId, is_read: false },
            { $set: { is_read: true } }
        );
        return { modifiedCount: result.modifiedCount };
    };

    deleteNotification = async (userId: string, notificationId: string) => {
        const result = await notificationModel.deleteOne({ _id: notificationId, recipient_id: userId });
        if (!result.deletedCount) throw new NotFoundException("Notification not found");
        return { message: "Notification deleted successfully" };
    };
}
export default new NotificationService();
