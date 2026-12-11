import {
    S3Client,
    PutObjectCommand,
    DeleteObjectCommand,
    GetObjectCommand,
    ListObjectsV2Command,
    DeleteObjectsCommand,
} from "@aws-sdk/client-s3";

import { Upload } from "@aws-sdk/lib-storage";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";

import { randomUUID } from "node:crypto";
import * as fs from "node:fs";
import nodePath from "node:path";

import { StoreEnum } from "./store.enum.js";

export class R2Service {

    private readonly s3: S3Client;
    private readonly bucketName: string;

    constructor() {

        const accountId = process.env.R2_ACCOUNT_ID;
        const accessKeyId = process.env.R2_ACCESS_KEY_ID;
        const secretAccessKey = process.env.R2_SECRET_ACCESS_KEY;

        this.bucketName = process.env.R2_BUCKET_NAME ?? "";

        if (!accountId || !accessKeyId || !secretAccessKey || !this.bucketName) {
            throw new Error("Missing Cloudflare R2 environment variables");
        }

        this.s3 = new S3Client({

            region: "auto",

            endpoint:
                process.env.R2_ENDPOINT ??
                `https://${accountId}.r2.cloudflarestorage.com`,

            credentials: {
                accessKeyId,
                secretAccessKey,
            },

        });
    }

    // Normalize Folder
    private normalizeFolder(folder: string): string {

        return folder
            .replace(/\\/g, "/")
            .split("/")
            .filter(
                (part) =>
                    part &&
                    part !== "." &&
                    part !== ".."
            )
            .join("/");
    }

    // Generate File Key
    private generateKey(
        folder: string,
        originalName: string
    ): string {

        const safeFolder = this.normalizeFolder(folder);

        const fileName = nodePath
            .basename(originalName)
            .replace(/\s+/g, "-");

        const uniqueName = `${randomUUID()}_${fileName || "file"}`;

        return safeFolder
            ? `${safeFolder}/${uniqueName}`
            : uniqueName;
    }

    // Get File Body
    private getBody(
        file: Express.Multer.File,
        store_type: StoreEnum
    ) {

        if (store_type === StoreEnum.disk) {

            if (!file.path) {
                throw new Error("File path is missing");
            }

            return fs.createReadStream(file.path);
        }

        if (!file.buffer) {
            throw new Error("File buffer is missing");
        }

        return file.buffer;
    }

    // Cleanup Temporary File
    private async cleanupFile(
        file: Express.Multer.File,
        store_type: StoreEnum
    ): Promise<void> {

        if (store_type === StoreEnum.disk && file.path) {

            await fs.promises
                .unlink(file.path)
                .catch(() => undefined);

        }
    }

    // Validate Signed URL Expiration
    private validateExpiration(expiresIn: number): void {

        if (
            !Number.isInteger(expiresIn) ||
            expiresIn < 1 ||
            expiresIn > 604800
        ) {
            throw new Error(
                "Expiration must be between 1 second and 7 days"
            );
        }
    }

    // Upload Single File
    async uploadFile({

        path: folder = "General",
        file,
        store_type = StoreEnum.memory,

    }: {

        path?: string;
        file: Express.Multer.File;
        store_type?: StoreEnum;

    }): Promise<string> {

        const key = this.generateKey(
            folder,
            file.originalname
        );

        try {

            await this.s3.send(
                new PutObjectCommand({

                    Bucket: this.bucketName,

                    Key: key,

                    Body: this.getBody(file, store_type),

                    ContentType: file.mimetype,

                })
            );

            return key;

        } finally {

            await this.cleanupFile(file, store_type);

        }
    }

    // Upload Large File
    async uploadLargeFile({

        path: folder = "General",
        file,
        store_type = StoreEnum.memory,

    }: {

        path?: string;
        file: Express.Multer.File;
        store_type?: StoreEnum;

    }): Promise<string> {

        const key = this.generateKey(
            folder,
            file.originalname
        );

        try {

            const parallelUpload = new Upload({

                client: this.s3,

                params: {

                    Bucket: this.bucketName,

                    Key: key,

                    Body: this.getBody(file, store_type),

                    ContentType: file.mimetype,

                },

                queueSize: 4,

                partSize: 5 * 1024 * 1024,

                leavePartsOnError: false,

            });

            await parallelUpload.done();

            return key;

        } finally {

            await this.cleanupFile(file, store_type);

        }
    }

    // Upload Multiple Files
    async uploadFiles({

        path: folder = "General",
        files,
        store_type = StoreEnum.memory,
        isLarge = false,

    }: {

        path?: string;
        files: Express.Multer.File[];
        store_type?: StoreEnum;
        isLarge?: boolean;

    }): Promise<string[]> {

        if (!files.length) {
            return [];
        }

        return Promise.all(

            files.map((file) =>

                isLarge

                    ? this.uploadLargeFile({
                        file,
                        path: folder,
                        store_type,
                    })

                    : this.uploadFile({
                        file,
                        path: folder,
                        store_type,
                    })

            )

        );
    }

    // Create Pre-Signed URL For Upload
    async createPreSignedUrl({

        path: folder,
        ContentType,
        fileName,

    }: {

        path: string;
        ContentType: string;
        fileName: string;

    }): Promise<{
        url: string;
        Key: string;
    }> {

        const safeFolder = this.normalizeFolder(folder);

        const safeFileName = nodePath
            .basename(fileName)
            .replace(/\s+/g, "-");

        const uniqueName = `${randomUUID()}_${safeFileName}`;

        const Key = safeFolder
            ? `social_media_app/${safeFolder}/${uniqueName}`
            : `social_media_app/${uniqueName}`;

        const command = new PutObjectCommand({

            Bucket: this.bucketName,

            Key,

            ContentType,

        });

        const url = await getSignedUrl(
            this.s3,
            command,
            {
                expiresIn: 3600,
            }
        );

        return {
            url,
            Key,
        };
    }

    // Get Files From Folder
    async getFiles({

        path: folder,
        maxKeys = 1000,
        continuationToken,

    }: {

        path: string;
        maxKeys?: number;
        continuationToken?: string;

    }) {

        const safeFolder = this.normalizeFolder(folder);

        const safeMaxKeys = Math.min(
            Math.max(
                Math.trunc(maxKeys || 1000),
                1
            ),
            1000
        );

        const command = new ListObjectsV2Command({

            Bucket: this.bucketName,

            Prefix: safeFolder
                ? `${safeFolder}/`
                : "",

            MaxKeys: safeMaxKeys,

            ContinuationToken: continuationToken,

        });

        const result = await this.s3.send(command);

        return {

            files: (result.Contents ?? []).map((file) => ({

                key: file.Key,

                size: file.Size,

                lastModified: file.LastModified,

                etag: file.ETag,

            })),

            nextToken: result.NextContinuationToken,

            isTruncated: result.IsTruncated,

        };
    }

    // Delete Single File
    async deleteFile(key: string): Promise<void> {

        await this.s3.send(

            new DeleteObjectCommand({

                Bucket: this.bucketName,

                Key: key,

            })

        );
    }

    // Delete Multiple Files
    async deleteFiles(keys: string[]): Promise<void> {

        const uniqueKeys = [
            ...new Set(
                keys.filter((key) => Boolean(key))
            ),
        ];

        if (!uniqueKeys.length) {
            return;
        }

        for (
            let i = 0;
            i < uniqueKeys.length;
            i += 1000
        ) {

            const chunk = uniqueKeys.slice(
                i,
                i + 1000
            );

            const result = await this.s3.send(

                new DeleteObjectsCommand({

                    Bucket: this.bucketName,

                    Delete: {

                        Objects: chunk.map((key) => ({
                            Key: key,
                        })),

                        Quiet: false,

                    },

                })

            );

            if (result.Errors?.length) {

                throw new Error(
                    `Failed to delete ${result.Errors.length} files`
                );

            }
        }
    }

    // Delete Folder
    async deleteFolder(folder: string): Promise<void> {

        const safeFolder = this.normalizeFolder(folder);

        if (!safeFolder) {
            throw new Error("Invalid folder name");
        }

        const prefix = `${safeFolder}/`;

        while (true) {

            const result = await this.s3.send(

                new ListObjectsV2Command({

                    Bucket: this.bucketName,

                    Prefix: prefix,

                    MaxKeys: 1000,

                })

            );

            const keys = (result.Contents ?? [])

                .map((file) => file.Key)

                .filter(
                    (key): key is string => Boolean(key)
                );

            if (!keys.length) {
                break;
            }

            await this.deleteFiles(keys);

        }
    }

    // Get Download URL
    async downloadFile(

        key: string,

        expiresIn: number = 3600

    ): Promise<string> {

        this.validateExpiration(expiresIn);

        const command = new GetObjectCommand({

            Bucket: this.bucketName,

            Key: key,

            ResponseContentDisposition: "attachment",

        });

        return getSignedUrl(

            this.s3,

            command,

            {
                expiresIn,
            }

        );
    }

    // Get Signed URL
    async getSignedUrl(

        key: string,

        expiresIn: number = 3600

    ): Promise<string> {

        this.validateExpiration(expiresIn);

        const command = new GetObjectCommand({

            Bucket: this.bucketName,

            Key: key,

        });

        return getSignedUrl(

            this.s3,

            command,

            {
                expiresIn,
            }

        );
    }

    // Destroy R2 Client
    destroy(): void {

        this.s3.destroy();

    }
}

// Backward Compatibility
export { R2Service as S3Service };

export default R2Service;