import express, { type Request } from "express";
import { z } from "zod";

import NotificationService from "./notification.service.js";
import { authentication } from "../auth/auth.middleware.js";

import { responseFormatter } from "../../middleware/response.middleware.js";
import { Validation } from "../../middleware/validation.middleware.js";

import {
    UnauthorizedException,
    BadRequestException
} from "../../common/exception/index.js";

import { generalRules } from "../../common/utils/generelRules.js";

const router = express.Router();

// Get authenticated user ID
const getUserId = (req: Request): string => {
    const user = req.user;

    if (!user || typeof user === "string" || typeof user.id !== "string") {
        throw new UnauthorizedException("Invalid token payload");
    }

    return user.id;
};

// Get notification ID
const getNotificationId = (req: Request): string => {
    const notificationId = req.params.notificationId;

    if (typeof notificationId !== "string") {
        throw new BadRequestException("Invalid notification ID");
    }

    return notificationId;
};

// Validation Schemas

const getNotificationsSchema = {
    query: z.object({
        page: z.coerce.number()
            .int()
            .min(1)
            .default(1),

        limit: z.coerce.number()
            .int()
            .min(1)
            .max(50)
            .default(20)
    }).strict()
};

const notificationIdSchema = {
    params: z.object({
        notificationId: generalRules.id
    }).strict()
};

// Get My Notifications
router.get(
    "/",
    authentication,
    Validation(getNotificationsSchema),
    responseFormatter(async (req: Request) => {

        const query = getNotificationsSchema.query.parse(req.query);

        return {
            status: 200,
            data: await NotificationService.getMyNotifications(
                getUserId(req),
                query.page,
                query.limit
            ),
            extra: "Notifications retrieved successfully"
        };
    })
);

// Mark All Notifications As Read
router.patch(
    "/read-all",
    authentication,
    responseFormatter(async (req: Request) => {

        return {
            status: 200,
            data: await NotificationService.markAllAsRead(
                getUserId(req)
            ),
            extra: "All notifications marked as read"
        };
    })
);

// Mark One Notification As Read
router.patch(
    "/:notificationId/read",
    authentication,
    Validation(notificationIdSchema),
    responseFormatter(async (req: Request) => {

        return {
            status: 200,
            data: await NotificationService.markAsRead(
                getUserId(req),
                getNotificationId(req)
            ),
            extra: "Notification marked as read"
        };
    })
);

// Delete Notification
router.delete(
    "/:notificationId",
    authentication,
    Validation(notificationIdSchema),
    responseFormatter(async (req: Request) => {

        return {
            status: 200,
            data: await NotificationService.deleteNotification(
                getUserId(req),
                getNotificationId(req)
            ),
            extra: "Notification deleted successfully"
        };
    })
);

export default router;