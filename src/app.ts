import express, {
    type NextFunction,
    type Request,
    type Response
} from "express";

import cors from "cors";
import { rateLimit } from "express-rate-limit";

import { connectionDB } from "./DB/connection.db.js";
import RedisService from "./DB/connection.redis.js";

import { globalError } from "./middleware/error.middleware.js";

import {
    authRouter,
    userRouter,
    postRouter,
    commentRouter,
    notificationRouter
} from "./modules/index.js";

import { AppException } from "./common/exception/index.js";

import {
    ALLOWED_ORIGINS,
    validateRuntimeConfig
} from "./config/config.service.js";

import { createHandler } from "graphql-http/lib/use/express";
import { schema } from "./graphql/graphql.fildes.js";

const app = express();

// Trust Proxy
app.set("trust proxy", 1);

// CORS
const corsOrigin = ALLOWED_ORIGINS.includes("*")
    ? "*"
    : ALLOWED_ORIGINS;

// Initialize Database and Redis
let initialization: Promise<void> | null = null;

const initializeServices = (): Promise<void> => {

    if (!initialization) {

        initialization = (async () => {

            validateRuntimeConfig();

            await connectionDB();

            await RedisService.connect();

            console.log("Application services initialized 🚀");

        })().catch((error: unknown) => {

            initialization = null;

            throw error;

        });

    }

    return initialization;
};

// Initialize Middleware
app.use(async (_req, _res, next: NextFunction) => {

    try {

        await initializeServices();

        next();

    } catch (error) {

        next(error);

    }

});

app.use(express.json({ limit: "2mb" }));

app.use(cors({
    origin: corsOrigin
}));

// Rate Limiter
app.use(rateLimit({

    windowMs: 10 * 60 * 1000,

    limit: 400,

    standardHeaders: "draft-7",

    legacyHeaders: false,

    handler: (_req: Request, res: Response) => {

        res.status(429).json({

            message: "Too many requests. Please try again later.",

            status: 429

        });

    }

}));

// Home
app.get("/", (_req: Request, res: Response) => {

    res.status(200).json({

        message: "Welcome to Social App by ahmed wageeh",

        status: 200

    });

});

// GraphQL
app.use("/graphql", createHandler({
    schema
}));

// Auth
app.use("/auth", authRouter);

// Users
app.use("/users", userRouter);

// Posts
app.use("/posts", postRouter);

// Comments
app.use("/posts", commentRouter);

// Notifications
app.use("/notifications", notificationRouter);

// Not Found
app.use(
    (req: Request, _res: Response, next: NextFunction) => {

        next(
            new AppException(
                "The requested route was not found",
                404
            )
        );

    }
);

// Global Error
app.use(globalError);

export default app;