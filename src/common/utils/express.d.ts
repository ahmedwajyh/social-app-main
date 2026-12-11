import type { JwtPayload } from "jsonwebtoken";

declare module "express-serve-static-core" {
    interface Request {
        user?: any;

        payload?: JwtPayload & {
            id: string;
            email: string;
        };
    }
}