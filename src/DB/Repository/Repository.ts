import type {
    QueryFilter,
    Model,
    QueryOptions,
    SaveOptions,
    UpdateQuery
} from "mongoose";
import { softDeleteMany, softDeleteOne } from "../plugins/soft-delete.plugin.js";

export class DBRepository<T> {
    constructor(public readonly model: Model<T>) {}

    create = async ({
        data,
        options = {}
    }: {
        data: T;
        options?: SaveOptions;
    }) => new this.model(data).save(options);

    findOne = async ({
        filter,
        options = {},
        projection
    }: {
        filter: QueryFilter<T>;
        options?: QueryOptions<T>;
        projection?: any;
    }) => this.model.findOne(filter, projection, options);

    paginate = async ({
        page = 1,
        limit = 20,
        Filter = {}
    }: {
        page?: number | string;
        limit?: number | string;
        Filter?: QueryFilter<T>;
    }) => {
        const currentPage = Math.max(1, Number(page) || 1);
        const pageLimit = Math.max(1, Number(limit) || 20);
        const skip = (currentPage - 1) * pageLimit;

        const [data, totalDoc] = await Promise.all([
            this.model.find(Filter)
                .limit(pageLimit)
                .skip(skip),
            this.model.countDocuments(Filter)
        ]);

        return {
            meta: {
                currentPage,
                limit: pageLimit,
                totalPages: Math.ceil(totalDoc / pageLimit),
                totalDoc
            },
            data
        };
    };

    find = async ({
        filter,
        options = {}
    }: {
        filter: QueryFilter<T>;
        options?: QueryOptions<T> & {
            select?: string;
            limit?: number;
            skip?: number;
            populate?: any;
        };
    }) => {
        let query = this.model.find(filter);

        if (options.select) query = query.select(options.select);
        if (options.limit !== undefined) query = query.limit(options.limit);
        if (options.skip !== undefined) query = query.skip(options.skip);
        if (options.populate) query = query.populate(options.populate);

        return query.exec();
    };

    findById = async ({
        id,
        options = {}
    }: {
        id: unknown;
        options?: QueryOptions<T>;
    }) => this.model.findById(id, null, options);

    findByIdAndUpdate = async ({
        id,
        update,
        options = {}
    }: {
        id: unknown;
        update: UpdateQuery<T>;
        options?: QueryOptions<T>;
    }) => this.model.findByIdAndUpdate(id, update, {
        new: true,
        runValidators: true,
        ...options
    });

    findOneAndUpdate = async ({
        filter,
        update,
        options = {}
    }: {
        filter: QueryFilter<T>;
        update: UpdateQuery<T>;
        options?: QueryOptions<T>;
    }) => this.model.findOneAndUpdate(filter, update, {
        new: true,
        runValidators: true,
        ...options
    });

    // Repository deletes are soft deletes; the model plugin blocks hard deletes.
    deleteOne = async ({
        filter
    }: {
        filter: QueryFilter<T>;
    }) => softDeleteOne(this.model, filter);

    deleteMany = async ({
        filter
    }: {
        filter: QueryFilter<T>;
    }) => softDeleteMany(this.model, filter);
}
