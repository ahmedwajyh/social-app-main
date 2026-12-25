import mongoose, {
    type QueryFilter,
    type Model,
    type UpdateQuery
} from "mongoose";

export interface ISoftDeletable {
    isDeleted?: boolean;
    deletedAt?: Date | null;
}

/**
 * Adds soft-delete fields and makes normal read/update queries ignore deleted
 * documents. Hard-delete query operations are blocked so a module cannot
 * accidentally remove records permanently.
 */
export function softDeletePlugin(schema: mongoose.Schema): void {
    schema.add({
        isDeleted: {
            type: Boolean,
            default: false,
            required: true,
            index: true,
            select: false
        },
        deletedAt: {
            type: Date,
            default: null,
            select: false
        }
    });

    const readAndUpdateOperations = [
        "find",
        "findOne",
        "count",
        "countDocuments",
        "findOneAndUpdate",
        "findOneAndReplace",
        "updateOne",
        "updateMany",
        "replaceOne"
    ];

    schema.pre(readAndUpdateOperations as any, function (this: mongoose.Query<any, any>) {
        const options = this.getOptions() as Record<string, unknown>;

        // Explicit opt-in for administrative recovery/inspection queries.
        if (options.withDeleted === true) {
            const { withDeleted: _withDeleted, ...driverOptions } = options;
            this.setOptions(driverOptions as any);
            return;
        }

        // $ne:true also keeps legacy documents that predate this plugin visible.
        this.where({ isDeleted: { $ne: true } });
    });

    const rejectHardDelete = function () {
        throw new Error(
            "Hard deletes are disabled. Use softDeleteOne() or softDeleteMany() instead."
        );
    };

    schema.pre(["deleteOne", "deleteMany", "findOneAndDelete"] as any, {
        query: true,
        document: false
    }, rejectHardDelete);

    schema.pre("deleteOne", {
        query: false,
        document: true
    }, rejectHardDelete);

    schema.pre("aggregate", function (this: mongoose.Aggregate<any[]>) {
        const pipeline = this.pipeline();
        const matchStage = { $match: { isDeleted: { $ne: true } } };

        // MongoDB requires $geoNear and $search to remain the first stage.
        if (pipeline[0] && ("$geoNear" in pipeline[0] || "$search" in pipeline[0])) {
            pipeline.splice(1, 0, matchStage);
            return;
        }

        pipeline.unshift(matchStage);
    });
}

/** Mark one active document as deleted without physically removing it. */
export async function softDeleteOne<T>(
    model: Model<T>,
    filter: QueryFilter<T>
) {
    return model.updateOne(
        filter,
        {
            $set: {
                isDeleted: true,
                deletedAt: new Date()
            }
        } as UpdateQuery<T>
    ).exec();
}

/** Mark all matching active documents as deleted without physically removing them. */
export async function softDeleteMany<T>(
    model: Model<T>,
    filter: QueryFilter<T>
) {
    return model.updateMany(
        filter,
        {
            $set: {
                isDeleted: true,
                deletedAt: new Date()
            }
        } as UpdateQuery<T>
    ).exec();
}
