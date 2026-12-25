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

const getUserId = (req: Request): string => {
    const user = req.user;
    if (!user || typeof user === "string" || typeof user.id !== "string") {
        throw new UnauthorizedException("Invalid token payload");
    }
    return user.id;
};

const getNotificationId = (req: Request): string => {
    const notificationId = req.params.notificationId;
    if (typeof notificationId !== "string") {
        throw new BadRequestException("Invalid notification ID");
    }
    return notificationId;
};

const getNotificationsSchema = {
    query: z.object({
        page: z.coerce.number().int().min(1).default(1),
        limit: z.coerce.number().int().min(1).max(50).default(20)
    }).strict()
};

const notificationIdSchema = {
    params: z.object({
        notificationId: generalRules.id
    }).strict()
};

// READ: list current user's notifications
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

// READ: one notification belonging to the authenticated user
router.get(
    "/:notificationId",
    authentication,
    Validation(notificationIdSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await NotificationService.getNotificationById(
            getUserId(req),
            getNotificationId(req)
        ),
        extra: "Notification retrieved successfully"
    }))
);

// UPDATE: mark all notifications as seen
router.patch(
    "/seen-all",
    authentication,
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await NotificationService.markAllAsSeen(getUserId(req)),
        extra: "All notifications marked as seen"
    }))
);

// Backward-compatible alias for the previous route
router.patch(
    "/read-all",
    authentication,
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await NotificationService.markAllAsSeen(getUserId(req)),
        extra: "All notifications marked as seen"
    }))
);

// UPDATE: mark one notification as seen
router.patch(
    "/:notificationId/seen",
    authentication,
    Validation(notificationIdSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await NotificationService.markAsSeen(
            getUserId(req),
            getNotificationId(req)
        ),
        extra: "Notification marked as seen"
    }))
);

// Backward-compatible alias for the previous route
router.patch(
    "/:notificationId/read",
    authentication,
    Validation(notificationIdSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await NotificationService.markAsSeen(
            getUserId(req),
            getNotificationId(req)
        ),
        extra: "Notification marked as seen"
    }))
);

// DELETE: all notifications for the authenticated user (soft delete)
router.delete(
    "/",
    authentication,
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await NotificationService.deleteAllNotifications(getUserId(req)),
        extra: "All notifications deleted successfully"
    }))
);

// DELETE: one notification for the authenticated user (soft delete)
router.delete(
    "/:notificationId",
    authentication,
    Validation(notificationIdSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await NotificationService.deleteNotification(
            getUserId(req),
            getNotificationId(req)
        ),
        extra: "Notification deleted successfully"
    }))
);

export default router;
