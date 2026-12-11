import multer from "multer";
import path from "path";
import fs from "fs";

// ================= IMAGE UPLOAD =================

const imageStorage = multer.memoryStorage();

const allowedMimeTypes = [
    "image/jpeg",
    "image/png",
    "image/webp",
];

const imageFilter: multer.Options["fileFilter"] = (
    req,
    file,
    cb
) => {
    if (allowedMimeTypes.includes(file.mimetype)) {
        cb(null, true);
    } else {
        cb(new Error("Only JPEG, PNG, and WEBP images are allowed"));
    }
};

export const uploadImage = multer({
    storage: imageStorage,
    fileFilter: imageFilter,
    limits: {
        fileSize: 5 * 1024 * 1024,
        files: 5,
    },
});

// ================= LARGE FILE UPLOAD =================

const uploadDir = path.join(process.cwd(), "uploads", "temp");

if (!fs.existsSync(uploadDir)) {
    fs.mkdirSync(uploadDir, { recursive: true });
}

const largeStorage = multer.diskStorage({
    destination: (_req, _file, cb) => {
        cb(null, uploadDir);
    },

    filename: (_req, file, cb) => {
        const uniqueName = `${Date.now()}-${Math.round(Math.random() * 1e9)}-${path.basename(file.originalname)}`;

        cb(null, uniqueName);
    },
});

export const uploadLarge = multer({
    storage: largeStorage,
    limits: {
        fileSize: 100 * 1024 * 1024,
        files: 1,
    },
});

// ================= MULTIPLE FILES UPLOAD =================

const filesStorage = multer.memoryStorage();

export const uploadFiles = multer({
    storage: filesStorage,
    limits: {
        fileSize: 10 * 1024 * 1024,
        files: 10,
    },
});