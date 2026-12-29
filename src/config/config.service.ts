import { resolve } from "node:path";
import { config } from "dotenv";

export const NODE_ENV: string =
    process.env.NODE_ENV ?? "development";

config({
    path: resolve(`./src/config/.env.${NODE_ENV}`),
});

// ==================== SERVER ====================

export const PORT: number = Number.parseInt(
    process.env.PORT ?? "7000",
    10
);

// ==================== DATABASE ====================

export const DB_URI: string =
    process.env.DB_URI ?? "";

export const DB_URI_ONLINE: string =
    process.env.DB_URI_ONLINE ?? "";
// ==================== REDIS ====================

export const REDIS_URI: string =
    process.env.REDIS_URI ||
    process.env.UPSTASH_REDIS_REST_URL ||
    "";

    // ==================== REDIS ====================

export const UPSTASH_REDIS_REST_URL: string =
    process.env.UPSTASH_REDIS_REST_URL ?? "";

export const UPSTASH_REDIS_REST_TOKEN: string =
    process.env.UPSTASH_REDIS_REST_TOKEN ?? "";
// ==================== JWT ====================

export const KEY_ACCESS: string =
    process.env.KEY_ACCESS ||
    process.env.ACCESS_TOKEN_SIGNATURE ||
    "";

export const KEY_REFRESH: string =
    process.env.KEY_REFRESH ||
    process.env.REFRESH_TOKEN_SIGNATURE ||
    "";

// ==================== GOOGLE ====================

export const WEB_CLIENT_ID: string =
    process.env.WEB_CLIENT_ID ?? "";

// ==================== SMTP ====================

export const SMTP_EMAIL: string =
    process.env.APP_EMAIL ||
    process.env.SMTP_EMAIL ||
    "";

export const EMAIL_PASS: string =
    process.env.APP_PASSWORD ||
    process.env.EMAIL_PASS ||
    "";

// ==================== PROJECT ====================

export const PROJECT_NAME: string =
    process.env.PROJECT_NAME || "Social App";

// ==================== CLOUDFLARE R2 ====================

export const R2_ACCOUNT_ID: string =
    process.env.R2_ACCOUNT_ID ?? "";

export const R2_ACCESS_KEY_ID: string =
    process.env.R2_ACCESS_KEY_ID ?? "";

export const R2_SECRET_ACCESS_KEY: string =
    process.env.R2_SECRET_ACCESS_KEY ?? "";

export const R2_BUCKET_NAME: string =
    process.env.R2_BUCKET_NAME ?? "";

export const R2_ENDPOINT: string =
    process.env.R2_ENDPOINT ||
    (R2_ACCOUNT_ID
        ? `https://${R2_ACCOUNT_ID}.r2.cloudflarestorage.com`
        : "");

// ==================== CORS ====================

export const ALLOWED_ORIGINS: string[] =
    process.env.ALLOWED_ORIGINS
        ? process.env.ALLOWED_ORIGINS
              .split(",")
              .map((origin) => origin.trim())
              .filter(Boolean)
        : ["*"];

// ==================== VALIDATION ====================

export const validateRuntimeConfig = (): void => {

    const required: Record<string, string> = {

        DB_URI_ONLINE,

        REDIS_URI,

        KEY_ACCESS,

        KEY_REFRESH,

        SMTP_EMAIL,

        EMAIL_PASS,

        R2_ACCOUNT_ID,

        R2_ACCESS_KEY_ID,

        R2_SECRET_ACCESS_KEY,

        R2_BUCKET_NAME,

        R2_ENDPOINT,

    };

    const missing = Object.entries(required)

        .filter(([, value]) => !value.trim())

        .map(([key]) => key);

    if (missing.length) {

        throw new Error(
            `Missing required environment variables: ${missing.join(", ")}`
        );

    }

    if (
        KEY_ACCESS.length < 32 ||
        KEY_REFRESH.length < 32
    ) {

        throw new Error(
            "KEY_ACCESS and KEY_REFRESH must each be at least 32 characters long."
        );

    }

    if (
        !Number.isInteger(PORT) ||
        PORT < 1 ||
        PORT > 65535
    ) {

        throw new Error(
            "PORT must be a valid TCP port number."
        );

    }

};