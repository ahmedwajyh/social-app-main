import mongoose from "mongoose";

export interface IPost {
    author: mongoose.Types.ObjectId;
    content: string;
    images: string[];
    likes: mongoose.Types.ObjectId[];
    createdAt?: Date;
    updatedAt?: Date;
}

const postSchema = new mongoose.Schema<IPost>(
    {
        author: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true
        },

        content: {
            type: String,
            trim: true,
            maxlength: 5000,
            default: ""
        },

        images: {
            type: [{
                type: String,
                trim: true
            }],
            default: []
        },

        likes: {
            type: [{
                type: mongoose.Schema.Types.ObjectId,
                ref: "User"
            }],
            default: []
        }
    },
    {
        timestamps: true,
        strict: true
    }
);


// Indexes
postSchema.index({ author: 1, createdAt: -1 });
postSchema.index({ createdAt: -1 });


// Prevent Empty Posts
postSchema.pre("validate", function () {
    if (!this.content?.trim() && !this.images?.length) {
        this.invalidate(
            "content",
            "Post must contain text or at least one image."
        );
    }
});


export const postModel =
    (mongoose.models.Post as mongoose.Model<IPost>) ||
    mongoose.model<IPost>("Post", postSchema);