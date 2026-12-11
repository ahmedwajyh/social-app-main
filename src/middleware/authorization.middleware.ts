import type { RequestHandler } from "express";

import { RoleEnum } from "../common/utils/enum/user.enum.js";

import {
    ForbiddenException,
    UnauthorizedException
} from "../common/exception/index.js";

export const authorization = (
    accessRole: RoleEnum[]
): RequestHandler => {

    return (req, _res, next) => {
        try {

            if (!req.user) {
                throw new UnauthorizedException(
                    "Please login first"
                );
            }

            if (!accessRole.includes(req.user.role)) {
                throw new ForbiddenException(
                    "You don't have permission to access this resource"
                );
            }

            next();

        } catch (error) {
            next(error);
        }
    };
};