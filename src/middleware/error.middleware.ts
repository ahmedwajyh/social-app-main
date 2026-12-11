import type { ErrorRequestHandler } from "express";
import { AppException } from "../common/exception/app.exception.js";

export const globalError: ErrorRequestHandler = (error: unknown, req, res, next) => {

    let status = 500;
    let message = "Unknown error";
    let details: unknown = null;

    if (error instanceof AppException) {

        status = error.status;
        message = error.message;

        if (Array.isArray(error.cause)) {
            details = error.cause;
        }

    } else if (error instanceof Error) {

        message = error.message;

    } else if (typeof error === "string") {

        message = error;

    } else {

        message = JSON.stringify(error);
    }

    if (status >= 500) {
        console.error("Unhandled request error:", error);
    }

    res.status(status).json({
        message: false,
        status,
        data: null,
        extra: message,
        ...(details ? { details } : {})
    });
};