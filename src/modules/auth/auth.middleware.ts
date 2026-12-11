import type { Request, Response, NextFunction } from "express";
import jwt from "jsonwebtoken";

import { KEY_ACCESS } from "../../config/config.service.js";
import { UnauthorizedException } from "../../common/exception/app.exception.js";
import { userModel } from "../../DB/models/user.model.js";

export const authentication = async (
    req: Request,
    res: Response,
    next: NextFunction
): Promise<void> => {

    try {

        // Check Authorization Header
        const authorization = req.headers.authorization;

        if (!authorization) {
            throw new UnauthorizedException(
                "Access token is required"
            );
        }

        // Extract Bearer Token
        const [bearer, token, ...extra] =
            authorization.trim().split(/\s+/);

        if (
            bearer !== "Bearer" ||
            !token ||
            extra.length
        ) {
            throw new UnauthorizedException(
                "Invalid authorization header"
            );
        }

        // Verify Access Token
        const decoded = jwt.verify(token, KEY_ACCESS);

        if (
            typeof decoded === "string" ||
            typeof decoded.id !== "string"
        ) {
            throw new UnauthorizedException(
                "Invalid token payload"
            );
        }

        // Check User In Database
        const user = await userModel.findById(decoded.id)
            .select("_id email role isEmailVerified");

        if (!user) {
            throw new UnauthorizedException(
                "User not found"
            );
        }

        // Check Email Verification
        if (!user.isEmailVerified) {
            throw new UnauthorizedException(
                "Please verify your email first"
            );
        }

        // Attach User To Request
        req.user = {
            id: user._id.toString(),
            email: user.email,
            role: user.role
        };

        next();

    } catch (error) {

        if (error instanceof UnauthorizedException) {
            next(error);
            return;
        }

        next(
            new UnauthorizedException(
                "Invalid or expired access token"
            )
        );
    }
};