import express, { type Request } from "express";

import AuthService from "./auth.service.js";
import UserService from "../user/user.service.js";

import { responseFormatter } from "../../middleware/response.middleware.js";
import { Validation } from "../../middleware/validation.middleware.js";

import {
    UnauthorizedException,
    ForbiddenException
} from "../../common/exception/index.js";

import {
    signupSchema,
    verifyOtpSchema,
    loginSchema,
    refreshTokenSchema,
    forgetPasswordSchema,
    resetPasswordSchema,
    googleLoginSchema,
} from "./auth.validation.js";

import { authentication } from "../../middleware/authentication.middleware.js";

import {
    uploadImage,
    uploadFiles,
    uploadLarge,
} from "../../middleware/multer.cloud.js";

import { StoreEnum } from "../../common/service/store.enum.js";
import R2Service from "../../common/service/s3.service";
import authService from "./auth.service.js";

const router = express.Router({
    strict: true,
    mergeParams: true,
    caseSensitive: true,
});

const r2Service = new R2Service();

// ==================== HELPERS ====================

// Get User ID
const getUserId = (req: Request): string => {
    const user = req.user;

    if (!user || typeof user.id !== "string") {
        throw new UnauthorizedException("Please login first");
    }

    return user.id;
};

// Check File Ownership
const isOwnedKey = (key: unknown, userId: string): key is string => {
    if (typeof key !== "string" || !key.trim()) {
        return false;
    }

    const userPrefix = `Users/${userId}/`;

    return (
        key.startsWith(userPrefix) &&
        !key.split("/").includes("..")
    );
};

// Check Folder Ownership
const isOwnedFolder = (folder: unknown, userId: string): folder is string => {
    if (typeof folder !== "string" || !folder.trim()) {
        return false;
    }

    const userPrefix = `Users/${userId}/`;

    return (
        folder.startsWith(userPrefix) &&
        !folder.split("/").includes("..") &&
        folder.replace(/\/+$/, "") !== `Users/${userId}`
    );
};
// ==================== AUTH ====================

// Signup
router.post(
    "/signup",
    Validation(signupSchema),
    responseFormatter(async (req: Request) => ({
        status: 201,
        data: await AuthService.signup(req.body),
        extra: "User signup successfully",
    }))
);

// Resend Verification OTP
router.post(
    "/resend-otp",
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await AuthService.resendVerificationOTP(req.body.email),
        extra: "Verification OTP sent successfully"
    }))
);
// Resend Verification OTP
router.post(
    "/resend-otp",
    Validation(forgetPasswordSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await AuthService.resendVerificationOTP(req.body.email),
        extra: "Verification OTP sent successfully"
    }))
);
// Verify Email
router.post(
    "/verify-email",
    Validation(verifyOtpSchema),
    responseFormatter(async (req: Request) => {
        const { email, otp } = req.body;

        return {
            status: 200,
            data: await AuthService.verifyEmail(email, otp),
            extra: "Email verified successfully",
        };
    })
);

// Login
router.post(
    "/login",
    Validation(loginSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await AuthService.login(req.body),
        extra: "Login successfully",
    }))
);

// Google Login
router.post(
    "/google-login",
    Validation(googleLoginSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await AuthService.googleLogin(req.body.idToken),
        extra: "Google login successfully",
    }))
);

// Refresh Token
router.post(
    "/refresh-token",
    Validation(refreshTokenSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await AuthService.refreshToken(req.body.refreshToken),
        extra: "Token refreshed successfully",
    }))
);

// Logout
router.post(
    "/logout",
    authentication,
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await AuthService.logout(getUserId(req)),
        extra: "Logout successfully",
    }))
);

// Forget Password
router.post(
    "/forget-password",
    Validation(forgetPasswordSchema),
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await AuthService.forgetPassword(req.body.email),
        extra: "Password reset instructions processed",
    }))
);

// Reset Password
router.post(
    "/reset-password",
    Validation(resetPasswordSchema),
    responseFormatter(async (req: Request) => {
        const { email, otp, newPassword } = req.body;

        return {
            status: 200,
            data: await AuthService.resetPassword(
                email,
                otp,
                newPassword
            ),
            extra: "Password reset successfully",
        };
    })
);

// ==================== USER ====================

// Profile
router.get(
    "/profile",
    authentication,
    responseFormatter(async (req: Request) => ({
        status: 200,
        data: await UserService.getMyProfile(getUserId(req)),
        extra: "Profile retrieved successfully",
    }))
);

// ==================== R2 UPLOAD ====================

// Upload Single Image
router.post(
    "/upload-single",
    authentication,
    uploadImage.single("image"),
    responseFormatter(async (req: Request) => {
        if (!req.file) {
            throw new Error("Image is required");
        }

        const userId = getUserId(req);

        const key = await r2Service.uploadFile({
            file: req.file,
            path: `Users/${userId}`,
            store_type: StoreEnum.memory,
        });

        const url = await r2Service.getSignedUrl(key);

        return {
            status: 201,
            data: { key, url },
            extra: "Image uploaded successfully",
        };
    })
);

// Upload Multiple Images
router.post(
    "/upload-multiple",
    authentication,
    uploadImage.array("images", 5),
    responseFormatter(async (req: Request) => {
        const files = req.files as Express.Multer.File[];

        if (!files || files.length === 0) {
            throw new Error("Files are required");
        }

        const userId = getUserId(req);

        const keys = await r2Service.uploadFiles({
            files,
            path: `Users/${userId}`,
            store_type: StoreEnum.memory,
        });

        const data = await Promise.all(
            keys.map(async (key: string) => ({
                key,
                url: await r2Service.getSignedUrl(key),
            }))
        );

        return {
            status: 201,
            data,
            extra: "Files uploaded successfully",
        };
    })
);

// Delete Image
router.delete(
    "/delete-image",
    authentication,
    responseFormatter(async (req: Request) => {
        const { key } = req.body;
        const userId = getUserId(req);

        if (!isOwnedKey(key, userId)) {
            throw new ForbiddenException(
                "You are not allowed to delete this image"
            );
        }

        await r2Service.deleteFile(key);

        return {
            status: 200,
            data: null,
            extra: "Image deleted successfully",
        };
    })
);

// ==================== FILE UPLOAD ====================

// Upload Single File
router.post(
    "/upload-file",
    authentication,
    uploadFiles.single("file"),
    responseFormatter(async (req: Request) => {
        if (!req.file) {
            throw new Error("Please upload a file");
        }

        const userId = getUserId(req);

        const key = await r2Service.uploadFile({
            file: req.file,
            path: `Users/${userId}/Files`,
            store_type: StoreEnum.memory,
        });

        const url = await r2Service.getSignedUrl(key);

        return {
            status: 201,
            data: { key, url },
            extra: "File uploaded successfully",
        };
    })
);

// Upload Multiple Files
router.post(
    "/upload-files",
    authentication,
    uploadFiles.array("files", 10),
    responseFormatter(async (req: Request) => {
        const files = req.files as Express.Multer.File[];

        if (!files || files.length === 0) {
            throw new Error("Please upload files");
        }

        const userId = getUserId(req);

        const keys = await r2Service.uploadFiles({
            files,
            path: `Users/${userId}/Files`,
            store_type: StoreEnum.memory,
        });

        const data = await Promise.all(
            keys.map(async (key: string) => ({
                key,
                url: await r2Service.getSignedUrl(key),
            }))
        );

        return {
            status: 201,
            data,
            extra: "Files uploaded successfully",
        };
    })
);

// Upload Large File
router.post(
    "/upload-large-file",
    authentication,
    uploadLarge.single("file"),
    responseFormatter(async (req: Request) => {
        if (!req.file) {
            throw new Error("Please upload a file");
        }

        const userId = getUserId(req);

        const key = await r2Service.uploadLargeFile({
            file: req.file,
            path: `Users/${userId}/LargeFiles`,
            store_type: StoreEnum.disk,
        });

        const url = await r2Service.getSignedUrl(key);

        return {
            status: 201,
            data: { key, url },
            extra: "Large file uploaded successfully",
        };
    })
);

// ==================== DOWNLOAD ====================

// Download File
router.get(
    "/download-file",
    authentication,
    responseFormatter(async (req: Request) => {
        const userId = getUserId(req);
        const key = req.query.key;

        if (!isOwnedKey(key, userId)) {
            throw new ForbiddenException("Invalid file key");
        }

        const url = await r2Service.downloadFile(key);

        return {
            status: 200,
            data: { url },
            extra: "Download URL generated successfully",
        };
    })
);

// Create Signed URL
router.post(
    "/create-url",
    authentication,
    responseFormatter(async (req: Request) => {
        const userId = getUserId(req);
        const { key } = req.body;

        if (!isOwnedKey(key, userId)) {
            throw new ForbiddenException(
                "You are not allowed to access this file"
            );
        }

        const url = await r2Service.getSignedUrl(key, 3600);

        return {
            status: 200,
            data: {
                key,
                url,
                expiresIn: 3600,
            },
            extra: "Signed URL created successfully",
        };
    })
);

// ==================== GET FILES ====================

// Get Files
router.get(
    "/get-files",
    authentication,
    responseFormatter(async (req: Request) => {
        const userId = getUserId(req);

        const result = await r2Service.getFiles({
            path: `Users/${userId}/Files`,
        });

        return {
            status: 200,
            data: result,
            extra: "Files retrieved successfully",
        };
    })
);

// ==================== DELETE FILES ====================

// Delete Single File
router.delete(
    "/delete-file",
    authentication,
    responseFormatter(async (req: Request) => {
        const userId = getUserId(req);
        const { key } = req.body;

        if (!isOwnedKey(key, userId)) {
            throw new ForbiddenException(
                "You are not allowed to delete this file"
            );
        }

        await r2Service.deleteFile(key);

        return {
            status: 200,
            data: null,
            extra: "File deleted successfully",
        };
    })
);

// Delete Multiple Files
router.delete(
    "/delete-files",
    authentication,
    responseFormatter(async (req: Request) => {
        const userId = getUserId(req);
        const { keys } = req.body;

        if (!Array.isArray(keys) || keys.length === 0) {
            throw new Error("Files keys are required");
        }

        const validKeys = keys.every(
            (key: unknown) => isOwnedKey(key, userId)
        );

        if (!validKeys) {
            throw new ForbiddenException(
                "You are not allowed to delete these files"
            );
        }

        await r2Service.deleteFiles(keys);

        return {
            status: 200,
            data: null,
            extra: "Files deleted successfully",
        };
    })
);

// Delete Folder
router.delete(
    "/delete-folder",
    authentication,
    responseFormatter(async (req: Request) => {
        const userId = getUserId(req);
        const { folder } = req.body;

        if (!isOwnedFolder(folder, userId)) {
            throw new ForbiddenException(
                "You are not allowed to delete this folder"
            );
        }

        await r2Service.deleteFolder(folder);

        return {
            status: 200,
            data: null,
            extra: "Folder deleted successfully",
        };
    })
);

export default router;