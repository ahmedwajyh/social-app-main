import express, { type Request } from "express";

import CommentService from "./comment.service.js";

import { authentication } from "../auth/auth.middleware.js";

import { responseFormatter } from "../../middleware/response.middleware.js";
import { Validation } from "../../middleware/validation.middleware.js";

import {
    BadRequestException,
    UnauthorizedException
} from "../../common/exception/index.js";

import {
    commentIdSchema,
    createCommentSchema,
    deleteCommentSchema,
    postCommentsSchema,
    updateCommentSchema,
    commentRepliesSchema,
    createReplySchema,
    replyIdSchema,
    updateReplySchema
} from "./comment.validation.js";


const router = express.Router({
    strict: false,
    caseSensitive: true
});


// Get User ID
const getUserId = (req: Request): string => {
    const user = req.user;

    if (
        !user ||
        typeof user === "string" ||
        typeof user.id !== "string"
    ) {
        throw new UnauthorizedException("Invalid token payload");
    }

    return user.id;
};


// Get Route Parameter
const getRouteParam = (
    req: Request,
    name: string
): string => {
    const value = req.params[name];

    if (typeof value !== "string" || !value.trim()) {
        throw new BadRequestException(
            `Invalid route parameter: ${name}`
        );
    }

    return value;
};


// Create Comment
router.post(
    "/:postId/comments",
    authentication,
    Validation(createCommentSchema),
    responseFormatter(async (req: Request) => ({
        status: 201,
        data: await CommentService.createComment(
            getUserId(req),
            getRouteParam(req, "postId"),
            req.body.text
        ),
        extra: "Comment created successfully"
    }))
);


// Get Post Comments
router.get(
    "/:postId/comments",
    authentication,
    Validation(postCommentsSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await CommentService.getPostComments(
            getUserId(req),
            getRouteParam(req, "postId")
        ),
        extra: "Comments retrieved successfully"
    }))
);


// Get Single Comment
router.get(
    "/:postId/comments/:commentId",
    authentication,
    Validation(commentIdSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await CommentService.getComment(
            getUserId(req),
            getRouteParam(req, "postId"),
            getRouteParam(req, "commentId")
        ),
        extra: "Comment retrieved successfully"
    }))
);


// Update Comment
router.patch(
    "/:postId/comments/:commentId",
    authentication,
    Validation(updateCommentSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await CommentService.updateComment(
            getUserId(req),
            getRouteParam(req, "postId"),
            getRouteParam(req, "commentId"),
            req.body.text
        ),
        extra: "Comment updated successfully"
    }))
);


// Delete Comment
router.delete(
    "/:postId/comments/:commentId",
    authentication,
    Validation(deleteCommentSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await CommentService.deleteComment(
            getUserId(req),
            getRouteParam(req, "postId"),
            getRouteParam(req, "commentId")
        ),
        extra: "Comment deleted successfully"
    }))
);


// Get Replies For A Comment
router.get(
    "/:postId/comments/:commentId/replies",
    authentication,
    Validation(commentRepliesSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await CommentService.getCommentReplies(
            getUserId(req),
            getRouteParam(req, "postId"),
            getRouteParam(req, "commentId")
        ),
        extra: "Replies retrieved successfully"
    }))
);

// Create Reply
router.post(
    "/:postId/comments/:commentId/replies",
    authentication,
    Validation(createReplySchema),
    responseFormatter(async (req: Request) => ({
        status: 201,
        data: await CommentService.createReply(
            getUserId(req),
            getRouteParam(req, "postId"),
            getRouteParam(req, "commentId"),
            req.body.text
        ),
        extra: "Reply created successfully"
    }))
);

// Get Single Reply
router.get(
    "/:postId/comments/:commentId/replies/:replyId",
    authentication,
    Validation(replyIdSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await CommentService.getReply(
            getUserId(req),
            getRouteParam(req, "postId"),
            getRouteParam(req, "commentId"),
            getRouteParam(req, "replyId")
        ),
        extra: "Reply retrieved successfully"
    }))
);

// Update Reply
router.patch(
    "/:postId/comments/:commentId/replies/:replyId",
    authentication,
    Validation(updateReplySchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await CommentService.updateReply(
            getUserId(req),
            getRouteParam(req, "postId"),
            getRouteParam(req, "commentId"),
            getRouteParam(req, "replyId"),
            req.body.text
        ),
        extra: "Reply updated successfully"
    }))
);

// Delete Reply
router.delete(
    "/:postId/comments/:commentId/replies/:replyId",
    authentication,
    Validation(replyIdSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await CommentService.deleteReply(
            getUserId(req),
            getRouteParam(req, "postId"),
            getRouteParam(req, "commentId"),
            getRouteParam(req, "replyId")
        ),
        extra: "Reply deleted successfully"
    }))
);


export default router;