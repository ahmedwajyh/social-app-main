import express, { type Request } from "express";

import PostService from "./post.service.js";

import { authentication } from "../auth/auth.middleware.js";

import { responseFormatter } from "../../middleware/response.middleware.js";
import { Validation } from "../../middleware/validation.middleware.js";

import {
    BadRequestException,
    UnauthorizedException
} from "../../common/exception/index.js";

import {
    createPostSchema,
    feedQuerySchema,
    postIdSchema,
    updatePostSchema
} from "./post.validation.js";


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


// Create Post
router.post(
    "/",
    authentication,
    Validation(createPostSchema),
    responseFormatter(async (req: Request) => ({
        status: 201,
        data: await PostService.createPost(
            getUserId(req),
            req.body
        ),
        extra: "Post created successfully"
    }))
);


// Get All My Posts
router.get(
    "/feed",
    authentication,
    Validation(feedQuerySchema),
    responseFormatter(async (req: Request) => {
        const query = req.query as {
            page?: string;
            limit?: string;
        };

        return {
            status: 200,
            data: await PostService.getFeed(
                getUserId(req),
                Number(query.page ?? 1),
                Number(query.limit ?? 20)
            ),
            extra: "Posts retrieved successfully"
        };
    })
);



// Like Post
router.post(
    "/:postId/like",
    authentication,
    Validation(postIdSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await PostService.likePost(getUserId(req), getRouteParam(req, "postId")),
        extra: "Post liked successfully"
    }))
);

// Unlike Post
router.delete(
    "/:postId/like",
    authentication,
    Validation(postIdSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await PostService.unlikePost(getUserId(req), getRouteParam(req, "postId")),
        extra: "Post unliked successfully"
    }))
);

// Get Single Post
router.get(
    "/:postId",
    authentication,
    Validation(postIdSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await PostService.getPost(
            getUserId(req),
            getRouteParam(req, "postId")
        ),
        extra: "Post retrieved successfully"
    }))
);


// Update Post
router.patch(
    "/:postId",
    authentication,
    Validation(postIdSchema),
    Validation(updatePostSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await PostService.updatePost(
            getUserId(req),
            getRouteParam(req, "postId"),
            req.body
        ),
        extra: "Post updated successfully"
    }))
);


// Delete Post
router.delete(
    "/:postId",
    authentication,
    Validation(postIdSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await PostService.deletePost(
            getUserId(req),
            getRouteParam(req, "postId")
        ),
        extra: "Post deleted successfully"
    }))
);


export default router;