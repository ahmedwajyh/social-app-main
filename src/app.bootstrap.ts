import express, {
    type NextFunction,
    type Request,
    type Response
} from "express";

import cors from "cors";
import { rateLimit } from "express-rate-limit";

import { createServer } from "node:http";
import { Server, type Socket } from "socket.io";

import { connectionDB } from "./DB/connection.db.js";
import RedisService from "./DB/connection.redis.js";
import SocketService from "./common/service/socket.service.js";

import { globalError } from "./middleware/error.middleware.js";
import { decode_fetch_user } from "./middleware/authentication.middleware.js";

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
    limit: 400,
    standardHeaders: "draft-7",
    legacyHeaders: false,

    handler: (_req: Request, res: Response) => {
        res.status(429).json({
            message: "Too many requests. Please try again later.",
            status: 429
        });
    }
});


// Bootstrap
const bootstrap = async () => {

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

    app.use(cors({
        origin:"*",
    }));

    app.use(limiter);


    // Home Route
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

app.set("trust proxy", 1);   // تحت const app مباشرة
// وفي الـ limiter:  limit: 300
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


    // Create HTTP Server
    const httpServer = createServer(app);


    // Create Socket.IO Server
    const io = new Server(httpServer, {
        cors: {
            origin: corsOrigin
        }
    });

    // Make the Socket.IO instance available to application services.
    SocketService.initialize(io);

    // Socket Authentication
    io.use(async (socket: Socket, next) => {

        try {

            const authorization =
                socket.handshake.auth.authorization ||
                socket.handshake.headers.authorization;

            if (typeof authorization !== "string") {
                return next(new Error("Unauthorized"));
            }

            const result = await decode_fetch_user(authorization);

            socket.data.user = result.user;

            next();

        } catch (error) {

            console.log("Socket Authentication Error:", error);

            next(new Error("Unauthorized"));

        }

    });


    // Socket Connection
    io.on("connection", async (socket: Socket) => {

        console.log("Connected:", socket.id);

        const userId = socket.data.user._id.toString();

        try {

            // Add Socket To Redis
            await RedisService.addSocket({
                userId,
                socketId: socket.id
            });

            console.log(
                "Before Disconnect:",
                await RedisService.getSocket(userId)
            );

        } catch (error) {

            console.log("Redis Socket Error:", error);

            socket.disconnect(true);

            return;

        }


        // Socket Disconnect
        socket.on("disconnect", async () => {

            try {

                await RedisService.removeSocket({
                    userId,
                    socketId: socket.id
                });

                console.log(
                    "After Disconnect:",
                    await RedisService.getSocket(userId)
                );

            } catch (error) {

                console.log("Socket Disconnect Error:", error);

            }

        });

    });


    // Listen
    httpServer.listen(PORT, () => {

        console.log(
            `Social App is listening on port => ${PORT}`
        );

    });

};


export default bootstrap;