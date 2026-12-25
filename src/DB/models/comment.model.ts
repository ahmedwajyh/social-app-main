import mongoose from "mongoose";
import { softDeletePlugin, type ISoftDeletable } from "../plugins/soft-delete.plugin.js";

export interface IComment extends ISoftDeletable {
    parentComment?: mongoose.Types.ObjectId | null;
    post: mongoose.Types.ObjectId;
    user: mongoose.Types.ObjectId;
    text: string;
    createdAt?: Date;
    updatedAt?: Date;
}

const commentSchema = new mongoose.Schema<IComment>(
    {
        parentComment: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Comment",
            default: null
        },

        post: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Post",
            required: true
        },

        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        text: {
            type: String,
            trim: true,
            minlength: 1,
            maxlength: 1000,
            required: true
        }
    },
    {
        timestamps: true,
        strict: true
    }
);


// Indexes
commentSchema.index({ post: 1, createdAt: -1 });
commentSchema.index({ user: 1 });
commentSchema.index({ parentComment: 1, createdAt: -1 });

commentSchema.plugin(softDeletePlugin);


// Export Model
export const commentModel =
    (mongoose.models.Comment as mongoose.Model<IComment>) ||
    mongoose.model<IComment>("Comment", commentSchema);