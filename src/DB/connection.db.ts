import mongoose from "mongoose";
import { DB_URI_ONLINE } from "../config/config.service.js";

export const connectionDB = async (): Promise<void> => {

    if (!DB_URI_ONLINE) {
        throw new Error("DB_URI_ONLINE is not configured.");
    }

    if (mongoose.connection.readyState === 1) {
        return;
    }

    await mongoose.connect(DB_URI_ONLINE);

    console.log("Database connected successfully 😍");
};