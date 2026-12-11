import mongoose from "mongoose";

export interface IComment {
    post: mongoose.Types.ObjectId;
    user: mongoose.Types.ObjectId;
    text: string;
    createdAt?: Date;
    updatedAt?: Date;
}

const commentSchema = new mongoose.Schema<IComment>(
    {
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


// Export Model
export const commentModel =
    (mongoose.models.Comment as mongoose.Model<IComment>) ||
    mongoose.model<IComment>("Comment", commentSchema);