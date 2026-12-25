import type { RequestHandler } from "express";
import type { JwtPayload } from "jsonwebtoken";
import jwt from "jsonwebtoken";

import { KEY_ACCESS } from "../config/config.service.js";
import { userModel } from "../DB/models/user.model.js";
import { UnauthorizedException } from "../common/exception/index.js";
import { accessSync } from "node:fs";

export const authentication: RequestHandler = async(
    req,
    _res,
    next
) => {
    try {
        const authorization = req.headers.authorization;

        if (!authorization) {
            throw new UnauthorizedException("Access token is required");
        }}
        catch (erorr){}}
        
 export const decode_fetch_user=  async(authorization:string)=>{


       const [bearer, token, ...extra] = authorization
            .trim()
            .split(/\s+/);

        if (
            bearer?.toLowerCase() !== "bearer" ||
            !token ||
            extra.length > 0
        ) {
            throw new UnauthorizedException( 
                "Invalid authorization header"
            );
        }

        const decoded = jwt.verify(token, KEY_ACCESS);

        if (
            typeof decoded === "string" ||
            typeof decoded.id !== "string" ||
            typeof decoded.email !== "string"
        ) {
            throw new UnauthorizedException("Invalid token payload");
        }

        const payload = decoded as JwtPayload & {
            id: string;
            email: string;
        };

        const user = await userModel.findById(payload.id);

        if (!user) {
            throw new UnauthorizedException("User not found");
        }

        if (!user.isEmailVerified) {
            throw new UnauthorizedException("Email is not verified");
        }
return {
    user,payload
}
  }
     

