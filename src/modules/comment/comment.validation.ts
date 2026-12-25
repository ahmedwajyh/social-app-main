import { z } from "zod";
import { generalRules } from "../../common/utils/generelRules.js";

// Create Comment
export const createCommentSchema = {
    params: z.object({
        postId: generalRules.id
    }).strict(),

    body: z.object({
        text: z.string()
            .trim()
            .min(1, "Comment cannot be empty.")
            .max(1000, "Comment cannot exceed 1000 characters.")
    }).strict()
};


// Update Comment
export const updateCommentSchema = {
    params: z.object({
        postId: generalRules.id,
        commentId: generalRules.id
    }).strict(),

    body: z.object({
        text: z.string()
            .trim()
            .min(1, "Comment cannot be empty.")
            .max(1000, "Comment cannot exceed 1000 characters.")
    }).strict()
};


// Get Post Comments
export const postCommentsSchema = {
    params: z.object({
        postId: generalRules.id
    }).strict()
};


// Get Single Comment
export const commentIdSchema = {
    params: z.object({
        postId: generalRules.id,
        commentId: generalRules.id
    }).strict()
};


// Delete Comment
export const deleteCommentSchema = {
    params: z.object({
        postId: generalRules.id,
        commentId: generalRules.id
    }).strict()
};
// Create / list replies for a comment
export const commentRepliesSchema = {
    params: z.object({
        postId: generalRules.id,
        commentId: generalRules.id
    }).strict()
};

// Get / update / delete a single reply
export const replyIdSchema = {
    params: z.object({
        postId: generalRules.id,
        commentId: generalRules.id,
        replyId: generalRules.id
    }).strict()
};

export const createReplySchema = {
    ...commentRepliesSchema,
    body: z.object({
        text: z.string()
            .trim()
            .min(1, "Reply cannot be empty.")
            .max(1000, "Reply cannot exceed 1000 characters.")
    }).strict()
};

export const updateReplySchema = {
    ...replyIdSchema,
    body: z.object({
        text: z.string()
            .trim()
            .min(1, "Reply cannot be empty.")
            .max(1000, "Reply cannot exceed 1000 characters.")
    }).strict()
};
