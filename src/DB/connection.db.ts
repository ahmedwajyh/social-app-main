import mongoose from "mongoose";
import { DB_URI_ONLINE } from "../config/config.service.js";

import dns from "dns";
dns.setServers(["8.8.8.8","8.8.4.4"])
export const connectionDB = async (): Promise<void> => {
    if (!DB_URI_ONLINE) {
        throw new Error("DB_URI_ONLINE is not configured.");
    }

    await mongoose.connect(DB_URI_ONLINE);
    console.log("Database connected successfully😍");
    
};

