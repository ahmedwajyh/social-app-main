import mongoose from "mongoose";
import { NotificationType } from "../../DB/models/notification.model.js";
import { commentModel } from "../../DB/models/comment.model.js";
import { postModel } from "../../DB/models/post.model.js";
import { softDeleteMany, softDeleteOne } from "../../DB/plugins/soft-delete.plugin.js";
import NotificationService from "../notification/notification.service.js";

import {
    ForbiddenException,
    NotFoundException
} from "../../common/exception/index.js";

class CommentService {
    // Check that the user can access the post (including private-account rules).
    private getAccessiblePost = async (userId: string, postId: string) => {
        const post = await postModel.findById(postId)
            .populate("author", "isPrivate followers");

        if (!post) {
            throw new NotFoundException("Post not found");
        }

        const author = post.author as unknown as {
            _id: mongoose.Types.ObjectId;
            isPrivate?: boolean;
            followers?: mongoose.Types.ObjectId[];
        };

        if (!author?._id) {
            throw new NotFoundException("Post author not found");
        }

        const isOwner = author._id.toString() === userId;
        const isFollower = author.followers?.some(
            (id) => id.toString() === userId
        ) ?? false;

        if (author.isPrivate && !isOwner && !isFollower) {
            throw new ForbiddenException("This post belongs to a private account");
        }

        return post;
    };

    private getRootComment = async (postId: string, commentId: string) => {
        const comment = await commentModel.findOne({
            _id: commentId,
            post: postId,
            parentComment: null
        });

        if (!comment) {
            throw new NotFoundException("Comment not found");
        }

        return comment;
    };

    // ==================== COMMENT CRUD ====================

    createComment = async (userId: string, postId: string, text: string) => {
        await this.getAccessiblePost(userId, postId);

        const post = await postModel.findById(postId).select("author");
        if (!post) throw new NotFoundException("Post not found");

        const comment = await commentModel.create({
            post: new mongoose.Types.ObjectId(postId),
            user: new mongoose.Types.ObjectId(userId),
            parentComment: null,
            text: text.trim()
        });

        if (post.author.toString() !== userId) {
            await NotificationService.create({
                recipient_id: post.author.toString(),
                sender_id: userId,
                type: NotificationType.COMMENT,
                target_id: postId
            });
        }

        return commentModel.findById(comment._id)
            .populate("user", "fName lName profilePicture")
            .populate("post", "content author");
    };

    getPostComments = async (userId: string, postId: string) => {
        await this.getAccessiblePost(userId, postId);

        const comments = await commentModel.find({
            post: postId,
            parentComment: null
        })
            .sort({ createdAt: -1 })
            .populate("user", "fName lName profilePicture");

        return { postId, comments };
    };

    getComment = async (userId: string, postId: string, commentId: string) => {
        await this.getAccessiblePost(userId, postId);
        const comment = await this.getRootComment(postId, commentId);

        return commentModel.findById(comment._id)
            .populate("user", "fName lName profilePicture")
            .populate("post", "content author");
    };

    updateComment = async (
        userId: string,
        postId: string,
        commentId: string,
        text: string
    ) => {
        await this.getAccessiblePost(userId, postId);
        const comment = await this.getRootComment(postId, commentId);

        if (comment.user.toString() !== userId) {
            throw new ForbiddenException("You can only update your own comments");
        }

        comment.text = text.trim();
        await comment.save();

        return commentModel.findById(comment._id)
            .populate("user", "fName lName profilePicture");
    };

    deleteComment = async (userId: string, postId: string, commentId: string) => {
        await this.getAccessiblePost(userId, postId);
        const post = await postModel.findById(postId).select("author");
        if (!post) throw new NotFoundException("Post not found");

        const comment = await this.getRootComment(postId, commentId);
        const isCommentOwner = comment.user.toString() === userId;
        const isPostOwner = post.author.toString() === userId;

        if (!isCommentOwner && !isPostOwner) {
            throw new ForbiddenException(
                "Only the comment owner or post owner can delete this comment"
            );
        }

        // Replies are soft-deleted together with their parent comment.
        await softDeleteMany(commentModel, {
            post: new mongoose.Types.ObjectId(postId),
            parentComment: new mongoose.Types.ObjectId(commentId)
        });
        await softDeleteOne(commentModel, { _id: comment._id });

        return { message: "Comment and its replies deleted successfully" };
    };

    // ==================== REPLY CRUD ====================

    createReply = async (
        userId: string,
        postId: string,
        commentId: string,
        text: string
    ) => {
        await this.getAccessiblePost(userId, postId);
        const parentComment = await this.getRootComment(postId, commentId);

        const reply = await commentModel.create({
            post: new mongoose.Types.ObjectId(postId),
            user: new mongoose.Types.ObjectId(userId),
            parentComment: parentComment._id,
            text: text.trim()
        });

        if (parentComment.user.toString() !== userId) {
            await NotificationService.create({
                recipient_id: parentComment.user.toString(),
                sender_id: userId,
                type: NotificationType.REPLY,
                target_id: parentComment._id.toString()
            });
        }

        return commentModel.findById(reply._id)
            .populate("user", "fName lName profilePicture")
            .populate("parentComment", "text user");
    };

    getCommentReplies = async (
        userId: string,
        postId: string,
        commentId: string
    ) => {
        await this.getAccessiblePost(userId, postId);
        await this.getRootComment(postId, commentId);

        const replies = await commentModel.find({
            post: postId,
            parentComment: commentId
        })
            .sort({ createdAt: 1 })
            .populate("user", "fName lName profilePicture");

        return { postId, commentId, replies };
    };

    getReply = async (
        userId: string,
        postId: string,
        commentId: string,
        replyId: string
    ) => {
        await this.getAccessiblePost(userId, postId);
        await this.getRootComment(postId, commentId);

        const reply = await commentModel.findOne({
            _id: replyId,
            post: postId,
            parentComment: commentId
        })
            .populate("user", "fName lName profilePicture")
            .populate("parentComment", "text user");

        if (!reply) throw new NotFoundException("Reply not found");
        return reply;
    };

    updateReply = async (
        userId: string,
        postId: string,
        commentId: string,
        replyId: string,
        text: string
    ) => {
        await this.getAccessiblePost(userId, postId);
        await this.getRootComment(postId, commentId);

        const reply = await commentModel.findOne({
            _id: replyId,
            post: postId,
            parentComment: commentId
        });

        if (!reply) throw new NotFoundException("Reply not found");
        if (reply.user.toString() !== userId) {
            throw new ForbiddenException("You can only update your own replies");
        }

        reply.text = text.trim();
        await reply.save();

        return commentModel.findById(reply._id)
            .populate("user", "fName lName profilePicture")
            .populate("parentComment", "text user");
    };

    deleteReply = async (
        userId: string,
        postId: string,
        commentId: string,
        replyId: string
    ) => {
        await this.getAccessiblePost(userId, postId);
        const post = await postModel.findById(postId).select("author");
        if (!post) throw new NotFoundException("Post not found");

        const parentComment = await this.getRootComment(postId, commentId);
        const reply = await commentModel.findOne({
            _id: replyId,
            post: postId,
            parentComment: commentId
        });

        if (!reply) throw new NotFoundException("Reply not found");

        const canDelete = [
            reply.user.toString(),
            parentComment.user.toString(),
            post.author.toString()
        ].includes(userId);

        if (!canDelete) {
            throw new ForbiddenException(
                "Only the reply owner, comment owner, or post owner can delete this reply"
            );
        }

        await softDeleteOne(commentModel, { _id: reply._id });
        return { message: "Reply deleted successfully" };
    };
}

export default new CommentService();
