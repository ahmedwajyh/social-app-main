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
    PORT,
    validateRuntimeConfig
} from "./config/config.service.js";
import { createHandler } from "graphql-http/lib/use/express";
import { schema } from "./graphql/graphql.fildes";

const app: express.Application = express();


// Rate Limiter 
const limiter = rateLimit({
    windowMs: 10 * 60 * 1000,
    limit: 40,
    standardHeaders: "draft-7",
    legacyHeaders: false,

    handler: (_req: Request, res: Response) => {
        res.status(429).json({
            message: "Too many requests. Please try again later.",
            status: 429
        });
    }
});


app.use("/graphql", createHandler({
    schema
}));
// Bootstrap
export const bootstrap = async () => {

    // Validate Environment Variables
    validateRuntimeConfig();

    // Connect Database
    await connectionDB();

    // Connect Redis
    await RedisService.connect();


    // CORS Configuration
    const corsOrigin: string | string[] = ALLOWED_ORIGINS.includes("*")
        ? "*"
        : ALLOWED_ORIGINS;


    // Global Middlewares
    app.use(express.json({ limit: "2mb" }));
    app.use(cors({ origin: corsOrigin }));
    app.use(limiter);


    // Home Route
    app.get("/", (_req: Request, res: Response) => {
        res.status(200).json({
            message: "Welcome to Social App by ahmed wageeh",
            status: 200
        });
    });










    // Auth Routes
    app.use("/auth", authRouter);


    // User Routes
    app.use("/users", userRouter);


    // Post Routes
    app.use("/posts", postRouter);


    // Comment Routes
    app.use("/posts", commentRouter);

    // Notification Routes
    app.use("/notifications", notificationRouter);


    // Not Found Handler
    app.use(
        (req: Request, res: Response, next: NextFunction) => {
            next(
                new AppException(
                    "The requested route was not found",
                    404
                )
            );
        }
    );


    // Global Error Handler
    app.use(globalError);


    // Start Server
    const server = app.listen(PORT, () => {
        console.log(
            `Social App is listening on port ${PORT} 🙌`
        );
    });

    return server;
};